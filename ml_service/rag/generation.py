import json
import re
from typing import Dict, List, Optional
import httpx

from app.config import (
    GEMINI_API_KEY,
    GEMINI_MODEL,
    LLM_PROVIDER,
    OPENAI_API_KEY,
    OPENAI_MODEL,
)
from models.predict import recommend_bundles_for_product
from rag.retrieval import retrieve_relevant_context


def _call_external_llm(system_prompt: str, user_prompt: str) -> Optional[Dict]:
    """
    Call configured external LLM (OpenAI or Gemini) if API key is present.
    Returns None if unavailable so caller transparently uses local RAG fallback.
    """
    provider = (LLM_PROVIDER or "").lower()

    if provider == "openai" or (OPENAI_API_KEY and provider != "gemini"):
        if not OPENAI_API_KEY:
            return None
        try:
            resp = httpx.post(
                "https://api.openai.com/v1/chat/completions",
                headers={"Authorization": f"Bearer {OPENAI_API_KEY}", "Content-Type": "application/json"},
                json={
                    "model": OPENAI_MODEL,
                    "messages": [
                        {"role": "system", "content": system_prompt},
                        {"role": "user", "content": user_prompt},
                    ],
                    "temperature": 0.2,
                },
                timeout=20.0,
            )
            if resp.status_code == 200:
                text = resp.json()["choices"][0]["message"]["content"]
                return {"text": text, "provider": f"openai:{OPENAI_MODEL}", "external_llm_used": True}
        except Exception:
            return None

    if provider == "gemini" or GEMINI_API_KEY:
        if not GEMINI_API_KEY:
            return None
        try:
            url = f"https://generativelanguage.googleapis.com/v1beta/models/{GEMINI_MODEL}:generateContent?key={GEMINI_API_KEY}"
            resp = httpx.post(
                url,
                json={
                    "contents": [{"parts": [{"text": f"{system_prompt}\n\n{user_prompt}"}]}],
                    "generationConfig": {"temperature": 0.2},
                },
                timeout=20.0,
            )
            if resp.status_code == 200:
                data = resp.json()
                text = data["candidates"][0]["content"]["parts"][0]["text"]
                return {"text": text, "provider": f"gemini:{GEMINI_MODEL}", "external_llm_used": True}
        except Exception:
            return None

    return None


def explain_bundle_recommendation(
    stock_code: str,
    rule_id: Optional[str] = None,
) -> Dict:
    """
    RAG workflow for explaining WHY a bundle is recommended for a selected product.
    Strictly grounded in actual FP-Growth metrics and Linear Regression predictions.
    """
    rec_data = recommend_bundles_for_product(stock_code, top_k=5)
    selected = rec_data.get("selected_product", {})
    bundles = rec_data.get("bundles", [])

    target_bundle = None
    if rule_id:
        target_bundle = next((b for b in bundles if b["rule_id"] == rule_id), None)
    if target_bundle is None and bundles:
        target_bundle = bundles[0]

    prod_name = selected.get("description", stock_code)
    evidence_docs = retrieve_relevant_context(
        query=f"Why is bundle recommended for {prod_name} ({stock_code}) association rules and revenue prediction",
        stock_code=stock_code,
        top_k=5,
    )

    if not target_bundle:
        return {
            "stock_code": stock_code,
            "product_name": prod_name,
            "has_sufficient_evidence": False,
            "explanation": (
                f"Insufficient historical association-rule evidence was found for '{prod_name}' ({stock_code}) "
                "at the current minimum support and confidence thresholds. Try lowering the FP-Growth thresholds "
                "in the Admin Dashboard or browsing top-selling complementary items."
            ),
            "provider_used": "local_rag_fallback",
            "external_llm_used": False,
            "retrieved_evidence": evidence_docs,
        }

    comp_names = ", ".join(item["name"] for item in target_bundle["recommended_items"])
    evidence_text = "\n".join(f"- [{d['doc_type']}] {d['content']}" for d in evidence_docs)

    system_prompt = (
        "You are an AI e-commerce recommendation analyst. Explain why the recommended bundle is suggested "
        "using ONLY the provided FP-Growth metrics, ML predictions, and retrieved evidence. "
        "Never invent products, prices, or statistics."
    )
    user_prompt = (
        f"Selected product: {prod_name} ({stock_code})\n"
        f"Recommended complementary items: {comp_names}\n"
        f"Rule {target_bundle['rule_id']}: Support={target_bundle['support']:.4f}, "
        f"Confidence={target_bundle['confidence']:.4f}, Lift={target_bundle['lift']:.2f}x, "
        f"Co-occurrences={target_bundle['estimated_co_occurrences']}, "
        f"ML Predicted Bundle Revenue={target_bundle['predicted_bundle_revenue']:.2f}\n"
        f"Retrieved Evidence:\n{evidence_text}\n\n"
        "Write a clear, concise 3-4 sentence explanation for the shopper."
    )

    llm_res = _call_external_llm(system_prompt, user_prompt)
    if llm_res:
        explanation = llm_res["text"]
        provider = llm_res["provider"]
        ext_used = True
    else:
        conf_pct = target_bundle["confidence"] * 100
        supp_pct = target_bundle["support"] * 100
        explanation = (
            f"This bundle pairs {prod_name} with {comp_names} because historical transaction analysis "
            f"shows customers bought these items together in approximately {target_bundle['estimated_co_occurrences']:,} "
            f"orders (Support: {supp_pct:.2f}%). According to FP-Growth rule {target_bundle['rule_id']}, "
            f"shoppers purchasing {prod_name} also bought {comp_names} {conf_pct:.1f}% of the time "
            f"(Confidence: {target_bundle['confidence']:.4f}), representing a {target_bundle['lift']:.2f}x Lift "
            f"over independent random purchases. Furthermore, our Linear Regression model forecasts an expected "
            f"bundle order revenue of {target_bundle['predicted_bundle_revenue']:.2f}, indicating strong commercial "
            f"complementarity (Combined Score: {target_bundle['combined_bundle_score']:.3f})."
        )
        provider = "local_rag_fallback"
        ext_used = False

    return {
        "stock_code": stock_code,
        "product_name": prod_name,
        "rule_id": target_bundle["rule_id"],
        "has_sufficient_evidence": True,
        "metrics": {
            "support": target_bundle["support"],
            "confidence": target_bundle["confidence"],
            "lift": target_bundle["lift"],
            "leverage": target_bundle["leverage"],
            "conviction": target_bundle["conviction"],
            "estimated_co_occurrences": target_bundle["estimated_co_occurrences"],
            "predicted_bundle_revenue": target_bundle["predicted_bundle_revenue"],
            "combined_bundle_score": target_bundle["combined_bundle_score"],
        },
        "explanation": explanation,
        "provider_used": provider,
        "external_llm_used": ext_used,
        "retrieved_evidence": evidence_docs,
    }


