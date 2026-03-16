import { useState, useRef, useCallback, useEffect } from 'react';
import { predict, getModel } from '../lib/model';
import { WORDS } from '../lib/words';

const INTERVAL_MS = 500;

export default function usePrediction({ targetWord, onWin }) {
  const [predictions, setPredictions] = useState([]);
  const intervalRef = useRef(null);
  const hasEmittedWin = useRef(false);
  const targetWordRef = useRef(targetWord);
  const onWinRef = useRef(onWin);

  // Keep refs current on every render — no stale closures in interval callback
  targetWordRef.current = targetWord;
  onWinRef.current = onWin;

  const startPredicting = useCallback((canvasRef) => {
    hasEmittedWin.current = false;
    clearInterval(intervalRef.current); // clear any lingering interval from prev round
    intervalRef.current = setInterval(() => {
      const canvas = canvasRef.current;
      if (!canvas || !getModel()) return;

      const results = predict(canvas, WORDS);
      setPredictions(results);

      if (!hasEmittedWin.current && results.length > 0 && targetWordRef.current) {
        const top = results[0].label.toLowerCase().trim();
        if (top === targetWordRef.current.toLowerCase().trim()) {
          hasEmittedWin.current = true;
          onWinRef.current(results[0].label);
        }
      }
    }, INTERVAL_MS);
  }, []); // no deps — reads from refs, always stable

  const stopPredicting = useCallback(() => {
    clearInterval(intervalRef.current);
    intervalRef.current = null;
    setPredictions([]);
    hasEmittedWin.current = false;
  }, []);

  // Clear interval on unmount
  useEffect(() => {
    return () => {
      clearInterval(intervalRef.current);
    };
  }, []);

  return { predictions, startPredicting, stopPredicting };
}
