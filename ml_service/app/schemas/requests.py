from typing import Dict, Optional
from pydantic import BaseModel, Field


class FPGrowthRequest(BaseModel):
    min_support: float = Field(default=0.01, ge=0.001, le=0.5)
    min_confidence: float = Field(default=0.25, ge=0.05, le=1.0)
    max_len: int = Field(default=4, ge=2, le=6)


class TrainRegressionRequest(BaseModel):
    test_size: float = Field(default=0.2, ge=0.1, le=0.4)
    random_state: int = Field(default=42)


class RAGQueryRequest(BaseModel):
    query: str
    stock_code: Optional[str] = None
    top_k: int = Field(default=6, ge=1, le=20)


class AIChatRequest(BaseModel):
    message: str
    stock_code: Optional[str] = None


class DatasetProcessRequest(BaseModel):
    file_path: Optional[str] = None
    column_mapping: Optional[Dict[str, str]] = None
    force_reload: bool = False
