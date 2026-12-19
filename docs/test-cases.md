# Test-Reja Jadvali (Test Cases) — "So'zlar" Flashcards Backend

Ushbu hujjat Jest + Supertest avtomatlashtirilgan test to'plamidagi barcha **unit** va **integratsion** test-keyslarni jamlaydi. Har bir integratsion test alohida in-memory SQLite (`file:memdb_<uuid>?mode=memory&cache=shared`) bazasida bajariladi.

| ID | Tavsif | Oldingi shart (Precondition) | Qadamlar | Kutilgan natija | Holat |
| :--- | :--- | :--- | :--- | :--- | :--- |
| TC-01 | Leitner interval jadvali tekshiruvi | `LEITNER_INTERVALS` eksport qilingan | Massiv qiymatlarini tekshirish | `[0, 1, 2, 4, 7, 14]` qaytariladi | Pass |
| TC-02 | Leitner `known` 0 → 5 bosqichma-bosqich o'sishi | So'z `level=0`, `today='2026-11-20'` | 5 marta ketma-ket `calculateNextReview(..., 'known')` chaqirish | Level `1..5` gacha o'sadi, `nextReviewDate` `+1, +2, +4, +7, +14` kunga siljiydi | Pass |
| TC-03 | Leitner maksimal daraja (`level=5`) da qolishi | So'z `level=5` | `calculateNextReview(..., 'known')` chaqirish | `level=5` saqlanadi, `correctCount+1`, `nextReviewDate` `+14` kun | Pass |
| TC-04 | Leitner `unknown` javobida daraja 0 ga tushishi | So'z `level=1, 3, 5` | `calculateNextReview(..., 'unknown')` chaqirish | `level=0` ga tushadi, `wrongCount+1`, `nextReviewDate=today` | Pass |
| TC-05 | Takrorlash navbati (`sortDueWords`) tartibi | Turli `level` va `wrongCount` li so'zlar | `sortDueWords(words)` chaqirish | Avval `level ASC`, keyin `wrongCount DESC` tartibda chiqadi | Pass |
| TC-06 | Deck statistikasi (`computeDeckStats`) hisobi | 3 ta so'z va bo'sh ro'yxat | `computeDeckStats` ni chaqirish | `wordCount`, `dueCount`, `masteredCount` (`level>=4`), `accuracy` (`0` bo'shda) to'g'ri chiqadi | Pass |
| TC-07 | Streak — bo'sh ro'yxat | `reviewDates = []` | `calculateStreak([], '2026-11-20')` | `0` qaytaradi | Pass |
| TC-08 | Streak — bitta kun (bugun) | `reviewDates = ['2026-11-20']` | `calculateStreak` chaqirish | `1` qaytaradi | Pass |
| TC-09 | Streak — oraliqdagi bo'shliq | `20-nov`, `18-nov`, `17-nov` (`19-nov` yo'q) | `calculateStreak` chaqirish | Uzilish tufayli faqat `1` qaytaradi | Pass |
| TC-10 | Streak — bugun yo'q, kecha bor | `19-nov`, `18-nov`, `17-nov` (`today='2026-11-20'`) | `calculateStreak` chaqirish | Kecha faol bo'lgani uchun `3` qaytaradi | Pass |
| TC-11 | Streak — oy va yil almashishi | `2026-01-30..2026-02-02` va `2025-12-30..2026-01-02` | `calculateStreak` chaqirish | Ikkala holatda ham `4` qaytaradi | Pass |
| TC-12 | Streak — kabisa yili (`29-fevral`) | `2024-02-28`, `2024-02-29`, `2024-03-01` | `calculateStreak(..., '2024-03-01')` | `3` qaytaradi (oddiy yilda `2025-02-28..03-01` → `2`) | Pass |
| TC-13 | Date util — UTC 20:00 da Toshkent sanasi | `Date('2026-11-20T20:00:00.000Z')` | `getTashkentToday(date)` chaqirish | `'2026-11-21'` (ertangi kun) qaytaradi | Pass |
| TC-14 | Auth — ro'yxatdan o'tish (`201`, `400`, `409`) | Bo'sh in-memory SQLite | `POST /api/auth/register` yaroqsiz, yangi va takroriy email bilan | `400 VALIDATION_ERROR`, `201` tokenlar bilan, `409 CONFLICT` | Pass |
| TC-15 | Auth — tizimga kirish (`200`, `400`, `401`) | Ro'yxatdan o'tgan foydalanuvchi | `POST /api/auth/login` noto'g'ri va to'g'ri parol bilan | Noto'g'ri parolda `401`, to'g'risida `200` va tokenlar | Pass |
| TC-16 | Auth — refresh token rotatsiyasi va qayta foydalanish | Foydalanuvchi login bo'lgan | `POST /api/auth/refresh` 1-marta, keyin eski token bilan 2-marta | 1-marta `200` yangi tokenlar, eski tokenni 2-marta ishlatishda `401` va oila bekor qilinadi | Pass |
| TC-17 | Auth — `logout` va `/auth/me` himoyasi | Foydalanuvchi va token mavjud | `GET /api/auth/me` tokensiz/tokenli, `POST /api/auth/logout`, so'ng `/refresh` | Tokensiz `401`, `/me` `200`, `logout` `204`, keyin `/refresh` `401` | Pass |
| TC-18 | Deck — barcha endpointlarda tokensiz `401` | Token yuborilmaydi | `GET/POST/PUT/DELETE /api/decks` so'rovlari | Barchasi `401 UNAUTHORIZED` qaytaradi | Pass |
| TC-19 | Deck — yaratish (`201`) va validatsiya (`400`) | User A tokeni bor | `POST /api/decks` bo'sh va to'g'ri ma'lumot bilan | Bo'shda `400`, to'g'risida `201` va `wordCount=0` | Pass |
| TC-20 | Deck — ro'yxat, qidiruv, ID tekshiruvi (`200`, `400`) | User A da deck bor | `GET /api/decks?q=...`, `GET /api/decks/abc`, `GET /api/decks/:id` | Yaroqsiz ID da `400`, qolganlarida `200` | Pass |
| TC-21 | Deck — tahrirlash va o'chirish (`200`, `204`, `404`) | User A da deck bor | `PUT /api/decks/:id`, `DELETE /api/decks/:id`, qayta `GET` | Yangilash `200`, o'chirish `204`, qayta so'rovda `404` | Pass |
| TC-22 | Deck — boshqa foydalanuvchi resursi (`404`) | User A deck yaratgan, User B tizimda | User B `GET/PUT/DELETE /api/decks/:id` chaqiradi | Barchasida `404 NOT_FOUND` qaytaradi | Pass |
| TC-23 | Deck — Cascade delete (`Word` va `Review`) | Deck ichida so'z va review bor | `DELETE /api/decks/:id` bajariladi | Bazada `Deck`, `Word` va `Review` yozuvlari `0` bo'ladi | Pass |
| TC-24 | Word — yaratish (`201`), validatsiya (`400`), dublikat (`409`) | User A deck yaratgan | `POST /api/decks/:id/words` bo'sh, `"Mitigate"`, so'ng `"mitigate"` | `400`, `201`, va registrdan qat'i nazar `409 CONFLICT` | Pass |
| TC-25 | Word — boshqa foydalanuvchi so'ziga kirish (`404`) | User A deck va so'z yaratgan | User B `GET/POST/PUT/DELETE` so'z endpointlarini chaqiradi | Barchasida `404 NOT_FOUND` qaytaradi | Pass |
| TC-26 | Word — tahrirlash (`200`), qidiruv va o'chirish (`204`) | User A da so'z bor | `GET ...?q=&due=true`, `PUT /api/words/:id`, `DELETE /api/words/:id` | `200` yangilangan so'z, `204` o'chiriladi | Pass |
| TC-27 | Bulk word — qisman dublikatda to'liq rollback (`409`) | Deckda `"alpha"` bor | `POST .../words/bulk` ichida `["beta", "ALPHA"]` yuboriladi | `409 CONFLICT` va `"beta"` ham bazaga saqlanmaydi | Pass |
| TC-28 | Bulk word — muvaffaqiyatli partiya qo'shish (`201`) | Deckda 1 ta so'z bor | `POST .../words/bulk` ichida `["beta", "gamma"]` yuboriladi | `201 Created`, bazada jami `3` ta so'z bo'ladi | Pass |
| TC-29 | Review — muvaffaqiyatli takrorlash (`200`) va `400`/`401`/`404` | User A va User B mavjud | Tokensiz, noto'g'ri `result`, User B va User A to'g'ri so'rovi | `401`, `400`, `404`, va `200` (`Word` + `Review` saqlanadi) | Pass |
| TC-30 | Review — tranzaksiya xatosida to'liq rollback (`500`) | So'z `level=0, correctCount=0` | `$transaction` ichida `review.create` xato otadi | `500 INTERNAL`, `Word` o'zgarmaydi va `Review` soni `0` qoladi | Pass |
| TC-31 | Rate-limit — chegaradan oshganda `429` | `maxRequests=3` qilib sozlangan app | Ketma-ket 4 ta so'rov yuboriladi | 4-so'rovda `429 RATE_LIMITED` va `Retry-After` sarlavhasi | Pass |
