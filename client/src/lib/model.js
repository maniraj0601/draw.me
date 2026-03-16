import * as tf from '@tensorflow/tfjs';

// QuickDraw TFJS model — 345 sketch categories, 28x28 grayscale input.
// Model files live in client/public/model/model.json (+ .bin weight shards).
// The model's final layer must be softmax-normalized (confidence values in [0,1]).
// Override with VITE_MODEL_URL env var to point to a CDN-hosted model.json.
const MODEL_URL = import.meta.env.VITE_MODEL_URL || '/model/model.json';

let _modelPromise = null;
let _model = null;

export function loadModel() {
  if (!_modelPromise) {
    _modelPromise = tf.loadLayersModel(MODEL_URL).then((m) => {
      _model = m;
      return m;
    });
  }
  return _modelPromise;
}

export function getModel() {
  return _model;
}

/**
 * Run inference on a canvas element.
 * Returns array of { label, confidence } sorted by confidence desc.
 *
 * @param {HTMLCanvasElement} canvas
 * @param {string[]} labels - class labels matching model output indices
 * @returns {{ label: string, confidence: number }[]}
 */
export function predict(canvas, labels) {
  if (!_model) return [];

  return tf.tidy(() => {
    const img = tf.browser.fromPixels(canvas, 1); // 1 channel = grayscale
    const resized = tf.image.resizeBilinear(img, [28, 28]);
    // Normalise 0-255 → 0-1, invert (QuickDraw: white bg = 0, black strokes = 1)
    const normalised = resized.div(255.0).sub(1.0).mul(-1.0);
    const batched = normalised.expandDims(0); // shape [1, 28, 28, 1]

    const output = _model.predict(batched);
    const scores = Array.from(output.dataSync());
    // tf.tidy() disposes all tensors created within it on exit — no manual dispose needed

    return scores
      .map((confidence, i) => ({ label: labels[i] || `class_${i}`, confidence }))
      .sort((a, b) => b.confidence - a.confidence)
      .slice(0, 5);
  });
}
