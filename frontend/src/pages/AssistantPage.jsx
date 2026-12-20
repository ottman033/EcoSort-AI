import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Bot, Send, Wrench, Sparkles, User, Terminal, Loader2,
  MessageSquare, Zap, ChevronDown, Trash2,
} from "lucide-react";
import { assistantApi, schemaApi } from "../services/api";
import { ErrorAlert, Loading } from "../components/common/UI";

/* ─────────────────────────  MOTION  ───────────────────────── */

const EASE = [0.22, 1, 0.36, 1];

const rise = {
  hidden: { opacity: 0, y: 24, filter: "blur(8px)" },
  show: { opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: 0.65, ease: EASE } },
};

const stagger = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07, delayChildren: 0.05 } },
};

/* ─────────────────────────  SUB-COMPONENTS  ───────────────────────── */

function ToolChip({ tool, index }) {
  return (
    <motion.span
      initial={{ opacity: 0, scale: 0.85, y: 6 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ delay: 0.15 + index * 0.06, duration: 0.4, ease: EASE }}
      className="inline-flex items-center gap-1 rounded-md border border-[#143A2B]/15 bg-[#F4F1E8] px-2 py-0.5 font-mono text-[11px] font-medium text-[#143A2B]"
    >
      <Wrench className="h-3 w-3 text-[#3E8E63]" /> {tool}
    </motion.span>
  );
}

function MessageBubble({ m, index }) {
  const tools = m.tools_called || [];
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, ease: EASE, delay: index * 0.04 }}
      className="space-y-3"
    >
      {/* USER */}
      <div className="flex justify-end">
        <motion.div
          initial={{ opacity: 0, x: 20, scale: 0.96 }}
          animate={{ opacity: 1, x: 0, scale: 1 }}
          transition={{ duration: 0.5, ease: EASE }}
          className="group relative max-w-2xl"
        >
          <div className="relative overflow-hidden rounded-2xl rounded-tr-md bg-[#143A2B] px-4 py-3 text-sm text-white shadow-lg shadow-[#143A2B]/15">
            <div className="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full bg-[#D6F27A]/15 blur-2xl" />
            <div className="relative flex items-start gap-2">
              <User className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#D6F27A]" />
              <p className="leading-relaxed">{m.user_message}</p>
            </div>
          </div>
        </motion.div>
      </div>

      {/* AGENT */}
      <div className="flex justify-start">
        <motion.div
          initial={{ opacity: 0, x: -20, scale: 0.96 }}
          animate={{ opacity: 1, x: 0, scale: 1 }}
          transition={{ duration: 0.55, ease: EASE, delay: 0.1 }}
          className="max-w-3xl"
        >
          <div className="relative overflow-hidden rounded-2xl rounded-tl-md border border-[#1E2A22]/10 bg-white p-4 shadow-sm">
            {/* Tool bar */}
            {tools.length > 0 && (
              <div className="mb-3 flex flex-wrap items-center gap-1.5 border-b border-[#E6E1D3] pb-3">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-[#6B776E]">
                  <Terminal className="h-3 w-3" /> Tools executed
                </span>
                {tools.map((t, i) => (
                  <ToolChip key={t + i} tool={t} index={i} />
                ))}
              </div>
            )}

            {/* Agent response */}
            <div className="flex gap-3">
              <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#D6F27A] text-[#143A2B]">
                <Bot className="h-4 w-4" />
              </span>
              <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-[#143A2B]">
                {m.agent_response}
              </pre>
            </div>
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
}

function ThinkingBubble() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.4, ease: EASE }}
      className="flex justify-start"
    >
      <div className="flex items-center gap-3 rounded-2xl rounded-tl-md border border-[#1E2A22]/10 bg-white p-4 shadow-sm">
        <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#D6F27A] text-[#143A2B]">
          <Bot className="h-4 w-4" />
        </span>
        <div className="flex items-center gap-1.5">
          {[0, 1, 2].map((i) => (
            <motion.span
              key={i}
              animate={{ y: [0, -6, 0], opacity: [0.4, 1, 0.4] }}
              transition={{ duration: 1, repeat: Infinity, delay: i * 0.15, ease: "easeInOut" }}
              className="h-2 w-2 rounded-full bg-[#3E8E63]"
            />
          ))}
          <span className="ml-2 text-xs font-medium text-[#6B776E]">Running tools…</span>
        </div>
      </div>
    </motion.div>
  );
}

