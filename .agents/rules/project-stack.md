# Project Stack & Workflow Rules — Kartochka (So'zlar)

## Texnologiyalar (Stack)
- **Backend (`backend/`)**: Node.js 22+, Express 4, TypeScript, Prisma ORM, SQLite, Zod, JWT (`access` + rotating `refresh` token), Jest + Supertest, esbuild (`dist/server.mjs`).
- **Web (`web/`)**: React 19, TypeScript, Vite 7, Tailwind CSS 4, React Router 7, TanStack Query 5, React Hook Form, Zod, Recharts, Axios.
- **Mobile (`mobile/`)**: React Native 0.81, Expo SDK 54, TypeScript, React Navigation 7, TanStack Query 5, `expo-secure-store`, Axios.
- **CI/CD & Hosting**: GitHub Actions (`.github/workflows/ci.yml`, `.github/workflows/deploy-render.yml`) + Render Blueprint (`render.yaml`).

## Foydalaniladigan Skill va Pluginlar
- **Expo / Mobile**: `expo` plugini (`expo-overview`, `eas-app-stores`, `expo-native-ui`, `expo-data-fetching`)
- **Android**: `android-cli`

## Asosiy buyruqlar
- Barcha paketlarni o'rnatish: `npm run install:all`
- Backend dev: `npm run dev:backend` (`http://localhost:4000/api`)
- Web dev: `npm run dev:web` (`http://localhost:5173`)
- Mobile dev: `npm run dev:mobile`
- Typecheck (barchasi): `npm run typecheck`
- Backend testlar: `npm test`
- Production buildlar: `npm run build:backend`, `npm run build:web`

## Sirlar va muhit o'zgaruvchilari (Secrets)
- **Backend**: `backend/.env` (namuna: `backend/.env.example`) — `DATABASE_URL`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `CORS_ORIGINS`, `SEED_DEMO_PASSWORD`. Productionda Render Environment Variables orqali beriladi (`render.yaml`).
- **Web**: `web/.env` (namuna: `web/.env.example`) — `VITE_API_URL` yoki `VITE_API_HOST`.
- **Mobile**: `mobile/.env` (namuna: `mobile/.env.example`) — `EXPO_PUBLIC_API_URL` (shuningdek ilova ichidan runtime o'zgartirish mumkin).
- **CI/CD**: GitHub Repository Secrets — `RENDER_API_DEPLOY_HOOK_URL`, `RENDER_WEB_DEPLOY_HOOK_URL`.
- Hech qachon `.env`, token, parol yoki DB fayllarini git'ga commit qilmang.
