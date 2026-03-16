# DRAW.ME

Real-time 2-player drawing race game. Both players draw the same word — first whose AI prediction matches wins.

## Dev setup

```bash
npm run install:all
bash scripts/download-model.sh
npm run dev
```

Open http://localhost:5174 in two browser tabs (one normal + one incognito) to test locally.

## Deployment

See [DEPLOY.md](./DEPLOY.md) for full step-by-step deployment instructions.

**Client → Netlify** (build from `client/`, publish `client/dist`).
**Server → Render** (free Node.js hosting, root `server/`, start: `node index.js`).

## QuickDraw model

The AI model files live in `client/public/model/` (gitignored due to size).
Run `bash scripts/download-model.sh` after cloning to download them.
