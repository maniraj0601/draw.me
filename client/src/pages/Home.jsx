import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { loadModel } from '../lib/model';
import socket from '../lib/socket';

export default function Home() {
  const navigate = useNavigate();
  const [playerName, setPlayerName]   = useState('');
  const [mode, setMode]               = useState(null); // 'create' | 'join'
  const [roomInput, setRoomInput]     = useState('');
  const [modelStatus, setModelStatus] = useState('loading'); // 'loading' | 'ready' | 'error'
  const [roomError, setRoomError]     = useState('');

  const playerNameRef = useRef(playerName);
  playerNameRef.current = playerName;

  // Load TF.js model on mount — gate all actions behind this
  useEffect(() => {
    loadModel()
      .then(() => setModelStatus('ready'))
      .catch(() => setModelStatus('error'));
  }, []);

  // Socket listeners
  useEffect(() => {
    socket.connect();

    const onRoomJoined = ({ roomId }) => {
      sessionStorage.setItem('drawme_room_id', roomId);
      sessionStorage.setItem('drawme_player_name', playerNameRef.current);
      navigate(`/lobby/${roomId}`);
    };
    const onRoomError = ({ message }) => setRoomError(message);

    socket.on('room_joined', onRoomJoined);
    socket.on('room_error', onRoomError);

    return () => {
      socket.off('room_joined', onRoomJoined);
      socket.off('room_error', onRoomError);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navigate]);

  const canProceed = modelStatus === 'ready' && playerName.trim().length > 0;

  const handleCreate = () => {
    if (!canProceed) return;
    setRoomError('');
    socket.emit('create_room', { playerName: playerName.trim() });
  };

  const handleJoin = () => {
    if (!canProceed || !roomInput.trim()) return;
    setRoomError('');
    socket.emit('join_room', { roomId: roomInput.trim().toUpperCase(), playerName: playerName.trim() });
  };

  return (
    <div className="min-h-screen bg-warm-50 flex flex-col items-center justify-center p-4 font-display">
      {/* Logo */}
      <div className="mb-10 text-center">
        <h1 className="text-6xl font-black text-gray-900 tracking-tight">
          ✏️ DRAW<span className="text-warm-500">.ME</span>
        </h1>
        <p className="mt-2 text-gray-500 font-semibold">Draw it before the AI figures it out — race your friend!</p>
      </div>

      {/* Model loading indicator */}
      {modelStatus === 'loading' && (
        <div className="mb-6 flex items-center gap-2 text-warm-700 font-semibold">
          <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
          </svg>
          Loading AI model...
        </div>
      )}
      {modelStatus === 'error' && (
        <div className="mb-6 bg-red-100 border border-red-300 rounded-xl px-4 py-3 text-red-700 font-semibold flex gap-3 items-center">
          AI model failed to load.
          <button onClick={() => { setModelStatus('loading'); loadModel().then(() => setModelStatus('ready')).catch(() => setModelStatus('error')); }}
            className="underline font-bold">Retry</button>
        </div>
      )}

      {/* Card */}
      <div className="bg-white rounded-2xl shadow-md p-8 w-full max-w-md">
        <input
          type="text"
          placeholder="Your name"
          value={playerName}
          onChange={e => setPlayerName(e.target.value)}
          maxLength={20}
          className="w-full border-2 border-warm-200 rounded-xl px-4 py-3 text-lg font-semibold placeholder-gray-300 focus:outline-none focus:border-warm-500 mb-4"
        />

        {roomError && (
          <p className="text-red-600 font-semibold text-sm mb-3">{roomError}</p>
        )}

        <div className="flex gap-3">
          <button
            onClick={handleCreate}
            disabled={!canProceed}
            className="flex-1 bg-warm-500 hover:bg-warm-600 disabled:opacity-40 text-white font-black rounded-xl py-3 text-lg transition-colors"
          >
            Create Room
          </button>
          <button
            onClick={() => setMode(mode === 'join' ? null : 'join')}
            disabled={!canProceed}
            className="flex-1 border-2 border-warm-500 hover:bg-warm-50 disabled:opacity-40 text-warm-700 font-black rounded-xl py-3 text-lg transition-colors"
          >
            Join Room
          </button>
        </div>

        {mode === 'join' && (
          <div className="mt-4 flex gap-2">
            <input
              type="text"
              placeholder="Room ID (e.g. BLUE-TIGER-42)"
              value={roomInput}
              onChange={e => setRoomInput(e.target.value.toUpperCase())}
              className="flex-1 border-2 border-warm-200 rounded-xl px-4 py-2 font-mono font-bold text-sm focus:outline-none focus:border-warm-500"
            />
            <button
              onClick={handleJoin}
              disabled={!canProceed || !roomInput.trim()}
              className="bg-warm-500 hover:bg-warm-600 disabled:opacity-40 text-white font-black rounded-xl px-4 py-2 transition-colors"
            >
              Go
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
