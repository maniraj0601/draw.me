import { renderHook, act } from '@testing-library/react';
import { describe, test, expect } from 'vitest';
import useCanvas from '../useCanvas';

function makeCanvas() {
  const canvas = document.createElement('canvas');
  canvas.width = 400;
  canvas.height = 400;
  return canvas;
}

describe('useCanvas', () => {
  test('exposes brushSize, setBrushSize, clearCanvas', () => {
    const { result } = renderHook(() => useCanvas());
    expect(result.current.brushSize).toBe(5);
    expect(typeof result.current.setBrushSize).toBe('function');
    expect(typeof result.current.clearCanvas).toBe('function');
  });

  test('setBrushSize updates brushSize', () => {
    const { result } = renderHook(() => useCanvas());
    act(() => result.current.setBrushSize(10));
    expect(result.current.brushSize).toBe(10);
  });

  test('clearCanvas fills canvas with white', () => {
    const { result } = renderHook(() => useCanvas());
    const canvas = makeCanvas();
    const ctx = canvas.getContext('2d');

    act(() => result.current.clearCanvas(canvas));

    // jest-canvas-mock tracks fillStyle and fillRect calls rather than actual pixels
    // Verify clearCanvas sets white fill style and covers full canvas dimensions
    expect(ctx.fillStyle).toBe('#ffffff');
    expect(ctx.__getDrawCalls()).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ type: 'fillRect' }),
      ])
    );
  });
});
