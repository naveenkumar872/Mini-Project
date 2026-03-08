from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from pydantic import BaseModel
import boto3
import json
import os
import uuid
from datetime import datetime, timezone
import weaviate
import weaviate.classes as wvc
from weaviate.classes.query import MetadataQuery
from cerebras.cloud.sdk import Cerebras
from dotenv import load_dotenv

load_dotenv()

app = FastAPI(title="CampusHive API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# ─── AWS S3 ───────────────────────────────────────────────────────────────────
s3 = boto3.client(
    "s3",
    region_name=os.getenv("AWS_REGION"),
    aws_access_key_id=os.getenv("AWS_ACCESS_KEY_ID"),
    aws_secret_access_key=os.getenv("AWS_SECRET_ACCESS_KEY"),
)
BUCKET_NAME = os.getenv("S3_BUCKET")

# ─── Weaviate ─────────────────────────────────────────────────────────────────
WEAVIATE_URL        = os.getenv("WEAVIATE_URL", "")
WEAVIATE_API_KEY    = os.getenv("WEAVIATE_API_KEY", "")
WEAVIATE_COLLECTION = os.getenv("WEAVIATE_COLLECTION", "CollegeDocsCollection")

# ─── Cerebras ─────────────────────────────────────────────────────────────────
CEREBRAS_API_KEY = os.getenv("CEREBRAS_API_KEY", "")
cerebras_client  = Cerebras(api_key=CEREBRAS_API_KEY)


def get_weaviate_client() -> weaviate.WeaviateClient:
    return weaviate.connect_to_weaviate_cloud(
        cluster_url=WEAVIATE_URL,
        auth_credentials=wvc.init.Auth.api_key(WEAVIATE_API_KEY),
        skip_init_checks=True,
    )


# ─────────────────────────────────────────────────────────────────────────────
#  POST /upload
#  Admin uploads a PDF/DOCX → stored in S3 under raw/
#  AWS Lambda picks it up, chunks + embeds + stores in Weaviate (not our job)
# ─────────────────────────────────────────────────────────────────────────────
@app.post("/upload")
async def upload_file(file: UploadFile = File(...)):
    allowed = (".pdf", ".docx", ".doc")
    if not file.filename.lower().endswith(allowed):
        raise HTTPException(status_code=400, detail="Only PDF and DOCX files are allowed")

    try:
        uid      = str(uuid.uuid4())
        filename = f"{uid}_{file.filename}"
        s3_key   = f"raw/{filename}"
        content  = await file.read()

        content_type = (
            "application/pdf"
            if file.filename.lower().endswith(".pdf")
            else "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        )

        s3.put_object(
            Bucket=BUCKET_NAME,
            Key=s3_key,
            Body=content,
            ContentType=content_type,
        )

        return {
            "message":  "File uploaded to S3. Lambda will index it automatically.",
            "filename": filename,
            "s3_path":  s3_key,
        }

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ─────────────────────────────────────────────────────────────────────────────
#  POST /query
#  Full RAG pipeline:
#    1. Search Weaviate for relevant chunks  (hybrid BM25 + vector)
#    2. Build a context prompt from those chunks
#    3. Send to Cerebras gpt-oss-120b for a fluent, grounded answer
#    4. Return answer + sources + raw chunks + confidence to the UI
# ─────────────────────────────────────────────────────────────────────────────
CEREBRAS_MODEL = "gpt-oss-120b"

SYSTEM_PROMPT = """You are CampusHive, an intelligent AI assistant for a college.
Your job is to answer student and staff questions accurately using ONLY the context provided.
- Be concise, clear, and helpful.
- If the context does not contain enough information to answer, say so honestly.
- Do not fabricate any information not present in the context.
- Format your answer in plain text (no markdown headers or bullet points unless very helpful).
"""

class QueryRequest(BaseModel):
    query:      str
    hybrid:     bool = True
    user_email: str  = ""
    user_role:  str  = ""


@app.post("/query")
async def query_knowledge_base(req: QueryRequest):
    if not req.query.strip():
        raise HTTPException(status_code=400, detail="Query cannot be empty")

    # ── Step 1: Retrieve relevant chunks from Weaviate ────────────────────────
    wv_client = get_weaviate_client()
    try:
        collection = wv_client.collections.get(WEAVIATE_COLLECTION)

        if req.hybrid:
            response = collection.query.hybrid(
                query=req.query,
                limit=5,
                return_metadata=MetadataQuery(score=True),
                return_properties=["text", "source", "chunk_id"],
            )
        else:
            response = collection.query.bm25(
                query=req.query,
                limit=5,
                return_metadata=MetadataQuery(score=True),
                return_properties=["text", "source", "chunk_id"],
            )

        objects = response.objects

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Weaviate search failed: {str(e)}")
    finally:
        wv_client.close()

    # If nothing retrieved, return early without calling LLM
    if not objects:
        return {
            "answer":     "I couldn't find relevant information in the knowledge base.",
            "sources":    [],
            "chunks":     [],
            "confidence": 0.0,
        }

    # ── Step 2: Build context from retrieved chunks ───────────────────────────
    chunks_text = []
    sources     = []
    for i, obj in enumerate(objects, 1):
        text   = obj.properties.get("text", "").strip()
        source = obj.properties.get("source", "unknown")
        if text:
            chunks_text.append(f"[{i}] (Source: {source})\n{text}")
        if source and source not in sources:
            sources.append(source)

    context = "\n\n".join(chunks_text)

    # ── Step 3: Generate answer with Cerebras ─────────────────────────────────
    try:
        completion = cerebras_client.chat.completions.create(
            model=CEREBRAS_MODEL,
            messages=[
                {"role": "system", "content": SYSTEM_PROMPT},
                {
                    "role": "user",
                    "content": (
                        f"Context from college documents:\n\n{context}\n\n"
                        f"Question: {req.query}\n\n"
                        f"Answer based only on the context above:"
                    ),
                },
            ],
            max_tokens=2000,
            temperature=0.3,
        )
        answer = completion.choices[0].message.content.strip()
    except Exception as e:
        # Fallback to raw top chunk if Cerebras fails
        answer = objects[0].properties.get("text", "Unable to generate answer.")

    # ── Step 4: Build UI-friendly response ────────────────────────────────────
    # Snippet each chunk to 200 chars for the sidebar
    chunk_previews = [
        obj.properties.get("text", "")[:200] + "…"
        if len(obj.properties.get("text", "")) > 200
        else obj.properties.get("text", "")
        for obj in objects
    ]

    # Normalise hybrid/BM25 score → 0-1 confidence
    raw_score  = float(objects[0].metadata.score or 0.0)
    confidence = round(min(1.0, max(0.0, raw_score)), 3)

    _save_log(req, answer, sources, confidence)

    return {
        "answer":     answer,
        "sources":    sources,
        "chunks":     chunk_previews,
        "confidence": confidence,
    }


def _save_log(req: QueryRequest, answer: str, sources: list, confidence: float):
    """Fire-and-forget: write one JSON log file to S3 logs/ prefix."""
    try:
        now     = datetime.now(timezone.utc)
        log_key = f"logs/{now.strftime('%Y-%m-%dT%H-%M-%S')}_{str(uuid.uuid4())[:8]}.json"
        payload = {
            "timestamp":  now.isoformat(),
            "user_email": req.user_email or "anonymous",
            "user_role":  req.user_role  or "unknown",
            "query":      req.query,
            "answer":     answer,
            "sources":    sources,
            "confidence": confidence,
        }
        s3.put_object(
            Bucket=BUCKET_NAME,
            Key=log_key,
            Body=json.dumps(payload, ensure_ascii=False),
            ContentType="application/json",
        )
    except Exception:
        pass  # Never let logging break the query response


# ─── GET /logs ───────────────────────────────────────────────────────────────
#  Admin: list all query logs from S3 logs/ prefix (newest first, max 200)
# ─────────────────────────────────────────────────────────────────────────────
@app.get("/logs")
async def list_query_logs():
    try:
        keys   = []
        kwargs = {"Bucket": BUCKET_NAME, "Prefix": "logs/"}
        while True:
            resp = s3.list_objects_v2(**kwargs)
            for obj in resp.get("Contents", []):
                if obj["Key"] != "logs/" and obj["Size"] > 0:
                    keys.append(obj["Key"])
            if resp.get("IsTruncated"):
                kwargs["ContinuationToken"] = resp["NextContinuationToken"]
            else:
                break

        # Newest first (filenames sort lexicographically by ISO timestamp)
        keys.sort(reverse=True)
        keys = keys[:200]

        logs = []
        for key in keys:
            try:
                obj  = s3.get_object(Bucket=BUCKET_NAME, Key=key)
                data = json.loads(obj["Body"].read().decode("utf-8"))
                logs.append(data)
            except Exception:
                pass  # Skip corrupt / unreadable entries

        return {"logs": logs}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ─── GET /documents ──────────────────────────────────────────────────────────
#  Lists all uploaded documents from S3 raw/ prefix
# ─────────────────────────────────────────────────────────────────────────────
@app.get("/documents")
async def list_documents():
    try:
        items = []
        kwargs = {"Bucket": BUCKET_NAME, "Prefix": "raw/"}

        # Paginate through all results (S3 returns max 1000 per call)
        while True:
            response = s3.list_objects_v2(**kwargs)
            for obj in response.get("Contents", []):
                key      = obj["Key"]
                size     = obj["Size"]

                # Skip the folder placeholder entry itself ("raw/" key, 0 bytes)
                if key == "raw/" or size == 0:
                    continue

                # Recover the original filename — stored as {uuid}_{original_name}
                raw_name     = key.removeprefix("raw/")
                parts        = raw_name.split("_", 1)
                display_name = parts[1] if len(parts) == 2 else raw_name

                items.append({
                    "name":        display_name,
                    "s3_key":      key,
                    "size_bytes":  size,
                    "uploaded_at": obj["LastModified"].isoformat(),
                })

            # Handle pagination
            if response.get("IsTruncated"):
                kwargs["ContinuationToken"] = response["NextContinuationToken"]
            else:
                break

        # Newest first
        items.sort(key=lambda x: x["uploaded_at"], reverse=True)
        return {"documents": items}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ─── GET /health ─────────────────────────────────────────────────────────────
@app.get("/health")
async def health():
    try:
        client = get_weaviate_client()
        ready  = client.is_ready()
        client.close()
        return {"status": "ok", "weaviate_ready": ready}
    except Exception as e:
        return {"status": "error", "detail": str(e)}

