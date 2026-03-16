// 100 words that are exact class labels in the ml5.js DoodleNet model (345 classes)
const WORDS = [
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
 * Returns a new shuffled copy of the word list.
 * Use one shuffled copy per game session to prevent repeats.
 */
function getShuffledWords() {
  const copy = [...WORDS];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

module.exports = { WORDS, getShuffledWords };
