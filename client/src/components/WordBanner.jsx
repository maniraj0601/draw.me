export default function WordBanner({ word, round, targetWins }) {
  return (
    <div className="flex items-center gap-2 sm:gap-3 min-w-0">
      <span className="text-xs sm:text-sm font-bold text-gray-400 uppercase tracking-wider whitespace-nowrap hidden sm:block">
        Round {round}/{targetWins}
      </span>
      <span className="bg-warm-500 text-white font-black text-sm sm:text-xl px-3 sm:px-5 py-1 rounded-full tracking-widest uppercase shadow whitespace-nowrap truncate max-w-[160px] sm:max-w-none">
        {word ? word.replace(/_/g, ' ') : '—'}
      </span>
    </div>
  );
}
