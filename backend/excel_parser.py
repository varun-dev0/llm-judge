import pandas as pd
from io import BytesIO
from typing import Optional
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side


REQUIRED_COLUMNS = ["prompt", "expected_answer", "model_response"]
OPTIONAL_COLUMNS = ["id", "category", "additional_context", "difficulty"]


def parse_excel(file_content: bytes) -> list[dict]:
    """Parse uploaded Excel file into test cases."""
    df = pd.read_excel(BytesIO(file_content), engine="openpyxl")

    df.columns = [col.strip().lower().replace(" ", "_") for col in df.columns]

    missing_cols = [col for col in REQUIRED_COLUMNS if col not in df.columns]
    if missing_cols:
        raise ValueError(
            f"Missing required columns: {missing_cols}. "
            f"Required: {REQUIRED_COLUMNS}. Found: {list(df.columns)}"
        )

    df = df.dropna(subset=REQUIRED_COLUMNS)

    if df.empty:
        raise ValueError("No valid test cases found. Ensure required columns have values.")

    test_cases = []
    for idx, row in df.iterrows():
        case = {
            "id": row.get("id", idx + 1),
            "prompt": str(row["prompt"]).strip(),
            "expected_answer": str(row["expected_answer"]).strip(),
            "model_response": str(row["model_response"]).strip(),
            "category": str(row.get("category", "general")).strip() if pd.notna(row.get("category")) else "general",
            "additional_context": str(row.get("additional_context", "")).strip() if pd.notna(row.get("additional_context")) else "",
            "difficulty": str(row.get("difficulty", "medium")).strip() if pd.notna(row.get("difficulty")) else "medium",
        }
        test_cases.append(case)

    return test_cases


def generate_template() -> bytes:
    """Generate a sample Excel template for test cases."""
    wb = Workbook()
    ws = wb.active
    ws.title = "Test Cases"

    headers = ["ID", "Prompt", "Expected Answer", "Model Response", "Category", "Additional Context", "Difficulty"]
    header_font = Font(bold=True, color="FFFFFF", size=11)
    header_fill = PatternFill(start_color="2563EB", end_color="2563EB", fill_type="solid")
    thin_border = Border(
        left=Side(style="thin"),
        right=Side(style="thin"),
        top=Side(style="thin"),
        bottom=Side(style="thin"),
    )

    for col_idx, header in enumerate(headers, 1):
        cell = ws.cell(row=1, column=col_idx, value=header)
        cell.font = header_font
        cell.fill = header_fill
        cell.alignment = Alignment(horizontal="center", vertical="center")
        cell.border = thin_border

    sample_data = [
        [
            1,
            "What is the capital of France?",
            "The capital of France is Paris.",
            "Paris is the capital city of France.",
            "Geography",
            "",
            "Easy",
        ],
        [
            2,
            "Explain photosynthesis in simple terms.",
            "Photosynthesis is the process by which plants convert sunlight, water, and carbon dioxide into glucose and oxygen.",
            "Plants use sunlight to make food. They take in CO2 and water, then produce sugar and release oxygen.",
            "Science",
            "Target audience: middle school students",
            "Medium",
        ],
        [
            3,
            "Write a Python function to calculate factorial.",
            "def factorial(n):\n    if n <= 1:\n        return 1\n    return n * factorial(n-1)",
            "def factorial(n):\n    result = 1\n    for i in range(1, n+1):\n        result *= i\n    return result",
            "Coding",
            "Both recursive and iterative solutions are acceptable",
            "Medium",
        ],
        [
            4,
            "Summarize the key principles of SOLID in OOP.",
            "SOLID stands for: Single Responsibility, Open/Closed, Liskov Substitution, Interface Segregation, and Dependency Inversion principles.",
            "SOLID is about: 1) Each class does one thing, 2) Open for extension closed for modification, 3) Subtypes replaceable for base types, 4) Small focused interfaces, 5) Depend on abstractions.",
            "Software Engineering",
            "",
            "Hard",
        ],
    ]

    for row_idx, row_data in enumerate(sample_data, 2):
        for col_idx, value in enumerate(row_data, 1):
            cell = ws.cell(row=row_idx, column=col_idx, value=value)
            cell.border = thin_border
            cell.alignment = Alignment(vertical="top", wrap_text=True)

    col_widths = [6, 40, 50, 50, 20, 30, 12]
    for col_idx, width in enumerate(col_widths, 1):
        ws.column_dimensions[chr(64 + col_idx)].width = width

    instructions_ws = wb.create_sheet("Instructions")
    instructions = [
        ["LLM Judge - Test Case Template Instructions"],
        [""],
        ["Required Columns:"],
        ["  - Prompt: The input question or prompt given to the model"],
        ["  - Expected Answer: The ground truth or reference answer"],
        ["  - Model Response: The actual response from the model being evaluated"],
        [""],
        ["Optional Columns:"],
        ["  - ID: Unique identifier for each test case (auto-generated if missing)"],
        ["  - Category: Group test cases by topic (e.g., Geography, Coding, Science)"],
        ["  - Additional Context: Extra info for the judge (e.g., acceptable variations)"],
        ["  - Difficulty: Easy, Medium, or Hard (used for weighted scoring)"],
        [""],
        ["Notes:"],
        ["  - Column names are case-insensitive"],
        ["  - Spaces in column names are converted to underscores"],
        ["  - Rows with empty required fields are skipped"],
        ["  - Supported file format: .xlsx"],
    ]

    for row_idx, row in enumerate(instructions, 1):
        cell = instructions_ws.cell(row=row_idx, column=1, value=row[0] if row else "")
        if row_idx == 1:
            cell.font = Font(bold=True, size=14)
        elif row and row[0].endswith(":") and not row[0].startswith(" "):
            cell.font = Font(bold=True, size=11)

    instructions_ws.column_dimensions["A"].width = 80

    output = BytesIO()
    wb.save(output)
    return output.getvalue()


