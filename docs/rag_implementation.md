# RAG Implementation Documentation

## Overview
The Retrieval-Augmented Generation (RAG) pipeline grounds every bundle explanation and AI shopping assistant response in verifiable statistics computed from the uploaded retail dataset, FP-Growth rules, and Linear Regression predictions.

## Pipeline Architecture
1. **Document Ingestion (`ml_service/rag/ingestion.py`)**:
   - Generates 2,689 structured documents from the active dataset:
     - `1` EDA Summary document
     - `1` Data Preprocessing Summary document
     - `1` Linear Regression Evaluation document
     - `1,500` Standardized Product Catalog documents
     - `1,186` FP-Growth Association Rule documents enriched with ML predicted bundle revenue
2. **Dense Embeddings & FAISS Vector Store (`ml_service/rag/embeddings.py`)**:
   - Vectorizes corpus using `TfidfVectorizer(ngram_range=(1, 2), max_features=8000, stop_words="english")` followed by `TruncatedSVD(n_components=128)` and L2 normalization.
   - Indexes vectors in `faiss.IndexFlatIP` (exact cosine similarity search).
   - Stores artifacts in `ml_service/rag/store/` (`faiss_index.bin`, `embedder.joblib`, `documents.json`, `rag_status.json`).
3. **Hybrid Retrieval (`ml_service/rag/retrieval.py`)**:
   - Combines exact `StockCode` entity matching (retrieving exact product metadata and matching association rules) with top-k FAISS vector similarity retrieval.
4. **Grounded Generation (`ml_service/rag/generation.py`)**:
   - Supports external LLMs (`openai` or `gemini` via environment variables).
   - When no external API key is configured, runs a deterministic `local_rag_fallback` synthesizer that cites exact support, confidence, lift, co-occurrence counts, and predicted revenue without fabrication and explicitly reports `external_llm_used: false`.
