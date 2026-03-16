#!/usr/bin/env bash
# Downloads the ml5.js DoodleNet QuickDraw model to client/public/model/
# Source: https://cdn.jsdelivr.net/gh/ml5js/ml5-data-and-models@master/models/doodlenet/

set -e
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
MODEL_DIR="$SCRIPT_DIR/../client/public/model"
mkdir -p "$MODEL_DIR"

BASE="https://cdn.jsdelivr.net/gh/ml5js/ml5-data-and-models@master/models/doodlenet"

echo "Downloading model.json..."
curl -L "$BASE/model.json" -o "$MODEL_DIR/model.json"

echo "Downloading class labels..."
curl -L "$BASE/class_names.txt" -o "$MODEL_DIR/class_names.txt"

echo "Downloading weight shard..."
# Detect shard filename from model.json
SHARD=$(python3 -c "
import json
m = json.load(open('$MODEL_DIR/model.json'))
for entry in m.get('weightsManifest', []):
    for p in entry.get('paths', []):
        print(p)
        break
    break
" 2>/dev/null || echo "group1-shard1of1.bin")

echo "Shard: $SHARD"
curl -L "$BASE/$SHARD" -o "$MODEL_DIR/$SHARD"

echo "Done. Model downloaded to $MODEL_DIR"
ls -lh "$MODEL_DIR"
