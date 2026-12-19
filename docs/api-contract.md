# API Shartnomasi — "So'zlar" Flashcards (`/api`)

Barcha javoblar:
- Muvaffaqiyat: `{ "data": ... }` (ro'yxatlarda qo'shimcha `"meta": { ... }`)
- Xato: `{ "error": { "code": "VALIDATION_ERROR | UNAUTHORIZED | NOT_FOUND | CONFLICT | RATE_LIMITED | INTERNAL", "message": "...", "details": [...] } }`

## Auth va Profil (`/api/auth`)
- `POST /api/auth/register` — `{ email, name, password }` → `201` `{ data: { user, accessToken, refreshToken } }` + `HttpOnly` refresh cookie
- `POST /api/auth/login` — `{ email, password }` → `200` `{ data: { user, accessToken, refreshToken } }` + `HttpOnly` refresh cookie
- `POST /api/auth/refresh` — refresh cookie yoki `{ refreshToken }` → `200` `{ data: { user, accessToken, refreshToken } }` + yangi refresh cookie
- `POST /api/auth/logout` — refresh cookie yoki `{ refreshToken }` → `204`
- `GET /api/auth/session` — refresh cookie mavjudligini tekshirish → `200` `{ data: { hasSession: boolean } }`
- `GET /api/auth/me` (Bearer) → `200` `{ data: { user, streak } }`
- `PATCH /api/auth/profile` (Bearer) — `{ name?, reminderTime?, remindersEnabled? }` → `200` `{ data: { user } }`

## To'plamlar (`/api/decks`, Bearer)
- `GET /api/decks` (`?q=&category=&archived=true|false&page=&limit=`) → `200` `{ data: DeckWithStats[], meta: { page, limit, total } }`
- `GET /api/decks/:id` → `200` `{ data: DeckWithStats }`
- `POST /api/decks` — `{ title, description?, category?, color?, dailyGoal?, reminderTime? }` → `201` `{ data: DeckWithStats }`
- `PUT /api/decks/:id` — `{ title?, description?, category?, color?, dailyGoal?, reminderTime?, isArchived? }` → `200` `{ data: DeckWithStats }`
- `PATCH /api/decks/:id/archive` — `{ isArchived: boolean }` → `200` `{ data: DeckWithStats }`
- `DELETE /api/decks/:id` → `204`

## So'zlar va Takrorlash (`/api/decks/:deckId/words` va `/api/words`, Bearer)
- `GET /api/decks/:deckId/words` (`?q=&level=&due=true&page=&limit=`) → `200` `{ data: WordItem[], meta: { page, limit, total } }`
- `POST /api/decks/:deckId/words` — `{ term, translation, example? }` → `201` `{ data: WordItem }`
- `POST /api/decks/:deckId/words/bulk` — `{ words: [{ term, translation, example? }] }` → `201` `{ data: WordItem[], meta: { page, limit, total } }`
- `PUT /api/words/:id` — `{ term?, translation?, example?, level? }` → `200` `{ data: WordItem }`
- `DELETE /api/words/:id` → `204`
- `POST /api/words/:id/review` — `{ result: "known" | "unknown" }` → `200` `{ data: WordItem }`

## Statistika va Eslatmalar (Bearer)
- `GET /api/stats` → `200` `{ data: { todayReviewed, todayGoal, streak, totalWords, totalDue, totalMastered, averageAccuracy, weekly, levelDistribution, decks } }`
- `GET /api/reminders` → `200` `{ data: ReminderItem[], meta: { unreadCount, total } }`
- `PATCH /api/reminders/:id/read` → `200` `{ data: ReminderItem }`
