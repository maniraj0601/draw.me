const { createRoom, joinRoom, getRoom, removeRoom, setRoundWon, resetRoom } = require('../rooms');

beforeEach(() => {
  const { _roomsMap } = require('../rooms');
  _roomsMap.clear();
});

describe('createRoom', () => {
  test('returns a room with a valid ID and one player', () => {
    const room = createRoom('Alice', 'socket-1');
    expect(room).not.toBeNull();
    expect(room.id).toMatch(/^[A-Z]+-[A-Z]+-\d+$/);
    expect(room.players).toHaveLength(1);
    expect(room.players[0]).toMatchObject({ name: 'Alice', socketId: 'socket-1', score: 0 });
    expect(room.status).toBe('waiting');
    expect(room.round).toBe(0);
    expect(room.roundWon).toBe(false);
    expect(room.usedWords).toEqual([]);
  });

  test('generates unique IDs for multiple rooms', () => {
    const ids = new Set();
    for (let i = 0; i < 20; i++) {
      const room = createRoom(`Player${i}`, `socket-${i}`);
      if (room) ids.add(room.id);
    }
    expect(ids.size).toBe(20);
  });
});

describe('joinRoom', () => {
  test('adds second player and returns updated room', () => {
    const room = createRoom('Alice', 'socket-1');
    const updated = joinRoom(room.id, 'Bob', 'socket-2');
    expect(updated.players).toHaveLength(2);
    expect(updated.players[1]).toMatchObject({ name: 'Bob', socketId: 'socket-2', score: 0 });
  });

  test('returns null for unknown room ID', () => {
    expect(joinRoom('FAKE-ROOM-99', 'Bob', 'socket-2')).toBeNull();
  });

  test('returns { error: "full" } when room already has 2 players', () => {
    const room = createRoom('Alice', 'socket-1');
    joinRoom(room.id, 'Bob', 'socket-2');
    const result = joinRoom(room.id, 'Carol', 'socket-3');
    expect(result).toEqual({ error: 'full' });
  });

  test('returns { error: "in_progress" } when room status is "playing"', () => {
    const room = createRoom('Alice', 'socket-1');
    joinRoom(room.id, 'Bob', 'socket-2');
    room.status = 'playing';
    const result = joinRoom(room.id, 'Carol', 'socket-3');
    expect(result).toEqual({ error: 'in_progress' });
  });

  test('returns { error: "in_progress" } when room status is "between_rounds"', () => {
    const room = createRoom('Alice', 'socket-1');
    joinRoom(room.id, 'Bob', 'socket-2');
    room.status = 'between_rounds';
    const result = joinRoom(room.id, 'Carol', 'socket-3');
    expect(result).toEqual({ error: 'in_progress' });
  });
});

describe('setRoundWon', () => {
  test('sets roundWon to true and returns true on first call', () => {
    const room = createRoom('Alice', 'socket-1');
    joinRoom(room.id, 'Bob', 'socket-2');
    expect(setRoundWon(room.id)).toBe(true);
    expect(getRoom(room.id).roundWon).toBe(true);
  });

  test('returns false when roundWon already set (duplicate emission)', () => {
    const room = createRoom('Alice', 'socket-1');
    setRoundWon(room.id);
    expect(setRoundWon(room.id)).toBe(false);
  });
});

describe('resetRoom', () => {
  test('resets scores, round, roundWon, usedWords, and status', () => {
    const room = createRoom('Alice', 'socket-1');
    joinRoom(room.id, 'Bob', 'socket-2');
    room.players[0].score = 2;
    room.round = 3;
    room.roundWon = true;
    room.usedWords = ['bus', 'cat'];
    room.status = 'game_over';

    resetRoom(room.id);
    const reset = getRoom(room.id);
    expect(reset.players[0].score).toBe(0);
    expect(reset.players[1].score).toBe(0);
    expect(reset.round).toBe(0);
    expect(reset.roundWon).toBe(false);
    expect(reset.usedWords).toEqual([]);
    expect(reset.status).toBe('waiting');
  });
});
