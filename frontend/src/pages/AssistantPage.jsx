import { useEffect, useState } from "react";
import { Bot, Send, Wrench } from "lucide-react";
import { assistantApi, schemaApi } from "../services/api";
import { Card, ErrorAlert, Loading } from "../components/common/UI";

export default function AssistantPage() {
  const [messages, setMessages] = useState([]);
  const [suggested, setSuggested] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([assistantApi.history(), schemaApi.get()])
      .then(([h, s]) => {
        setMessages((h.data.results || []).reverse());
        setSuggested(s.data.suggested_assistant_prompts || []);
      })
      .finally(() => setFetching(false));
  }, []);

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
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Autonomous AI Environmental Agent</h1>
        <p className="text-sm text-slate-500">Powered by LangGraph + Python tools (classification, rules, centers, Pandas history, challenges).</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {suggested.map((q) => (
          <button key={q} onClick={() => send(q)} className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-900 hover:bg-emerald-100">{q}</button>
        ))}
      </div>
      <Card>
        {fetching ? <Loading label="Loading agent history..." /> : (
          <div className="max-h-[460px] space-y-4 overflow-y-auto pr-1">
            {messages.map((m) => (
              <div key={m.id} className="space-y-2 border-b border-slate-100 pb-4 last:border-0">
                <div className="ml-auto max-w-2xl rounded-2xl bg-emerald-700 px-4 py-2.5 text-sm text-white">{m.user_message}</div>
                <div className="max-w-3xl rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-800 space-y-2">
                  <div className="flex flex-wrap items-center gap-1.5 text-xs text-emerald-800">
                    <Bot className="h-4 w-4" /><span className="font-semibold">Tools executed:</span>
                    {(m.tools_called || []).map((t) => (
                      <span key={t} className="inline-flex items-center gap-1 rounded-md bg-emerald-100 px-2 py-0.5 font-mono text-[11px]"><Wrench className="h-3 w-3" /> {t}</span>
                    ))}
                  </div>
                  <pre className="whitespace-pre-wrap font-sans leading-relaxed">{m.agent_response}</pre>
                </div>
              </div>
            ))}
            {!messages.length && <p className="py-10 text-center text-sm text-slate-500">Ask a question or click a suggested prompt above to run the Python agent.</p>}
          </div>
        )}
        <ErrorAlert message={error} />
        <form onSubmit={(e) => { e.preventDefault(); send(); }} className="mt-4 flex gap-2">
          <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask about recycling rules, centers, your history, or eco challenges..." className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm" />
          <button disabled={loading} className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50">
            <Send className="h-4 w-4" /> {loading ? "Running..." : "Send"}
          </button>
        </form>
      </Card>
    </div>
  );
}
