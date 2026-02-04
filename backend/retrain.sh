#!/bin/bash

# Retrain the NER model and reload it in Docker
# This script automates steps 3-5 from the README:
# 1. Convert edited JSON to spaCy format
# 2. Train the model
# 3. Restart Docker to load the new model

set -e  # Exit on any error

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

echo "=== Step 1/3: Converting JSON to spaCy format ==="
python prepare_training_data.py --from-json data/training_data.json --output data/training_data.spacy --split

if [ ! -f "data/training_data_train.spacy" ] || [ ! -f "data/training_data_dev.spacy" ]; then
    echo "Error: Training data files not created"
    exit 1
fi

echo ""
echo "=== Step 2/3: Training the model ==="
python -m spacy train config.cfg --output ./output \
    --paths.train ./data/training_data_train.spacy \
    --paths.dev ./data/training_data_dev.spacy

if [ ! -d "output/model-best" ]; then
    echo "Error: Model training failed - output/model-best not found"
    exit 1
fi

echo ""
echo "=== Step 3/3: Restarting Docker to load new model ==="
docker-compose restart

echo ""
echo "=== Done! ==="
echo "The new model has been trained and loaded."
echo "Model saved to: ./output/model-best"
