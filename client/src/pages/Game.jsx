import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import confetti from 'canvas-confetti';
import socket from '../lib/socket';
import WordBanner from '../components/WordBanner';
import Timer from '../components/Timer';
import PlayerCard from '../components/PlayerCard';
import ResultModal from '../components/ResultModal';
import usePrediction from '../hooks/usePrediction';
import useCanvas from '../hooks/useCanvas';

const TARGET_WINS = 3;
const BRUSH_SIZES = [
  { label: 'S', value: 2 },
  { label: 'M', value: 5 },
  { label: 'L', value: 10 },
];

export default function Game() {
  const { roomId }   = useParams();
  const navigate     = useNavigate();
  const location     = useLocation();
  const playerName   = sessionStorage.getItem('drawme_player_name') || '';
  const canvasRef    = useRef(null);

  const [word, setWord]               = useState('');
  const [round, setRound]             = useState(0);
  const [scores, setScores]           = useState({});
  const [timeLeft, setTimeLeft]       = useState(60);
  const [gamePhase, setGamePhase]     = useState('waiting');
  const [roundResult, setRoundResult] = useState(null);
  const [gameOver, setGameOver]       = useState(null);
  const [opponentStatus, setOpponentStatus] = useState('Drawing...');
  const [playAgainWaiting, setPlayAgainWaiting] = useState(false);
  const [opponentLeft, setOpponentLeft]         = useState(false);

  const timerRef   = useRef(null);
  const endTimeRef = useRef(null);

  const { brushSize, setBrushSize, startDrawing, draw, stopDrawing } = useCanvas();

  // Pre-populate own score
  useEffect(() => {
    if (playerName) setScores(prev => ({ [playerName]: 0, ...prev }));
  }, [playerName]);

  // Init white background on mount
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }, []);

  const clearCanvasEl = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }, []);

  const handleWin = useCallback((topLabel) => {
    socket.emit('round_won', { roomId, topPrediction: topLabel });
  }, [roomId]);

  const { predictions, startPredicting, stopPredicting } = usePrediction({
    targetWord: word,
    onWin: handleWin,
  });

  // Drift-free timer: recomputes from absolute end time every 200ms
  const startTimer = useCallback((duration) => {
    endTimeRef.current = Date.now() + duration * 1000;
    clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      const remaining = Math.max(0, Math.ceil((endTimeRef.current - Date.now()) / 1000));
      setTimeLeft(remaining);
      if (remaining <= 0) clearInterval(timerRef.current);
    }, 200);
  }, []);

  // Shared round-start logic — called from nav state (round 1) and socket (rounds 2+)
  const beginRound = useCallback(({ word: w, round: r, duration }) => {
    setWord(w);
    setRound(r);
    setTimeLeft(duration);
    setRoundResult(null);
    setGamePhase('playing');
    setOpponentStatus('Drawing...');
    clearCanvasEl();
    startPredicting(canvasRef);
    startTimer(duration);
  }, [clearCanvasEl, startPredicting, startTimer]);

  // Round 1: server fired start_round before Game.jsx mounted — data carried via nav state
  useEffect(() => {
    const init = location.state;
    if (init?.word) beginRound(init);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Socket events
  useEffect(() => {
    const onStartRound     = (data) => beginRound(data);

    const onRoundResult = (result) => {
      stopPredicting();
      clearInterval(timerRef.current);
      setScores(result.scores);
      setRoundResult(result);
      setGamePhase('result');
      if (result.winner && result.winner !== playerName) setOpponentStatus('FOUND IT! 🎉');
    };

    const onRoundTimeout   = () => setOpponentStatus("Time's up");

    const onGameOver = ({ winner, finalScores }) => {
      stopPredicting();
      clearInterval(timerRef.current);
      setScores(finalScores);
      setGameOver({ winner });
      setGamePhase('gameover');
      if (winner === playerName) confetti({ particleCount: 150, spread: 80, origin: { y: 0.6 } });
    };

    const onPlayAgainWaiting = () => setPlayAgainWaiting(true);

    const onPlayAgainStart = () => {
      setPlayAgainWaiting(false);
      setGameOver(null);
      setGamePhase('waiting');
      navigate(`/lobby/${roomId}`);
    };

    const onOpponentLeft = () => {
      stopPredicting();
      clearInterval(timerRef.current);
      setOpponentLeft(true);
    };

    const onOpponentRejoined = ({ gameState }) => {
      if (gameState.scores) setScores(gameState.scores);
      setOpponentStatus('Drawing...');
      setOpponentLeft(false);
    };

    socket.on('start_round',       onStartRound);
    socket.on('round_result',      onRoundResult);
    socket.on('round_timeout',     onRoundTimeout);
    socket.on('game_over',         onGameOver);
    socket.on('play_again_waiting',onPlayAgainWaiting);
    socket.on('play_again_start',  onPlayAgainStart);
    socket.on('opponent_left',     onOpponentLeft);
    socket.on('opponent_rejoined', onOpponentRejoined);

    return () => {
      socket.off('start_round',       onStartRound);
      socket.off('round_result',      onRoundResult);
      socket.off('round_timeout',     onRoundTimeout);
      socket.off('game_over',         onGameOver);
      socket.off('play_again_waiting',onPlayAgainWaiting);
      socket.off('play_again_start',  onPlayAgainStart);
      socket.off('opponent_left',     onOpponentLeft);
      socket.off('opponent_rejoined', onOpponentRejoined);
      clearInterval(timerRef.current);
    };
  }, [roomId, playerName, navigate, beginRound, stopPredicting]);

  const handlePlayAgain = () => socket.emit('play_again_vote', { roomId });

  const isPlaying = gamePhase === 'playing';

  // Drawing handlers — disabled when not playing
  const onMouseDown  = e => { if (!isPlaying) return; startDrawing(e, canvasRef.current); };
  const onMouseMove  = e => { if (!isPlaying) return; draw(e, canvasRef.current, brushSize); };
  const onMouseUp    = () => stopDrawing();
  const onMouseLeave = () => stopDrawing();
  const onTouchStart = e => { if (!isPlaying) return; e.preventDefault(); startDrawing(e, canvasRef.current); };
  const onTouchMove  = e => { if (!isPlaying) return; e.preventDefault(); draw(e, canvasRef.current, brushSize); };
  const onTouchEnd   = () => stopDrawing();

  const topPred = predictions[0];

  return (
    <div className="h-full flex flex-col font-display bg-warm-50 overflow-hidden">

      {/* ── Top bar ─────────────────────────────────────────────────── */}
      <div className="flex-none bg-white shadow-sm px-3 sm:px-5 py-2 flex items-center gap-2 sm:gap-4 min-h-0">
        <span className="text-sm sm:text-xl font-black text-gray-900 shrink-0">
          ✏️ DRAW<span className="text-warm-500">.ME</span>
        </span>
        <div className="flex-1 flex justify-center min-w-0">
          <WordBanner word={word} round={round} targetWins={TARGET_WINS} />
        </div>
        <Timer seconds={timeLeft} />
      </div>

      {/* ── Canvas area ─────────────────────────────────────────────── */}
      <div className="flex-1 min-h-0 p-2 sm:p-3 flex flex-col gap-2">

        {/* Canvas + prediction overlay */}
        <div className="flex-1 min-h-0 relative">
          <canvas
            ref={canvasRef}
            width={600}
            height={480}
            className={`absolute inset-0 w-full h-full rounded-xl sm:rounded-2xl border-4 border-dashed bg-white touch-none select-none
              ${isPlaying ? 'border-warm-400 cursor-crosshair' : 'border-gray-200'}`}
            onMouseDown={onMouseDown}
            onMouseMove={onMouseMove}
            onMouseUp={onMouseUp}
            onMouseLeave={onMouseLeave}
            onTouchStart={onTouchStart}
            onTouchMove={onTouchMove}
            onTouchEnd={onTouchEnd}
          />

          {/* AI prediction overlay — pinned to bottom of canvas */}
          <div className="absolute bottom-2 left-2 right-2 z-10 pointer-events-none">
            <div className="bg-black/60 backdrop-blur-sm rounded-lg px-3 py-2 flex items-center gap-2">
              <span className="text-white/50 text-[10px] font-black uppercase tracking-wider shrink-0">AI</span>
              {topPred ? (
                <>
                  <span className="text-white font-black text-base sm:text-lg capitalize flex-1 truncate">
                    {topPred.label.replace(/_/g, ' ')}
                  </span>
                  <span className="text-white/60 text-xs font-bold shrink-0">
                    {Math.round(topPred.confidence * 100)}%
                  </span>
                </>
              ) : (
                <span className="text-white/40 font-semibold text-sm">
                  {isPlaying ? 'Start drawing...' : 'Waiting for round...'}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Toolbar */}
        <div className="flex-none flex items-center gap-1.5 sm:gap-2">
          <span className="text-xs font-bold text-gray-400 uppercase tracking-wider hidden sm:block">Brush:</span>
          {BRUSH_SIZES.map(({ label, value }) => (
            <button
              key={value}
              onClick={() => setBrushSize(value)}
              className={`w-8 h-8 sm:w-9 sm:h-9 rounded-lg font-black text-xs sm:text-sm transition-colors
                ${brushSize === value ? 'bg-warm-500 text-white' : 'bg-warm-100 text-warm-700 hover:bg-warm-200'}`}
            >
              {label}
            </button>
          ))}
          <button
            onClick={clearCanvasEl}
            disabled={!isPlaying}
            className="bg-gray-100 hover:bg-gray-200 disabled:opacity-40 text-gray-600 font-bold rounded-lg px-3 sm:px-4 py-2 text-xs sm:text-sm transition-colors"
          >
            Clear
          </button>

          {/* Opponent status — right side of toolbar */}
          <div className="ml-auto bg-gray-100 rounded-lg px-2.5 py-1.5 flex items-center gap-1.5 text-xs font-bold text-gray-600 max-w-[130px] truncate">
            <span>👤</span>
            <span className="truncate">{opponentStatus}</span>
          </div>
        </div>
      </div>

      {/* ── Score bar ───────────────────────────────────────────────── */}
      <div className="flex-none bg-white border-t border-warm-100 px-3 py-2 flex items-center justify-center gap-3 sm:gap-6">
        {Object.entries(scores).map(([name, score]) => (
          <PlayerCard key={name} name={name} score={score} isYou={name === playerName} />
        ))}
      </div>

      {/* ── Opponent left modal ─────────────────────────────────────── */}
      {opponentLeft && (
        <div className="fixed inset-0 bg-black/70 flex flex-col items-center justify-center z-50 font-display">
          <div className="bg-white rounded-2xl p-8 text-center max-w-sm mx-4">
            <p className="text-4xl mb-4">👋</p>
            <h2 className="text-2xl font-black text-gray-900 mb-2">Opponent left</h2>
            <p className="text-gray-500 mb-6 font-semibold">The room has ended.</p>
            <button
              onClick={() => navigate('/')}
              className="bg-warm-500 hover:bg-warm-600 text-white font-black rounded-xl px-8 py-3 text-lg transition-colors"
            >
              Return Home
            </button>
          </div>
        </div>
      )}

      {/* ── Round result modal ──────────────────────────────────────── */}
      {gamePhase === 'result' && roundResult && (
        <ResultModal result={roundResult} playerName={playerName} />
      )}

      {/* ── Game over screen ────────────────────────────────────────── */}
      {gamePhase === 'gameover' && gameOver && (
        <div className="fixed inset-0 bg-warm-500/95 flex flex-col items-center justify-center z-50 font-display">
          <p className="text-6xl sm:text-7xl mb-3">{gameOver.winner === playerName ? '🏆' : '🥈'}</p>
          <h2 className="text-3xl sm:text-5xl font-black text-white mb-2">
            {gameOver.winner === playerName ? 'You win!' : `${gameOver.winner} wins!`}
          </h2>
          <div className="flex gap-4 sm:gap-6 my-6 sm:my-8">
            {Object.entries(scores).map(([name, score]) => (
              <div key={name} className="bg-white/20 rounded-2xl px-5 py-3 text-center">
                <p className="text-white/80 font-bold text-xs sm:text-sm">{name}</p>
                <p className="text-white font-black text-3xl sm:text-4xl">{score}</p>
              </div>
            ))}
          </div>
          {playAgainWaiting ? (
            <p className="text-white/80 font-semibold animate-pulse">Waiting for opponent...</p>
          ) : (
            <button
              onClick={handlePlayAgain}
              className="bg-white text-warm-600 font-black rounded-2xl px-8 py-3 text-lg sm:text-xl hover:bg-warm-50 transition-colors shadow-lg"
            >
              Play Again
            </button>
          )}
        </div>
      )}
    </div>
  );
}
