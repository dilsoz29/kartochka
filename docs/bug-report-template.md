# Bug-Hisobot Shabloni (Bug Report Template)

Backend API yoki ilova komponentlarida nuqson aniqlanganda quyidagi shablon asosida hisobot rasmiylashtiriladi.

---

## Asosiy ma'lumotlar

- **Bug ID:** `BUG-YYYY-NNN` (masalan: `BUG-2026-001`)
- **Sarlavha:** *(Qisqa va aniq ta'rif — masalan: "Refresh token qayta ishlatilganda eski sessiya oilasi bekor qilinmayapti")*
- **Aniqlangan sana:** `YYYY-MM-DD`
- **Muallif (QA):** *(Ism / Familiya)*
- **Muhit (Environment):** `Local Jest (in-memory SQLite)` / `Staging` / `Production`
- **Komponent / Modul:** *(Masalan: `backend/src/services/word.service.ts`)*
- **Bog'liq Endpoint:** *(Masalan: `POST /api/decks/:deckId/words/bulk`)*

---

## Jiddiylik va Ustuvorlik

- **Jiddiylik (Severity):** `Blocker` | `Critical` | `Major` | `Minor` | `Trivial`
- **Ustuvorlik (Priority):** `P0 (Darhol)` | `P1 (Yuqori)` | `P2 (O'rta)` | `P3 (Past)`
- **Holat (Status):** `New` | `In Progress` | `Fixed` | `Verified` | `Closed`

---

## Oldingi shartlar (Preconditions)

1. *(Masalan: Foydalanuvchi tizimga kirgan va `accessToken` olgan)*
2. *(Masalan: Deck ID=1 ichida `"alpha"` so'zi mavjud)*

---

## Qayta hosil qilish qadamlari (Steps to Reproduce)

1. `POST /api/decks/1/words/bulk` endpointiga quyidagi JSON tanasi bilan so'rov yuboring:
   ```json
   {
     "words": [
       { "term": "beta", "translation": "beta" },
       { "term": "ALPHA", "translation": "alfa" }
     ]
   }
   ```
2. HTTP javob status kodini va ma'lumotlar bazasidagi `Word` jadvalini tekshiring.

---

## Kutilgan natija (Expected Result)

- HTTP `409 Conflict` (`CONFLICT`) javobi qaytishi va tranzaksiya bekor qilinib `"beta"` so'zi ham bazaga yozilmasligi kerak.

## Haqiqiy natija (Actual Result)

- *(Tizim aslida nima qilgani aniq yoziladi — HTTP status, javob JSONi, DB holati)*

---

## Dalillar va Loglar (Logs / Evidence)

```text
[Server / Jest xato chiqishi yoki HTTP javob matni]
```

## Tuzatish bo'yicha eslatma (Root Cause & Fix Notes)

- **Sabab:** *(Nima uchun xato yuz bergani)*
- **Tuzatish PR / Fayl:** *(Masalan: `backend/src/services/word.service.ts`)*
- **Regressiya testi:** *(Masalan: `TC-27`)*
