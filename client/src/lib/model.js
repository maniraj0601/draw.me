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
/**
 * Crop canvas to the bounding box of drawn pixels, then render into a 28x28
 * scratch canvas so the model sees a centred, zoomed-in sketch rather than
 * a tiny mark on a mostly-white 600x480 field.
 */
function canvasTo28x28(canvas) {
  const ctx = canvas.getContext('2d');
  const { width, height } = canvas;
  const d = ctx.getImageData(0, 0, width, height).data;

  let x0 = width, y0 = height, x1 = 0, y1 = 0, found = false;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) << 2;
      if (d[i] < 230 || d[i + 1] < 230 || d[i + 2] < 230) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
        found = true;
      }
    }
  }
  if (!found) return null;

  // 15% padding around the bounding box
  const pad = Math.max((x1 - x0) * 0.15, (y1 - y0) * 0.15, 4);
  const sx = Math.max(0, x0 - pad);
  const sy = Math.max(0, y0 - pad);
  const sw = Math.min(width  - sx, x1 - x0 + pad * 2);
  const sh = Math.min(height - sy, y1 - y0 + pad * 2);

  const scratch = document.createElement('canvas');
  scratch.width  = 28;
  scratch.height = 28;
  const sctx = scratch.getContext('2d');
  sctx.fillStyle = '#ffffff';
  sctx.fillRect(0, 0, 28, 28);

  // Fit into a 22x22 area (3px margin each side) preserving aspect ratio
  const scale = Math.min(22 / sw, 22 / sh);
  const dw = sw * scale;
  const dh = sh * scale;
  sctx.drawImage(canvas, sx, sy, sw, sh, (28 - dw) / 2, (28 - dh) / 2, dw, dh);
  return scratch;
}

export function predict(canvas) {
  if (!_model || _labels.length === 0) return [];

  const input = canvasTo28x28(canvas);
  if (!input) return []; // canvas is blank

  return tf.tidy(() => {
    const img = tf.browser.fromPixels(input, 1); // 1 channel = grayscale
    // Normalise 0-255 → 0-1, invert (QuickDraw: white bg = 0, black strokes = 1)
    const normalised = img.div(255.0).sub(1.0).mul(-1.0);
    const batched = normalised.expandDims(0); // shape [1, 28, 28, 1]

    const output = _model.predict(batched);
    const scores = Array.from(output.dataSync());

    return scores
      .map((confidence, i) => ({ label: _labels[i] || `class_${i}`, confidence }))
      .sort((a, b) => b.confidence - a.confidence)
      .slice(0, 5);
  });
}
