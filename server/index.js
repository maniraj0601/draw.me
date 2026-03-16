require('dotenv').config();
const express  = require('express');
const http     = require('http');
const { Server } = require('socket.io');
const {
  createRoom, joinRoom, getRoom, getRoomBySocket,
  removeRoom, setRoundWon, nextWord, resetRoom,
} = require('./rooms');

const app    = express();
const server = http.createServer(app);
const TARGET_WINS  = 3;

// Auto-cleanup timers for game_over rooms (5 min)
const cleanupTimers = new Map();
const ROUND_DURATION = 60; // seconds

const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL
      ? process.env.CLIENT_URL
      : (origin, cb) => cb(null, true), // allow any localhost origin in dev
    methods: ['GET', 'POST'],
  },
});

app.get('/health', (_req, res) => res.json({ status: 'ok' }));

io.on('connection', (socket) => {

  // --- Create room ---
  socket.on('create_room', ({ playerName }) => {
    const room = createRoom(playerName, socket.id);
    if (!room) {
      return socket.emit('room_error', { message: 'Could not generate room — please try again' });
    }
    socket.join(room.id);
    socket.emit('room_joined', { roomId: room.id, players: room.players.map(p => ({ name: p.name, score: p.score })) });
  });

  // --- Join room ---
  socket.on('join_room', ({ roomId, playerName }) => {
    const result = joinRoom(roomId, playerName, socket.id);

    if (!result) {
      return socket.emit('room_error', { message: 'Room not found' });
    }
    if (result.error === 'full') {
      return socket.emit('room_error', { message: 'Room is full' });
    }
    if (result.error === 'in_progress') {
      return socket.emit('room_error', { message: 'Game already in progress' });
    }

    socket.join(roomId);
    socket.emit('room_joined', { roomId, players: result.players.map(p => ({ name: p.name, score: p.score })) });
    socket.to(roomId).emit('opponent_joined', { playerName });
  });

  // --- Start game ---
  socket.on('start_game', ({ roomId }) => {
    const room = getRoom(roomId);
    if (!room || room.players.length < 2) return;
    startRound(room);
  });

  // --- Round won ---
  socket.on('round_won', ({ roomId, topPrediction }) => {
    const room = getRoom(roomId);
    if (!room || room.status !== 'playing') return;

    // Validate prediction matches current word
    if (!room.word || topPrediction.toLowerCase().trim() !== room.word.toLowerCase().trim()) return;

    // First valid round_won wins — subsequent ones ignored
    const claimed = setRoundWon(roomId);
    if (!claimed) return;

    clearTimeout(room.roundTimer);
    room.roundTimer = null;

    const winner = room.players.find(p => p.socketId === socket.id);
    if (winner) winner.score++;

    const scores = buildScores(room);
    room.status = 'between_rounds';

    io.to(roomId).emit('round_result', {
      winner: winner?.name || null,
      scores,
      round: room.round,
      word: room.word,
    });

    // Check game over
    if (winner && winner.score >= TARGET_WINS) {
      room.status = 'game_over';
      setTimeout(() => {
        io.to(roomId).emit('game_over', { winner: winner.name, finalScores: scores });
        // Schedule room cleanup 5 minutes after game over
        const timer = setTimeout(() => {
          removeRoom(room.id);
          cleanupTimers.delete(room.id);
        }, 5 * 60 * 1000);
        cleanupTimers.set(room.id, timer);
      }, 3000);
    } else {
      setTimeout(() => advanceRound(room), 3000);
    }
  });

  // --- Play again vote ---
  socket.on('play_again_vote', ({ roomId }) => {
    const room = getRoom(roomId);
    if (!room || room.status !== 'game_over') return;

    if (!room.playAgainVotes) room.playAgainVotes = new Set();
    if (room.playAgainVotes.has(socket.id)) return;
    room.playAgainVotes.add(socket.id);

    const voter = room.players.find(p => p.socketId === socket.id);

    if (room.playAgainVotes.size < 2) {
      socket.to(roomId).emit('play_again_waiting', { waiting: voter?.name });
    } else {
      room.playAgainVotes = null;
      resetRoom(roomId);
      // Cancel the game_over cleanup timer if a play-again starts
      if (cleanupTimers.has(roomId)) {
        clearTimeout(cleanupTimers.get(roomId));
        cleanupTimers.delete(roomId);
      }
      io.to(roomId).emit('play_again_start');
    }
  });

  // --- Disconnect ---
  socket.on('disconnect', () => {
    const room = getRoomBySocket(socket.id);
    if (!room) return;

    const disconnectedPlayer = room.players.find(p => p.socketId === socket.id);
    if (!disconnectedPlayer) return;
    disconnectedPlayer._gracePending = true;

    const graceTimer = setTimeout(() => {
      room.players = room.players.filter(p => p.socketId !== socket.id);
      if (room.players.length === 0) {
        removeRoom(room.id);
      } else {
        io.to(room.id).emit('opponent_left');
        if (room.status === 'playing' || room.status === 'between_rounds') {
          clearTimeout(room.roundTimer);
          room.status = 'waiting';
        }
      }
    }, 15000);

    disconnectedPlayer._graceTimer = graceTimer;
  });

  // --- Rejoin room (reconnection) ---
  socket.on('rejoin_room', ({ roomId, playerName }) => {
    const room = getRoom(roomId);
    if (!room) return socket.emit('room_error', { message: 'Room not found' });

    const existing = room.players.find(p => p.name === playerName && p._gracePending);
    if (!existing) return socket.emit('room_error', { message: 'Room not found' });

    clearTimeout(existing._graceTimer);
    existing._graceTimer = null;
    existing._gracePending = false;
    existing.socketId = socket.id;

    socket.join(roomId);

    const timeRemaining = room.roundTimer && room.roundEndTime
      ? Math.max(0, Math.ceil((room.roundEndTime - Date.now()) / 1000))
      : 0;

    socket.emit('room_joined', { roomId, players: room.players.map(p => ({ name: p.name, score: p.score })) });
    socket.emit('game_state_restored', {
      round: room.round,
      word: room.word,
      scores: buildScores(room),
      timeRemaining,
      status: room.status,
    });

    socket.to(roomId).emit('opponent_rejoined', {
      playerName,
      gameState: {
        round: room.round,
        word: room.word,
        scores: buildScores(room),
        timeRemaining,
      },
    });
  });
});

// --- Helpers ---

function startRound(room) {
  room.round++;
  room.roundWon = false;
  room.word = nextWord(room);
  room.status = 'playing';
  room.roundEndTime = Date.now() + ROUND_DURATION * 1000;

  io.to(room.id).emit('start_round', {
    word: room.word,
    round: room.round,
    targetWins: TARGET_WINS,
    duration: ROUND_DURATION,
  });

  room.roundTimer = setTimeout(() => {
    if (room.status !== 'playing') return;
    room.status = 'between_rounds';

    io.to(room.id).emit('round_timeout', { round: room.round, word: room.word });
    io.to(room.id).emit('round_result', {
      winner: null,
      scores: buildScores(room),
      round: room.round,
      word: room.word,
    });

    setTimeout(() => advanceRound(room), 3000);
  }, ROUND_DURATION * 1000);
}

function advanceRound(room) {
  const fresh = getRoom(room.id);
  if (!fresh || fresh.status === 'game_over' || fresh.players.length < 2) return;
  startRound(fresh);
}

function buildScores(room) {
  return room.players.reduce((acc, p) => {
    acc[p.name] = p.score;
    return acc;
  }, {});
}

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => console.log(`Server running on port ${PORT}`));

module.exports = { app, server };
