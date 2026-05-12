import json
from fastapi import FastAPI, UploadFile, File, HTTPException, Form
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from io import BytesIO
from typing import Optional

from .config import VertexAIConfig, JudgeConfig, SUPPORTED_RUBRICS
from .vertex_client import VertexAIJudge
from .excel_parser import parse_excel, generate_template, generate_results_excel
from .models import (
    SingleEvalRequest,
    EvaluationRequest,
    HealthResponse,
)

app = FastAPI(
    title="LLM Judge API",
    description="A general-purpose LLM Judge powered by Google Gemini (via API key). "
    "Upload test cases via Excel and evaluate model responses with configurable rubrics. "
    "Supports multi-rubric evaluation where each test case is judged on multiple criteria.",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health", response_model=HealthResponse)
async def health_check():
    """Health check endpoint with API metadata."""
    return HealthResponse(
        status="healthy",
        version="1.0.0",
        supported_rubrics=list(SUPPORTED_RUBRICS.keys()),
        supported_models=[
            "gemini-1.5-pro",
            "gemini-1.5-flash",
            "gemini-2.0-flash",
            "gemini-2.0-pro",
        ],
    )


@app.get("/rubrics")
async def get_rubrics():
    """Get all supported evaluation rubrics with descriptions."""
    return {"rubrics": SUPPORTED_RUBRICS}


@app.get("/template")
async def download_template():
    """Download the Excel template for test cases."""
    template_bytes = generate_template()
    return StreamingResponse(
        BytesIO(template_bytes),
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": "attachment; filename=llm_judge_template.xlsx"},
    )


@app.post("/evaluate/single")
async def evaluate_single(request: SingleEvalRequest):
    """Evaluate a single prompt-response pair on a single rubric."""
    try:
        vertex_config = VertexAIConfig(
            api_key=request.api_key,
            model_name=request.model_name,
            temperature=request.temperature,
        )
        judge_config = JudgeConfig(
            scoring_rubric=request.scoring_rubric.value,
            scale_min=request.scale_min,
            scale_max=request.scale_max,
        )

        judge = VertexAIJudge(vertex_config)
        result = judge.evaluate(
            prompt=request.prompt,
            expected_answer=request.expected_answer,
            model_response=request.model_response,
            judge_config=judge_config,
            additional_context=request.custom_rubric or request.additional_context,
        )
        result["test_case_id"] = "single"
        result["status"] = "success"
        return result

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/evaluate/batch")
async def evaluate_batch(
    file: UploadFile = File(..., description="Excel file with test cases"),
    api_key: str = Form(...),
    model_name: str = Form(default="gemini-1.5-pro"),
    scoring_rubrics: str = Form(default='["accuracy"]'),
    custom_rubrics: str = Form(default='[]'),
    scale_min: int = Form(default=1),
    scale_max: int = Form(default=5),
    temperature: float = Form(default=0.1),
):
    """Evaluate a batch of test cases. Supports multi-rubric evaluation."""
    if not file.filename.endswith((".xlsx", ".xls")):
        raise HTTPException(status_code=400, detail="Only .xlsx files are supported")

    try:
        rubrics_list = json.loads(scoring_rubrics)
    except (json.JSONDecodeError, TypeError):
        rubrics_list = ["accuracy"]

    try:
        custom_rubrics_list = json.loads(custom_rubrics)
    except (json.JSONDecodeError, TypeError):
        custom_rubrics_list = []

    custom_rubric_map = {r["value"]: r for r in custom_rubrics_list}

    try:
        content = await file.read()
        test_cases = parse_excel(content)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Failed to parse Excel file: {str(e)}")

    try:
        vertex_config = VertexAIConfig(
            api_key=api_key,
            model_name=model_name,
            temperature=temperature,
        )

        judge = VertexAIJudge(vertex_config)
        all_results = []

        for rubric in rubrics_list:
            actual_rubric = rubric
            additional_context = None

            if rubric in custom_rubric_map:
                cr = custom_rubric_map[rubric]
                actual_rubric = "custom"
                additional_context = f"{cr.get('label', rubric)}: {cr.get('desc', '')}"

            judge_config = JudgeConfig(
                scoring_rubric=actual_rubric,
                scale_min=scale_min,
                scale_max=scale_max,
            )

            for i, case in enumerate(test_cases):
                try:
                    ctx = additional_context or case.get("additional_context")
                    result = judge.evaluate(
                        prompt=case["prompt"],
                        expected_answer=case["expected_answer"],
                        model_response=case["model_response"],
                        judge_config=judge_config,
                        additional_context=ctx,
                    )
                    result["test_case_id"] = case.get("id", i + 1)
                    result["rubric"] = rubric
                    result["status"] = "success"
                    all_results.append(result)
                except Exception as e:
                    all_results.append({
                        "test_case_id": case.get("id", i + 1),
                        "rubric": rubric,
                        "status": "error",
                        "error": str(e),
                        "score": None,
                        "reasoning": f"Evaluation failed: {str(e)}",
                        "strengths": [],
                        "weaknesses": [],
                    })

        successful = [r for r in all_results if r.get("status") == "success"]
        scores = [r["score"] for r in successful if r.get("score") is not None]

        rubric_summaries = {}
        for rubric in rubrics_list:
            rubric_results = [r for r in all_results if r.get("rubric") == rubric and r.get("status") == "success"]
            rubric_scores = [r["score"] for r in rubric_results if r.get("score") is not None]
            rubric_summaries[rubric] = {
                "average_score": round(sum(rubric_scores) / len(rubric_scores), 2) if rubric_scores else None,
                "min_score": min(rubric_scores) if rubric_scores else None,
                "max_score": max(rubric_scores) if rubric_scores else None,
                "total": len(rubric_results),
            }

        return {
            "results": all_results,
            "rubrics_evaluated": rubrics_list,
            "rubric_summaries": rubric_summaries,
            "summary": {
                "average_score": round(sum(scores) / len(scores), 2) if scores else None,
                "min_score": min(scores) if scores else None,
                "max_score": max(scores) if scores else None,
                "score_distribution": {
                    str(i): scores.count(i) for i in range(scale_min, scale_max + 1)
                },
            },
            "total_cases": len(test_cases),
            "total_evaluations": len(all_results),
            "successful": len(successful),
            "failed": len(all_results) - len(successful),
            "average_score": round(sum(scores) / len(scores), 2) if scores else None,
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/evaluate/batch/download")
async def evaluate_batch_download(
    file: UploadFile = File(...),
    api_key: str = Form(...),
    model_name: str = Form(default="gemini-1.5-pro"),
    scoring_rubrics: str = Form(default='["accuracy"]'),
    custom_rubrics: str = Form(default='[]'),
    scale_min: int = Form(default=1),
    scale_max: int = Form(default=5),
    temperature: float = Form(default=0.1),
):
    """Evaluate batch and return results as downloadable Excel file."""
    if not file.filename.endswith((".xlsx", ".xls")):
        raise HTTPException(status_code=400, detail="Only .xlsx files are supported")

    try:
        rubrics_list = json.loads(scoring_rubrics)
    except (json.JSONDecodeError, TypeError):
        rubrics_list = ["accuracy"]

    try:
        custom_rubrics_list = json.loads(custom_rubrics)
    except (json.JSONDecodeError, TypeError):
        custom_rubrics_list = []

    custom_rubric_map = {r["value"]: r for r in custom_rubrics_list}

    try:
        content = await file.read()
        test_cases = parse_excel(content)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    try:
        vertex_config = VertexAIConfig(
            api_key=api_key,
            model_name=model_name,
            temperature=temperature,
        )

        judge = VertexAIJudge(vertex_config)
        all_results = []

        for rubric in rubrics_list:
            actual_rubric = rubric
            additional_context = None

            if rubric in custom_rubric_map:
                cr = custom_rubric_map[rubric]
                actual_rubric = "custom"
                additional_context = f"{cr.get('label', rubric)}: {cr.get('desc', '')}"

            judge_config = JudgeConfig(
                scoring_rubric=actual_rubric,
                scale_min=scale_min,
                scale_max=scale_max,
            )

            for i, case in enumerate(test_cases):
                try:
                    ctx = additional_context or case.get("additional_context")
                    result = judge.evaluate(
                        prompt=case["prompt"],
                        expected_answer=case["expected_answer"],
                        model_response=case["model_response"],
                        judge_config=judge_config,
                        additional_context=ctx,
                    )
                    result["test_case_id"] = case.get("id", i + 1)
                    result["rubric"] = rubric
                    result["status"] = "success"
                    all_results.append(result)
                except Exception as e:
                    all_results.append({
                        "test_case_id": case.get("id", i + 1),
                        "rubric": rubric,
                        "status": "error",
                        "error": str(e),
                        "score": None,
                        "reasoning": f"Evaluation failed: {str(e)}",
                        "strengths": [],
                        "weaknesses": [],
                    })

        result_bytes = generate_results_excel(all_results, test_cases)

        return StreamingResponse(
            BytesIO(result_bytes),
            media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            headers={"Content-Disposition": "attachment; filename=evaluation_results.xlsx"},
        )

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
