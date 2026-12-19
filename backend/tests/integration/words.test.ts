import { afterEach, beforeEach, describe, expect, it } from '@jest/globals';
import request from 'supertest';
import { createTestContext, registerTestUser, type TestContext } from '../helpers/testDb';

describe('Words CRUD and Bulk insertion integration tests', () => {
  let ctx: TestContext;

  beforeEach(async () => {
    ctx = await createTestContext();
  });

  afterEach(async () => {
    await ctx.cleanup();
  });

  it('enforces 401 without token on all word endpoints', async () => {
    expect((await request(ctx.app).get('/api/decks/1/words')).status).toBe(401);
    expect((await request(ctx.app).post('/api/decks/1/words').send({})).status).toBe(401);
    expect((await request(ctx.app).post('/api/decks/1/words/bulk').send({})).status).toBe(401);
    expect((await request(ctx.app).put('/api/words/1').send({})).status).toBe(401);
    expect((await request(ctx.app).delete('/api/words/1')).status).toBe(401);
  });

  it('supports Word CRUD (201, 200, 204), 400 validation, case-insensitive 409 conflict, and 404 isolation', async () => {
    const userA = await registerTestUser(ctx.app);
    const userB = await registerTestUser(ctx.app);

    const deckRes = await request(ctx.app)
      .post('/api/decks')
      .set('Authorization', `Bearer ${userA.accessToken}`)
      .send({ title: 'Vocabulary' });
    const deckId = deckRes.body.data.id as number;

    // 400 validation
    const badWord = await request(ctx.app)
      .post(`/api/decks/${deckId}/words`)
      .set('Authorization', `Bearer ${userA.accessToken}`)
      .send({ term: '', translation: '' });
    expect(badWord.status).toBe(400);

    // 201 create word
    const createRes = await request(ctx.app)
      .post(`/api/decks/${deckId}/words`)
      .set('Authorization', `Bearer ${userA.accessToken}`)
      .send({ term: 'Mitigate', translation: 'yumshatmoq', example: 'Mitigate risk.' });
    expect(createRes.status).toBe(201);
    const wordId = createRes.body.data.id as number;

    // 409 case-insensitive duplicate in same deck
    const dupRes = await request(ctx.app)
      .post(`/api/decks/${deckId}/words`)
      .set('Authorization', `Bearer ${userA.accessToken}`)
      .send({ term: 'mitigate', translation: 'kamaytirmoq' });
    expect(dupRes.status).toBe(409);
    expect(dupRes.body.error.code).toBe('CONFLICT');

    // 404 when User B tries to list, create, update, or delete User A's words
    expect(
      (
        await request(ctx.app)
          .get(`/api/decks/${deckId}/words`)
          .set('Authorization', `Bearer ${userB.accessToken}`)
      ).status,
    ).toBe(404);
    expect(
      (
        await request(ctx.app)
          .post(`/api/decks/${deckId}/words`)
          .set('Authorization', `Bearer ${userB.accessToken}`)
          .send({ term: 'other', translation: 'boshqa' })
      ).status,
    ).toBe(404);
    expect(
      (
        await request(ctx.app)
          .put(`/api/words/${wordId}`)
          .set('Authorization', `Bearer ${userB.accessToken}`)
          .send({ translation: 'hacked' })
      ).status,
    ).toBe(404);
    expect(
      (
        await request(ctx.app)
          .delete(`/api/words/${wordId}`)
          .set('Authorization', `Bearer ${userB.accessToken}`)
      ).status,
    ).toBe(404);

    // 200 list with search q & due=true
    const listRes = await request(ctx.app)
      .get(`/api/decks/${deckId}/words?q=miti&due=true`)
      .set('Authorization', `Bearer ${userA.accessToken}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.data).toHaveLength(1);

    // 200 update word
    const putRes = await request(ctx.app)
      .put(`/api/words/${wordId}`)
      .set('Authorization', `Bearer ${userA.accessToken}`)
      .send({ translation: 'yengillashtirmoq', level: 2 });
    expect(putRes.status).toBe(200);
    expect(putRes.body.data.level).toBe(2);

    // 204 delete word
    await request(ctx.app)
      .delete(`/api/words/${wordId}`)
      .set('Authorization', `Bearer ${userA.accessToken}`)
      .expect(204);
  });

  it('POST /api/decks/:deckId/words/bulk inserts atomically and rolls back completely if any word is duplicate (409)', async () => {
    const userA = await registerTestUser(ctx.app);
    const deckRes = await request(ctx.app)
      .post('/api/decks')
      .set('Authorization', `Bearer ${userA.accessToken}`)
      .send({ title: 'Bulk Deck' });
    const deckId = deckRes.body.data.id as number;

    // Seed one existing word
    await request(ctx.app)
      .post(`/api/decks/${deckId}/words`)
      .set('Authorization', `Bearer ${userA.accessToken}`)
      .send({ term: 'alpha', translation: 'alfa' })
      .expect(201);

    // Bulk payload where 1 item is new ("beta") and 1 item duplicates existing ("ALPHA")
    const partialDupRes = await request(ctx.app)
      .post(`/api/decks/${deckId}/words/bulk`)
      .set('Authorization', `Bearer ${userA.accessToken}`)
      .send({
        words: [
          { term: 'beta', translation: 'beta' },
          { term: 'ALPHA', translation: 'alfa 2' },
        ],
      });
    expect(partialDupRes.status).toBe(409);
    expect(partialDupRes.body.error.code).toBe('CONFLICT');

    // Verify "beta" was NOT persisted (atomic rollback)
    const countAfterFail = await ctx.prisma.word.count({ where: { deckId } });
    expect(countAfterFail).toBe(1);

    // Intra-batch duplicate also rolls back atomically
    const intraDupRes = await request(ctx.app)
      .post(`/api/decks/${deckId}/words/bulk`)
      .set('Authorization', `Bearer ${userA.accessToken}`)
      .send({
        words: [
          { term: 'gamma', translation: 'gamma' },
          { term: 'Gamma', translation: 'gamma dup' },
        ],
      });
    expect(intraDupRes.status).toBe(409);
    expect(await ctx.prisma.word.count({ where: { deckId } })).toBe(1);

    // Valid bulk insert persists all items
    const okBulkRes = await request(ctx.app)
      .post(`/api/decks/${deckId}/words/bulk`)
      .set('Authorization', `Bearer ${userA.accessToken}`)
      .send({
        words: [
          { term: 'beta', translation: 'beta' },
          { term: 'gamma', translation: 'gamma' },
        ],
      });
    expect(okBulkRes.status).toBe(201);
    expect(okBulkRes.body.data).toHaveLength(2);
    expect(await ctx.prisma.word.count({ where: { deckId } })).toBe(3);

    // Filter by level=0 and invalid level=9 -> 400
    const levelZeroRes = await request(ctx.app)
      .get(`/api/decks/${deckId}/words?level=0`)
      .set('Authorization', `Bearer ${userA.accessToken}`);
    expect(levelZeroRes.status).toBe(200);
    expect(levelZeroRes.body.data).toHaveLength(3);

    const invalidLevelRes = await request(ctx.app)
      .get(`/api/decks/${deckId}/words?level=9`)
      .set('Authorization', `Bearer ${userA.accessToken}`);
    expect(invalidLevelRes.status).toBe(400);

    // PUT /words/:id conflict (409) when renaming "beta" to "ALPHA"
    const betaId = okBulkRes.body.data[0].id as number;
    const putConflict = await request(ctx.app)
      .put(`/api/words/${betaId}`)
      .set('Authorization', `Bearer ${userA.accessToken}`)
      .send({ term: 'ALPHA' });
    expect(putConflict.status).toBe(409);
  });
});
