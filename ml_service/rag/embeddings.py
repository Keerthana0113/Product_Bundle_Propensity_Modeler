import json
from typing import Dict, List
import faiss
import joblib
import numpy as np
from sklearn.decomposition import TruncatedSVD
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.preprocessing import normalize

from app.config import RAG_DIR
from rag.ingestion import build_knowledge_documents


FAISS_INDEX_PATH = RAG_DIR / "faiss_index.bin"
EMBEDDER_PATH = RAG_DIR / "embedder.joblib"
DOCS_PATH = RAG_DIR / "documents.json"
RAG_STATUS_PATH = RAG_DIR / "rag_status.json"


def build_rag_index() -> Dict:
    """
    Build local dense semantic embeddings (TF-IDF + TruncatedSVD L2-normalized vectors)
    and store them inside a FAISS IndexFlatIP (cosine similarity) vector store.
    """
    docs = build_knowledge_documents()
    if not docs:
        raise ValueError("No knowledge documents available to index. Run EDA/FP-Growth first.")

    corpus = [f"{d['title']}. {d['content']}" for d in docs]

    vectorizer = TfidfVectorizer(
        ngram_range=(1, 2),
        max_features=8000,
        stop_words="english",
    )
    tfidf_mat = vectorizer.fit_transform(corpus)

    n_components = min(128, max(2, min(tfidf_mat.shape) - 1))
    svd = TruncatedSVD(n_components=n_components, random_state=42)
    dense_vecs = svd.fit_transform(tfidf_mat)
    dense_vecs = normalize(dense_vecs, norm="l2").astype("float32")

    index = faiss.IndexFlatIP(dense_vecs.shape[1])
    index.add(dense_vecs)

    faiss.write_index(index, str(FAISS_INDEX_PATH))
    joblib.dump({"vectorizer": vectorizer, "svd": svd, "dim": dense_vecs.shape[1]}, EMBEDDER_PATH)
    DOCS_PATH.write_text(json.dumps(docs, indent=2), encoding="utf-8")

    type_counts: Dict[str, int] = {}
    for d in docs:
        type_counts[d["doc_type"]] = type_counts.get(d["doc_type"], 0) + 1

    status = {
        "indexed": True,
        "vector_store": "FAISS (IndexFlatIP cosine similarity)",
        "embedding_model": f"TF-IDF + TruncatedSVD ({dense_vecs.shape[1]}-dim dense normalized)",
        "total_documents": len(docs),
        "embedding_dimension": int(dense_vecs.shape[1]),
        "document_breakdown": type_counts,
    }
    RAG_STATUS_PATH.write_text(json.dumps(status, indent=2), encoding="utf-8")
    return status


def embed_query(query: str) -> np.ndarray:
    bundle = joblib.load(EMBEDDER_PATH)
    vec = bundle["vectorizer"].transform([query])
    dense = bundle["svd"].transform(vec)
    dense = normalize(dense, norm="l2").astype("float32")
    return dense


def get_rag_status() -> Dict:
    if RAG_STATUS_PATH.exists():
        return json.loads(RAG_STATUS_PATH.read_text(encoding="utf-8"))
    return {
        "indexed": False,
        "vector_store": "FAISS",
        "total_documents": 0,
        "document_breakdown": {},
    }
