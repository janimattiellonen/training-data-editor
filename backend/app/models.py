from pydantic import BaseModel
from typing import List, Tuple, Optional


# Entity annotation as tuple: [start, end, label]
EntityAnnotation = Tuple[int, int, str]


class TrainingExample(BaseModel):
    text: str
    entities: List[EntityAnnotation]


class ExampleChange(BaseModel):
    exampleIndex: int
    entities: List[EntityAnnotation]


class SaveChangesRequest(BaseModel):
    changes: List[ExampleChange]


class SaveChangesResponse(BaseModel):
    success: bool
    updatedCount: int
    message: Optional[str] = None


class AnalyzeRequest(BaseModel):
    text: str


class AnalyzeResponse(BaseModel):
    text: str
    entities: List[EntityAnnotation]
