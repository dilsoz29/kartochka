import { afterEach, beforeEach, describe, expect, it } from '@jest/globals';
import request from 'supertest';
import { createTestContext, registerTestUser, type TestContext } from '../helpers/testDb';

describe('Decks CRUD integration tests', () => {
  let ctx: TestContext;

  beforeEach(async () => {
    ctx = await createTestContext();
  });

  afterEach(async () => {
    await ctx.cleanup();
  });

  it('enforces 401 without token across all deck endpoints', async () => {
    expect((await request(ctx.app).get('/api/decks')).status).toBe(401);
    expect((await request(ctx.app).get('/api/decks/1')).status).toBe(401);
    expect((await request(ctx.app).post('/api/decks').send({ title: 'Test' })).status).toBe(401);
    expect((await request(ctx.app).put('/api/decks/1').send({ title: 'Test' })).status).toBe(401);
    expect((await request(ctx.app).delete('/api/decks/1')).status).toBe(401);
  });

  it('supports full Deck CRUD (201, 200, 204), filters, and validation (400)', async () => {
    const userA = await registerTestUser(ctx.app);

    // 400 validation error
    const badCreate = await request(ctx.app)
      .post('/api/decks')
      .set('Authorization', `Bearer ${userA.accessToken}`)
      .send({ title: '   ', category: 'InvalidLang', color: 'red' });
    expect(badCreate.status).toBe(400);
    expect(badCreate.body.error.code).toBe('VALIDATION_ERROR');

    // 201 create deck
    const createRes = await request(ctx.app)
      .post('/api/decks')
      .set('Authorization', `Bearer ${userA.accessToken}`)
      .send({
        title: '  Ingliz tili A2  ',
        description: 'Kundalik iboralar',
        category: 'Ingliz tili',
        color: '#2563eb',
      });
    expect(createRes.status).toBe(201);
    const deckId = createRes.body.data.id as number;
    expect(createRes.body.data.title).toBe('Ingliz tili A2');
    expect(createRes.body.data.wordCount).toBe(0);

    // 200 list with search & category filter
    const listRes = await request(ctx.app)
      .get('/api/decks?category=Ingliz%20tili&q=A2')
      .set('Authorization', `Bearer ${userA.accessToken}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.data).toHaveLength(1);
    expect(listRes.body.meta.total).toBe(1);

    // 400 invalid ID param
    const badIdRes = await request(ctx.app)
      .get('/api/decks/abc')
      .set('Authorization', `Bearer ${userA.accessToken}`);
    expect(badIdRes.status).toBe(400);

    // 200 get single deck
    const getRes = await request(ctx.app)
      .get(`/api/decks/${deckId}`)
      .set('Authorization', `Bearer ${userA.accessToken}`);
    expect(getRes.status).toBe(200);
    expect(getRes.body.data.id).toBe(deckId);

    // 200 update deck
    const putRes = await request(ctx.app)
      .put(`/api/decks/${deckId}`)
      .set('Authorization', `Bearer ${userA.accessToken}`)
      .send({ title: 'Ingliz tili B1' });
    expect(putRes.status).toBe(200);
    expect(putRes.body.data.title).toBe('Ingliz tili B1');

    // 204 delete deck
    const delRes = await request(ctx.app)
      .delete(`/api/decks/${deckId}`)
      .set('Authorization', `Bearer ${userA.accessToken}`);
    expect(delRes.status).toBe(204);

    const afterDel = await request(ctx.app)
      .get(`/api/decks/${deckId}`)
      .set('Authorization', `Bearer ${userA.accessToken}`);
    expect(afterDel.status).toBe(404);
  });

  it('returns 404 when another user accesses, updates, or deletes a deck', async () => {
    const userA = await registerTestUser(ctx.app);
    const userB = await registerTestUser(ctx.app);

    const createRes = await request(ctx.app)
      .post('/api/decks')
      .set('Authorization', `Bearer ${userA.accessToken}`)
      .send({ title: 'User A Deck' });
    const deckId = createRes.body.data.id as number;

    expect(
      (
        await request(ctx.app)
          .get(`/api/decks/${deckId}`)
          .set('Authorization', `Bearer ${userB.accessToken}`)
      ).status,
    ).toBe(404);

    expect(
      (
        await request(ctx.app)
          .put(`/api/decks/${deckId}`)
          .set('Authorization', `Bearer ${userB.accessToken}`)
          .send({ title: 'Hacked' })
      ).status,
    ).toBe(404);

    expect(
      (
        await request(ctx.app)
          .delete(`/api/decks/${deckId}`)
          .set('Authorization', `Bearer ${userB.accessToken}`)
      ).status,
    ).toBe(404);
  });

  it('cascades deck deletion to all its words and review history rows', async () => {
    const userA = await registerTestUser(ctx.app);

    const deckRes = await request(ctx.app)
      .post('/api/decks')
      .set('Authorization', `Bearer ${userA.accessToken}`)
      .send({ title: 'Cascade Deck' });
    const deckId = deckRes.body.data.id as number;

    const wordRes = await request(ctx.app)
      .post(`/api/decks/${deckId}/words`)
      .set('Authorization', `Bearer ${userA.accessToken}`)
      .send({ term: 'resilient', translation: 'chidamli' });
    const wordId = wordRes.body.data.id as number;

    await request(ctx.app)
      .post(`/api/words/${wordId}/review`)
      .set('Authorization', `Bearer ${userA.accessToken}`)
      .send({ result: 'known' })
      .expect(200);

    expect(await ctx.prisma.word.count({ where: { deckId } })).toBe(1);
    expect(await ctx.prisma.review.count({ where: { wordId } })).toBe(1);

    await request(ctx.app)
      .delete(`/api/decks/${deckId}`)
      .set('Authorization', `Bearer ${userA.accessToken}`)
      .expect(204);

    expect(await ctx.prisma.deck.count({ where: { id: deckId } })).toBe(0);
    expect(await ctx.prisma.word.count({ where: { deckId } })).toBe(0);
    expect(await ctx.prisma.review.count({ where: { wordId } })).toBe(0);
  });

  it('handles unknown API routes (404), malformed JSON (400), invalid query filters (400), and empty filter results', async () => {
    const userA = await registerTestUser(ctx.app);

    const unknownRoute = await request(ctx.app).get('/api/does-not-exist');
    expect(unknownRoute.status).toBe(404);
    expect(unknownRoute.body.error.code).toBe('NOT_FOUND');

    const badJson = await request(ctx.app)
      .post('/api/decks')
      .set('Authorization', `Bearer ${userA.accessToken}`)
      .set('Content-Type', 'application/json')
      .send('{"title": broken');
    expect(badJson.status).toBe(400);
    expect(badJson.body.error.code).toBe('VALIDATION_ERROR');

    const badQuery = await request(ctx.app)
      .get('/api/decks?page=abc')
      .set('Authorization', `Bearer ${userA.accessToken}`);
    expect(badQuery.status).toBe(400);

    await request(ctx.app)
      .post('/api/decks')
      .set('Authorization', `Bearer ${userA.accessToken}`)
      .send({ title: 'English Deck', category: 'Ingliz tili' });

    const missCategory = await request(ctx.app)
      .get('/api/decks?category=Rus%20tili')
      .set('Authorization', `Bearer ${userA.accessToken}`);
    expect(missCategory.status).toBe(200);
    expect(missCategory.body.data).toHaveLength(0);

    const missSearch = await request(ctx.app)
      .get('/api/decks?q=zzzz')
      .set('Authorization', `Bearer ${userA.accessToken}`);
    expect(missSearch.status).toBe(200);
    expect(missSearch.body.data).toHaveLength(0);
  });

  it('supports PATCH /api/decks/:id/archive, dailyGoal/reminderTime, and archived query filter', async () => {
    const userA = await registerTestUser(ctx.app);
    const created = await request(ctx.app)
      .post('/api/decks')
      .set('Authorization', `Bearer ${userA.accessToken}`)
      .send({
        title: 'Arxivlanadigan',
        dailyGoal: 25,
        reminderTime: '18:00',
      })
      .expect(201);

    const deckId = created.body.data.id as number;
    expect(created.body.data.dailyGoal).toBe(25);
    expect(created.body.data.reminderTime).toBe('18:00');
    expect(created.body.data.isArchived).toBe(false);

    const archivedRes = await request(ctx.app)
      .patch(`/api/decks/${deckId}/archive`)
      .set('Authorization', `Bearer ${userA.accessToken}`)
      .send({ isArchived: true })
      .expect(200);
    expect(archivedRes.body.data.isArchived).toBe(true);

    const activeList = await request(ctx.app)
      .get('/api/decks?archived=false')
      .set('Authorization', `Bearer ${userA.accessToken}`)
      .expect(200);
    expect(activeList.body.data).toHaveLength(0);

    const archivedList = await request(ctx.app)
      .get('/api/decks?archived=true')
      .set('Authorization', `Bearer ${userA.accessToken}`)
      .expect(200);
    expect(archivedList.body.data).toHaveLength(1);
    expect(archivedList.body.data[0].id).toBe(deckId);
  });
});
