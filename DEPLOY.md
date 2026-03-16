# DRAW.ME — Deployment Guide

Two pieces to deploy:
- **Client** (React app) → Netlify
- **Server** (Node.js + Socket.io) → Railway

Deploy the server first — you need its URL before configuring the client.

---

## Part 1 — Deploy the server to Railway

### 1. Create a Railway account
Go to [railway.app](https://railway.app) and sign up with GitHub.

### 2. Create a new project
- Click **New Project** → **Deploy from GitHub repo**
- Select your `draw.me` repository
- Railway will detect it as a Node.js project

### 3. Set the root directory
Railway needs to know the server lives in `/server`, not the repo root.
- Go to your service → **Settings** → **Source**
- Set **Root Directory** to `server`

### 4. Set the start command
- Still in **Settings** → **Deploy**
- Set **Start Command** to: `node index.js`

### 5. Add environment variables
Go to your service → **Variables** → add:

| Key | Value |
|-----|-------|
| `CLIENT_URL` | *(leave blank for now — fill in after Netlify deploy)* |

Railway sets `PORT` automatically — do not add it manually.

### 6. Deploy
Click **Deploy**. Wait for the build to finish (green checkmark).

### 7. Get your server URL
Go to **Settings** → **Networking** → **Generate Domain**.
You'll get a URL like `https://drawme-server-production.up.railway.app`.

**Copy this URL — you need it in the next step.**

---

## Part 2 — Deploy the client to Netlify

### 1. Create a Netlify account
Go to [netlify.com](https://netlify.com) and sign up with GitHub.

### 2. Create a new site
- Click **Add new site** → **Import an existing project**
- Choose **GitHub** → select your `draw.me` repository

### 3. Configure build settings
Netlify will ask for build configuration. Set these exactly:

| Setting | Value |
|---------|-------|
| **Base directory** | `client` |
| **Build command** | `npm run build` |
| **Publish directory** | `client/dist` |

### 4. Add environment variables
Before deploying, click **Show advanced** → **Add variable**:

| Key | Value |
|-----|-------|
| `VITE_SOCKET_URL` | `https://your-railway-url.up.railway.app` ← paste your Railway URL from Part 1 |

### 5. Deploy
Click **Deploy site**. Wait for the build to finish (~2 min).

### 6. Get your Netlify URL
Netlify gives you a URL like `https://drawme-abc123.netlify.app`.
You can rename it under **Site configuration** → **Change site name**.

**Copy this URL — you need it for the final step.**

---

## Part 3 — Wire them together (CORS)

Now that both are deployed, go back to Railway:

- Open your server service → **Variables**
- Set `CLIENT_URL` to your Netlify URL (e.g. `https://drawme-abc123.netlify.app`)

Railway will automatically redeploy with the new variable.

---

## Part 4 — Upload the AI model to Netlify

The QuickDraw model files are gitignored (too large for git). You need to get them into the Netlify deploy.

**Option A — Upload via Netlify CLI (recommended)**

```bash
# Install Netlify CLI
npm install -g netlify-cli

# Log in
netlify login

# From the draw-me root, deploy with the model files included
cd /path/to/draw-me
netlify deploy --dir=client/dist --prod
```

Wait — this requires building locally first. Full flow:
```bash
cd /path/to/draw-me

# Download model if not already present
bash scripts/download-model.sh

# Build the client (model files in public/ get copied to dist/ automatically)
cd client
VITE_SOCKET_URL=https://your-railway-url.up.railway.app npm run build

# Deploy dist/ to Netlify
netlify deploy --dir=dist --prod
```

**Option B — Set VITE_MODEL_URL to the CDN**

Skip bundling the model entirely. In Netlify environment variables, add:

| Key | Value |
|-----|-------|
| `VITE_MODEL_URL` | `https://cdn.jsdelivr.net/gh/ml5js/ml5-data-and-models@master/models/doodlenet/model.json` |

The model loads from the CDN at runtime instead of from your deploy. Slightly slower on first load but zero setup required.

> This is the easiest option for a first deploy.

---

## Verification checklist

After both are deployed:

- [ ] Open your Netlify URL in two browser tabs (normal + incognito)
- [ ] Wait for the AI model spinner to disappear on both tabs
- [ ] Tab 1: enter a name → Create Room → note the Room ID
- [ ] Tab 2: enter a different name → Join Room → paste ID → Go
- [ ] Both tabs show Lobby with two player slots filled
- [ ] Either player clicks Start Game → game screen appears
- [ ] Draw something → AI predictions appear in the sidebar
- [ ] Timer counts down from 60

If the socket fails to connect, check:
1. `VITE_SOCKET_URL` on Netlify points to the correct Railway URL (no trailing slash)
2. `CLIENT_URL` on Railway points to the correct Netlify URL (no trailing slash)
3. Railway service is running (not crashed) — check logs under **Deployments**

---

## Environment variable summary

| Service | Variable | Value |
|---------|----------|-------|
| Netlify | `VITE_SOCKET_URL` | `https://your-server.up.railway.app` |
| Netlify | `VITE_MODEL_URL` | *(optional — CDN URL if not bundling model)* |
| Railway | `CLIENT_URL` | `https://your-app.netlify.app` |
