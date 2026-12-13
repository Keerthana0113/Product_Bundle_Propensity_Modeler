import React, { useState } from "react";
import { Bot, ChevronDown, ChevronUp, Database, Send, Sparkles, X } from "lucide-react";
import api from "../services/api";

const SUGGESTED_PROMPTS = [
  "Which bundle has the highest predicted revenue?",
  "What is the difference between support and confidence?",
  "Can I purchase only two products from a bundle?",
  "Summarize the dataset and ML model evaluation.",
];

export default function AIAssistantDrawer({ open, onClose, activeProduct }) {
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      text: "Hello! I am BundleIQ Assistant. Ask me about product bundles, FP-Growth metrics, ML predicted revenue, or dataset insights. Every answer is grounded in our FAISS RAG knowledge base.",
      evidence: [],
      provider: null,
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [expandedIdx, setExpandedIdx] = useState(null);

  if (!open) return null;

  const sendMessage = async (textToSend) => {
    const query = (textToSend ?? input).trim();
    if (!query || loading) return;

    setMessages((prev) => [...prev, { role: "user", text: query }]);
    setInput("");
    setLoading(true);
    try {
      const res = await api.post("/ai/chat", {
        message: query,
        stock_code: activeProduct?.stockCode || null,
      });
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: res.data.answer,
          evidence: res.data.retrieved_evidence || [],
          provider: res.data.provider_used,
          externalUsed: res.data.external_llm_used,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: `Unable to reach the RAG assistant right now: ${err.response?.data?.message || err.message}`,
          evidence: [],
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-navy-900/40 backdrop-blur-xs">
      <div className="w-full max-w-md bg-white h-full shadow-2xl flex flex-col border-l border-slate-200">
        <div className="px-5 py-4 bg-gradient-to-r from-navy-900 to-navy-800 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-brand-600 flex items-center justify-center">
              <Bot className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-sm">BundleIQ AI Assistant</h3>
              <p className="text-[11px] text-slate-300">
                {activeProduct ? `Context: ${activeProduct.name}` : "Grounded RAG & ML Insights"}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/10">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap gap-1.5">
          {activeProduct && (
            <button
              onClick={() => sendMessage(`Why are bundles recommended for ${activeProduct.name}?`)}
              className="text-[11px] font-medium px-2.5 py-1 rounded-full bg-brand-100 text-brand-700 hover:bg-brand-200"
            >
              Explain {activeProduct.stockCode} bundle
            </button>
          )}
          {SUGGESTED_PROMPTS.map((p) => (
            <button
              key={p}
              onClick={() => sendMessage(p)}
              className="text-[11px] font-medium px-2.5 py-1 rounded-full bg-white border border-slate-200 text-navy-700 hover:border-brand-500"
            >
              {p}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.map((m, idx) => (
            <div key={idx} className={`flex flex-col ${m.role === "user" ? "items-end" : "items-start"}`}>
              <div
                className={`max-w-[90%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                  m.role === "user"
                    ? "bg-brand-600 text-white rounded-br-sm"
                    : "bg-slate-100 text-navy-900 rounded-bl-sm border border-slate-200"
                }`}
              >
                {m.text}
              </div>

              {m.role === "assistant" && m.provider && (
                <div className="mt-1.5 flex items-center gap-2 text-[11px] text-slate-500">
                  <span className="inline-flex items-center gap-1">
                    <Sparkles className="w-3 h-3 text-brand-500" />
                    {m.externalUsed ? m.provider : "Local RAG Fallback"}
                  </span>
                  {m.evidence?.length > 0 && (
                    <button
                      onClick={() => setExpandedIdx(expandedIdx === idx ? null : idx)}
                      className="inline-flex items-center gap-1 text-brand-600 font-medium hover:underline"
                    >
                      <Database className="w-3 h-3" />
                      {m.evidence.length} FAISS sources
                      {expandedIdx === idx ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                    </button>
                  )}
                </div>
              )}

              {expandedIdx === idx && m.evidence?.length > 0 && (
                <div className="mt-2 w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 space-y-2">
                  {m.evidence.map((ev, eIdx) => (
                    <div key={eIdx} className="text-[11px] text-slate-700 border-b last:border-0 border-slate-200 pb-1.5 last:pb-0">
                      <div className="font-semibold text-navy-800 flex justify-between">
                        <span>{ev.title}</span>
                        <span className="text-brand-600">{ev.match_type} ({ev.retrieval_score})</span>
                      </div>
                      <p className="text-slate-600 mt-0.5">{ev.content}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
          {loading && (
            <div className="text-xs text-slate-500 italic">Retrieving FAISS evidence and generating answer...</div>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage();
          }}
          className="p-3 border-t border-slate-200 bg-white flex items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about bundles, rules, or revenue..."
            className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-500"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="p-2.5 rounded-xl bg-brand-600 text-white hover:bg-brand-700 disabled:opacity-50"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
