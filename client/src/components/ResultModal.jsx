import { useEffect, useState } from 'react';

export default function ResultModal({ result, playerName }) {
  const [countdown, setCountdown] = useState(3);

  useEffect(() => {
    if (!result) return;
    setCountdown(3);
    const t = setInterval(() => {
      setCountdown(n => {
        if (n <= 1) { clearInterval(t); return 0; }
        return n - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [result]);

  if (!result) return null;

  const isWinner   = result.winner === playerName;
  const isTimeout  = result.winner === null;
  const scores     = Object.entries(result.scores || {});

  return (
    <div className="fixed inset-0 bg-warm-500/90 flex flex-col items-center justify-center z-50 font-display">
      {/* Result message */}
      <div className="text-center mb-6">
        {isTimeout ? (
          <>
            <p className="text-6xl mb-3">⏱</p>
            <h2 className="text-4xl font-black text-white">Time's up!</h2>
            <p className="text-white/80 font-semibold mt-2">No winner this round. The word was <strong>{result.word.replace(/_/g, ' ')}</strong>.</p>
          </>
        ) : isWinner ? (
          <>
            <p className="text-6xl mb-3">🎉</p>
            <h2 className="text-4xl font-black text-white">You got it!</h2>
            <p className="text-white/80 font-semibold mt-2">The word was <strong>{result.word.replace(/_/g, ' ')}</strong></p>
          </>
        ) : (
          <>
            <p className="text-6xl mb-3">😅</p>
            <h2 className="text-4xl font-black text-white">{result.winner} wins this round!</h2>
            <p className="text-white/80 font-semibold mt-2">The word was <strong>{result.word.replace(/_/g, ' ')}</strong></p>
          </>
        )}
      </div>

      {/* Scores */}
      <div className="flex gap-6 mb-8">
        {scores.map(([name, score]) => (
          <div key={name} className="bg-white/20 rounded-2xl px-6 py-4 text-center">
            <p className="text-white/80 font-bold text-sm">{name}{name === playerName ? ' (You)' : ''}</p>
            <p className="text-white font-black text-4xl">{score}</p>
          </div>
        ))}
      </div>

      {/* Countdown to next round */}
      <p className="text-white/80 font-semibold">
        Next round in <span className="font-black text-white text-xl">{countdown}</span>...
      </p>
    </div>
  );
}
