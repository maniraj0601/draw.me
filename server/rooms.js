const { getShuffledWords } = require('./words');

// Exposed for test teardown only
const _roomsMap = new Map();

const ADJECTIVES = ['BLUE', 'RED', 'WILD', 'FAST', 'COOL', 'DARK', 'LAZY', 'BOLD', 'KEEN', 'WISE'];
const ANIMALS   = ['TIGER', 'PANDA', 'EAGLE', 'SHARK', 'COBRA', 'LLAMA', 'OTTER', 'RAVEN', 'MOOSE', 'BISON'];

function generateRoomId() {
  const adj    = ADJECTIVES[Math.floor(Math.random() * ADJECTIVES.length)];
  const animal = ANIMALS[Math.floor(Math.random() * ANIMALS.length)];
  const num    = Math.floor(Math.random() * 90) + 10; // 10-99
  return `${adj}-${animal}-${num}`;
}

function createRoom(playerName, socketId) {
  let id;
  let attempts = 0;
  do {
    id = generateRoomId();
    attempts++;
  } while (_roomsMap.has(id) && attempts <= 10);

  if (_roomsMap.has(id)) {
    // After 10 collisions, signal failure — caller emits room_error
    return null;
  }

  const room = {
    id,
    players: [{ socketId, name: playerName, score: 0 }],
    word: null,
    round: 0,
    status: 'waiting',   // "waiting" | "playing" | "between_rounds" | "game_over"
    roundWon: false,
    usedWords: [],
    wordQueue: getShuffledWords(),
    roundTimer: null,
    roundEndTime: null,  // ms timestamp — set by server when round starts
  };

  _roomsMap.set(id, room);
  return room;
}

function joinRoom(roomId, playerName, socketId) {
  const room = _roomsMap.get(roomId);
  if (!room) return null;
  if (room.status === 'playing' || room.status === 'between_rounds') return { error: 'in_progress' };
  if (room.players.length >= 2) return { error: 'full' };

  room.players.push({ socketId, name: playerName, score: 0 });
  return room;
}

function getRoom(roomId) {
  return _roomsMap.get(roomId) || null;
}

function getRoomBySocket(socketId) {
  for (const room of _roomsMap.values()) {
    if (room.players.some(p => p.socketId === socketId)) return room;
  }
  return null;
}

function removeRoom(roomId) {
  const room = _roomsMap.get(roomId);
  if (room?.roundTimer) clearTimeout(room.roundTimer);
  _roomsMap.delete(roomId);
}

function setRoundWon(roomId) {
  const room = _roomsMap.get(roomId);
  if (!room || room.roundWon) return false;
  room.roundWon = true;
  return true;
}

function nextWord(room) {
  if (room.wordQueue.length === 0) {
    room.wordQueue = getShuffledWords();
  }
  const word = room.wordQueue.shift();
  room.usedWords.push(word);
  return word;
}

function resetRoom(roomId) {
  const room = _roomsMap.get(roomId);
  if (!room) return;
  if (room.roundTimer) clearTimeout(room.roundTimer);
  room.players.forEach(p => { p.score = 0; });
  room.round = 0;
  room.word = null;
  room.status = 'waiting';
  room.roundWon = false;
  room.usedWords = [];
  room.wordQueue = getShuffledWords();
  room.roundTimer = null;
  room.roundEndTime = null;
}

module.exports = {
  _roomsMap,
  createRoom,
  joinRoom,
  getRoom,
  getRoomBySocket,
  removeRoom,
  setRoundWon,
  nextWord,
  resetRoom,
};
