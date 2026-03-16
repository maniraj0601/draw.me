# DRAW.ME

Real-time 2-player drawing race game. Both players draw the same word — first whose AI prediction matches wins.

## Dev setup

```bash
npm run install:all
bash scripts/download-model.sh
npm run dev
```

Open http://localhost:5173 in two browser tabs to test locally.

## Deployment

**Client → Vercel:**
1. Set `VITE_SOCKET_URL` to your server URL in Vercel environment variables.
2. Deploy the `client/` directory as the Vercel root.

**Server → Railway or Render:**
1. Set `CLIENT_URL` to your Vercel app URL (for CORS).
2. Set `PORT` (Railway sets this automatically).
3. Start command: `node index.js`

## QuickDraw model

The AI model files live in `client/public/model/` (gitignored due to size).
Run `bash scripts/download-model.sh` after cloning to download them.
