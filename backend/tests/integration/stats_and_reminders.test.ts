import { afterEach, beforeEach, describe, expect, it } from '@jest/globals';
import request from 'supertest';
import { createTestContext, registerTestUser, type TestContext } from '../helpers/testDb';

describe('Stats and Reminders integration tests', () => {
  let ctx: TestContext;

  beforeEach(async () => {
    ctx = await createTestContext();
  });

  afterEach(async () => {
    await ctx.cleanup();
  });

  it('requires authentication on /api/stats and /api/reminders', async () => {
    expect((await request(ctx.app).get('/api/stats')).status).toBe(401);
    expect((await request(ctx.app).get('/api/reminders')).status).toBe(401);
    expect((await request(ctx.app).patch('/api/reminders/1/read')).status).toBe(401);
  });

  it('computes dashboard stats (/api/stats) across reviews, weekly buckets, levels, and decks', async () => {
    const user = await registerTestUser(ctx.app);

    const emptyStats = await request(ctx.app)
      .get('/api/stats')
      .set('Authorization', `Bearer ${user.accessToken}`)
      .expect(200);
    expect(emptyStats.body.data.totalWords).toBe(0);
    expect(emptyStats.body.data.weekly).toHaveLength(7);
    expect(emptyStats.body.data.levelDistribution).toHaveLength(6);

    const deckRes = await request(ctx.app)
      .post('/api/decks')
      .set('Authorization', `Bearer ${user.accessToken}`)
      .send({ title: 'Stats Deck', dailyGoal: 20 })
      .expect(201);
    const deckId = deckRes.body.data.id as number;

    const word1 = await request(ctx.app)
      .post(`/api/decks/${deckId}/words`)
      .set('Authorization', `Bearer ${user.accessToken}`)
      .send({ term: 'alpha', translation: 'alfa' })
      .expect(201);

    await request(ctx.app)
      .post(`/api/words/${word1.body.data.id}/review`)
      .set('Authorization', `Bearer ${user.accessToken}`)
      .send({ result: 'known' })
      .expect(200);

    const statsRes = await request(ctx.app)
      .get('/api/stats')
      .set('Authorization', `Bearer ${user.accessToken}`)
      .expect(200);

    expect(statsRes.body.data.todayReviewed).toBe(1);
    expect(statsRes.body.data.todayGoal).toBe(20);
    expect(statsRes.body.data.streak).toBe(1);
    expect(statsRes.body.data.totalWords).toBe(1);
    expect(statsRes.body.data.averageAccuracy).toBe(100);
    expect(statsRes.body.data.decks).toHaveLength(1);
  });

  it('auto-generates today reminder when due words exist and marks reminder as read', async () => {
    const userA = await registerTestUser(ctx.app);
    const userB = await registerTestUser(ctx.app);

    const deckRes = await request(ctx.app)
      .post('/api/decks')
      .set('Authorization', `Bearer ${userA.accessToken}`)
      .send({ title: 'Reminder Deck' })
      .expect(201);

    await request(ctx.app)
      .post(`/api/decks/${deckRes.body.data.id}/words`)
      .set('Authorization', `Bearer ${userA.accessToken}`)
      .send({ term: 'focus', translation: 'diqqat' })
      .expect(201);

    const listRes = await request(ctx.app)
      .get('/api/reminders')
      .set('Authorization', `Bearer ${userA.accessToken}`)
      .expect(200);

    expect(listRes.body.data.length).toBe(1);
    expect(listRes.body.meta.unreadCount).toBe(1);
    const reminderId = listRes.body.data[0].id as number;

    // Another user cannot mark userA's reminder as read
    await request(ctx.app)
      .patch(`/api/reminders/${reminderId}/read`)
      .set('Authorization', `Bearer ${userB.accessToken}`)
      .expect(404);

    // Owner marks reminder as read
    const readRes = await request(ctx.app)
      .patch(`/api/reminders/${reminderId}/read`)
      .set('Authorization', `Bearer ${userA.accessToken}`)
      .expect(200);
    expect(readRes.body.data.isRead).toBe(true);

    const listAfter = await request(ctx.app)
      .get('/api/reminders')
      .set('Authorization', `Bearer ${userA.accessToken}`)
      .expect(200);
    expect(listAfter.body.meta.unreadCount).toBe(0);
  });
});
