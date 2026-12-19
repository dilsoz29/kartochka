import { afterEach, beforeEach, describe, expect, it } from '@jest/globals';
import request from 'supertest';
import { createTestContext, registerTestUser, type TestContext } from '../helpers/testDb';

describe('Auth integration tests', () => {
  let ctx: TestContext;

  beforeEach(async () => {
    ctx = await createTestContext();
  });

  afterEach(async () => {
    await ctx.cleanup();
  });

  it('POST /api/auth/register creates user (201), rejects invalid input (400), and rejects duplicate email (409)', async () => {
    const invalidRes = await request(ctx.app)
      .post('/api/auth/register')
      .send({ email: 'not-an-email', name: '', password: '123' });
    expect(invalidRes.status).toBe(400);
    expect(invalidRes.body.error.code).toBe('VALIDATION_ERROR');

    const okRes = await request(ctx.app)
      .post('/api/auth/register')
      .send({ email: 'Ali@Test.uz', name: 'Ali', password: 'Password123' });
    expect(okRes.status).toBe(201);
    expect(okRes.body.data.user.email).toBe('ali@test.uz');
    expect(okRes.body.data.accessToken).toBeTruthy();
    expect(okRes.body.data.refreshToken).toBeTruthy();

    const dupRes = await request(ctx.app)
      .post('/api/auth/register')
      .send({ email: 'ali@test.uz', name: 'Ali 2', password: 'Password123' });
    expect(dupRes.status).toBe(409);
    expect(dupRes.body.error.code).toBe('CONFLICT');
  });

  it('POST /api/auth/login returns tokens (200), rejects bad input (400), and rejects wrong credentials (401)', async () => {
    const { user, password } = await registerTestUser(ctx.app);

    const badRes = await request(ctx.app)
      .post('/api/auth/login')
      .send({ email: 'bad', password: '' });
    expect(badRes.status).toBe(400);

    const wrongPassRes = await request(ctx.app)
      .post('/api/auth/login')
      .send({ email: user.email, password: 'WrongPassword!' });
    expect(wrongPassRes.status).toBe(401);
    expect(wrongPassRes.body.error.code).toBe('UNAUTHORIZED');

    const okRes = await request(ctx.app)
      .post('/api/auth/login')
      .send({ email: user.email, password });
    expect(okRes.status).toBe(200);
    expect(okRes.body.data.accessToken).toBeTruthy();
    expect(okRes.body.data.refreshToken).toBeTruthy();
  });

  it('POST /api/auth/refresh rotates tokens and invalidates old refresh token on second use', async () => {
    const session = await registerTestUser(ctx.app);
    const firstRefresh = session.refreshToken;

    // First refresh succeeds and rotates token
    const rotateRes = await request(ctx.app)
      .post('/api/auth/refresh')
      .send({ refreshToken: firstRefresh });
    expect(rotateRes.status).toBe(200);
    const secondRefresh = rotateRes.body.data.refreshToken as string;
    expect(secondRefresh).toBeTruthy();
    expect(secondRefresh).not.toBe(firstRefresh);

    // Reusing old refresh token MUST fail with 401 and revoke the family
    const reuseRes = await request(ctx.app)
      .post('/api/auth/refresh')
      .send({ refreshToken: firstRefresh });
    expect(reuseRes.status).toBe(401);
    expect(reuseRes.body.error.code).toBe('UNAUTHORIZED');

    // Family was revoked because of reuse detection, so even secondRefresh is now rejected
    const familyRevokedRes = await request(ctx.app)
      .post('/api/auth/refresh')
      .send({ refreshToken: secondRefresh });
    expect(familyRevokedRes.status).toBe(401);
  });

  it('POST /api/auth/logout revokes refresh token (204) and GET /api/auth/me enforces auth (401/200)', async () => {
    const unauthMe = await request(ctx.app).get('/api/auth/me');
    expect(unauthMe.status).toBe(401);

    const session = await registerTestUser(ctx.app);

    const meRes = await request(ctx.app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${session.accessToken}`);
    expect(meRes.status).toBe(200);
    expect(meRes.body.data.user.email).toBe(session.user.email);
    expect(meRes.body.data.streak).toBe(0);

    const logoutRes = await request(ctx.app)
      .post('/api/auth/logout')
      .send({ refreshToken: session.refreshToken });
    expect(logoutRes.status).toBe(204);

    const refreshAfterLogout = await request(ctx.app)
      .post('/api/auth/refresh')
      .send({ refreshToken: session.refreshToken });
    expect(refreshAfterLogout.status).toBe(401);
  });

  it('rejects malformed Bearer tokens, invalid refresh JWTs, and reflects active streak in /auth/me', async () => {
    expect(
      (await request(ctx.app).get('/api/auth/me').set('Authorization', 'Bearer   ')).status,
    ).toBe(401);
    expect(
      (await request(ctx.app).get('/api/auth/me').set('Authorization', 'Bearer not.a.jwt')).status,
    ).toBe(401);
    expect(
      (await request(ctx.app).post('/api/auth/refresh').send({ refreshToken: 'not.a.jwt' })).status,
    ).toBe(401);

    const session = await registerTestUser(ctx.app);
    const deckRes = await request(ctx.app)
      .post('/api/decks')
      .set('Authorization', `Bearer ${session.accessToken}`)
      .send({ title: 'Streak Deck' });
    const wordRes = await request(ctx.app)
      .post(`/api/decks/${deckRes.body.data.id}/words`)
      .set('Authorization', `Bearer ${session.accessToken}`)
      .send({ term: 'persist', translation: 'davom etmoq' });

    await request(ctx.app)
      .post(`/api/words/${wordRes.body.data.id}/review`)
      .set('Authorization', `Bearer ${session.accessToken}`)
      .send({ result: 'known' })
      .expect(200);

    const meAfter = await request(ctx.app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${session.accessToken}`);
    expect(meAfter.status).toBe(200);
    expect(meAfter.body.data.streak).toBe(1);
  });

  it('supports HttpOnly refresh cookie rotation, CSRF protection, and PATCH /api/auth/profile', async () => {
    const missingTokenRes = await request(ctx.app).post('/api/auth/refresh').send({});
    expect(missingTokenRes.status).toBe(401);

    const agent = request.agent(ctx.app);
    const regRes = await agent
      .post('/api/auth/register')
      .send({ email: 'cookie@test.uz', name: 'Cookie User', password: 'Password123' });
    expect(regRes.status).toBe(201);
    const setCookieHeader = regRes.headers['set-cookie'];
    expect(Array.isArray(setCookieHeader) ? setCookieHeader.join(';') : setCookieHeader).toContain(
      'refreshToken=',
    );

    // Cookie without X-Requested-With or matching Origin is blocked by CSRF guard
    const csrfBlocked = await agent.post('/api/auth/refresh').send({});
    expect(csrfBlocked.status).toBe(401);

    // Cookie with X-Requested-With succeeds and returns fresh accessToken
    const cookieRefreshed = await agent
      .post('/api/auth/refresh')
      .set('X-Requested-With', 'XMLHttpRequest')
      .send({});
    expect(cookieRefreshed.status).toBe(200);
    expect(cookieRefreshed.body.data.accessToken).toBeTruthy();

    const accessToken = cookieRefreshed.body.data.accessToken as string;

    // PATCH /api/auth/profile updates name, reminderTime, remindersEnabled
    const badProfile = await request(ctx.app)
      .patch('/api/auth/profile')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ reminderTime: '99:99' });
    expect(badProfile.status).toBe(400);

    const updatedProfile = await request(ctx.app)
      .patch('/api/auth/profile')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ name: 'Yangilangan Talaba', reminderTime: '19:30', remindersEnabled: false });
    expect(updatedProfile.status).toBe(200);
    expect(updatedProfile.body.data.user.name).toBe('Yangilangan Talaba');
    expect(updatedProfile.body.data.user.reminderTime).toBe('19:30');
    expect(updatedProfile.body.data.user.remindersEnabled).toBe(false);

    // Logout via cookie clears session
    const cookieLogout = await agent
      .post('/api/auth/logout')
      .set('X-Requested-With', 'XMLHttpRequest')
      .send({});
    expect(cookieLogout.status).toBe(204);
  });
});
