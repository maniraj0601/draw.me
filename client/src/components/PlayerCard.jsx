export default function PlayerCard({ name, score, isYou }) {
  return (
    <div className={`flex items-center gap-3 rounded-xl px-4 py-3 font-bold ${isYou ? 'bg-green-100 text-green-800' : 'bg-red-50 text-red-700'}`}>
      <span className="text-lg">{isYou ? '🧑' : '👤'}</span>
      <span className="flex-1 truncate">{name}{isYou ? ' (You)' : ''}</span>
      <span className="text-2xl font-black">{score}</span>
    </div>
  );
}
