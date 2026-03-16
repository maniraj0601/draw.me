export default function PlayerCard({ name, score, isYou }) {
  return (
    <div className={`flex items-center gap-2 rounded-xl px-3 py-1.5 font-bold ${isYou ? 'bg-green-100 text-green-800' : 'bg-red-50 text-red-700'}`}>
      <span className="text-base">{isYou ? '🧑' : '👤'}</span>
      <span className="truncate max-w-[72px] sm:max-w-[120px] text-sm sm:text-base">
        {name}{isYou ? ' (You)' : ''}
      </span>
      <span className="text-xl sm:text-2xl font-black">{score}</span>
    </div>
  );
}
