import { describe, test, expect, vi, beforeEach } from 'vitest';

vi.mock('@tensorflow/tfjs', () => ({
  loadLayersModel: vi.fn(),
  browser: { fromPixels: vi.fn() },
  tidy: vi.fn((fn) => fn()),
  dispose: vi.fn(),
  image: { resizeBilinear: vi.fn() },
  expandDims: vi.fn(),
}));

// Mock fetch for class_names.txt
global.fetch = vi.fn();

beforeEach(() => {
  vi.resetModules();
  vi.clearAllMocks();
});

describe('model loader', () => {
  test('loadModel resolves with a model object', async () => {
    const tf = await import('@tensorflow/tfjs');
    tf.loadLayersModel.mockResolvedValueOnce({ predict: vi.fn() });
    global.fetch.mockResolvedValueOnce({ text: () => Promise.resolve('cat\ndog\nfish') });

    const { loadModel } = await import('../model');
    const model = await loadModel();
    expect(model).toHaveProperty('predict');
  });

  test('loadModel caches — returns same instance and calls tf.loadLayersModel only once', async () => {
    const tf = await import('@tensorflow/tfjs');
    const fakeModel = { predict: vi.fn() };
    tf.loadLayersModel.mockResolvedValue(fakeModel);
    global.fetch.mockResolvedValue({ text: () => Promise.resolve('cat\ndog') });

    const { loadModel } = await import('../model');
    const first = await loadModel();
    const second = await loadModel();
    expect(first).toBe(second);
    expect(tf.loadLayersModel).toHaveBeenCalledTimes(1);
  });

  test('getModel returns null before loadModel is called', async () => {
    const { getModel } = await import('../model');
    expect(getModel()).toBeNull();
  });
});

describe('predict', () => {
  test('returns empty array when model not loaded', async () => {
    const { predict } = await import('../model');
    const canvas = document.createElement('canvas');
    canvas.width = 28; canvas.height = 28;
    expect(predict(canvas)).toEqual([]);
  });

  test('returns top 5 predictions sorted by confidence desc', async () => {
    const tf = await import('@tensorflow/tfjs');
    const scores = new Float32Array([0.1, 0.7, 0.2]);
    tf.loadLayersModel.mockResolvedValueOnce({
      predict: vi.fn().mockReturnValue({ dataSync: () => scores }),
    });
    tf.tidy.mockImplementation(fn => fn());
    const tensorChain = {
      div: vi.fn().mockReturnThis(),
      sub: vi.fn().mockReturnThis(),
      mul: vi.fn().mockReturnThis(),
      expandDims: vi.fn().mockReturnThis(),
    };
    tf.browser.fromPixels.mockReturnValue(tensorChain);
    tf.image.resizeBilinear.mockReturnValue(tensorChain);
    global.fetch.mockResolvedValueOnce({ text: () => Promise.resolve('cat\ndog\nfish') });

    const { loadModel, predict } = await import('../model');
    await loadModel();
    const canvas = document.createElement('canvas');
    const results = predict(canvas);
    expect(results[0].confidence).toBeGreaterThanOrEqual(results[1]?.confidence ?? 0);
  });
});
