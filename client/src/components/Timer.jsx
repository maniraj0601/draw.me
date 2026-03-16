export default function Timer({ seconds }) {
  const clamped  = Math.max(0, seconds);
  const isUrgent = clamped <= 10;
  const mm = String(Math.floor(clamped / 60)).padStart(2, '0');
  const ss = String(clamped % 60).padStart(2, '0');
  return (
    <div className={`font-black text-sm sm:text-xl tabular-nums px-2.5 sm:px-4 py-1 rounded-full shrink-0
      ${isUrgent ? 'bg-red-500 text-white animate-pulse' : 'bg-gray-100 text-gray-700'}`}>
      ⏱ {mm}:{ss}
    </div>
  );
}
