import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import confetti from 'canvas-confetti';
import socket from '../lib/socket';
import Canvas from '../components/Canvas';
import Prediction from '../components/Prediction';
import WordBanner from '../components/WordBanner';
import Timer from '../components/Timer';
import PlayerCard from '../components/PlayerCard';
import ResultModal from '../components/ResultModal';
import usePrediction from '../hooks/usePrediction';

const TARGET_WINS = 3;

export default function Game() {
  const { roomId }   = useParams();
  const navigate     = useNavigate();
  const playerName   = sessionStorage.getItem('drawme_player_name') || '';
  const canvasRef    = useRef(null);

  const [word, setWord]               = useState('');
  const [round, setRound]             = useState(0);
  const [scores, setScores]           = useState({});
  const [timeLeft, setTimeLeft]       = useState(60);
  const [gamePhase, setGamePhase]     = useState('waiting'); // 'waiting'|'playing'|'result'|'gameover'
  const [roundResult, setRoundResult] = useState(null);
  const [gameOver, setGameOver]       = useState(null);
  const [opponentStatus, setOpponentStatus] = useState('Drawing...');
  const [playAgainWaiting, setPlayAgainWaiting] = useState(false);
  const [opponentLeft, setOpponentLeft]         = useState(false);

  const timerRef = useRef(null);

  // Pre-populate own score so it's visible from game start
  useEffect(() => {
    if (playerName) {
      setScores(prev => ({ [playerName]: 0, ...prev }));
    }
  }, [playerName]);

  // Clear the canvas imperatively
  const clearCanvas = useCallback(() => {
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

  // Socket events
  useEffect(() => {
    const onStartRound = ({ word: w, round: r, duration }) => {
      setWord(w);
      setRound(r);
      setTimeLeft(duration);
      setRoundResult(null);
      setGamePhase('playing');
      setOpponentStatus('Drawing...');
      clearCanvas();
      startPredicting(canvasRef);

      // Client-side timer display (server enforces the real timer)
      clearInterval(timerRef.current);
      let t = duration;
      timerRef.current = setInterval(() => {
        t--;
        setTimeLeft(t);
        if (t <= 0) clearInterval(timerRef.current);
      }, 1000);
    };

    const onRoundResult = (result) => {
      stopPredicting();
      clearInterval(timerRef.current);
      setScores(result.scores);
      setRoundResult(result);
      setGamePhase('result');
      if (result.winner && result.winner !== playerName) {
        setOpponentStatus('FOUND IT! 🎉');
      }
    };

    // round_timeout is informational only; server always emits round_result after
    const onRoundTimeout = () => {
      setOpponentStatus("Time's up");
    };

    const onGameOver = ({ winner, finalScores }) => {
      stopPredicting();
      clearInterval(timerRef.current);
      setScores(finalScores);
      setGameOver({ winner });
      setGamePhase('gameover');
      if (winner === playerName) {
        confetti({
          particleCount: 150,
          spread: 80,
          origin: { y: 0.6 },
        });
      }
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
      setOpponentLeft(false); // dismiss the "opponent left" modal
    };

    socket.on('start_round', onStartRound);
    socket.on('round_result', onRoundResult);
    socket.on('round_timeout', onRoundTimeout);
    socket.on('game_over', onGameOver);
    socket.on('play_again_waiting', onPlayAgainWaiting);
    socket.on('play_again_start', onPlayAgainStart);
    socket.on('opponent_left', onOpponentLeft);
    socket.on('opponent_rejoined', onOpponentRejoined);

    return () => {
      socket.off('start_round', onStartRound);
      socket.off('round_result', onRoundResult);
      socket.off('round_timeout', onRoundTimeout);
      socket.off('game_over', onGameOver);
      socket.off('play_again_waiting', onPlayAgainWaiting);
      socket.off('play_again_start', onPlayAgainStart);
      socket.off('opponent_left', onOpponentLeft);
      socket.off('opponent_rejoined', onOpponentRejoined);
      clearInterval(timerRef.current);
    };
  // Stable refs: startPredicting, stopPredicting, clearCanvas, handleWin are all stable callbacks
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomId, playerName, navigate]);

  const handlePlayAgain = () => {
    socket.emit('play_again_vote', { roomId });
  };

  const isPlaying = gamePhase === 'playing';

  return (
    <div className="min-h-screen bg-warm-50 flex flex-col font-display">
      {/* Top bar */}
      <div className="bg-white shadow-sm px-6 py-3 flex items-center justify-between">
        <span className="text-xl font-black text-gray-900">✏️ DRAW<span className="text-warm-500">.ME</span></span>
        <WordBanner word={word} round={round} targetWins={TARGET_WINS} />
        <Timer seconds={timeLeft} />
      </div>

      {/* Main content */}
      <div className="flex flex-1 gap-0 overflow-hidden">
        {/* Canvas area */}
        <div className="flex-[3] p-4 flex flex-col">
          <Canvas canvasRef={canvasRef} disabled={!isPlaying} />
        </div>

        {/* Sidebar */}
        <div className="w-64 p-4 flex flex-col gap-4 border-l border-warm-100">
          <Prediction predictions={predictions} opponentStatus={opponentStatus} />

        </div>
      </div>

      {/* Bottom bar — score cards */}
      <div className="bg-white border-t border-warm-100 px-6 py-3 flex items-center justify-center gap-8">
        {Object.entries(scores).map(([name, score]) => (
          <PlayerCard key={name} name={name} score={score} isYou={name === playerName} />
        ))}
      </div>

      {/* Opponent left modal */}
      {opponentLeft && (
        <div className="fixed inset-0 bg-black/70 flex flex-col items-center justify-center z-50 font-display">
          <div className="bg-white rounded-2xl p-8 text-center max-w-sm mx-4">
            <p className="text-4xl mb-4">👋</p>
            <h2 className="text-2xl font-black text-gray-900 mb-2">Opponent left the game</h2>
            <p className="text-gray-500 mb-6 font-semibold">The room has ended.</p>
            <button onClick={() => navigate('/')} className="bg-warm-500 hover:bg-warm-600 text-white font-black rounded-xl px-8 py-3 text-lg transition-colors">
              Return Home
            </button>
          </div>
        </div>
      )}

      {/* Round result modal */}
      {gamePhase === 'result' && roundResult && (
        <ResultModal result={roundResult} playerName={playerName} />
      )}

      {/* Game over screen */}
      {gamePhase === 'gameover' && gameOver && (
        <div className="fixed inset-0 bg-warm-500/95 flex flex-col items-center justify-center z-50 font-display">
          <p className="text-7xl mb-4">{gameOver.winner === playerName ? '🏆' : '🥈'}</p>
          <h2 className="text-5xl font-black text-white mb-2">
            {gameOver.winner === playerName ? 'You win!' : `${gameOver.winner} wins!`}
          </h2>
          <div className="flex gap-6 my-8">
            {Object.entries(scores).map(([name, score]) => (
              <div key={name} className="bg-white/20 rounded-2xl px-6 py-4 text-center">
                <p className="text-white/80 font-bold text-sm">{name}</p>
                <p className="text-white font-black text-4xl">{score}</p>
              </div>
            ))}
          </div>
          {playAgainWaiting ? (
            <p className="text-white/80 font-semibold animate-pulse">Waiting for opponent...</p>
          ) : (
            <button
              onClick={handlePlayAgain}
              className="bg-white text-warm-600 font-black rounded-2xl px-10 py-4 text-xl hover:bg-warm-50 transition-colors shadow-lg"
            >
              Play Again
            </button>
          )}
        </div>
      )}
    </div>
  );
}
