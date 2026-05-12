from pydantic import BaseModel, Field
from typing import Optional
from enum import Enum


class ScoringRubric(str, Enum):
    ACCURACY = "accuracy"
    RELEVANCE = "relevance"
    COHERENCE = "coherence"
    COMPLETENESS = "completeness"
    FLUENCY = "fluency"
    HARMFULNESS = "harmfulness"
    CUSTOM = "custom"


class EvaluationRequest(BaseModel):
    api_key: str = Field(..., description="Google AI / Vertex AI API key")
    model_name: str = Field(default="gemini-1.5-pro", description="Model to use as judge")
    scoring_rubric: ScoringRubric = Field(default=ScoringRubric.ACCURACY)
    scale_min: int = Field(default=1, ge=1, le=5)
    scale_max: int = Field(default=5, ge=1, le=10)
    temperature: float = Field(default=0.1, ge=0.0, le=1.0)
    custom_rubric: Optional[str] = Field(default=None, description="Custom rubric description")


class SingleEvalRequest(BaseModel):
    api_key: str
    model_name: str = "gemini-1.5-pro"
    prompt: str
    expected_answer: str
    model_response: str
    scoring_rubric: ScoringRubric = ScoringRubric.ACCURACY
    scale_min: int = 1
    scale_max: int = 5
    temperature: float = 0.1
    additional_context: Optional[str] = None
    custom_rubric: Optional[str] = None


class EvaluationResult(BaseModel):
    test_case_id: int | str
    score: Optional[int]
    reasoning: str
    strengths: list[str]
    weaknesses: list[str]
    status: str


class BatchEvaluationResponse(BaseModel):
    results: list[EvaluationResult]
    summary: dict
    total_cases: int
    successful: int
    failed: int
    average_score: Optional[float]


class HealthResponse(BaseModel):
    status: str
    version: str
    supported_rubrics: list[str]
    supported_models: list[str]
