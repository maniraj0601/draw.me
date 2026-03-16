import { useRef, useEffect } from 'react';
import useCanvas from '../hooks/useCanvas';

const BRUSH_SIZES = [
  { label: 'S', value: 2 },
  { label: 'M', value: 5 },
  { label: 'L', value: 10 },
];

export default function Canvas({ canvasRef: externalRef, onStrokeEnd, disabled }) {
  const internalRef = useRef(null);
  const canvasRef   = externalRef || internalRef;

  const { brushSize, setBrushSize, startDrawing, draw, stopDrawing, clearCanvas } = useCanvas();

  // Initialise white background
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }, [canvasRef]);

  const handleMouseDown  = e => startDrawing(e, canvasRef.current);
  const handleMouseMove  = e => { draw(e, canvasRef.current, brushSize); };
  const handleMouseUp    = () => { stopDrawing(); onStrokeEnd?.(); };
  const handleMouseLeave = () => { stopDrawing(); };

  const handleTouchStart = e => { e.preventDefault(); startDrawing(e, canvasRef.current); };
  const handleTouchMove  = e => { e.preventDefault(); draw(e, canvasRef.current, brushSize); };
  const handleTouchEnd   = () => { stopDrawing(); onStrokeEnd?.(); };

  return (
    <div className="flex flex-col gap-3 h-full">
      <canvas
        ref={canvasRef}
        width={600}
        height={480}
        className={`w-full h-full rounded-2xl border-4 border-dashed border-warm-400 bg-white touch-none ${disabled ? 'pointer-events-none opacity-60' : 'cursor-crosshair'}`}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseLeave}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      />
      {/* Toolbar */}
      <div className="flex items-center gap-3">
        <span className="text-sm font-bold text-gray-400 uppercase tracking-wider">Brush:</span>
        {BRUSH_SIZES.map(({ label, value }) => (
          <button
            key={value}
            onClick={() => setBrushSize(value)}
            className={`w-9 h-9 rounded-lg font-black text-sm transition-colors ${brushSize === value ? 'bg-warm-500 text-white' : 'bg-warm-100 text-warm-700 hover:bg-warm-200'}`}
          >
            {label}
          </button>
        ))}
        <button
          onClick={() => clearCanvas(canvasRef.current)}
          disabled={disabled}
          className="ml-auto bg-gray-100 hover:bg-gray-200 disabled:opacity-40 text-gray-600 font-bold rounded-lg px-4 py-2 text-sm transition-colors"
        >
          Clear
        </button>
      </div>
    </div>
  );
}
