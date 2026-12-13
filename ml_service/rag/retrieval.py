import json
from typing import Dict, List, Optional
import faiss

from rag.embeddings import DOCS_PATH, FAISS_INDEX_PATH, build_rag_index, embed_query


def retrieve_relevant_context(
    query: str,
    stock_code: Optional[str] = None,
    top_k: int = 6,
) -> List[Dict]:
    """
    Hybrid retrieval: combines FAISS dense vector similarity search with exact
    StockCode/entity matching on association rules and product metadata so
    retrieved evidence always contains exact metrics when available.
    """
    if not FAISS_INDEX_PATH.exists() or not DOCS_PATH.exists():
        build_rag_index()

    index = faiss.read_index(str(FAISS_INDEX_PATH))
    docs: List[Dict] = json.loads(DOCS_PATH.read_text(encoding="utf-8"))

    results: List[Dict] = []
    seen_ids = set()

    # 1. Exact StockCode entity retrieval (prioritize rules & product info for selected item)
    if stock_code:
        target = str(stock_code).strip().upper()
        exact_rules = [
            d for d in docs
            if d["doc_type"] == "association_rule" and target in d.get("stock_codes", [])
        ]
        exact_prod = [
            d for d in docs
            if d["doc_type"] == "product" and target in d.get("stock_codes", [])
        ]
        for d in exact_prod[:1] + exact_rules[:4]:
            seen_ids.add(d["doc_id"])
            results.append({**d, "retrieval_score": 1.0, "match_type": "exact_entity"})

    # 2. FAISS semantic vector retrieval
    q_vec = embed_query(query)
    k = min(top_k + 6, len(docs))
    scores, indices = index.search(q_vec, k)
    for score, idx in zip(scores[0], indices[0]):
        if idx < 0 or idx >= len(docs):
            continue
        d = docs[idx]
        if d["doc_id"] in seen_ids:
            continue
        seen_ids.add(d["doc_id"])
        results.append({**d, "retrieval_score": round(float(score), 4), "match_type": "faiss_vector"})
        if len(results) >= top_k + (3 if stock_code else 0):
            break

    return results
