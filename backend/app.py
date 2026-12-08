from pathlib import Path

import torch
import torch.nn.functional as F
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from transformers import RobertaForQuestionAnswering, RobertaTokenizer


# Resolve the model path relative to this file, not the shell's working directory.
MODEL_PATH = Path(__file__).resolve().parent / "roberta_squad2_finetuned"
MAX_SEQUENCE_LENGTH = 384

if not MODEL_PATH.is_dir():
    raise RuntimeError(
        f"Fine-tuned model directory not found: {MODEL_PATH}. "
        "Add the model files before starting the API; see the README."
    )

device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
tokenizer = RobertaTokenizer.from_pretrained(str(MODEL_PATH))
model = RobertaForQuestionAnswering.from_pretrained(str(MODEL_PATH))
model.to(device)
model.eval()

app = FastAPI(
    title="ExtractiveQA API",
    description="Extractive question answering with a fine-tuned RoBERTa model.",
    version="1.0.0",
)

# Development default. Restrict this to the deployed frontend origin in production.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)


class QARequest(BaseModel):
    question: str = Field(min_length=1)
    context: str = Field(min_length=1)


@app.get("/")
def home():
    return {"message": "ExtractiveQA API is running"}


def answer_question(question: str, context: str):
    inputs = tokenizer(
        question,
        context,
        return_tensors="pt",
        truncation="only_second",
        max_length=MAX_SEQUENCE_LENGTH,
        padding="max_length",
        return_offsets_mapping=True,
    )

    input_ids = inputs["input_ids"].to(device)
    attention_mask = inputs["attention_mask"].to(device)
    offset_mapping = inputs["offset_mapping"][0]

    with torch.no_grad():
        outputs = model(input_ids=input_ids, attention_mask=attention_mask)

    start_probs = F.softmax(outputs.start_logits, dim=1)
    end_probs = F.softmax(outputs.end_logits, dim=1)

    start_idx = torch.argmax(start_probs, dim=1).item()
    end_idx = torch.argmax(end_probs, dim=1).item()

    if start_idx > end_idx:
        return "No answer found", 0.0

    start_char = offset_mapping[start_idx][0].item()
    end_char = offset_mapping[end_idx][1].item()

    if end_char <= start_char:
        return "No answer found", 0.0

    answer = context[start_char:end_char].strip()
    if not answer:
        return "No answer found", 0.0

    confidence = (
        start_probs[0, start_idx] + end_probs[0, end_idx]
    ) / 2

    return answer, round(confidence.item(), 4)


@app.post("/predict")
def predict(data: QARequest):
    answer, confidence = answer_question(data.question, data.context)
    return {"answer": answer, "confidence": confidence}
