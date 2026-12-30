import os
import json
import re
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import chromadb
from chromadb.utils import embedding_functions
from openai import OpenAI

load_dotenv(override=True)

app = FastAPI(title="CyberSathi 3D API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

client_db = chromadb.PersistentClient(path="./chroma_db")
emb_fn = embedding_functions.SentenceTransformerEmbeddingFunction(
    model_name="all-MiniLM-L6-v2"
)
collection = client_db.get_collection(name="cybersathi_docs", embedding_function=emb_fn)

MODEL_NAME = "openai/gpt-oss-120b"

def get_llm_client():
    api_key = os.getenv("GROQ_API_KEY", "").strip()
    if not api_key or "YOUR_" in api_key or "..." in api_key:
        raise HTTPException(
            status_code=500,
            detail="GROQ_API_KEY in CyberSathi/.env is missing or still a placeholder."
        )
    return OpenAI(
        api_key=api_key,
        base_url="https://api.groq.com/openai/v1",
    )

class TriageRequest(BaseModel):
    log_text: str

class ChatRequest(BaseModel):
    message: str
    log_context: str = ""

@app.get("/")
async def health_check():
    api_key = os.getenv("GROQ_API_KEY", "").strip()
    key_loaded = bool(api_key and api_key.startswith("gsk_"))
    return {"status": "ok", "service": "CyberSathi 3D API", "groq_key_loaded": key_loaded}

@app.post("/api/triage-3d")
async def triage_3d(req: TriageRequest):
    if not req.log_text.strip():
        raise HTTPException(status_code=400, detail="Log text cannot be empty.")

    llm = get_llm_client()
    results = collection.query(query_texts=[req.log_text], n_results=3)
    docs = results["documents"][0] if results["documents"] else []
    context = "\n\n".join(docs)

    prompt = f"""
You are CyberSathi, a cybersecurity triage copilot.
Analyze the following security log/alert using ONLY the retrieved context below.

Retrieved Context (MITRE ATT&CK / OWASP):
{context}

Security Log / Alert:
{req.log_text}

Return ONLY valid JSON (no markdown fences, no extra text) in this exact format:
{{
  "summary": "1-2 sentence executive triage summary",
  "nodes": [
    {{
      "id": "unique_id",
      "label": "Short display label (e.g. 192.168.1.45, T1110 Brute Force, Auth Server)",
      "type": "ioc | technique | asset | mitigation",
      "severity": "high | medium | low",
      "details": "Detailed explanation and actionable mitigation grounded in the context."
    }}
  ],
  "links": [
    {{
      "source": "source_node_id",
      "target": "target_node_id",
      "label": "Action (e.g. targeted, mapped_to, mitigated_by)"
    }}
  ]
}}
Generate 5 to 8 well-connected nodes showing the attack chain from IOC/event -> Asset -> Technique -> Mitigation.
"""
    try:
        response = llm.chat.completions.create(
            model=MODEL_NAME,
            messages=[{"role": "user", "content": prompt}],
            temperature=0.2,
        )
        raw = response.choices[0].message.content.strip()
        raw = re.sub(r"^```json\s*|\s*```$", "", raw, flags=re.MULTILINE).strip()
        return json.loads(raw)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Triage generation failed: {str(e)}")

@app.post("/api/chat")
async def chat_rag(req: ChatRequest):
    if not req.message.strip():
        raise HTTPException(status_code=400, detail="Message cannot be empty.")

    llm = get_llm_client()
    query = f"{req.message}\n{req.log_context}".strip()
    results = collection.query(query_texts=[query], n_results=3)
    docs = results["documents"][0] if results["documents"] else []
    context = "\n\n".join(docs)

    prompt = f"""
You are CyberSathi, a helpful cybersecurity triage copilot.
Answer the user's question concisely and clearly using the retrieved MITRE ATT&CK / OWASP context and the active log context.

Retrieved Documentation:
{context}

Active Security Log:
{req.log_context or "None provided yet."}

User Question:
{req.message}
"""
    try:
        response = llm.chat.completions.create(
            model=MODEL_NAME,
            messages=[{"role": "user", "content": prompt}],
            temperature=0.3,
        )
        return {"reply": response.choices[0].message.content.strip()}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Chat failed: {str(e)}")
