# DRAW.ME — Deployment Guide

## Why two services?

DRAW.ME has two parts with very different hosting requirements:

| Part | What it is | Can use Netlify/Vercel? |
|------|-----------|------------------------|
| **Client** | React app — static files | ✅ Yes — free |
| **Server** | Node.js + Socket.io — persistent process | ❌ No |

**Netlify and Vercel are serverless** — they run short-lived functions per request with no shared memory. Socket.io requires a *persistent* server that holds open WebSocket connections and keeps room state in memory. It cannot run on Netlify or Vercel.

The server must go on a platform that runs real Node.js processes.

## Free hosting options for the server

| Platform | Free? | Cold start? | Notes |
|----------|-------|-------------|-------|
| **Render** | ✅ Yes, genuinely free | Yes (~30s after 15min idle) | Recommended |
| Railway | ❌ No — $5 trial only | No | Avoid unless paying |
| Fly.io | ✅ Yes (limited) | No | Requires credit card |

**Use Render.** It's free, no credit card needed, connects via GitHub.

The cold start means the first person to open the app after 15 minutes of inactivity waits ~30 seconds for the server to wake. After that it's instant. For a 2-player game you're sharing a link with a friend, this is fine.

---

## Stack

- **Client → Netlify** (free, static)
- **Server → Render** (free, Node.js persistent)

Deploy the **server first** — you need its URL before configuring the client.

---

## Part 1 — Server on Render

### 1. Create account
Go to [render.com](https://render.com) → **Sign in with GitHub**. No credit card needed.

### 2. New Web Service
Click **New** → **Web Service** → connect your GitHub account → select your `draw.me` repo.

### 3. Configure the service

| Setting | Value |
|---------|-------|
| **Name** | `drawme-server` (or anything) |
| **Root Directory** | `server` |
| **Runtime** | `Node` |
| **Build Command** | `npm install` |
| **Start Command** | `node index.js` |
| **Instance Type** | Free |

### 4. Add environment variable
Scroll to **Environment Variables** → add:

| Key | Value |
|-----|-------|
| `CLIENT_URL` | *(leave blank for now — fill in after client deploy)* |

> Render sets `PORT` automatically. Do not add it manually.

### 5. Deploy
Click **Create Web Service**. First deploy takes ~3 minutes.

### 6. Get your server URL
Render gives you a URL like `https://drawme-server.onrender.com`.

**Copy this — you need it in Part 2.**

---

## Part 2 — Client on Netlify

### 1. Create account
Go to [netlify.com](https://netlify.com) → **Sign up with GitHub**.

### 2. New site
**Add new site** → **Import an existing project** → GitHub → select your `draw.me` repo.

### 3. Build settings

| Setting | Value |
|---------|-------|
| **Base directory** | `client` |
| **Build command** | `npm run build` |
| **Publish directory** | `client/dist` |

### 4. Environment variables
Click **Show advanced** → **Add variable**:

| Key | Value |
|-----|-------|
| `VITE_SOCKET_URL` | your Render URL from Part 1 |
| `VITE_MODEL_URL` | `https://cdn.jsdelivr.net/gh/ml5js/ml5-data-and-models@master/models/doodlenet/model.json` |

> `VITE_MODEL_URL` points the AI model to a CDN — no need to bundle the 2MB model file into your deploy.

### 5. Deploy
Click **Deploy site**. Takes ~2 minutes.

### 6. Get your Netlify URL
Example: `https://drawme-abc123.netlify.app`

Rename it: **Site configuration** → **Change site name**.

**Copy this — you need it for Part 3.**

---

## Part 3 — Wire them together

Back on Render, set the CORS variable:

- Dashboard → your `drawme-server` service → **Environment** tab
- Set `CLIENT_URL` to your Netlify URL (e.g. `https://drawme-abc123.netlify.app`)
- Click **Save Changes** — Render redeploys automatically

---

## Part 4 — Verify it works

Open your Netlify URL in **two browser tabs** (one normal, one incognito).

> **First visit tip:** if the server is cold (hasn't been used in 15+ min), the socket connection may take ~30 seconds on the first load. Just wait — it wakes up once and stays up while you play.

- [ ] AI model spinner disappears on both tabs
- [ ] Tab 1: enter name → **Create Room** → note the Room ID
- [ ] Tab 2: enter different name → **Join Room** → paste ID → **Go**
- [ ] Both tabs show Lobby with two player slots filled
- [ ] Either player clicks **Start Game**
- [ ] Draw something → AI predictions appear in the sidebar
- [ ] Timer counts down from 60

**If socket fails to connect:**
1. `VITE_SOCKET_URL` on Netlify — correct Render URL, no trailing slash
2. `CLIENT_URL` on Render — correct Netlify URL, no trailing slash
3. Check Render logs: service dashboard → **Logs** tab

---

## Environment variable summary

| Service | Variable | Value |
|---------|----------|-------|
| Netlify | `VITE_SOCKET_URL` | `https://drawme-server.onrender.com` |
| Netlify | `VITE_MODEL_URL` | `https://cdn.jsdelivr.net/gh/ml5js/ml5-data-and-models@master/models/doodlenet/model.json` |
| Render | `CLIENT_URL` | `https://your-app.netlify.app` |
