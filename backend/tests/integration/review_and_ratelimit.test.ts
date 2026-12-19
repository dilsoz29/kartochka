import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import request from 'supertest';
import { createTestContext, registerTestUser, type TestContext } from '../helpers/testDb';

describe('Review transaction rollback and Rate limiting integration tests', () => {
  let ctx: TestContext;

  beforeEach(async () => {
    ctx = await createTestContext();
  });

  afterEach(async () => {
    jest.restoreAllMocks();
    await ctx.cleanup();
  });

  it('POST /api/words/:id/review enforces 401, 400, 404 and records Word + Review on 200', async () => {
    expect((await request(ctx.app).post('/api/words/1/review').send({ result: 'known' })).status).toBe(401);

    const userA = await registerTestUser(ctx.app);
    const userB = await registerTestUser(ctx.app);

    const deckRes = await request(ctx.app)
      .post('/api/decks')
      .set('Authorization', `Bearer ${userA.accessToken}`)
      .send({ title: 'Review Deck' });
    const deckId = deckRes.body.data.id as number;

    const wordRes = await request(ctx.app)
      .post(`/api/decks/${deckId}/words`)
      .set('Authorization', `Bearer ${userA.accessToken}`)
      .send({ term: 'coherent', translation: 'izchil' });
    const wordId = wordRes.body.data.id as number;

    // 400 invalid result
    const badRes = await request(ctx.app)
      .post(`/api/words/${wordId}/review`)
      .set('Authorization', `Bearer ${userA.accessToken}`)
      .send({ result: 'maybe' });
    expect(badRes.status).toBe(400);

    // 404 another user's word
    const otherUserRes = await request(ctx.app)
      .post(`/api/words/${wordId}/review`)
      .set('Authorization', `Bearer ${userB.accessToken}`)
      .send({ result: 'known' });
    expect(otherUserRes.status).toBe(404);

    // 200 valid review updates word AND writes Review record
    const okRes = await request(ctx.app)
      .post(`/api/words/${wordId}/review`)
      .set('Authorization', `Bearer ${userA.accessToken}`)
      .send({ result: 'known' });
    expect(okRes.status).toBe(200);
    expect(okRes.body.data.level).toBe(1);
    expect(okRes.body.data.correctCount).toBe(1);

    const reviews = await ctx.prisma.review.findMany({ where: { wordId } });
    expect(reviews).toHaveLength(1);
    expect(reviews[0].previousLevel).toBe(0);
    expect(reviews[0].newLevel).toBe(1);
  });

  it('rolls back Word update completely when review transaction fails mid-flight', async () => {
    const userA = await registerTestUser(ctx.app);

    const deckRes = await request(ctx.app)
      .post('/api/decks')
      .set('Authorization', `Bearer ${userA.accessToken}`)
      .send({ title: 'Tx Rollback Deck' });
    const deckId = deckRes.body.data.id as number;

    const wordRes = await request(ctx.app)
      .post(`/api/decks/${deckId}/words`)
      .set('Authorization', `Bearer ${userA.accessToken}`)
      .send({ term: 'atomic', translation: 'yaxlit' });
    const wordId = wordRes.body.data.id as number;

    // Force a DB error inside the transaction after word.update by mocking $transaction
    const originalTx = ctx.prisma.$transaction.bind(ctx.prisma);
    jest.spyOn(ctx.prisma, '$transaction').mockImplementation((async (fn: unknown) => {
      if (typeof fn === 'function') {
        return originalTx(async (tx) => {
          const wrappedTx = new Proxy(tx, {
            get(target, prop, receiver) {
              if (prop === 'review') {
                return {
                  create: async () => {
                    throw new Error('Simulated DB failure during review log');
                  },
                };
              }
              return Reflect.get(target, prop, receiver);
            },
          });
          return (fn as (txClient: typeof tx) => Promise<unknown>)(wrappedTx);
        });
      }
      throw new Error('Unexpected transaction call');
    }) as typeof ctx.prisma.$transaction);

    const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

    const failRes = await request(ctx.app)
      .post(`/api/words/${wordId}/review`)
      .set('Authorization', `Bearer ${userA.accessToken}`)
      .send({ result: 'known' });

    expect(failRes.status).toBe(500);
    expect(failRes.body.error.code).toBe('INTERNAL');
    consoleSpy.mockRestore();

    // Word MUST remain completely unchanged (level=0, correctCount=0)
    const wordAfter = await ctx.prisma.word.findUnique({ where: { id: wordId } });
    expect(wordAfter?.level).toBe(0);
    expect(wordAfter?.correctCount).toBe(0);
    expect(await ctx.prisma.review.count({ where: { wordId } })).toBe(0);
  });

  it('returns 429 RATE_LIMITED with Retry-After header when rate limit threshold is exceeded', async () => {
    await ctx.cleanup();
    ctx = await createTestContext({ rateLimit: { windowMs: 60_000, maxRequests: 3 } });

    const r1 = await request(ctx.app).get('/api/decks');
    const r2 = await request(ctx.app).get('/api/decks');
    const r3 = await request(ctx.app).get('/api/decks');
    const r4 = await request(ctx.app).get('/api/decks');

    // First 3 pass rate limiter (hit requireAuth -> 401), 4th hits rate limiter -> 429
    expect(r1.status).toBe(401);
    expect(r2.status).toBe(401);
    expect(r3.status).toBe(401);
    expect(r4.status).toBe(429);
    expect(r4.body.error.code).toBe('RATE_LIMITED');
    expect(r4.headers['retry-after']).toBeDefined();
  });
});
