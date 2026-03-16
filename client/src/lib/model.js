import * as tf from '@tensorflow/tfjs';

// ml5.js DoodleNet — 345 QuickDraw sketch categories, 28x28 grayscale input.
// Model files live in client/public/model/ (run scripts/download-model.sh to download).
// Labels are loaded from class_names.txt alongside the model.
const MODEL_URL = import.meta.env.VITE_MODEL_URL || '/model/model.json';
const LABELS_URL = MODEL_URL.replace('model.json', 'class_names.txt');

let _modelPromise = null;
let _model = null;
let _labels = []; // all 345 class labels

export function loadModel() {
  if (!_modelPromise) {
    _modelPromise = Promise.all([
      tf.loadLayersModel(MODEL_URL),
      fetch(LABELS_URL).then(r => r.text()).then(t => t.trim().split('\n')),
    ]).then(([model, labels]) => {
      _model = model;
      _labels = labels;
      return model;
    });
  }
  return _modelPromise;
}

export function getModel() {
  return _model;
}

export function getLabels() {
  return _labels;
}

/**
 * Run inference on a canvas element.
 * Returns array of { label, confidence } sorted by confidence desc (top 5).
 * Uses the full 345-class label set for correct index mapping.
 *
 * @param {HTMLCanvasElement} canvas
 * @returns {{ label: string, confidence: number }[]}
 */
export function predict(canvas) {
  if (!_model || _labels.length === 0) return [];

  return tf.tidy(() => {
    const img = tf.browser.fromPixels(canvas, 1); // 1 channel = grayscale
    const resized = tf.image.resizeBilinear(img, [28, 28]);
    // Normalise 0-255 → 0-1, invert (QuickDraw: white bg = 0, black strokes = 1)
    const normalised = resized.div(255.0).sub(1.0).mul(-1.0);
    const batched = normalised.expandDims(0); // shape [1, 28, 28, 1]

    const output = _model.predict(batched);
    const scores = Array.from(output.dataSync());
    // tf.tidy() disposes all tensors created within it on exit

    return scores
      .map((confidence, i) => ({ label: _labels[i] || `class_${i}`, confidence }))
      .sort((a, b) => b.confidence - a.confidence)
      .slice(0, 5);
  });
}