_GREETING_RE = re.compile(
    r"^\s*(?:hi+|hello+|hey+|hlo+|yo+|greetings|namaste|namaskara|"
    r"good\s+(?:morning|afternoon|evening|day)|how\s+are\s+you(?:\s+doing)?|"
    r"hi\s+there|hello\s+there|hey\s+there)"
    r"(?:\s+(?:aayke|assistant|bot|there))?\s*[!.,?]*\s*$",
    re.IGNORECASE,
)

_GREETING_PREFIX_RE = re.compile(
    r"^\s*(?:hi+|hello+|hey+|hlo+|namaste|namaskara|good\s+(?:morning|afternoon|evening))"
    r"(?:\s+(?:aayke|assistant|there))?[\s,!.:;-]+",
    re.IGNORECASE,
)

_THANKS_RE = re.compile(
    r"^\s*(?:thanks(?:\s+a\s+lot)?|thank\s+you(?:\s+so\s+much)?|ty|thx)\s*[!.,]*\s*$",
    re.IGNORECASE,
)


def answer_shopping_assistant_query(
    message: str,
    stock_code: Optional[str] = None,
) -> Dict:
    """
    Generative AI shopping & analytics assistant grounded strictly in FAISS RAG retrieval.
    Handles conversational greetings naturally, plus conceptual ML questions (support vs confidence),
    bundle comparisons, highest predicted revenue queries, and product-specific advice.
    """
    cleaned_msg = (message or "").strip()
    if _GREETING_RE.match(cleaned_msg):
        return {
            "answer": (
                "Hi! Welcome to **AAYKE (ಆಯ್ಕೆ)** — *Your Choice. Made Smarter.* "
                "How can I help you today? Feel free to ask about product recommendations, "
                "support/confidence/lift metrics, or which bundles have the highest predicted revenue."
            ),
            "provider_used": "local_rag_fallback",
            "external_llm_used": False,
            "retrieved_evidence": [],
        }

    if _THANKS_RE.match(cleaned_msg):
        return {
            "answer": "You're welcome! Let me know if you'd like help exploring any products or smart bundles.",
            "provider_used": "local_rag_fallback",
            "external_llm_used": False,
            "retrieved_evidence": [],
        }

    had_greeting_prefix = False
    stripped_query = _GREETING_PREFIX_RE.sub("", cleaned_msg).strip()
    if stripped_query and stripped_query != cleaned_msg:
        had_greeting_prefix = True
        cleaned_msg = stripped_query

    docs = retrieve_relevant_context(cleaned_msg, stock_code=stock_code, top_k=6)
    lower = cleaned_msg.lower()

    evidence_text = "\n".join(f"- [{d['doc_type']}] {d['title']}: {d['content']}" for d in docs)
    system_prompt = (
        "You are AAYKE Assistant, an AI shopping and data-science helper for AAYKE (Your Choice. Made Smarter.). "
        "Answer strictly using the retrieved evidence below. Do not fabricate products, prices, inventory, or order "
        "statuses. If the evidence does not cover something, say so clearly."
    )
    user_prompt = f"User question: {cleaned_msg}\n\nRetrieved knowledge base evidence:\n{evidence_text}"

    llm_res = _call_external_llm(system_prompt, user_prompt)
    if llm_res:
        text = llm_res["text"]
        if had_greeting_prefix and not re.match(r"^\s*(?:hi|hello|hey|namaskara)", text, re.IGNORECASE):
            text = f"Hi! {text}"
        return {
            "answer": text,
            "provider_used": llm_res["provider"],
            "external_llm_used": True,
            "retrieved_evidence": docs,
        }

    # Deterministic, evidence-grounded local RAG fallback synthesis
    rule_docs = [d for d in docs if d["doc_type"] == "association_rule"]
    prod_docs = [d for d in docs if d["doc_type"] == "product"]
    eval_docs = [d for d in docs if d["doc_type"] == "ml_evaluation"]
    eda_docs = [d for d in docs if d["doc_type"] in ("eda_summary", "preprocessing_summary")]

    parts: List[str] = []

    if ("support" in lower and "confidence" in lower) or (
        any(m in lower for m in ("support", "confidence", "lift", "leverage", "conviction"))
        and any(q in lower for q in ("what", "mean", "explain", "difference", "define", "is "))
    ):
        parts.append(
            "**FP-Growth Association Metrics (Support, Confidence & Lift):**\n"
            "- **Support** measures how frequently a product combination appears across *all* cleaned transactions "
            "(e.g., Support = 0.02 means 2% of all orders contain both items).\n"
            "- **Confidence** measures the conditional probability that a customer buys the recommended item "
            "*given* they already selected the antecedent item (e.g., Confidence = 0.65 means 65% of buyers of Product A also bought Product B).\n"
            "- **Lift** compares Confidence to the baseline popularity of Product B; **Lift > 1.0** indicates genuine positive co-purchase affinity rather than coincidence (association, not causation)."
        )

    if "highest" in lower and ("revenue" in lower or "bundle" in lower or "predicted" in lower):
        from models.predict import generate_all_rule_predictions
        try:
            preds = generate_all_rule_predictions(save_csv=False)
            if not preds.empty:
                top3 = preds.sort_values("predicted_bundle_revenue", ascending=False).head(3)
                lines = ["**Top Bundles by Linear Regression Predicted Revenue:**"]
                for _, r in top3.iterrows():
                    lines.append(
                        f"- **{r['antecedent_names']} + {r['consequent_names']}** ({r['rule_id']}): "
                        f"Predicted Revenue **{r['predicted_bundle_revenue']:.2f}**, "
                        f"Confidence {r['confidence']*100:.1f}%, Lift {r['lift']:.2f}x."
                    )
                parts.append("\n".join(lines))
        except Exception:
            pass

    if ("only two" in lower or "deselect" in lower or "subset" in lower or "individual" in lower) and "bundle" in lower:
        parts.append(
            "Yes — you have full control over your bundle! On any product detail page, each suggested complementary "
            "item has a selection checkbox. You can uncheck unwanted items and click **Add Selected to Cart** to buy "
            "only the specific 2+ items you want, while seeing individual prices and the updated bundle total."
        )

    if stock_code and rule_docs:
        top_r = rule_docs[0]
        m = top_r.get("metadata", {})
        parts.append(
            f"**Evidence for Selected Product ({stock_code}):**\n"
            f"{top_r['content']}"
        )
    elif rule_docs and not parts:
        lines = ["**Relevant Association Rules Found in Transaction History:**"]
        for rd in rule_docs[:3]:
            lines.append(f"- {rd['content']}")
        parts.append("\n".join(lines))

    if prod_docs and not ("support" in lower and "confidence" in lower):
        lines = ["**Matching Product Metadata:**"]
        for pd_doc in prod_docs[:2]:
            lines.append(f"- {pd_doc['content']}")
        parts.append("\n".join(lines))

    if ("dataset" in lower or "eda" in lower or "model" in lower or "r2" in lower or "accuracy" in lower) and (eda_docs or eval_docs):
        for d in eda_docs + eval_docs:
            parts.append(f"**{d['title']}:** {d['content']}")

    if not parts:
        if docs:
            parts.append("Here is what I found in the indexed knowledge base:\n" + "\n".join(f"- {d['content']}" for d in docs[:3]))
        else:
            parts.append(
                "I do not have enough indexed product or association-rule evidence in the knowledge base to answer that precisely. "
                "Please select a product or ensure the ML pipeline has been run."
            )

    answer_text = "\n\n".join(parts)
    if had_greeting_prefix:
        answer_text = f"Hi!\n\n{answer_text}"

    return {
        "answer": answer_text,
        "provider_used": "local_rag_fallback",
        "external_llm_used": False,
        "retrieved_evidence": docs,
    }
