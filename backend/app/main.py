import asyncio
import json
import os
from typing import List

import spacy
from fastapi import FastAPI, HTTPException, APIRouter
from fastapi.middleware.cors import CORSMiddleware
from spacy.language import Language

from .models import (
    TrainingExample,
    SaveChangesRequest,
    SaveChangesResponse,
    AnalyzeRequest,
    AnalyzeResponse,
)

app = FastAPI(title="Training Data Editor API", version="1.0.0")

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# API router with /api prefix
router = APIRouter(prefix="/api")

# Data file path
DATA_FILE = os.environ.get(
    "DATA_FILE",
    "/Users/janimattiellonen/Documents/Development/sliding-window/training-data-editor/backend/data/training_data.json"
)

# Trained NER model path
MODEL_PATH = os.environ.get(
    "MODEL_PATH",
    "/Users/janimattiellonen/Documents/Development/sliding-window/training-data-editor/backend/output/model-best"
)

# In-memory storage
training_data: List[dict] = []

# NLP model for text analysis
nlp: Language | None = None

# Lock for preventing simultaneous file writes
file_lock = asyncio.Lock()


def load_data():
    """Load training data from JSON file."""
    global training_data
    if os.path.exists(DATA_FILE):
        with open(DATA_FILE, "r", encoding="utf-8") as f:
            training_data = json.load(f)
    else:
        training_data = []


def save_data():
    """Save training data to JSON file."""
    os.makedirs(os.path.dirname(DATA_FILE), exist_ok=True)
    with open(DATA_FILE, "w", encoding="utf-8") as f:
        json.dump(training_data, f, ensure_ascii=False, indent=2)


@app.on_event("startup")
async def startup_event():
    """Load data and NLP model on application startup."""
    global nlp
    load_data()
    print(f"Loading trained NER model from: {MODEL_PATH}")
    nlp = spacy.load(MODEL_PATH)
    print("NER model loaded successfully")


@app.get("/health")
async def health_check():
    """Health check endpoint."""
    return {"status": "healthy"}


@router.get("/training-data", response_model=List[TrainingExample])
async def get_all_training_data():
    """Get all training examples."""
    return training_data


@router.get("/training-data/{index}", response_model=TrainingExample)
async def get_training_example(index: int):
    """Get a specific training example by index."""
    if index < 0 or index >= len(training_data):
        raise HTTPException(status_code=404, detail="Training example not found")
    return training_data[index]


@router.patch("/training-data", response_model=SaveChangesResponse)
async def save_training_data_changes(request: SaveChangesRequest):
    """
    Save changes to training data.
    Accepts an array of changes, each containing an exampleIndex and updated entities.
    Uses file locking to prevent simultaneous writes.
    """
    async with file_lock:
        updated_count = 0
        errors = []

        for change in request.changes:
            if change.exampleIndex < 0 or change.exampleIndex >= len(training_data):
                errors.append(f"Index {change.exampleIndex} out of range")
                continue

            # Update the entities for this example
            training_data[change.exampleIndex]["entities"] = [
                list(entity) for entity in change.entities
            ]
            updated_count += 1

        if errors:
            if updated_count == 0:
                raise HTTPException(
                    status_code=400,
                    detail=f"All updates failed: {'; '.join(errors)}"
                )
            # Partial success - still save what we could
            save_data()
            return SaveChangesResponse(
                success=True,
                updatedCount=updated_count,
                message=f"Partial success. Errors: {'; '.join(errors)}"
            )

        # Save to file
        save_data()

        return SaveChangesResponse(
            success=True,
            updatedCount=updated_count,
            message="Changes saved successfully"
        )


@router.put("/training-data/{index}", response_model=TrainingExample)
async def update_training_example(index: int, example: TrainingExample):
    """Update a specific training example."""
    async with file_lock:
        if index < 0 or index >= len(training_data):
            raise HTTPException(status_code=404, detail="Training example not found")
        training_data[index] = example.model_dump()
        save_data()
        return training_data[index]


@router.post("/training-data", response_model=TrainingExample)
async def create_training_example(example: TrainingExample):
    """Add a new training example."""
    async with file_lock:
        training_data.append(example.model_dump())
        save_data()
        return example


@router.delete("/training-data/{index}")
async def delete_training_example(index: int):
    """Delete a training example by index."""
    async with file_lock:
        if index < 0 or index >= len(training_data):
            raise HTTPException(status_code=404, detail="Training example not found")
        deleted = training_data.pop(index)
        save_data()
        return {"message": "Training example deleted", "deleted": deleted}


@router.post("/training-data/reload")
async def reload_training_data():
    """Reload training data from file."""
    async with file_lock:
        load_data()
        return {"message": "Training data reloaded", "count": len(training_data)}


@router.post("/analyze", response_model=AnalyzeResponse)
async def analyze_text(request: AnalyzeRequest):
    """Analyze text and extract entities using the trained NER model."""
    if nlp is None:
        raise HTTPException(status_code=503, detail="NER model not loaded")

    doc = nlp(request.text)
    entities = [
        (ent.start_char, ent.end_char, ent.label_)
        for ent in doc.ents
    ]

    return AnalyzeResponse(text=request.text, entities=entities)


# Include the router
app.include_router(router)