/* ─────────────────────────  PAGE  ───────────────────────── */

export default function AssistantPage() {
  const [messages, setMessages] = useState([]);
  const [suggested, setSuggested] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [error, setError] = useState("");

  const scrollRef = useRef(null);
  const inputRef = useRef(null);
  const [showScrollBtn, setShowScrollBtn] = useState(false);

  useEffect(() => {
    Promise.all([assistantApi.history(), schemaApi.get()])
      .then(([h, s]) => {
        setMessages((h.data.results || []).reverse());
        setSuggested(s.data.suggested_assistant_prompts || []);
      })
      .finally(() => setFetching(false));
  }, []);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const nearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 120;
    if (nearBottom || loading) {
      el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
    }
  }, [messages, loading]);

  const onScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    setShowScrollBtn(el.scrollHeight - el.scrollTop - el.clientHeight > 200);
  };

  const scrollToBottom = () => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  };

  const send = async (text) => {
    const query = (text || input).trim();
    if (!query) return;
    setLoading(true);
    setError("");
    if (!text) setInput("");
    try {
      const { data } = await assistantApi.chat({ message: query });
      setMessages((prev) => [...prev, data]);
    } catch (err) {
      setError(err.response?.data?.detail || "Agent execution failed.");
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  };

  return (
    <div className="space-y-6">
      {/* ── Header ── */}
      <motion.div
        variants={stagger}
        initial="hidden"
        animate="show"
        className="flex flex-wrap items-end justify-between gap-4"
      >
        <div>
          <motion.p variants={rise} className="text-xs font-semibold uppercase tracking-[0.16em] text-[#3E8E63]">
            Autonomous Agent
          </motion.p>
          <motion.h1
            variants={rise}
            className="mt-2 font-display text-3xl font-bold leading-[1.05] tracking-[-0.02em] text-[#143A2B] sm:text-4xl"
          >
            AI Environmental <span className="italic font-serif text-[#3E8E63]">Agent</span>
          </motion.h1>
          <motion.p variants={rise} className="mt-2 max-w-2xl text-sm text-[#6B776E]">
            Powered by LangGraph + Python tools (classification, rules, centers, Pandas history, challenges).
          </motion.p>
        </div>

        <motion.div
          variants={rise}
          className="inline-flex items-center gap-2 rounded-full border border-[#1E2A22]/10 bg-white px-4 py-2 text-xs font-semibold text-[#143A2B]"
        >
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#3E8E63] opacity-60" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-[#3E8E63]" />
          </span>
          Agent online
        </motion.div>
      </motion.div>

      {/* ── Suggested prompts ── */}
      {suggested.length > 0 && (
        <motion.div
          variants={stagger}
          initial="hidden"
          animate="show"
          className="flex flex-wrap gap-2"
        >
          {suggested.map((q, i) => (
            <motion.button
              key={q}
              variants={rise}
              whileHover={{ y: -2, scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              transition={{ type: "spring", stiffness: 400, damping: 20 }}
              onClick={() => send(q)}
              disabled={loading}
              className="group inline-flex items-center gap-1.5 rounded-full border border-[#1E2A22]/10 bg-white px-3.5 py-1.5 text-xs font-medium text-[#143A2B] transition-colors hover:border-[#3E8E63] hover:bg-[#F4F1E8] disabled:opacity-50"
            >
              <Sparkles className="h-3 w-3 text-[#3E8E63] transition-transform group-hover:rotate-12" />
              {q}
            </motion.button>
          ))}
        </motion.div>
      )}

      {/* ── Chat panel ── */}
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: EASE, delay: 0.1 }}
        className="relative overflow-hidden rounded-[24px] border border-[#1E2A22]/10 bg-white shadow-xl shadow-[#143A2B]/5"
      >
        {/* decorative top gradient */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-[#F4F1E8] to-transparent" />

        {fetching ? (
          <div className="py-16">
            <Loading label="Loading agent history..." />
          </div>
        ) : (
          <div
            ref={scrollRef}
            onScroll={onScroll}
            className="relative max-h-[560px] space-y-6 overflow-y-auto p-5 sm:p-6"
          >
            {messages.length === 0 ? (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, ease: EASE }}
                className="flex flex-col items-center justify-center py-16 text-center"
              >
                <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#143A2B] text-[#D6F27A]">
                  <Bot className="h-7 w-7" />
                </span>
                <h3 className="mt-5 font-display text-xl font-bold tracking-tight text-[#143A2B]">
                  Ask the agent anything
                </h3>
                <p className="mt-2 max-w-sm text-sm text-[#6B776E]">
                  Click a suggested prompt above, or type below to run the Python agent on recycling rules, centers, your history, or eco challenges.
                </p>
              </motion.div>
            ) : (
              <AnimatePresence initial={false}>
                {messages.map((m, idx) => (
                  <MessageBubble key={m.id} m={m} index={idx} />
                ))}
                {loading && <ThinkingBubble key="thinking" />}
              </AnimatePresence>
            )}
          </div>
        )}

        {/* Scroll-to-bottom button */}
        <AnimatePresence>
          {showScrollBtn && !fetching && (
            <motion.button
              initial={{ opacity: 0, scale: 0.8, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.8, y: 8 }}
              onClick={scrollToBottom}
              className="absolute bottom-24 right-6 z-10 flex h-10 w-10 items-center justify-center rounded-full border border-[#1E2A22]/10 bg-white text-[#143A2B] shadow-lg transition hover:bg-[#F4F1E8]"
            >
              <ChevronDown className="h-4 w-4" />
            </motion.button>
          )}
        </AnimatePresence>

        {/* ── Composer ── */}
        <div className="relative border-t border-[#1E2A22]/10 bg-[#F4F1E8]/60 p-4 sm:p-5">
          <ErrorAlert message={error} />

          <form
            onSubmit={(e) => { e.preventDefault(); send(); }}
            className="relative flex items-end gap-2"
          >
            <div className="relative flex-1">
              <MessageSquare className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B776E]" />
              <input
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about recycling rules, centers, your history, or eco challenges..."
                disabled={loading}
                className="w-full rounded-2xl border border-[#1E2A22]/10 bg-white py-3 pl-10 pr-4 text-sm text-[#143A2B] placeholder:text-[#6B776E]/70 shadow-sm outline-none transition focus:border-[#3E8E63] focus:ring-4 focus:ring-[#3E8E63]/10 disabled:opacity-60"
              />
            </div>

            <motion.button
              type="submit"
              disabled={loading || !input.trim()}
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.96 }}
              transition={{ type: "spring", stiffness: 400, damping: 18 }}
              className="group inline-flex h-[46px] shrink-0 items-center gap-2 rounded-2xl bg-[#143A2B] px-5 text-sm font-semibold text-white shadow-lg shadow-[#143A2B]/20 transition hover:bg-[#0E2A1F] hover:shadow-xl hover:shadow-[#143A2B]/30 disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Running
                </>
              ) : (
                <>
                  <Send className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  Send
                </>
              )}
            </motion.button>
          </form>

          <p className="mt-2 text-[11px] text-[#6B776E]">
            Press Enter to send. The agent executes deterministic Python tools — no fabricated impact claims.
          </p>
        </div>
      </motion.div>
    </div>
  );
}