# DRAW.ME — Deployment Guide

## Why two services?

DRAW.ME has two parts with very different hosting requirements:

| Part | What it is | Can use Netlify/Vercel? |
|------|-----------|------------------------|
| **Client** | React app — static files | ✅ Yes |
| **Server** | Node.js + Socket.io — persistent process | ❌ No |

**Netlify and Vercel are serverless** — they run short-lived functions per request, with no shared memory between calls. Socket.io requires a *persistent* server process that holds open WebSocket connections and keeps room state in memory. It physically cannot run on Netlify or Vercel.

The server must go on a platform that runs real Node.js processes: **Railway** or **Render**. Both have free tiers and connect via GitHub — one new account, same as Netlify.

---

## Stack decision

- **Client → Netlify** (static deploy, free)
- **Server → Railway** (Node.js persistent server, free tier)

> **Render** is a valid alternative to Railway — steps are nearly identical. See the Render section at the bottom if you prefer it.

Deploy the **server first** — you need its URL before configuring the client.

---

## Part 1 — Server on Railway

### 1. Create account
Go to [railway.app](https://railway.app) → **Login with GitHub**.

### 2. New project
Click **New Project** → **Deploy from GitHub repo** → select your `draw.me` repo.

### 3. Set root directory
The server lives in `/server`, not the repo root.
- Service → **Settings** → **Source** → set **Root Directory** to `server`

### 4. Set start command
- Service → **Settings** → **Deploy** → set **Start Command** to `node index.js`

### 5. Add environment variable
Service → **Variables** → add:

| Key | Value |
|-----|-------|
| `CLIENT_URL` | *(leave blank for now — fill in after client deploy)* |

> Railway sets `PORT` automatically. Do not add it manually.

### 6. Deploy
Click **Deploy**. Wait for the green checkmark.

### 7. Get your server URL
**Settings** → **Networking** → **Generate Domain** → copy the URL.

Example: `https://drawme-server-production.up.railway.app`

**Save this — you need it in Part 2.**

---

## Part 2 — Client on Netlify

### 1. Create account
Go to [netlify.com](https://netlify.com) → **Sign up with GitHub**.

### 2. New site
**Add new site** → **Import an existing project** → GitHub → select your `draw.me` repo.

### 3. Build settings

| Setting | Value |
|---------|-------|
| Base directory | `client` |
| Build command | `npm run build` |
| Publish directory | `client/dist` |

### 4. Environment variables
Click **Show advanced** → **Add variable**:

| Key | Value |
|-----|-------|
| `VITE_SOCKET_URL` | your Railway URL from Part 1 |
| `VITE_MODEL_URL` | `https://cdn.jsdelivr.net/gh/ml5js/ml5-data-and-models@master/models/doodlenet/model.json` |

> Setting `VITE_MODEL_URL` to the CDN means the AI model loads at runtime — no need to bundle the 2MB model file into your deploy. Recommended.

### 5. Deploy
Click **Deploy site**. Takes ~2 minutes.

### 6. Get your Netlify URL
Example: `https://drawme-abc123.netlify.app`

Rename it under **Site configuration** → **Change site name** if you want.

**Save this — you need it for Part 3.**

---

## Part 3 — Wire them together

Back on Railway, set the CORS variable so the server accepts requests from your client:

- Service → **Variables** → set `CLIENT_URL` to your Netlify URL

Railway redeploys automatically.

---

## Part 4 — Verify it works

Open your Netlify URL in **two browser tabs** (one normal, one incognito):

- [ ] AI model spinner disappears on both tabs
- [ ] Tab 1: enter name → **Create Room** → note the Room ID
- [ ] Tab 2: enter different name → **Join Room** → paste ID → **Go**
- [ ] Both tabs show Lobby with two player slots filled
- [ ] Either player clicks **Start Game**
- [ ] Draw something → AI predictions appear in the sidebar
- [ ] Timer counts down from 60

**If socket fails to connect:**
1. `VITE_SOCKET_URL` on Netlify — correct Railway URL, no trailing slash
2. `CLIENT_URL` on Railway — correct Netlify URL, no trailing slash
3. Railway service is running — check **Deployments** → **Logs**

---

## Environment variable summary

| Service | Variable | Value |
|---------|----------|-------|
| Netlify | `VITE_SOCKET_URL` | `https://your-server.up.railway.app` |
| Netlify | `VITE_MODEL_URL` | CDN URL above (recommended) |
| Railway | `CLIENT_URL` | `https://your-app.netlify.app` |

---

## Alternative: Server on Render instead of Railway

If you prefer Render, the steps are nearly identical:

### 1. Create account
Go to [render.com](https://render.com) → **Sign in with GitHub**.

### 2. New Web Service
**New** → **Web Service** → connect your `draw.me` repo.

### 3. Configure

| Setting | Value |
|---------|-------|
| Root Directory | `server` |
| Runtime | `Node` |
| Build Command | `npm install` |
| Start Command | `node index.js` |

### 4. Environment variables
Add `CLIENT_URL` (same as Railway step 5 above).

### 5. Deploy
Click **Create Web Service**.

### 6. Get your URL
Render gives you a URL like `https://drawme-server.onrender.com`.

> **Note:** Render's free tier spins down after 15 minutes of inactivity — the first connection after idle takes ~30 seconds to wake up. Railway's free tier does not have this limitation.

Everything else (Netlify setup, wiring, verification) is identical — just use your Render URL wherever Railway URL is mentioned.
