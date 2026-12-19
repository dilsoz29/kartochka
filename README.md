# Kartochka — To'liqstack Flashcards loyihasi

`Kartochka` — Express REST API, SQLite baza, React web ilova va React Native (Expo) mobil ilovani birlashtirgan **to'liqstack flashcards** loyihasi. Kodni o'qib, shunga o'xshash loyihani noldan qurish uchun quyidagi tuzilma, oqimlar va buyruqlar yetarli.

## 1. Arxitektura qisqacha

```text
Mobil ilova / Web ilova
          |
          | HTTP JSON: GET, POST, PUT, PATCH, DELETE
          v
Express API /api
          |
Routes -> Controllers -> Services -> Prisma
                                      |
                                      v
                                  SQLite
```

Har bir qatlamning vazifasi:

- **Route** — API yo'liga middleware va validatorni bog'laydi.
- **Controller** — request/response bilan ishlaydi.
- **Service** — biznes logikani bajaradi.
- **Prisma** — SQLite jadvaliga xavfsiz so'rov yuboradi.
- **Web/Mobile** — ekranlar uchun API funksiyalarini chaqiradi.

Bu qatlamlarni ajratish xatosiz joyni tez topishga, test yozishga va kodni qayta ishlatishga yordam beradi.

## 2. Loyiha tuzilmasi

```text
kartochka/
├── backend/
│   ├── prisma/              # Prisma schema, migration/seed, SQLite baza
│   ├── src/
│   │   ├── routes/          # API endpoint registratsiyasi
│   │   ├── controllers/     # HTTP response va request oqimi
│   │   ├── services/        # CRUD va biznes logikasi
│   │   ├── middleware/      # auth, validation, xato, rate limit
│   │   └── utils/           # token, sana, Leitner, streak
│   └── tests/               # Unit va integration testlar
├── web/
│   └── src/
│       ├── api/             # Axios va endpoint funksiyalar
│       ├── hooks/           # Auth va boshqa React hooklar
│       ├── pages/           # Sahifalar
│       └── components/      # UI komponentlar
├── mobile/
│   └── src/
│       ├── api/             # Axios va endpoint funksiyalar
│       ├── context/         # Mobile auth context
│       ├── navigation/      # Ekran navigatsiyasi
│       └── screens/         # Mobile ekranlar
└── docs/
    ├── api-contract.md      # API kontrakti
    ├── schema.dbml          # Database diagramma kodi
    └── flashcards.postman_collection.json
```

## 3. Tayyor bazani tushunish

SQLite bazasida 6 ta asosiy jadval bor:

| Jadval | Vazifasi |
|---|---|
| `User` | Foydalanuvchi, parol hash, eslatma sozlamalari |
| `Deck` | So'zlar to'plami |
| `Word` | So'z, tarjima, misol, Leitner darajasi |
| `Review` | Har bir takrorlash natijasi |
| `Reminder` | Foydalanuvchi eslatmalari |
| `RefreshToken` | Auth sessiyasini yangilash tokenlari |

Asosiy bog'lanishlar:

- `User` 1 -> ko'p `Deck`
- `Deck` 1 -> ko'p `Word`
- `Word` 1 -> ko'p `Review`
- `User` 1 -> ko'p `Review`
- `User` 1 -> ko'p `Reminder`
- `User` 1 -> ko'p `RefreshToken`

DB diagrammasi: [docs/schema.dbml](docs/schema.dbml)

Prisma schema: [backend/prisma/schema.prisma](backend/prisma/schema.prisma)

## 4. Backendning asosiy ishlashi

### Request oqimi

Masalan, to'plam yaratish:

```text
POST /api/decks
  -> deck.routes.ts
  -> validateBody(createDeckSchema)
  -> requireAuth
  -> deck.controller.ts
  -> deck.service.ts
  -> prisma.deck.create()
  -> JSON javob
```

Bu kodning 4 bosqichi:

1. `routes` qaysi URL funksiyani chaqirishini belgilaydi.
2. `middleware` tokenni tekshiradi yoki request bodyni Zod schema orqali tekshiradi.
3. `controller` valid requestni servicega uzatadi.
4. `service` bazaga yozadi va natija qaytaradi.

### Hujjat xatolarini bitta formatda qaytaradi

Backend 400, 401, 404, 409 va 500 kabi xatolarni bitta JSON tuzilmasida beradi:

