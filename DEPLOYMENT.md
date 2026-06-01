# 🚀 Deployment Guide — StockFlow

This guide takes you from an empty GitHub repo to **3 public URLs**:

- Backend API (Railway)
- Frontend app (Vercel)
- Backend Docker image (Docker Hub)

It is written so that **no merging or deployment issues** occur if you follow the steps in order. Total time: ~20 minutes. Everything used here has a free tier.

---

## 0. Prerequisites (free accounts)

- [GitHub](https://github.com)
- [Railway](https://railway.app) — backend + PostgreSQL
- [Vercel](https://vercel.com) — frontend
- [Docker Hub](https://hub.docker.com) — for the Docker image link (optional but in the brief)
- Git installed locally, and Docker Desktop (only needed to push the image).

---

## 1. Push the project to GitHub

From inside the `inventory-order-system` folder:

```bash
git init
git add .
git commit -m "StockFlow: inventory & order management system"
git branch -M main
git remote add origin https://github.com/<your-username>/inventory-order-system.git
git push -u origin main
```

> The `.gitignore` already excludes `node_modules`, `.env`, build output and caches, so nothing secret or heavy gets committed. This prevents merge/conflict noise later.

---

## 2. Deploy the backend + PostgreSQL on Railway

Railway hosts both the API and the database, so they talk over a private network — the easiest, most reliable option.

1. Go to **railway.app → New Project → Deploy from GitHub repo** and select your repo.
2. Railway detects the repo. In the service settings set **Root Directory** to `backend`.
   (It will use `backend/Dockerfile` automatically — `railway.json` is already configured.)
3. Add the database: in the project click **+ New → Database → Add PostgreSQL**.
4. Connect the database to the API:
   - Open your **backend service → Variables → New Variable**.
   - Add `DATABASE_URL` and set its value to `${{Postgres.DATABASE_URL}}`
     (Railway's variable reference — it auto-fills the real connection string).
   - Add `CORS_ORIGINS` = `*` for now (you'll tighten it in step 4).
5. Railway gives the service a private port via `$PORT` — the Dockerfile already respects it. No change needed.
6. Open **Settings → Networking → Generate Domain**. You now have a public API URL like:
   `https://stockflow-backend-production.up.railway.app`
7. Verify it: open `https://<your-api>/health` → should return `{"status":"healthy"}`,
   and `https://<your-api>/docs` for the Swagger UI.

> ✅ Tables are created and seed data is inserted automatically on first boot.

### Railway env vars summary
| Variable             | Value                          |
|----------------------|--------------------------------|
| `DATABASE_URL`       | `${{Postgres.DATABASE_URL}}`   |
| `CORS_ORIGINS`       | `*` (then your Vercel URL)     |
| `LOW_STOCK_THRESHOLD`| `10` (optional)                |

---

## 3. Deploy the frontend on Vercel

1. Go to **vercel.com → Add New → Project** and import the same GitHub repo.
2. In the import screen set **Root Directory** to `frontend`.
3. Framework preset: **Vite** (auto-detected). Build command `npm run build`, output `dist` — auto-filled.
4. Add an **Environment Variable**:
   - Name: `VITE_API_URL`
   - Value: your Railway API URL from step 2 (e.g. `https://stockflow-backend-production.up.railway.app`) — **no trailing slash**.
5. Click **Deploy**. After ~1 minute you get a public URL like
   `https://inventory-order-system.vercel.app`.

> `vercel.json` already handles SPA routing so refreshing `/orders` won't 404.

---

## 4. Connect frontend → backend (CORS)

Now lock CORS to your real frontend so the browser allows the calls:

1. Back in **Railway → backend service → Variables**, change
   `CORS_ORIGINS` to your Vercel URL, e.g.
   `https://inventory-order-system.vercel.app`
   (comma-separate if you have several, no trailing slash).
2. Railway redeploys automatically. Done — open your Vercel URL and the app is live. 🎉

> If you ever see a CORS error in the browser console, it's almost always a trailing slash or http/https mismatch in `CORS_ORIGINS` / `VITE_API_URL`. Keep them exact.

---

## 5. Publish the backend Docker image (for the submission link)

The brief asks for a Docker image link. Push the backend image to Docker Hub:

```bash
cd backend

# log in (creates ~/.docker/config.json)
docker login

# build for the common amd64 cloud architecture
docker build --platform linux/amd64 -t <dockerhub-username>/stockflow-backend:latest .

# push
docker push <dockerhub-username>/stockflow-backend:latest
```

Your image link is then:
`https://hub.docker.com/r/<dockerhub-username>/stockflow-backend`

Anyone can run it with:
```bash
docker run -p 8000:8000 -e DATABASE_URL=<postgres-url> <dockerhub-username>/stockflow-backend:latest
```

---

## 6. Submission checklist

| Deliverable            | Example                                                            |
|------------------------|-------------------------------------------------------------------|
| GitHub repo            | `https://github.com/<you>/inventory-order-system`                 |
| Live frontend URL      | `https://inventory-order-system.vercel.app`                       |
| Live backend API URL   | `https://stockflow-backend-production.up.railway.app`             |
| Backend API docs       | `https://stockflow-backend-production.up.railway.app/docs`        |
| Docker image link      | `https://hub.docker.com/r/<you>/stockflow-backend`                |

---

## 🧯 Troubleshooting (common deployment issues)

**Backend build fails on Railway** — make sure **Root Directory = `backend`**. If it tries to build from repo root it won't find the Dockerfile.

**Frontend can't reach API / network error** — `VITE_API_URL` must be set in Vercel **before** the build (Vite inlines env vars at build time). If you add it after deploying, trigger a redeploy (Deployments → ⋯ → Redeploy).

**CORS error in console** — set `CORS_ORIGINS` on Railway to the exact Vercel origin (scheme + host, no path, no trailing slash).

**Database connection refused** — confirm `DATABASE_URL` references `${{Postgres.DATABASE_URL}}` and that the Postgres plugin is in the same Railway project.

**Railway free trial limits** — the free/trial plan sleeps or limits usage. If the API is slow on first request it's just waking up; refresh once.

**Alternative free hosts** — if you prefer, the backend Dockerfile also runs as-is on **Render** (New → Web Service → Docker) with a Render PostgreSQL instance, and the frontend works the same on **Netlify** (set `VITE_API_URL` and SPA redirects). Railway + Vercel is the smoothest combo and is recommended.
