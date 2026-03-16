export default function Timer({ seconds }) {
  const isUrgent = seconds <= 10;
  return (
    <div className={`font-black text-xl tabular-nums px-4 py-1 rounded-full ${isUrgent ? 'bg-red-500 text-white animate-pulse' : 'bg-gray-100 text-gray-700'}`}>
      ⏱ {String(Math.floor(seconds / 60)).padStart(2, '0')}:{String(seconds % 60).padStart(2, '0')}
    </div>
  );
}