```json
{
  "error": {
    "code": "NOT_FOUND",
    "message": "Ma'lumot topilmadi"
  }
}
```

Bu formatning foydasi: web va mobil ilovalar xato xabarini bir xil usulda o'qiy oladi.

## 5. Auth oqimi

Loyihada access token va refresh token ishlatiladi.

- Access token — qisqa muddatli; har bir himoyalangan API so'roviga `Authorization: Bearer <token>` shaklida beriladi.
- Refresh token — sessiyani yangilaydi.
- Web refresh token cookie orqali saqlanishi mumkin.
- Mobile refresh token SecureStore ichida saqlanadi.

Oddiy oqim:

```text
Login
  -> backend access + refresh token qaytaradi
  -> web/mobil tokenni saqlaydi
  -> keyingi API so'rovlariga access token qo'shiladi

Access token muddatidan oshsa
  -> 401 qaytadi
  -> interceptor refresh endpointini chaqiradi
  -> yangi token o'rnatiladi
  -> xuddi shu so'rov qayta yuboriladi
```

Boshqa loyihada ham shu tuzilmani ishlatish mumkin:

1. Register/Login endpointlari.
2. Protected route uchun `requireAuth` middleware.
3. Axios/HTTP interceptor.
4. Xatolik bo'lganda refresh.
5. Refresh ishlamasa, foydalanuvchini chiqish holatiga qaytarish.

## 6. Asosiy API endpointlari

Base URL: `http://localhost:4000/api`

### Auth

| Method | Endpoint | Vazifasi |
|---|---|---|
| POST | `/auth/register` | Yangi foydalanuvchi |
| POST | `/auth/login` | Tizimga kirish |
| POST | `/auth/refresh` | Access tokenni yangilash |
| POST | `/auth/logout` | Chiqish |
| GET | `/auth/me` | Joriy foydalanuvchi |
| PATCH | `/auth/profile` | Profilni tahrirlash |

### Deck va Word

| Method | Endpoint | Vazifasi |
|---|---|---|
| GET | `/decks` | To'plamlar ro'yxati |
| GET | `/decks/:id` | Bitta to'plam |
| POST | `/decks` | To'plam yaratish |
| PUT | `/decks/:id` | To'plamni tahrirlash |
| PATCH | `/decks/:id/archive` | Arxivlash |
| DELETE | `/decks/:id` | O'chirish |
| GET | `/decks/:deckId/words` | Qidirish va sahifalash bilan so'zlar |
| POST | `/decks/:deckId/words` | Bitta so'z qo'shish |
| POST | `/decks/:deckId/words/bulk` | Ko'p so'z qo'shish |
| PUT | `/words/:id` | So'zni tahrirlash |
| DELETE | `/words/:id` | So'zni o'chirish |
| POST | `/words/:id/review` | Bildim/Bilmadim natijasini saqlash |

### Boshqa

| Method | Endpoint | Vazifasi |
|---|---|---|
| GET | `/stats` | Umumiy statistika |
| GET | `/reminders` | Eslatmalar |
| PATCH | `/reminders/:id/read` | Eslatmani o'qilgan qilish |
| GET | `/health` | Backend ishlayotganini tekshirish |

## 7. Webni backendga ulash

Webda barcha HTTP so'rovlar [web/src/api/axios.ts](web/src/api/axios.ts) ichidagi `apiClient`dan o'tadi.

```ts
export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  withCredentials: true,
});
```

Keyingi qatlamda endpointlar alohida faylda yoziladi:

```ts
apiClient.get('/decks');
apiClient.post('/decks', input);
apiClient.put(`/decks/${id}`, input);
```

React sahifalarida TanStack Query ishlatiladi:

- `useQuery` — serverdan ma'lumot olish.
- `useMutation` — yaratish, tahrirlash yoki o'chirish.
- `invalidateQueries` — ma'lumot o'zgargach ro'yxatni qayta yuklash.

Xuddi shu yondashuvni boshqa React loyihada shunday qo'llash mumkin:

```text
Sahifa -> useQuery/useMutation -> api/endpoint.ts -> apiClient -> Express API
```

## 8. Mobilni backendga ulash

Mobile [mobile/src/api/client.ts](mobile/src/api/client.ts) ichidagi `apiClient` orqali backendga ulanadi.

Android emulator avtomatik backendga quyidagi manzil bilan ulanadi:

```text
http://10.0.2.2:4000/api
```

