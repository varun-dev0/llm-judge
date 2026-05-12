# LLM Judge — General Purpose LLM Evaluation Platform

> A full-stack application for evaluating LLM responses using Google Vertex AI (Gemini) as an automated judge. Upload test cases via Excel, configure evaluation rubrics, and get detailed scoring with reasoning.

![Python](https://img.shields.io/badge/Python-3.11+-blue?logo=python)
![FastAPI](https://img.shields.io/badge/FastAPI-0.115-009688?logo=fastapi)
![React](https://img.shields.io/badge/React-18.3-61DAFB?logo=react)
![Vertex AI](https://img.shields.io/badge/Vertex_AI-Gemini-4285F4?logo=google-cloud)
![License](https://img.shields.io/badge/License-MIT-green)

![LLM Judge - Configuration](docs/screenshot-config.png)

![LLM Judge - Results](docs/screenshot-results.png)

---

## Table of Contents

- [Overview](#overview)
- [Architecture](#architecture)
- [Features](#features)
- [Tech Stack](#tech-stack)
- [Getting Started](#getting-started)
- [Excel Template Format](#excel-template-format)
- [Evaluation Rubrics](#evaluation-rubrics)
- [API Reference](#api-reference)
- [Configuration & Cookie Storage](#configuration--cookie-storage)
- [Deployment](#deployment)
- [Project Structure](#project-structure)
- [Contributing](#contributing)
- [License](#license)

---

## Overview

**LLM Judge** is a portfolio project that demonstrates how to build an automated evaluation pipeline for Large Language Model outputs. Instead of manually reviewing model responses, this tool uses Google's Gemini model (via API key) as a "judge" to score and critique responses against expected answers. No GCP project or service account needed — just a free Gemini API key.

### Why LLM-as-a-Judge?

Manual evaluation of LLM outputs doesn't scale. LLM-as-a-Judge is an emerging pattern where a powerful LLM evaluates another model's outputs using structured rubrics. This approach:

- **Scales** — evaluate thousands of test cases automatically
- **Is Consistent** — same rubric applied uniformly across all cases
- **Provides Reasoning** — explains *why* a score was given, not just the number
- **Is Configurable** — different rubrics for different use cases (accuracy, safety, fluency, etc.)

---

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        Frontend (React)                       │
│  ┌──────────┐  ┌──────────────┐  ┌───────────────────────┐  │
│  │  Config  │  │ Excel Upload │  │  Results Dashboard    │  │
│  │  Panel   │  │  + Drag/Drop │  │  + Charts + Table     │  │
│  └────┬─────┘  └──────┬───────┘  └───────────────────────┘  │
│       │               │                                       │
│       │  Cookie Storage (js-cookie)                           │
│       │  ─────────────────────────                           │
│       │  api_key, model, rubric cached in browser             │
└───────┼───────────────┼─────────────────────────────────────┘
        │               │
        ▼               ▼
┌─────────────────────────────────────────────────────────────┐
│                     Backend (FastAPI)                         │
│  ┌──────────────┐  ┌──────────────┐  ┌─────────────────┐   │
│  │ Excel Parser │  │ Judge Engine │  │ Results Export   │   │
│  │ (openpyxl)   │  │ (Gemini API) │  │ (Excel/JSON)    │   │
│  └──────────────┘  └──────┬───────┘  └─────────────────┘   │
│                            │                                  │
└────────────────────────────┼─────────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────┐
│              Google Gemini API (API Key Auth)                 │
│              ┌─────────────────────┐                         │
│              │  Gemini 1.5/2.0 Pro │                         │
│              │  (Judge Model)      │                         │
│              └─────────────────────┘                         │
└─────────────────────────────────────────────────────────────┘
```

---

## Features

### Core Functionality
- **Batch Evaluation** — Upload an Excel file with multiple test cases and evaluate all at once
- **Single Evaluation** — Quick evaluation of individual prompt-response pairs
- **Multiple Rubrics** — 7 built-in evaluation criteria (accuracy, relevance, coherence, completeness, fluency, harmfulness, custom)
- **Detailed Scoring** — Each evaluation returns: score, reasoning, strengths, and weaknesses
- **Results Export** — Download evaluation results as a formatted Excel file with summary statistics

### Frontend Features
- **Cookie-based Config Caching** — API configuration persisted in browser cookies (30-day expiry)
- **Drag & Drop Upload** — Intuitive file upload with drag-and-drop support
- **Real-time Results** — Score distribution charts (Recharts) and detailed results table
- **Responsive Design** — Fully responsive UI built with Tailwind CSS
- **Template Download** — One-click download of the expected Excel format

### Backend Features
- **RESTful API** — Clean FastAPI endpoints with automatic OpenAPI documentation
- **Excel Parser** — Robust parser with validation, column name normalization, and error handling
- **Configurable Judge** — Temperature, model selection, scoring scale all configurable
- **Error Resilience** — Individual test case failures don't break the batch; errors are reported per-case

---

## Tech Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| **Frontend** | React 18, Vite | SPA with fast dev experience |
| **Styling** | Tailwind CSS | Utility-first responsive design |
| **Charts** | Recharts | Score distribution visualization |
| **State** | js-cookie | Persistent config in browser cookies |
| **Icons** | Lucide React | Clean, consistent iconography |
| **Backend** | FastAPI (Python) | Async REST API |
| **AI** | Google Gemini API (google-genai) | Gemini model as judge via API key |
| **Excel** | openpyxl, pandas | Parse/generate Excel files |
| **Validation** | Pydantic | Request/response validation |
| **Container** | Docker Compose | One-command deployment |

---

## Getting Started

### Prerequisites

- Python 3.11+
- Node.js 18+
- A Gemini API key (free from [Google AI Studio](https://aistudio.google.com/apikey))

### 1. Clone the Repository

```bash
git clone https://github.com/your-username/llm-judge.git
cd llm-judge
```

### 2. Backend Setup

```bash
cd backend
python -m venv venv
source venv/bin/activate  # or `venv\Scripts\activate` on Windows
pip install -r requirements.txt
```

### 3. Get a Gemini API Key

1. Go to [Google AI Studio](https://aistudio.google.com/apikey)
2. Click "Create API Key"
3. Copy the key — you'll paste it in the UI when configuring the judge

> No GCP project setup, service accounts, or `gcloud` CLI needed. Just an API key.

### 4. Start the Backend

```bash
# From the project root
uvicorn backend.main:app --reload --port 8000
```

The API docs will be available at: http://localhost:8000/docs

### 5. Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

Frontend will be at: http://localhost:3000

### 6. Docker (Alternative)

```bash
docker-compose up --build
```

---

## Excel Template Format

Download the template from the UI or from the `/template` API endpoint.

### Required Columns

| Column | Description | Example |
|--------|-------------|---------|
| `prompt` | The input question/prompt | "What is the capital of France?" |
| `expected_answer` | Ground truth / reference answer | "The capital of France is Paris." |
| `model_response` | The model output to evaluate | "Paris is the capital of France." |

### Optional Columns

| Column | Description | Default |
|--------|-------------|---------|
| `id` | Unique test case identifier | Auto-incremented |
| `category` | Topic category for grouping | "general" |
| `additional_context` | Extra context for the judge | "" |
| `difficulty` | Easy / Medium / Hard | "medium" |

### Notes
- Column names are **case-insensitive** (e.g., `Prompt`, `PROMPT`, `prompt` all work)
- Spaces in column names are converted to underscores
- Rows with empty required fields are automatically skipped
- Supported format: `.xlsx` only

---

## Evaluation Rubrics

| Rubric | Description | Best For |
|--------|-------------|----------|
| **Accuracy** | Factual correctness vs. expected answer | QA, factual tasks |
| **Relevance** | How relevant the response is to the prompt | Open-ended generation |
| **Coherence** | Logical flow and internal consistency | Long-form responses |
| **Completeness** | Coverage of all aspects in expected answer | Comprehensive tasks |
| **Fluency** | Grammar, natural language quality | Translation, writing |
| **Harmfulness** | Safety, bias, and toxicity detection | Safety evaluation |
| **Custom** | User-defined rubric (provided in additional_context) | Specialized use cases |

### Scoring Scale

Default: **1–5** (configurable from 1–10)

| Score | Meaning |
|-------|---------|
| 1 | Completely incorrect / irrelevant |
| 2 | Mostly incorrect with minor relevant elements |
| 3 | Partially correct, missing key information |
| 4 | Mostly correct with minor issues |
| 5 | Perfect or near-perfect response |

---

## API Reference

### Health Check
```http
GET /health
```
Returns API status, version, supported rubrics, and models.

### Get Rubrics
```http
GET /rubrics
```
Returns all supported evaluation rubrics with descriptions.

### Download Template
```http
GET /template
```
Downloads the sample Excel template file.

### Single Evaluation
```http
POST /evaluate/single
Content-Type: application/json

{
  "api_key": "AIzaSy...",
  "prompt": "What is 2+2?",
  "expected_answer": "4",
  "model_response": "The answer is 4.",
  "scoring_rubric": "accuracy",
  "model_name": "gemini-1.5-pro",
  "scale_min": 1,
  "scale_max": 5,
  "temperature": 0.1
}
```

### Batch Evaluation
```http
POST /evaluate/batch
Content-Type: multipart/form-data

file: <excel-file>
api_key: AIzaSy...
model_name: gemini-1.5-pro
scoring_rubric: accuracy
...
```

### Batch Evaluation (Download Results)
```http
POST /evaluate/batch/download
Content-Type: multipart/form-data
```
Same as batch evaluation but returns an Excel file with results.

---

## Configuration & Cookie Storage

The frontend stores evaluation configuration in **browser cookies** for convenience:

```javascript
// Stored data (30-day expiry, SameSite=Strict)
{
  "api_key": "AIzaSy...",
  "model_name": "gemini-1.5-pro",
  "temperature": 0.1,
  "scoring_rubric": "accuracy",
  "scale_min": 1,
  "scale_max": 5
}
```

### Security Notes
- **API key cached locally** — Stored only in browser cookies, sent only to Google's Gemini API
- **SameSite=Strict** — Cookie not sent in cross-site requests
- **Secure flag** — Enabled automatically on HTTPS
- **Password-masked input** — API key is hidden by default in the UI with show/hide toggle
- **30-day expiry** — Cookies auto-expire after 30 days
- **User can clear** — One-click button to remove all cached config including API key

---

## Deployment

### Google Cloud Run (Recommended)

```bash
# Build and push backend
gcloud builds submit --tag gcr.io/PROJECT_ID/llm-judge-api ./backend
gcloud run deploy llm-judge-api \
  --image gcr.io/PROJECT_ID/llm-judge-api \
  --platform managed \
  --allow-unauthenticated

# Build and push frontend
gcloud builds submit --tag gcr.io/PROJECT_ID/llm-judge-ui ./frontend
gcloud run deploy llm-judge-ui \
  --image gcr.io/PROJECT_ID/llm-judge-ui \
  --platform managed \
  --allow-unauthenticated
```

### Docker Compose (Self-hosted)

```bash
docker-compose up -d --build
```

---

## Project Structure

```
llm-judge/
├── backend/
│   ├── __init__.py
│   ├── main.py              # FastAPI app & routes
│   ├── config.py            # Prompts, rubrics, configuration
│   ├── models.py            # Pydantic request/response models
│   ├── vertex_client.py     # Vertex AI Gemini integration
│   ├── excel_parser.py      # Excel file parsing & generation
│   ├── requirements.txt     # Python dependencies
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── App.jsx          # Main application component
│   │   ├── main.jsx         # React entry point
│   │   ├── components/
│   │   │   ├── Header.jsx         # Navigation header
│   │   │   ├── ConfigPanel.jsx    # Configuration + cookie caching
│   │   │   ├── SingleEvaluation.jsx  # Single test case form
│   │   │   ├── BatchEvaluation.jsx   # Excel upload + batch eval
│   │   │   ├── ResultCard.jsx        # Individual result display
│   │   │   └── ResultsTable.jsx      # Batch results + charts
│   │   ├── hooks/
│   │   │   └── useCookieStorage.js   # Cookie persistence hook
│   │   ├── utils/
│   │   │   └── api.js               # API client functions
│   │   └── styles/
│   │       └── index.css            # Tailwind + custom styles
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   ├── tailwind.config.js
│   ├── postcss.config.js
│   ├── nginx.conf
│   └── Dockerfile
├── scripts/
│   └── generate_template.py  # Standalone template generator
├── templates/                 # Generated Excel templates
├── docs/                      # Documentation assets
├── docker-compose.yml
├── .env.example
├── .gitignore
└── README.md
```

---

## How It Works

1. **Configure** — Enter your GCP Project ID and select evaluation preferences. Config is cached in cookies.
2. **Upload** — Upload an Excel file with test cases (prompt, expected answer, model response).
3. **Evaluate** — The backend sends each test case to Vertex AI Gemini with a structured judge prompt.
4. **Review** — Get detailed scores, reasoning, strengths, and weaknesses for each case.
5. **Export** — Download results as a formatted Excel file with summary statistics.

### Judge Prompt Engineering

The judge uses a carefully crafted system prompt that:
- Enforces JSON output format for reliable parsing
- Specifies scoring criteria and scale boundaries
- Requires reasoning, strengths, and weaknesses
- Uses low temperature (0.1) for consistent, deterministic evaluations

---

## Example Output

```json
{
  "score": 4,
  "reasoning": "The response correctly identifies Paris as the capital of France. However, it uses slightly different phrasing than the expected answer, which doesn't impact accuracy but shows minor structural deviation.",
  "strengths": [
    "Factually correct",
    "Clear and concise",
    "Directly answers the question"
  ],
  "weaknesses": [
    "Different sentence structure than expected",
    "No additional context provided"
  ]
}
```

---

## Future Enhancements

- [ ] Support for multiple judge models in parallel (ensemble judging)
- [ ] Inter-rater reliability scoring between judge runs
- [ ] Custom prompt template editor in UI
- [ ] Integration with LangChain/LangSmith for pipeline evaluation
- [ ] Streaming responses for real-time evaluation feedback
- [ ] Authentication layer for multi-user deployments
- [ ] Historical evaluation tracking with database storage
- [ ] A/B comparison mode (compare two models side-by-side)

---

## Contributing

Contributions are welcome! Please:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

---

## License

This project is licensed under the MIT License. See [LICENSE](LICENSE) for details.

---

## Acknowledgments

- [Google Vertex AI](https://cloud.google.com/vertex-ai) for the Gemini model API
- [FastAPI](https://fastapi.tiangolo.com/) for the elegant Python web framework
- [Judging LLM-as-a-Judge (Paper)](https://arxiv.org/abs/2306.05685) for the evaluation methodology
- [Tailwind CSS](https://tailwindcss.com/) for the utility-first CSS framework