def generate_results_excel(results: list[dict], test_cases: list[dict]) -> bytes:
    """Generate an Excel file with evaluation results."""
    wb = Workbook()
    ws = wb.active
    ws.title = "Evaluation Results"

    has_rubric = any(r.get("rubric") for r in results)
    headers = [
        "Test Case ID", "Rubric", "Prompt", "Expected Answer", "Model Response",
        "Score", "Reasoning", "Strengths", "Weaknesses", "Status"
    ] if has_rubric else [
        "Test Case ID", "Prompt", "Expected Answer", "Model Response",
        "Score", "Reasoning", "Strengths", "Weaknesses", "Status"
    ]
    header_font = Font(bold=True, color="FFFFFF", size=11)
    header_fill = PatternFill(start_color="059669", end_color="059669", fill_type="solid")
    thin_border = Border(
        left=Side(style="thin"),
        right=Side(style="thin"),
        top=Side(style="thin"),
        bottom=Side(style="thin"),
    )

    for col_idx, header in enumerate(headers, 1):
        cell = ws.cell(row=1, column=col_idx, value=header)
        cell.font = header_font
        cell.fill = header_fill
        cell.alignment = Alignment(horizontal="center", vertical="center")
        cell.border = thin_border

    for row_idx, result in enumerate(results, 2):
        case = next(
            (c for c in test_cases if c.get("id") == result.get("test_case_id")),
            {}
        )
        if has_rubric:
            row_data = [
                result.get("test_case_id", ""),
                result.get("rubric", ""),
                case.get("prompt", ""),
                case.get("expected_answer", ""),
                case.get("model_response", ""),
                result.get("score", "N/A"),
                result.get("reasoning", ""),
                "; ".join(result.get("strengths", [])),
                "; ".join(result.get("weaknesses", [])),
                result.get("status", "unknown"),
            ]
        else:
            row_data = [
                result.get("test_case_id", ""),
                case.get("prompt", ""),
                case.get("expected_answer", ""),
                case.get("model_response", ""),
                result.get("score", "N/A"),
                result.get("reasoning", ""),
                "; ".join(result.get("strengths", [])),
                "; ".join(result.get("weaknesses", [])),
                result.get("status", "unknown"),
            ]
        for col_idx, value in enumerate(row_data, 1):
            cell = ws.cell(row=row_idx, column=col_idx, value=value)
            cell.border = thin_border
            cell.alignment = Alignment(vertical="top", wrap_text=True)

    summary_ws = wb.create_sheet("Summary")
    successful = [r for r in results if r.get("status") == "success"]
    scores = [r["score"] for r in successful if r.get("score") is not None]

    summary_data = [
        ["Evaluation Summary"],
        [""],
        ["Total Test Cases", len(results)],
        ["Successful Evaluations", len(successful)],
        ["Failed Evaluations", len(results) - len(successful)],
        [""],
        ["Score Statistics"],
        ["Average Score", round(sum(scores) / len(scores), 2) if scores else "N/A"],
        ["Min Score", min(scores) if scores else "N/A"],
        ["Max Score", max(scores) if scores else "N/A"],
        ["Median Score", sorted(scores)[len(scores) // 2] if scores else "N/A"],
    ]

    for row_idx, row in enumerate(summary_data, 1):
        for col_idx, value in enumerate(row, 1):
            cell = summary_ws.cell(row=row_idx, column=col_idx, value=value)
            if row_idx in [1, 7]:
                cell.font = Font(bold=True, size=12)
            if col_idx == 1 and row_idx > 2:
                cell.font = Font(bold=True)

    output = BytesIO()
    wb.save(output)
    return output.getvalue()
