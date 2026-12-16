import React, { useState } from "react";
import {
  Bot,
  ChevronDown,
  ChevronUp,
  Database,
  RotateCcw,
  Send,
  Sparkles,
  X,
} from "lucide-react";
import api from "../services/api";

const INITIAL_MESSAGE = {
  role: "assistant",
  text: "Namaskara! Welcome to AAYKE Assistant (ಆಯ್ಕೆ). Ask me why a combination is recommended, what support/confidence/lift mean, or which bundle has the highest predicted revenue.",
  evidence: [],
  provider: null,
};

const SUGGESTED_PROMPTS = [
  "Why is this product recommended?",
  "Explain the bundle confidence.",
  "What does lift mean?",
  "Which products complement this item?",
  "Explain the predicted bundle revenue.",
];

function renderFormattedText(text) {
  return String(text || "")
    .split(/(\*\*[^*]+\*\*)/g)
    .map((part, idx) =>
      part.startsWith("**") && part.endsWith("**") ? (
        <strong key={idx} className="font-bold">
          {part.slice(2, -2)}
        </strong>
      ) : (
        <React.Fragment key={idx}>{part}</React.Fragment>
      )
    );
}

export default function AIAssistantDrawer({ open, onOpen, onClose, activeProduct }) {
  const [messages, setMessages] = useState([INITIAL_MESSAGE]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [expandedIdx, setExpandedIdx] = useState(null);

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
          text: `AAYKE's ML/RAG service is currently unavailable (${err.response?.data?.message || err.message}). Please verify the FastAPI service on port 8000 is running.`,
          evidence: [],
          isError: true,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleClear = () => {
    setMessages([INITIAL_MESSAGE]);
    setExpandedIdx(null);
  };

  return (
    <>
      {!open && (
        <button
          type="button"
          onClick={onOpen}
          aria-label="Open AAYKE Assistant"
          className="fixed bottom-4 right-4 sm:bottom-5 sm:right-5 z-40 inline-flex items-center gap-2 sm:gap-2.5 px-3.5 py-2.5 sm:px-4 sm:py-3 rounded-full bg-[#4A2D22] hover:bg-[#76513B] text-[#FFF8F0] shadow-lg border border-[#D9AD7A]/60 transition-all"
        >
          <span className="w-7 h-7 rounded-full bg-[#C7652B] flex items-center justify-center">
            <Bot className="w-4 h-4 text-white" />
          </span>
          <span className="text-xs font-bold tracking-wide">AAYKE Assistant</span>
        </button>
      )}

      {open && (
        <div className="fixed inset-0 z-50 flex justify-end bg-[#35251D]/45">
          <div className="w-full max-w-md bg-white h-full shadow-2xl flex flex-col border-l border-[#EAD8C4]">
            <div className="px-5 py-4 bg-[#4A2D22] text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-[#C7652B] flex items-center justify-center shrink-0">
                  <Bot className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-bold text-sm truncate text-white">AAYKE Assistant (ಆಯ್ಕೆ)</h3>
                  <p className="text-[11px] text-[#F3E6D6] truncate">
                    {activeProduct ? `Context: ${activeProduct.name}` : "Your Choice. Made Smarter."}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={handleClear}
                  title="Clear conversation"
                  className="p-1.5 rounded-lg text-[#F3E6D6] hover:text-white hover:bg-white/10"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close AAYKE Assistant"
                  className="p-1.5 rounded-lg text-[#F3E6D6] hover:text-white hover:bg-white/10"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="px-4 py-2.5 bg-[#FFF8F0] border-b border-[#EAD8C4] flex items-center gap-1.5 overflow-x-auto sm:flex-wrap">
              {SUGGESTED_PROMPTS.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => sendMessage(p)}
                  className="shrink-0 text-[11px] font-medium px-2.5 py-1 rounded-full bg-white border border-[#EAD8C4] text-[#35251D] hover:border-[#C7652B] hover:text-[#C7652B] transition-colors whitespace-nowrap"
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
                        ? "bg-[#C7652B] text-white rounded-br-sm"
                        : m.isError
                          ? "bg-rose-50 text-rose-800 border border-rose-200 rounded-bl-sm"
                          : "bg-[#FFF8F0] text-[#35251D] rounded-bl-sm border border-[#EAD8C4]"
                    }`}
                  >
                    {renderFormattedText(m.text)}
                  </div>

                  {m.role === "assistant" && m.provider && (
                    <div className="mt-1.5 flex items-center gap-2 text-[11px] text-[#806D5E]">
                      <span className="inline-flex items-center gap-1">
                        <Sparkles className="w-3 h-3 text-[#C7652B]" />
                        {m.externalUsed ? m.provider : "Local RAG Fallback"}
                      </span>
                      {m.evidence?.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setExpandedIdx(expandedIdx === idx ? null : idx)}
                          className="inline-flex items-center gap-1 text-[#C7652B] font-semibold hover:underline"
                        >
                          <Database className="w-3 h-3" />
                          {m.evidence.length} FAISS sources
                          {expandedIdx === idx ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                        </button>
                      )}
                    </div>
                  )}

                  {expandedIdx === idx && m.evidence?.length > 0 && (
                    <div className="mt-2 w-full bg-[#FFF8F0] border border-[#EAD8C4] rounded-xl p-2.5 space-y-2">
                      {m.evidence.map((ev, eIdx) => (
                        <div key={eIdx} className="text-[11px] text-[#35251D] border-b last:border-0 border-[#EAD8C4] pb-1.5 last:pb-0">
                          <div className="font-semibold text-[#4A2D22] flex justify-between gap-2">
                            <span className="truncate">{ev.title}</span>
                            <span className="text-[#C7652B] shrink-0">{ev.match_type} ({ev.retrieval_score})</span>
                          </div>
                          <p className="text-[#806D5E] mt-0.5">{ev.content}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
              {loading && (
                <div className="text-xs text-[#806D5E] italic">Retrieving FAISS evidence and preparing your answer...</div>
              )}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage();
              }}
              className="p-3 border-t border-[#EAD8C4] bg-white flex items-center gap-2"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask AAYKE Assistant about bundles or metrics..."
                className="flex-1 px-3.5 py-2.5 rounded-xl border border-[#EAD8C4] bg-[#FFF8F0] focus:bg-white text-sm focus:outline-none focus:border-[#C7652B]"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                className="p-2.5 rounded-xl bg-[#C7652B] text-white hover:bg-[#A9471D] disabled:opacity-50 transition-colors"
                aria-label="Send message"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
