import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getModel } from '../lib/model';
import socket from '../lib/socket';

export default function Lobby() {
  const { roomId } = useParams();
  const navigate   = useNavigate();
  const playerName = sessionStorage.getItem('drawme_player_name') || '';

  const [players, setPlayers]     = useState([]);
  const [copied, setCopied]       = useState(false);
  const [modelReady, setModelReady] = useState(!!getModel());

  useEffect(() => {
    if (!getModel()) {
      // Model may still be loading — poll until ready
      const t = setInterval(() => {
        if (getModel()) { setModelReady(true); clearInterval(t); }
      }, 500);
      return () => clearInterval(t);
    }
  }, []);

  useEffect(() => {
    socket.on('room_joined', ({ players: p }) => setPlayers(p));
    socket.on('opponent_joined', ({ playerName: name }) => {
      setPlayers(prev => {
        if (prev.some(p => p.name === name)) return prev;
        return [...prev, { name, score: 0 }];
      });
    });
    socket.on('start_round', () => navigate(`/game/${roomId}`));

    return () => {
      socket.off('room_joined');
      socket.off('opponent_joined');
      socket.off('start_round');
    };
  }, [roomId, navigate]);

  const handleCopy = () => {
    navigator.clipboard.writeText(roomId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleStart = () => {
    socket.emit('start_game', { roomId });
  };

  const canStart = players.length === 2 && modelReady;

  return (
    <div className="min-h-screen bg-warm-50 flex flex-col items-center justify-center p-4 font-display">
      <h1 className="text-4xl font-black mb-8">✏️ DRAW<span className="text-warm-500">.ME</span></h1>

      {/* Room ID badge */}
      <div className="bg-white rounded-2xl shadow-md p-6 w-full max-w-md mb-6">
        <p className="text-sm font-bold text-gray-400 uppercase tracking-widest mb-2">Room ID</p>
        <div className="flex items-center gap-3">
          <span className="text-2xl font-black font-mono text-warm-700 tracking-wider flex-1">{roomId}</span>
          <button
            onClick={handleCopy}
            className="bg-warm-100 hover:bg-warm-200 text-warm-700 font-bold rounded-lg px-3 py-2 text-sm transition-colors"
          >
            {copied ? '✓ Copied!' : 'Copy'}
          </button>
        </div>
        <p className="text-xs text-gray-400 mt-2 font-semibold">Share this ID with your opponent</p>
      </div>

      {/* Player slots */}
      <div className="bg-white rounded-2xl shadow-md p-6 w-full max-w-md mb-6">
        <p className="text-sm font-bold text-gray-400 uppercase tracking-widest mb-4">Players</p>
        <div className="flex flex-col gap-3">
          {[0, 1].map(i => (
            <div key={i} className={`flex items-center gap-3 rounded-xl px-4 py-3 font-bold text-lg ${players[i] ? 'bg-green-50 text-green-800' : 'bg-gray-50 text-gray-300'}`}>
              <span>{players[i] ? '🟢' : '⚪'}</span>
              <span>{players[i]?.name || 'Waiting for opponent...'}</span>
              {players[i]?.name === playerName && <span className="ml-auto text-xs font-semibold text-green-600 uppercase">You</span>}
            </div>
          ))}
        </div>
      </div>

      {/* Model loading in lobby */}
      {!modelReady && (
        <p className="text-warm-600 font-semibold text-sm mb-4 animate-pulse">⏳ Loading AI model...</p>
      )}

      <button
        onClick={handleStart}
        disabled={!canStart}
        className="bg-warm-500 hover:bg-warm-600 disabled:opacity-40 text-white font-black rounded-2xl px-10 py-4 text-xl transition-colors shadow-md"
      >
        {players.length < 2 ? 'Waiting for opponent...' : '🚀 Start Game'}
      </button>
    </div>
  );
}
