# ExtractiveQA

A lightweight extractive question-answering demo built with **FastAPI**, **Hugging Face Transformers**, and a fine-tuned **RoBERTa SQuAD 2.0** model. A simple browser frontend lets a user provide a passage and ask a question; the backend predicts an answer span from that passage.

> **Project status:** Educational prototype. The model weights are not included in this repository. You must place the fine-tuned model files in the expected local directory before starting the API.

## How it works

1. The user enters a passage and a question in the browser.
2. The frontend sends both values to the FastAPI `/predict` endpoint.
3. The backend tokenizes the question and passage and runs the fine-tuned RoBERTa question-answering model.
4. The API returns an extracted answer and a model-derived confidence score.
5. The frontend displays the answer, highlights its matching span in the passage, and keeps a short in-memory question history.

This is **extractive QA**: the answer is selected from the supplied context rather than generated as a free-form response.

## Technology

- Python
- FastAPI and Uvicorn
- PyTorch
- Hugging Face Transformers
- RoBERTa fine-tuned for SQuAD 2.0
- HTML, CSS, and JavaScript

## Repository structure

```text
ExtractiveQA/
├── backend/
│   ├── app.py
│   └── requirements.txt
├── frontend/
│   ├── index.html
│   ├── script.js
│   └── style.css
└── README.md
```

## Model files

The backend loads a local model from:

```text
backend/roberta_squad2_finetuned/
```

The model directory is excluded from Git and is not currently included in this repository. Obtain or export the compatible fine-tuned RoBERTa SQuAD 2.0 model files and place them in that directory. The directory should contain the model configuration, tokenizer files, and model weights required by `RobertaForQuestionAnswering.from_pretrained()`.

Do not assume the API can start until those files are present.

## Run locally

### 1. Create a virtual environment and install dependencies

From the repository root:

```bash
python -m venv .venv
```

Activate it:

- Windows PowerShell: `.venv\\Scripts\\Activate.ps1`
- macOS/Linux: `source .venv/bin/activate`

Install the backend dependencies:

```bash
pip install -r backend/requirements.txt
```

### 2. Add the model files

Place the compatible fine-tuned model files in `backend/roberta_squad2_finetuned/` as described above.

### 3. Start the API

```bash
cd backend
uvicorn app:app --host 127.0.0.1 --port 8000
```

The API is available locally at `http://127.0.0.1:8000`.

- Health/info: `GET /`
- Prediction: `POST /predict`

Example request:

```json
{
  "question": "What framework serves the API?",
  "context": "The application uses FastAPI to serve question-answering predictions."
}
```

Example response shape:

```json
{
  "answer": "FastAPI",
  "confidence": 0.92
}
```

The confidence value is model-derived and should not be interpreted as a calibrated probability of correctness.

### 4. Open the frontend

With the API running, open `frontend/index.html` in a browser. The frontend currently calls:

```text
http://127.0.0.1:8000/predict
```

For deployment or a different API host, update `API_ENDPOINT` in `frontend/script.js` and configure CORS to allow only the intended frontend origin.

## API reference

### `POST /predict`

Request fields:

| Field | Type | Description |
|---|---|---|
| `question` | string | Question to answer |
| `context` | string | Passage from which to extract an answer |

Response fields:

| Field | Type | Description |
|---|---|---|
| `answer` | string | Extracted text span |
| `confidence` | number | Mean of the selected start and end token probabilities |

The current implementation truncates tokenized inputs to a maximum sequence length of 384 tokens. Long passages may therefore be partially omitted from model input.

## Limitations

- The fine-tuned model weights are not stored in this repository.
- The implementation is a small demo, not a production question-answering service.
- The current confidence score is a simple average of start/end token probabilities, not a calibrated answer-quality metric.
- Long passages are truncated to the configured model input length.
- SQuAD 2.0 no-answer handling and answer-span selection should be further evaluated before relying on results.
- The API is configured for local development and does not include authentication, rate limiting, or production deployment controls.

## Security and privacy

Run the API on a trusted local environment. The example CORS configuration is permissive for development; restrict allowed origins before deploying. Do not submit confidential or personal text to a public deployment unless its data-handling practices have been reviewed.

## Author

**Farhan Naeem**

- GitHub: [@farhannaeem00](https://github.com/farhannaeem00)
- LinkedIn: [Farhan Naeem](https://www.linkedin.com/in/farhan-naeem-297bb1373)
