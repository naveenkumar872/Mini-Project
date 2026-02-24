import os
import re
import chromadb
from chromadb.config import Settings
from sentence_transformers import SentenceTransformer
from langchain.schema import Document
from langchain_community.document_loaders import DirectoryLoader, TextLoader

# ==============================
# 📂 Configuration
# ==============================
DATA_FOLDER = "text"
PERSIST_DIR = "chroma_db"
EMBEDDING_MODEL = "BAAI/bge-small-en-v1.5"
COLLECTION_NAME = "college_docs"


# ==============================
# 1️⃣ Load Documents
# ==============================
def load_documents(folder_path: str):
    loader = DirectoryLoader(
        folder_path,
        glob="**/*.txt",
        loader_cls=TextLoader,
        loader_kwargs={"encoding": "utf-8"},
    )
    return loader.load()


# ==============================
# 2️⃣ Clean Text
# ==============================
def clean_text(text: str):
    text = re.sub(r'^\s*\d+\s*$', '', text, flags=re.MULTILINE)
    text = re.sub(r'-{5,}', '', text)
    text = re.sub(r'[ \t]+', ' ', text)
    return text.strip()


# ==============================
# 3️⃣ Custom Splitter
# ==============================
def split_regulation(text: str, source_name: str):
    text = clean_text(text)
    sections = re.split(r'\n{3,}', text)

    docs = []
    for idx, sec in enumerate(sections):
        cleaned = sec.strip()
        if len(cleaned) > 150:
            docs.append(
                Document(
                    page_content=cleaned,
                    metadata={
                        "source": source_name,
                        "chunk_id": idx + 1
                    }
                )
            )
    return docs


# ==============================
# 4️⃣ Create Chroma DB (Native)
# ==============================
def create_chroma_db(documents):

    print("🔄 Loading embedding model...")
    model = SentenceTransformer(EMBEDDING_MODEL)

    print("📦 Initializing Chroma client...")
    client = chromadb.Client(
        Settings(
            persist_directory=PERSIST_DIR,
            is_persistent=True
        )
    )

    collection = client.get_or_create_collection(
        name=COLLECTION_NAME
    )

    print("🧠 Creating embeddings and storing...")

    ids = []
    embeddings = []
    metadatas = []
    documents_text = []

    for i, doc in enumerate(documents):
        ids.append(f"id_{i}")
        documents_text.append(doc.page_content)
        metadatas.append(doc.metadata)

    embeddings = model.encode(documents_text).tolist()

    collection.add(
        ids=ids,
        embeddings=embeddings,
        documents=documents_text,
        metadatas=metadatas
    )

    print("✅ Chroma DB stored successfully.")


# ==============================
# 5️⃣ Main Pipeline
# ==============================
def main():
    print("📥 Loading documents...")
    raw_docs = load_documents(DATA_FOLDER)
    print(f"✅ Loaded {len(raw_docs)} documents.")

    print("✂ Splitting into chunks...")
    all_chunks = []

    for doc in raw_docs:
        source_name = os.path.splitext(
            os.path.basename(doc.metadata.get("source", "unknown"))
        )[0]

        chunks = split_regulation(doc.page_content, source_name)
        all_chunks.extend(chunks)

    print(f"✅ Total chunks created: {len(all_chunks)}")

    print("💾 Storing in Chroma (native)...")
    create_chroma_db(all_chunks)

    print("🚀 Pipeline completed successfully.")


if __name__ == "__main__":
    main()