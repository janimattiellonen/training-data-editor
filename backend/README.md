# PDGA NLP Backend

This directory contains the PDGA NLP model, training data editor backend, and search functionality.

## PDGA NLP Model

A custom NLP pipeline for extracting disc golf entities from Finnish PDGA rules text.

### Entity Types

| Entity Type | Description | Examples |
|-------------|-------------|----------|
| `RULE_REF` | Rule references | 801.01, 802.04.B |
| `PENALTY` | Penalty types | varoitus, rangaistusheitto |
| `AREA` | Playing areas | OB, drop zone, tiialue |
| `THROW_TYPE` | Types of throws | avausheitto, putti, varaheitto |
| `ROLE` | Roles in the game | kilpailunjohtaja, toimitsija |
| `EQUIPMENT` | Disc golf equipment | kiekko, mini, kori |
| `MEASUREMENT` | Distances and times | 10 metrin, 30 sekuntia |
| `GAME_CONCEPT` | Game concepts | lie, väylä, tukipiste |

### Usage

**Analyze a document:**

```bash
python pdga_nlp.py ../../docs/pdga.txt
```

**Interactive mode:**

```bash
python pdga_nlp.py --interactive
```

**Use in Python:**

```python
from pdga_nlp import load_pdga_model, extract_entities

nlp = load_pdga_model()
entities = extract_entities(nlp, "Pelaaja rikkoi sääntöä 802.04.B tiialueella.")

for ent in entities:
    print(f"[{ent['label']}] {ent['text']}")
```

## PDGA Rules Search

Search PDGA rules using natural language with semantic search and entity recognition.

### Quick Start

```bash
# 1. Load the PDGA rules into the database (from project root)
python load_chunks.py docs/pdga.txt

# 2. Search the rules (from this directory)
python pdga_search.py "Mitä tapahtuu kun kiekko menee OB:lle?"
```

### Search Examples

```bash
# Ask questions in Finnish
python pdga_search.py "Mikä on rangaistus heittoasentovirheestä?"

# Find rules about specific topics
python pdga_search.py "drop zone säännöt"

# Filter by entity type (only results with PENALTY entities)
python pdga_search.py "rangaistus" --entity-type PENALTY

# Get more results
python pdga_search.py "mando" --limit 10
```

### Interactive Mode

```bash
python pdga_search.py --interactive
```

In interactive mode:
- Type questions in Finnish
- Use `/help` for commands
- Use `/entities <text>` to analyze entities in text
- Use `/quit` to exit

### Search Options

| Option | Description |
|--------|-------------|
| `--limit N` | Return N results (default: 5) |
| `--entity-type TYPE` | Filter by entity type (can repeat) |
| `--interactive` | Interactive mode |
| `--analyze-only` | Only analyze query, don't search |
| `--no-highlight` | Disable entity highlighting |

---

## Training Data Editor Backend

FastAPI backend for persisting training data changes to JSON files.

## Prerequisites

- Docker
- Docker Compose

## Setup

1. Navigate to the backend directory:
   ```bash
   cd backend
   ```

2. Build and start the container:
   ```bash
   docker-compose up --build
   ```

   To run in detached mode (background):
   ```bash
   docker-compose up -d --build
   ```

3. The API will be available at `http://localhost:8987`

## Connecting the Frontend

The frontend expects the API at `http://localhost:8000/api` by default. To connect it to this backend, set the `VITE_API_URL` environment variable in the frontend:

```bash
# In frontend/.env or frontend/.env.local
VITE_API_URL=http://localhost:8987/api
```

## Accessing the Docker Container

### View logs
```bash
docker-compose logs -f
```

### Access container shell
```bash
docker-compose exec backend /bin/bash
```

### Stop the container
```bash
docker-compose down
```

### Restart the container
```bash
docker-compose restart
```

## API Endpoints

