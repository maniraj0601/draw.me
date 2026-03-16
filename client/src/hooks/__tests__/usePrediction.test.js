import { renderHook, act } from '@testing-library/react';
import { describe, test, expect, vi, beforeEach, afterEach } from 'vitest';

vi.mock('../../lib/model', () => ({
  predict: vi.fn(),
  getModel: vi.fn(),
}));
vi.mock('../../lib/words', () => ({ WORDS: ['cat', 'dog', 'bus'] }));

import { predict, getModel } from '../../lib/model';
import usePrediction from '../usePrediction';

beforeEach(() => {
  vi.useFakeTimers();
  getModel.mockReturnValue({}); // model is loaded
});
afterEach(() => {
  vi.useRealTimers();
  vi.clearAllMocks();
});

describe('usePrediction', () => {
  test('does not call predict before startPredicting', () => {
    renderHook(() => usePrediction({ targetWord: 'bus', onWin: vi.fn() }));
    vi.advanceTimersByTime(1000);
    expect(predict).not.toHaveBeenCalled();
  });

  test('calls predict every 500ms after startPredicting', () => {
    predict.mockReturnValue([{ label: 'cat', confidence: 0.9 }]);
    const { result } = renderHook(() => usePrediction({ targetWord: 'bus', onWin: vi.fn() }));
    const canvasRef = { current: document.createElement('canvas') };
    act(() => result.current.startPredicting(canvasRef));
    vi.advanceTimersByTime(1500);
    expect(predict.mock.calls.length).toBeGreaterThanOrEqual(3);
  });

  test('calls onWin when top prediction matches targetWord', () => {
    predict.mockReturnValue([{ label: 'bus', confidence: 0.95 }]);
    const onWin = vi.fn();
    const { result } = renderHook(() => usePrediction({ targetWord: 'bus', onWin }));
    const canvasRef = { current: document.createElement('canvas') };
    act(() => result.current.startPredicting(canvasRef));
    act(() => vi.advanceTimersByTime(500));
    expect(onWin).toHaveBeenCalledWith('bus');
  });

  test('calls onWin only once even across multiple intervals (hasEmittedWin guard)', () => {
    predict.mockReturnValue([{ label: 'bus', confidence: 0.95 }]);
    const onWin = vi.fn();
    const { result } = renderHook(() => usePrediction({ targetWord: 'bus', onWin }));
    const canvasRef = { current: document.createElement('canvas') };
    act(() => result.current.startPredicting(canvasRef));
    act(() => vi.advanceTimersByTime(2000));
    expect(onWin).toHaveBeenCalledTimes(1);
  });

  test('stopPredicting clears the interval', () => {
    predict.mockReturnValue([{ label: 'cat', confidence: 0.5 }]);
    const { result } = renderHook(() => usePrediction({ targetWord: 'bus', onWin: vi.fn() }));
    const canvasRef = { current: document.createElement('canvas') };
    act(() => result.current.startPredicting(canvasRef));
    act(() => result.current.stopPredicting());
    const callsBefore = predict.mock.calls.length;
    act(() => vi.advanceTimersByTime(2000));
    expect(predict.mock.calls.length).toBe(callsBefore);
  });
});
