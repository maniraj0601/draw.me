import { useState, useRef, useCallback, useEffect } from 'react';
import { predict, getModel } from '../lib/model';
import { WORDS } from '../lib/words';

const INTERVAL_MS = 500;

export default function usePrediction({ targetWord, onWin }) {
  const [predictions, setPredictions] = useState([]); // [{label, confidence}]
  const intervalRef = useRef(null);
  const hasEmittedWin = useRef(false);

  const startPredicting = useCallback((canvasRef) => {
    hasEmittedWin.current = false;
    intervalRef.current = setInterval(() => {
      const canvas = canvasRef.current;
      if (!canvas || !getModel()) return;

      const results = predict(canvas, WORDS);
      setPredictions(results);

      if (!hasEmittedWin.current && results.length > 0 && targetWord) {
        const top = results[0].label.toLowerCase().trim();
        if (top === targetWord.toLowerCase().trim()) {
          hasEmittedWin.current = true;
          onWin(results[0].label);
        }
      }
    }, INTERVAL_MS);
  }, [targetWord, onWin]);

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
