import json
from google import genai
from google.genai import types
from typing import Optional
from .config import VertexAIConfig, JudgeConfig, JUDGE_SYSTEM_PROMPT, JUDGE_EVAL_PROMPT, SUPPORTED_RUBRICS


class VertexAIJudge:
    """Client for Google Gemini model (via API key) used as an LLM Judge."""

    def __init__(self, config: VertexAIConfig):
        self.config = config
        self.client = genai.Client(api_key=config.api_key)

    def evaluate(
        self,
        prompt: str,
        expected_answer: str,
        model_response: str,
        judge_config: JudgeConfig,
        additional_context: Optional[str] = None,
    ) -> dict:
        """Run a single evaluation using the LLM Judge."""
        rubric_name = judge_config.scoring_rubric
        rubric_description = SUPPORTED_RUBRICS.get(
            rubric_name, SUPPORTED_RUBRICS["accuracy"]
        )

        if rubric_name == "custom" and additional_context:
            rubric_description = additional_context
            additional_context = ""

        system_prompt = JUDGE_SYSTEM_PROMPT.format(
            scale_min=judge_config.scale_min,
            scale_max=judge_config.scale_max,
            rubric_name=rubric_name,
            rubric_description=rubric_description,
        )

        eval_prompt = JUDGE_EVAL_PROMPT.format(
            prompt=prompt,
            expected_answer=expected_answer,
            model_response=model_response,
            additional_context=f"**Additional Context:** {additional_context}" if additional_context else "",
        )

        response = self.client.models.generate_content(
            model=self.config.model_name,
            contents=eval_prompt,
            config=types.GenerateContentConfig(
                system_instruction=system_prompt,
                temperature=self.config.temperature,
                max_output_tokens=self.config.max_output_tokens,
                response_mime_type="application/json",
            ),
        )

        result = json.loads(response.text)

        result["score"] = max(
            judge_config.scale_min,
            min(judge_config.scale_max, int(result.get("score", judge_config.scale_min))),
        )

        return result

    def batch_evaluate(
        self,
        test_cases: list[dict],
        judge_config: JudgeConfig,
    ) -> list[dict]:
        """Evaluate multiple test cases."""
        results = []
        for i, case in enumerate(test_cases):
            try:
                result = self.evaluate(
                    prompt=case["prompt"],
                    expected_answer=case["expected_answer"],
                    model_response=case["model_response"],
                    judge_config=judge_config,
                    additional_context=case.get("additional_context"),
                )
                result["test_case_id"] = case.get("id", i + 1)
                result["status"] = "success"
                results.append(result)
            except Exception as e:
                results.append({
                    "test_case_id": case.get("id", i + 1),
                    "status": "error",
                    "error": str(e),
                    "score": None,
                    "reasoning": f"Evaluation failed: {str(e)}",
                    "strengths": [],
                    "weaknesses": [],
                })
        return results
