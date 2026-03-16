export const WORDS = [
  'airplane', 'apple', 'axe', 'banana', 'bicycle',
  'bird', 'book', 'bridge', 'bus', 'butterfly',
  'cake', 'camera', 'car', 'cat', 'chair',
  'clock', 'cloud', 'coffee_cup', 'compass', 'computer',
  'crown', 'cup', 'diamond', 'dog', 'door',
  'duck', 'ear', 'elephant', 'envelope', 'eye',
  'face', 'fan', 'fish', 'stop_sign', 'flashlight',
  'flower', 'foot', 'fork', 'frog', 'guitar',
  'hammer', 'hand', 'hat', 'helicopter', 'horse',
  'house', 'key', 'knife', 'ladder', 'floor_lamp',
  'leaf', 'lightning', 'lion', 'lipstick', 'mailbox',
  'microphone', 'moon', 'mountain', 'mouse', 'mushroom',
  'octopus', 'paintbrush', 'palm_tree', 'panda', 'pants',
  'paper_clip', 'pencil', 'pizza', 'canoe', 'rabbit',
  'rainbow', 'sailboat', 'scissors', 'shark', 'shoe',
  'skateboard', 'skull', 'snail', 'snake', 'snowflake',
  'sock', 'spider', 'star', 'sun', 'syringe',
  'table', 'telephone', 'tent', 'tiger', 'tooth',
  'traffic_light', 'tree', 'truck', 'umbrella', 'wristwatch',
  'watermelon', 'whale', 'windmill', 'wine_glass', 'zigzag'
];

/**
 * Format a model label for display: replace underscores with spaces, capitalize words.
 * e.g., "traffic_light" → "Traffic Light"
 */
export function displayLabel(label) {
  return label
    .replace(/_/g, ' ')
    .replace(/\b\w/g, c => c.toUpperCase());
}
