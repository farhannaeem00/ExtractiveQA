# app.py
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from transformers import RobertaTokenizer, RobertaForQuestionAnswering
import torch
import torch.nn.functional as F

# ==============================
# Load Model
# ==============================
model_path = "./roberta_squad2_finetuned"  # path to your saved model
device = torch.device("cuda" if torch.cuda.is_available() else "cpu")

tokenizer = RobertaTokenizer.from_pretrained(model_path)
model = RobertaForQuestionAnswering.from_pretrained(model_path)
model.to(device)
model.eval()

# ==============================
# FastAPI App
# ==============================
app = FastAPI()

# Enable CORS for frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # For development, allow all origins
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Request body model
class QARequest(BaseModel):
    question: str
    context: str

@app.get("/")
def home():
    return {"message": "QA API is running 🚀"}

# ==============================
# Answer Function
# ==============================
def answer_question(question, context):
    # Tokenize input safely
    inputs = tokenizer(
        question,
        context,
        return_tensors="pt",
        truncation="only_second",
        max_length=384,
        padding="max_length",         # Important fix for short paragraphs
        return_offsets_mapping=True
    )

    input_ids = inputs["input_ids"].to(device)
    attention_mask = inputs["attention_mask"].to(device)
    offset_mapping = inputs["offset_mapping"][0]

    with torch.no_grad():
        outputs = model(input_ids=input_ids, attention_mask=attention_mask)

    start_logits = outputs.start_logits
    end_logits = outputs.end_logits

    # Softmax to get probabilities
    start_probs = F.softmax(start_logits, dim=1)
    end_probs = F.softmax(end_logits, dim=1)

    start_idx = torch.argmax(start_probs, dim=1).item()
    end_idx = torch.argmax(end_probs, dim=1).item()

    # Handle invalid span
    if start_idx > end_idx:
        return "No answer found", 0.0

    # Extract answer using offset mapping
    start_char = offset_mapping[start_idx][0].item()
    end_char = offset_mapping[end_idx][1].item()
    answer = context[start_char:end_char]

    # Confidence calculation (average of start & end probabilities)
    confidence = (start_probs[0, start_idx] + end_probs[0, end_idx]) / 2
    confidence = confidence.item()

    return answer.strip(), round(confidence, 4)

# ==============================
# API Endpoint
# ==============================
@app.post("/predict")
def predict(data: QARequest):
    answer, confidence = answer_question(data.question, data.context)
    return {
        "answer": answer,
        "confidence": confidence
    }