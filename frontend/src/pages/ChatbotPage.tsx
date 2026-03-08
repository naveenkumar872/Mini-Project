import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Send, Trash2, Bot, User, FileText, Sparkles, Zap, ChevronDown, ChevronUp } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

interface ChatMessage {
  id: string;
  role: "user" | "bot";
  content: string;
  confidence?: number;
  sources?: string[];
  chunks?: string[];
  timestamp: Date;
}

const FASTAPI_QUERY_URL = "/api/query";

const SUGGESTED = [
  "What are the admission requirements?",
  "Library opening hours?",
  "Available scholarship programs?",
  "Contact the faculty office?",
];

// ── Typing indicator ──────────────────────────────────────────────────────────
const TypingIndicator = () => (
  <div className="flex items-end gap-3 animate-fade-in">
    <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[hsl(221,83%,53%)] to-[hsl(234,70%,40%)] flex items-center justify-center shrink-0 shadow-md">
      <Bot className="h-4 w-4 text-white" />
    </div>
    <div className="bg-white border border-border/60 rounded-2xl rounded-bl-sm px-4 py-3 shadow-sm">
      <div className="flex gap-1 items-center h-4">
        <span className="typing-dot w-2 h-2 rounded-full bg-primary/60" />
        <span className="typing-dot w-2 h-2 rounded-full bg-primary/60" />
        <span className="typing-dot w-2 h-2 rounded-full bg-primary/60" />
      </div>
    </div>
  </div>
);

