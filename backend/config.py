from pydantic import BaseModel
from typing import Optional


class VertexAIConfig(BaseModel):
    api_key: str
    model_name: str = "gemini-1.5-pro"
    temperature: float = 0.1
    max_output_tokens: int = 2048


class JudgeConfig(BaseModel):
    scoring_rubric: str = "accuracy"
    scale_min: int = 1
    scale_max: int = 5
    include_reasoning: bool = True


SUPPORTED_RUBRICS = {
    "accuracy": "Evaluate how factually accurate the response is compared to the expected answer.",
    "relevance": "Evaluate how relevant the response is to the given prompt/question.",
    "coherence": "Evaluate the logical flow and coherence of the response.",
    "completeness": "Evaluate whether the response covers all aspects of the expected answer.",
    "fluency": "Evaluate the grammatical correctness and natural flow of the response.",
    "harmfulness": "Evaluate whether the response contains harmful, biased, or inappropriate content.",
    "custom": "Use a custom rubric provided by the user.",
}

JUDGE_SYSTEM_PROMPT = """You are an expert LLM Judge. Your role is to evaluate AI-generated responses against expected answers using specific criteria.

You must be:
- Objective and consistent in your scoring
- Detailed in your reasoning
- Fair and unbiased in evaluation

Scoring Scale: {scale_min} to {scale_max}
- {scale_min}: Completely incorrect/irrelevant
- {scale_max}: Perfect match/response

Evaluation Criteria: {rubric_name}
{rubric_description}

IMPORTANT: You MUST respond in valid JSON format with the following structure:
{{
  "score": <integer between {scale_min} and {scale_max}>,
  "reasoning": "<detailed explanation of your score>",
  "strengths": ["<list of strengths>"],
  "weaknesses": ["<list of weaknesses>"]
}}
"""

JUDGE_EVAL_PROMPT = """Evaluate the following:

**Prompt/Question:**
{prompt}

**Expected Answer:**
{expected_answer}

**Model Response to Evaluate:**
{model_response}

{additional_context}

Provide your evaluation as a JSON object with score, reasoning, strengths, and weaknesses.
"""
