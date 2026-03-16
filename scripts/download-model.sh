#!/usr/bin/env bash
# Downloads the QuickDraw TFJS model to client/public/model/
# Source: community TFJS conversion of Google's QuickDraw classifier

set -e
MODEL_DIR="$(dirname "$0")/../client/public/model"
mkdir -p "$MODEL_DIR"

BASE_URL="https://raw.githubusercontent.com/yining1023/doodle_model/master/model3"

echo "Downloading model.json..."
curl -L "$BASE_URL/model.json" -o "$MODEL_DIR/model.json"

echo "Downloading weight shards..."
for i in $(seq 1 10); do
  FILE="group1-shard${i}of10.bin"
  STATUS=$(curl -o "$MODEL_DIR/$FILE" -w "%{http_code}" -L --fail --silent "$BASE_URL/$FILE" 2>/dev/null || echo "404")
  if [ "$STATUS" = "404" ] || [ "$STATUS" = "000" ]; then
    rm -f "$MODEL_DIR/$FILE"
    echo "Shard $i not found, stopping."
    break
  fi
  echo "Downloaded $FILE"
done

echo "Model downloaded to $MODEL_DIR"