All endpoints are prefixed with `/api`.

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/health` | Health check (no /api prefix) |
| GET | `/api/training-data` | Get all training examples |
| GET | `/api/training-data/{index}` | Get specific example by index |
| PATCH | `/api/training-data` | Save changes to multiple examples |
| PUT | `/api/training-data/{index}` | Update specific example |
| POST | `/api/training-data` | Add new training example |
| DELETE | `/api/training-data/{index}` | Delete example by index |
| POST | `/api/training-data/reload` | Reload data from file |
| POST | `/api/analyze` | Analyze text and extract entities using the trained NER model |

### PATCH /api/training-data

Save changes to training data. Request body:

```json
{
  "changes": [
    {
      "exampleIndex": 0,
      "entities": [[0, 5, "LABEL"], [10, 15, "ANOTHER_LABEL"]]
    }
  ]
}
```

Response:

```json
{
  "success": true,
  "updatedCount": 1,
  "message": "Changes saved successfully"
}
```

### POST /api/analyze

Analyze text and extract entities using the trained NER model. Request body:

```json
{
  "text": "Pelaaja rikkoi sääntöä 802.04.B tiialueella."
}
```

Response:

```json
{
  "text": "Pelaaja rikkoi sääntöä 802.04.B tiialueella.",
  "entities": [[22, 30, "RULE_REF"], [31, 41, "AREA"]]
}
```

## Concurrency

The API uses asyncio locks to prevent simultaneous file writes, ensuring data integrity when multiple requests are made concurrently.

## Data Storage

Training data is stored in `data/training_data.json` and mounted as a Docker volume, so changes persist across container restarts.

## API Documentation

Once the server is running, access the interactive API documentation at:
- Swagger UI: `http://localhost:8987/docs`
- ReDoc: `http://localhost:8987/redoc`

## Training Custom NER Model

To improve entity recognition beyond patterns, you can train a custom NER model using the training data.

### 1. Generate training data as JSON

```bash
python prepare_training_data.py ../../docs/pdga.txt --output data/training_data.json --format json
```

### 2. Review and correct annotations

Use the Training Data Editor frontend to review and correct the annotations in `data/training_data.json`.

### Quick retrain (steps 3-5 combined)

After editing the training data, you can run all the following steps with a single command:

```bash
./retrain.sh
```

This script will convert the JSON to spaCy format, train the model, and restart Docker to load it.

### 3. Convert edited JSON to spaCy format

```bash
python prepare_training_data.py --from-json data/training_data.json --output data/training_data.spacy --split
```

### 4. Train the model

```bash
python -m spacy train config.cfg --output ./output \
    --paths.train ./data/training_data_train.spacy \
    --paths.dev ./data/training_data_dev.spacy
```

The trained model will be saved in `./output/model-best`.

### 5. Restart Docker to load the new model

**Important:** The Docker container loads the NER model into memory at startup. After retraining the model, you must restart the container to use the updated model:

```bash
docker-compose restart
```

Or:

```bash
docker-compose down
docker-compose up
```

### 6. Verify the trained model

Generate JSON from the trained model to compare with the pattern-based approach:

```bash
# Generate JSON using the trained model
python prepare_training_data.py ../../docs/pdga.txt --output trained_output.json --format json --model ./output/model-best

# Compare with the original pattern-based output
python prepare_training_data.py ../../docs/pdga.txt --output pattern_output.json --format json
```

### 7. Use the trained model

```python
import spacy

# Load your trained model
nlp = spacy.load("./output/model-best")

# Process text
doc = nlp("Pelaaja rikkoi sääntöä 802.04.B tiialueella.")
for ent in doc.ents:
    print(f"[{ent.label_}] {ent.text}")
```

### prepare_training_data.py Options

| Option | Description | Default |
|--------|-------------|---------|
| `--output`, `-o` | Output file path | training_data.spacy |
| `--format`, `-f` | Output format (spacy, json) | spacy |
| `--max-examples`, `-n` | Maximum number of examples | None |
| `--split` | Split into train/dev sets (80/20) | False |
| `--preview` | Preview N examples before saving | 0 |
| `--model` | Path to a trained spaCy model | None (uses pattern-based) |
| `--from-json` | Convert edited JSON to spaCy format | None |
