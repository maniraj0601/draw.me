export default function Prediction({ predictions, opponentStatus }) {
  const top = predictions[0];
  const rest = predictions.slice(1, 4);

  return (
    <div className="flex flex-col gap-4 h-full">
      {/* AI prediction panel */}
      <div className="bg-warm-100 rounded-2xl p-4 flex-1">
        <p className="text-xs font-bold text-warm-700 uppercase tracking-widest mb-3">AI thinks...</p>
        {top ? (
          <>
            <p className="text-3xl font-black text-warm-800 leading-tight capitalize">{top.label.replace(/_/g, ' ')}</p>
            <p className="text-sm text-warm-600 font-semibold mt-1">
              {Math.round(top.confidence * 100)}% confident
            </p>
            <div className="flex flex-wrap gap-1 mt-3">
              {rest.map(p => (
                <span key={p.label} className="bg-warm-200 text-warm-700 text-xs font-bold px-2 py-1 rounded-full capitalize">
                  {p.label.replace(/_/g, ' ')}
                </span>
              ))}
            </div>
          </>
        ) : (
          <p className="text-warm-400 font-semibold text-sm">Start drawing...</p>
        )}
      </div>

      {/* Opponent status */}
      <div className="bg-gray-50 rounded-2xl p-4">
        <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-1">Opponent</p>
        <p className="font-bold text-gray-700">{opponentStatus || 'Drawing...'}</p>
      </div>
    </div>
  );
}
