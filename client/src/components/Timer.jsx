export default function Timer({ seconds }) {
  const clamped = Math.max(0, seconds);
  const isUrgent = clamped <= 10;
  return (
    <div className={`font-black text-xl tabular-nums px-4 py-1 rounded-full ${isUrgent ? 'bg-red-500 text-white animate-pulse' : 'bg-gray-100 text-gray-700'}`}>
      ⏱ {String(Math.floor(clamped / 60)).padStart(2, '0')}:{String(clamped % 60).padStart(2, '0')}
    </div>
  );
}