Fizik Android telefon uchun backend turgan kompyuterning LAN IP manzili yoziladi:

```env
EXPO_PUBLIC_API_URL=http://192.168.1.10:4000/api
```

Mobile auth [mobile/src/context/AuthContext.tsx](mobile/src/context/AuthContext.tsx) ichida holatni boshqaradi. Refresh token [expo-secure-store](mobile/src/lib/tokenStorage.ts) bilan saqlanadi.

Qisqa oqim:

```text
LoginScreen
  -> AuthContext.login()
  -> loginApi()
  -> POST /auth/login
  -> tokenlar saqlanadi
  -> RootNavigator asosiy ekranga o'tadi
```

Navigatsiya, ekranlar va API qatlamini ajratish mobil loyihani webga qaraganda ham boshqariladigan qiladi.

## 9. Leitner va takrorlash oqimi

Bir so'zning holati `level` maydonida saqlanadi:

- `0` — yangi yoki qiyin
- `1..5` — o'rganilganlik darajasi oshadi

Agar foydalanuvchi **Bildim** ni bosgan bo'lsa, daraja odatda oshadi. **Bilmadim** bosilsa, daraja pasayadi yoki 0 ga qaytadi. Keyingi takror sanasi bu natijaga qarab hisoblanadi.

Har bir javob `POST /words/:id/review` endpointiga yuboriladi. Backend natijani `Review` jadvaliga yozadi va `Word.level`, `correctCount`, `wrongCount`, `nextReviewDate` maydonlarini yangilaydi.

Yangi loyihada xuddi shu klassik oqim:

```text
Yangi karta -> level 0
Bildim -> level oshadi -> keyingi kunlar uzoqlashadi
Bilmadim -> level 0 ga yaqinlashadi -> tez takrorlanadi
```

## 10. Muhit fayllari

Backend:

```env
PORT=4000
DATABASE_URL="file:./dev.db"
JWT_ACCESS_SECRET="mahalliy_access_secret"
JWT_REFRESH_SECRET="mahalliy_refresh_secret"
CORS_ORIGINS="http://localhost:5173"
```

Web:

```env
VITE_API_URL=/api
```

Mobile:

```env
EXPO_PUBLIC_API_URL=http://10.0.2.2:4000/api
```

`.env.example` fayllarini `.env` nomiga nusxalash mumkin. Ishlab turgan ilova `.env` o'zgarganda qayta ishga tushishi kerak.

## 11. Ishga tushirish

Barcha paketlarni o'rnatish:

```bash
npm run install:all
```

Backend:

```bash
npm run dev:backend
```

Web:

```bash
npm run dev:web
```

Android Expo:

```bash
npm run android:setup
npm run android
```

Tashqi portlar:

- Backend: `http://localhost:4000/api`
- Web: `http://localhost:5173`
- Expo: odatda `8081`
- SQLite: `backend/prisma/dev.db`

## 12. Tekshiruv

```bash
npm test
npm run typecheck
npm run build:backend
npm run build:web
```

Bitta endpointni qo'shishda odatda quyidagilarni tekshirish kerak:

1. Prisma model yoki schema.
2. Zod validation.
3. Auth middleware.
4. Controller.
5. Service.
6. Web/mobile API funksiyasi.
7. Ekran va loading/error holati.
8. Integration test.

## 13. Noldan o'xshash loyiha qurish tartibi

Yangi loyihada ham shu tartibdan boring:

1. Baza diagrammasini chizing: foydalanuvchi, asosiy entity, bog'lanishlar.
2. Prisma schema yaratib SQLite yoki PostgreSQLga ulang.
3. Express route va controllerlarni yaratib JSON formatni aniqlang.
4. Zod validation, auth, xato middleware va testlar qo'shing.
5. Web uchun Axios instance, auth context, endpoint fayllari va hooklarni yarating.
6. Mobile uchun ayni endpointlarni API client va auth contextga ulang.
7. Har bir CRUD amalini kichik bosqichlarda sinang.
8. Integration testlar bilan endpointlarni tekshirib production build oling.

Namuna hisob:

- Email: `talaba@flashcards.uz`
- Parol: `Talaba123!`

Qo'shimcha texnik hujjatlar: [docs/api-contract.md](docs/api-contract.md), [docs/test-cases.md](docs/test-cases.md), [docs/schema.dbml](docs/schema.dbml)
