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

  test('clearCanvas fills entire canvas with white', () => {
    const { result } = renderHook(() => useCanvas());
    const canvas = makeCanvas();
    const ctx = canvas.getContext('2d');

    act(() => result.current.clearCanvas(canvas));

    // jest-canvas-mock tracks draw calls — verify fillStyle and full-canvas fillRect
    expect(ctx.fillStyle).toBe('#ffffff');
    const drawCalls = ctx.__getDrawCalls();
    const fillRectCall = drawCalls.find(
      (c) => c.type === 'fillRect' &&
             c.props.x === 0 && c.props.y === 0 &&
             c.props.width === canvas.width &&
             c.props.height === canvas.height
    );
    expect(fillRectCall).toBeDefined();
  });
});
