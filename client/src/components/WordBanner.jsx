export default function WordBanner({ word, round, targetWins }) {
  return (
    <div className="flex items-center gap-4">
      <span className="text-sm font-bold text-gray-400 uppercase tracking-wider">
        Round {round} of {targetWins}
      </span>
      <span className="bg-warm-500 text-white font-black text-xl px-5 py-1 rounded-full tracking-widest uppercase shadow">
        {word.replace(/_/g, ' ')}
      </span>
    </div>
  );
}