// ── Confidence badge ──────────────────────────────────────────────────────────
const ConfidenceBadge = ({ value }: { value: number }) => {
  const [color, label] =
    value >= 85
      ? ["bg-emerald-50 text-emerald-700 border-emerald-200", "High"]
      : value >= 60
        ? ["bg-amber-50 text-amber-700 border-amber-200", "Medium"]
        : ["bg-red-50 text-red-700 border-red-200", "Low"];
  return (
    <span className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full border ${color}`}>
      <Sparkles className="h-2.5 w-2.5" />
      {label} · {value}%
    </span>
  );
};

// ── Time formatter ────────────────────────────────────────────────────────────
const formatTime = (d: Date) =>
  d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

// ── Main component ─────────────────────────────────────────────────────────────
const CHAT_STORAGE_KEY = "campushive_chat_messages";

// Re-hydrate Date objects after JSON.parse
function loadMessages(): ChatMessage[] {
  try {
    const raw = sessionStorage.getItem(CHAT_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as (Omit<ChatMessage, "timestamp"> & { timestamp: string })[];
    return parsed.map((m) => ({ ...m, timestamp: new Date(m.timestamp) }));
  } catch {
    return [];
  }
}

const ChatbotPage = () => {
  const { user } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>(loadMessages);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [hybridSearch, setHybridSearch] = useState(true);
  const [showChunks, setShowChunks] = useState<Record<string, boolean>>({});
  const scrollRef = useRef<HTMLDivElement>(null);

  // Persist messages to sessionStorage whenever they change
  useEffect(() => {
    sessionStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(messages));
  }, [messages]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, isTyping]);

  const sendMessage = async (text?: string) => {
    const content = (text ?? input).trim();
    if (!content || isTyping) return;

    const userMsg: ChatMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content,
      timestamp: new Date(),
    };
    setMessages((p) => [...p, userMsg]);
    setInput("");
    setIsTyping(true);

    try {
      const res = await fetch(FASTAPI_QUERY_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: content, hybrid: hybridSearch, user_email: user?.email ?? "", user_role: user?.role ?? "" }),
      });
      if (!res.ok) throw new Error(`Server error ${res.status}`);
      const data = await res.json();

      const botMsg: ChatMessage = {
        id: crypto.randomUUID(),
        role: "bot",
        content: data.answer ?? "I couldn't find relevant information.",
        confidence: data.confidence ? Math.round(data.confidence * 100) : undefined,
        sources: data.sources ?? [],
        chunks: data.chunks ?? [],
        timestamp: new Date(),
      };
      setMessages((p) => [...p, botMsg]);
    } catch {
      setMessages((p) => [
        ...p,
        {
          id: crypto.randomUUID(),
          role: "bot",
          content: "⚠️ Could not reach the backend. Make sure the FastAPI server is running on port 8000.",
          timestamp: new Date(),
        },
      ]);
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-[hsl(216,28%,97%)]">

      {/* ── Top bar ──────────────────────────────────────────────────── */}
      <div className="h-14 px-5 bg-white border-b border-border/60 flex items-center justify-between shrink-0 shadow-[0_1px_3px_0_rgba(0,0,0,0.04)]">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[hsl(221,83%,53%)] to-[hsl(234,70%,40%)] flex items-center justify-center shadow-sm">
            <Bot className="h-4 w-4 text-white" />
          </div>
          <div>
            <p className="font-semibold text-sm text-foreground leading-none">CampusHive AI</p>
            <p className="text-[10px] text-muted-foreground mt-0.5 flex items-center gap-1">
              <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-400" />
              Online · Powered by Cerebras
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          {/* Hybrid toggle */}
          <div className="flex items-center gap-2 bg-secondary/60 rounded-xl px-3 py-1.5 border border-border/50">
            <Zap className={`h-3.5 w-3.5 ${hybridSearch ? "text-primary" : "text-muted-foreground"}`} />
            <span className="text-xs font-medium text-muted-foreground hidden sm:inline">Hybrid</span>
            <Switch
              checked={hybridSearch}
              onCheckedChange={setHybridSearch}
              className="scale-90"
            />
            <span className={`text-[11px] font-semibold ${hybridSearch ? "text-primary" : "text-muted-foreground"}`}>
              {hybridSearch ? "ON" : "OFF"}
            </span>
          </div>

          {/* Clear button */}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => { setMessages([]); sessionStorage.removeItem(CHAT_STORAGE_KEY); }}
            disabled={messages.length === 0}
            className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive hover:bg-destructive/8 rounded-lg disabled:opacity-30"
            title="Clear chat"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* ── Messages ─────────────────────────────────────────────────── */}
      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto chat-scroll px-4 md:px-8 py-6 space-y-6"
      >
        {/* Empty state */}
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center min-h-[60%] text-center animate-fade-in select-none">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[hsl(221,83%,53%)] to-[hsl(234,70%,40%)] flex items-center justify-center mb-5 shadow-[0_8px_24px_-8px_hsl(221,83%,53%,0.45)]">
              <Bot className="h-8 w-8 text-white" />
            </div>
            <h2 className="font-bold text-2xl text-foreground tracking-tight mb-2">
              Hi{user?.name ? `, ${user.name}` : ""}! How can I help?
            </h2>
            <p className="text-muted-foreground text-sm max-w-sm leading-relaxed">
              Ask me about admissions, courses, campus policies, facilities, or anything college-related.
            </p>
            <div className="flex flex-wrap gap-2 mt-7 justify-center max-w-lg">
              {SUGGESTED.map((q) => (
                <button
                  key={q}
                  onClick={() => sendMessage(q)}
                  className="
                    text-xs px-4 py-2 rounded-full
                    bg-white border border-border/70
                    text-foreground/80 font-medium
                    hover:bg-primary hover:text-white hover:border-primary
                    hover:shadow-[0_4px_14px_-4px_hsl(221,83%,53%,0.4)]
                    active:scale-95 transition-all duration-150
                    shadow-sm
                  "
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Message bubbles */}
        {messages.map((msg, idx) => (
          <div
            key={msg.id}
            className={`flex items-end gap-3 animate-fade-in ${msg.role === "user" ? "flex-row-reverse" : ""}`}
            style={{ animationDelay: `${idx * 20}ms` }}
          >
            {/* Avatar */}
            <div className={`
              w-8 h-8 rounded-xl flex items-center justify-center shrink-0 shadow-sm
              ${msg.role === "user"
                ? "bg-gradient-to-br from-[hsl(221,83%,53%)] to-[hsl(250,65%,50%)]"
                : "bg-gradient-to-br from-[hsl(221,83%,53%)] to-[hsl(234,70%,40%)]"
              }
            `}>
              {msg.role === "user"
                ? <User className="h-4 w-4 text-white" />
                : <Bot className="h-4 w-4 text-white" />
              }
            </div>

            {/* Bubble + metadata */}
            <div className={`max-w-[78%] space-y-2 ${msg.role === "user" ? "items-end" : "items-start"} flex flex-col`}>
              {/* Bubble */}
              <div className={`
                rounded-2xl px-4 py-3 text-sm leading-relaxed
                ${msg.role === "user"
                  ? "bg-gradient-to-br from-[hsl(221,83%,53%)] to-[hsl(234,70%,40%)] text-white rounded-br-sm shadow-[0_4px_14px_-4px_hsl(221,83%,53%,0.5)]"
                  : "bg-white text-foreground rounded-bl-sm border border-border/50 shadow-[0_2px_12px_-4px_rgba(0,0,0,0.08)]"
                }
              `}>
                <p className="whitespace-pre-wrap">{msg.content}</p>
              </div>

              {/* Timestamp */}
              <span className="text-[10px] text-muted-foreground/60 px-1">{formatTime(msg.timestamp)}</span>

              {/* Bot metadata: confidence, sources, chunks */}
              {msg.role === "bot" && (msg.confidence !== undefined || (msg.sources && msg.sources.length > 0)) && (
                <div className="space-y-1.5 px-1 w-full">
                  {/* Confidence + search mode */}
                  <div className="flex items-center gap-2 flex-wrap">
                    {msg.confidence !== undefined && <ConfidenceBadge value={msg.confidence} />}
                    {hybridSearch && (
                      <span className="text-[10px] text-muted-foreground bg-secondary border border-border/50 px-2 py-0.5 rounded-full font-medium">
                        Hybrid
                      </span>
                    )}
                  </div>

                  {/* Sources */}
                  {msg.sources && msg.sources.length > 0 && (
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {msg.sources.map((s) => (
                        <span
                          key={s}
                          className="inline-flex items-center gap-1 text-[11px] text-blue-600 bg-blue-50 border border-blue-100 px-2 py-0.5 rounded-full font-medium"
                        >
                          <FileText className="h-2.5 w-2.5" />
                          {s.length > 28 ? s.slice(0, 28) + "…" : s}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Chunks toggle */}
                  {msg.chunks && msg.chunks.length > 0 && (
                    <div>
                      <button
                        onClick={() => setShowChunks((p) => ({ ...p, [msg.id]: !p[msg.id] }))}
                        className="flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground transition-colors font-medium"
                      >
                        {showChunks[msg.id]
                          ? <><ChevronUp className="h-3 w-3" /> Hide source chunks</>
                          : <><ChevronDown className="h-3 w-3" /> View {msg.chunks.length} source chunks</>
                        }
                      </button>
                      {showChunks[msg.id] && (
                        <div className="mt-2 space-y-1.5 animate-fade-in">
                          {msg.chunks.map((chunk, i) => (
                            <div
                              key={i}
                              className="text-[11px] text-muted-foreground bg-secondary/50 border border-border/40 rounded-lg px-3 py-2 border-l-2 border-l-primary/40 leading-relaxed"
                            >
                              <span className="text-primary font-semibold text-[10px]">#{i + 1} </span>
                              {chunk}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        ))}

        {isTyping && <TypingIndicator />}
      </div>

      {/* ── Input bar ────────────────────────────────────────────────── */}
      <div className="shrink-0 bg-white border-t border-border/60 px-4 md:px-8 py-4 shadow-[0_-2px_12px_-4px_rgba(0,0,0,0.06)]">
        <form
          onSubmit={(e) => { e.preventDefault(); sendMessage(); }}
          className="flex gap-3 max-w-4xl mx-auto"
        >
          <div className="flex-1 flex items-center bg-[hsl(216,28%,97%)] border border-border/70 rounded-2xl px-4 focus-within:border-primary/50 focus-within:ring-4 focus-within:ring-primary/8 transition-all shadow-sm">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); } }}
              placeholder="Ask anything about the college…"
              disabled={isTyping}
              className="flex-1 py-3 bg-transparent text-sm text-foreground placeholder:text-muted-foreground/60 outline-none disabled:opacity-60"
            />
          </div>
          <Button
            type="submit"
            disabled={!input.trim() || isTyping}
            className="
              h-12 w-12 rounded-2xl shrink-0 p-0
              bg-gradient-to-br from-[hsl(221,83%,53%)] to-[hsl(234,70%,40%)]
              text-white shadow-[0_4px_14px_-4px_hsl(221,83%,53%,0.5)]
              hover:shadow-[0_6px_20px_-4px_hsl(221,83%,53%,0.6)]
              hover:-translate-y-0.5 active:translate-y-0
              disabled:opacity-50 disabled:shadow-none disabled:translate-y-0
              transition-all duration-150
            "
          >
            {isTyping
              ? <div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              : <Send className="h-4 w-4" />
            }
          </Button>
        </form>
        <p className="text-center text-[10px] text-muted-foreground/50 mt-2.5">
          CampusHive AI can make mistakes. Verify important information from official sources.
        </p>
      </div>
    </div>
  );
};

export default ChatbotPage;
