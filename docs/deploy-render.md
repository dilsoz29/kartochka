# Render + GitHub Actions CI/CD orqali deploy qilish

Loyiha **Render Blueprint** (`render.yaml`) va **GitHub Actions CI/CD** (`.github/workflows/deploy-render.yml`) bilan to'liq sozlangan.

## Jonli servislar (Render)

- **Web ilova:** https://kartochka-web.onrender.com
- **Backend API:** https://kartochka-api-l0jx.onrender.com/api
- **Health check:** https://kartochka-api-l0jx.onrender.com/api/health

## Arxitektura

- **`kartochka-api`** — Express + Prisma + SQLite Web Service (`rootDir: backend`, `/api/health`)
- **`kartochka-web`** — React + Vite Static Site (`rootDir: web`, SPA rewrite `/* -> /index.html`, API hosti `kartochka-api` dan avtomatik ulanadi)

## 1-qadam: Loyihani GitHub'ga yuklash

```bash
git init -b main
git add .
git commit -m "chore: prepare project for Render CI/CD"
git remote add origin https://github.com/<USER>/<REPO>.git
git push -u origin main
```

> `.env`, `*.db`, `*.apk`, `node_modules/`, `mobile/android/` fayllari `.gitignore` orqali avtomatik chiqarib tashlangan.

## 2-qadam: Render'da Blueprint orqali servislarni yaratish

1. [dashboard.render.com](https://dashboard.render.com) ga kiring.
2. **New +** → **Blueprint** ni tanlang va GitHub repozitoriyingizni ulang.
3. Render `render.yaml` faylini avtomatik o'qiydi va 2 ta servis yaratadi:
   - `kartochka-api` (`JWT_ACCESS_SECRET` va `JWT_REFRESH_SECRET` Render tomonidan avtomatik generatsiya qilinadi)
   - `kartochka-web` (`VITE_API_HOST` avtomatik `kartochka-api` ga bog'lanadi)
4. `kartochka-web` yaratilgach uning URL manzilini (masalan, `https://kartochka-web.onrender.com`) nusxalang va `kartochka-api` → **Environment** → `CORS_ORIGINS` maydoniga qo'ying.

## 3-qadam: GitHub Actions CI/CD Deploy Hook'larni ulash

`render.yaml` ichida `autoDeploy: false` qilingan — ya'ni Render faqat GitHub Actions test va build bosqichlaridan muvaffaqiyatli o'tgandagina yangilanadi:

1. Render'da `kartochka-api` → **Settings** → **Deploy Hook** URL ni nusxalang.
2. Render'da `kartochka-web` → **Settings** → **Deploy Hook** URL ni nusxalang.
3. GitHub repoda **Settings** → **Secrets and variables** → **Actions** → **New repository secret**:
   - `RENDER_API_DEPLOY_HOOK_URL` — `kartochka-api` Deploy Hook URL
   - `RENDER_WEB_DEPLOY_HOOK_URL` — `kartochka-web` Deploy Hook URL

Shundan so'ng har safar `main` branch'ga push qilinganda:
1. Backend typecheck + 39 ta Jest test + production build bajariladi
2. Web typecheck + Vite build bajariladi
3. Mobile TypeScript tekshiruvi bajariladi
4. Barchasi yashil bo'lgach Render'ga deploy avtomatik ishga tushadi

## 4-qadam: Android APK ni Render backendga ulash

Yangi APK yig'ish shart emas — tayyor [sozlar-release.apk](../sozlar-release.apk) ichida:
- Kirish ekranida **Server manzilini sozlash** tugmasini bosing (yoki Profil ekranidan),
- `https://kartochka-api.onrender.com/api` manzilini kiriting va saqlang.

## Muhim eslatma (Ma'lumotlar bazasi)

Render **Free** rejada fayl tizimi vaqtinchalik bo'lgani uchun `DATABASE_URL=file:/tmp/kartochka.db` servis qayta ishga tushganda yangilanadi (va namuna ma'lumotlar bilan qayta to'ldiriladi). Doimiy saqlash kerak bo'lsa:
- Render **Persistent Disk** qo'shib (`mountPath: /var/data`), `DATABASE_URL=file:/var/data/kartochka.db` qilib qo'ying, yoki
- Prisma provider'ni PostgreSQL (Render Postgres / Neon) ga o'tkazing.
