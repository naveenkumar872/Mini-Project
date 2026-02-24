import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Send, Trash2, Bot, User, FileText, Sparkles } from "lucide-react";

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

const TypingIndicator = () => (
  <div className="flex items-start gap-3 animate-fade-in">
    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[hsl(217,71%,55%)] to-[hsl(220,60%,30%)] flex items-center justify-center shrink-0 shadow-lg">
      <Bot className="h-5 w-5 text-primary-foreground" />
    </div>
    <div className="bg-card rounded-2xl rounded-tl-sm px-5 py-4 shadow-[0_4px_20px_-4px_hsl(var(--border))]">
      <div className="flex gap-1.5">
        <span className="typing-dot w-2.5 h-2.5 rounded-full bg-primary" />
        <span className="typing-dot w-2.5 h-2.5 rounded-full bg-primary" />
        <span className="typing-dot w-2.5 h-2.5 rounded-full bg-primary" />
      </div>
    </div>
  </div>
);

const ConfidenceBadge = ({ value }: { value: number }) => {
  const color =
    value >= 90
      ? "bg-success text-success-foreground"
      : value >= 70
        ? "bg-warning text-warning-foreground"
        : "bg-destructive text-destructive-foreground";
  return (
    <span className={`inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full font-semibold shadow-sm ${color}`}>
      <Sparkles className="h-3 w-3" /> {value}%
    </span>
  );
};

const ChatbotPage = () => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [hybridSearch, setHybridSearch] = useState(true);
  const [showChunks, setShowChunks] = useState<Record<string, boolean>>({});
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, isTyping]);

  const sendMessage = async () => {
    if (!input.trim() || isTyping) return;
    const userMsg: ChatMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content: input.trim(),
      timestamp: new Date(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setIsTyping(true);

    try {
      const res = await fetch(FASTAPI_QUERY_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: userMsg.content, hybrid: hybridSearch }),
      });
      if (!res.ok) throw new Error(`Server error ${res.status}`);
      const data = await res.json();
      const botMsg: ChatMessage = {
        id: crypto.randomUUID(),
        role: "bot",
        content: data.answer ?? data.response ?? "I couldn't find relevant information.",
        confidence: data.confidence ? Math.round(data.confidence * 100) : undefined,
        sources: data.sources ?? [],
        chunks: data.chunks ?? [],
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, botMsg]);
    } catch {
      const errMsg: ChatMessage = {
        id: crypto.randomUUID(),
        role: "bot",
        content:
          "\u26a0\ufe0f Could not reach the backend. Make sure the FastAPI server is running on port 8000.",
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, errMsg]);
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Top Bar */}
      <div className="h-12 px-4 bg-card/80 backdrop-blur-md border-b flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2">
          <Bot className="h-5 w-5 text-primary" />
          <span className="font-display font-bold text-sm text-foreground">Chatbot</span>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 text-sm">
            <span className="text-muted-foreground text-xs hidden sm:inline">Hybrid</span>
            <Switch checked={hybridSearch} onCheckedChange={setHybridSearch} />
            <span className={`text-xs font-medium ${hybridSearch ? "text-success" : "text-muted-foreground"}`}>
              {hybridSearch ? "ON" : "OFF"}
            </span>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setMessages([])}
            className="text-muted-foreground hover:text-destructive h-8 w-8 p-0"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Messages scroll area — flex-1 so it fills remaining height */}
      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto p-4 md:p-6 space-y-5 chat-scroll bg-secondary/30"
      >
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-center animate-fade-in">
            <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-[hsl(217,71%,55%)] to-[hsl(220,60%,30%)] flex items-center justify-center mb-5 shadow-[0_8px_30px_-8px_hsl(var(--primary)/0.4)]">
              <Bot className="h-10 w-10 text-primary-foreground" />
            </div>
            <h3 className="font-display font-bold text-2xl mb-2 text-foreground">How can I help you today?</h3>
            <p className="text-muted-foreground text-sm max-w-md">
              Ask me about admissions, courses, campus facilities, policies, or any college-related questions.
            </p>
            <div className="flex flex-wrap gap-2 mt-6 justify-center max-w-lg">
              {["What are the admission requirements?", "Library hours?", "Scholarship details"].map((q) => (
                <button
                  key={q}
                  onClick={() => setInput(q)}
                  className="text-xs px-4 py-2.5 rounded-full border bg-card hover:bg-primary hover:text-primary-foreground transition-all duration-200 text-foreground shadow-sm hover:shadow-md hover:-translate-y-0.5"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex items-start gap-3 ${msg.role === "user" ? "flex-row-reverse" : ""} animate-fade-in`}
          >
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-lg ${msg.role === "user"
                  ? "bg-gradient-to-br from-[hsl(217,71%,55%)] to-[hsl(250,60%,50%)]"
                  : "bg-gradient-to-br from-[hsl(217,71%,55%)] to-[hsl(220,60%,30%)]"
                }`}
            >
              {msg.role === "user" ? (
                <User className="h-5 w-5 text-primary-foreground" />
              ) : (
                <Bot className="h-5 w-5 text-primary-foreground" />
              )}
            </div>
            <div className="max-w-[75%] space-y-2">
              <div
                className={`rounded-2xl px-5 py-4 shadow-[0_4px_20px_-4px_hsl(var(--border)),0_2px_4px_-2px_rgba(0,0,0,0.06)] border border-border/40 ${msg.role === "user"
                    ? "bg-gradient-to-br from-[hsl(217,71%,50%)] to-[hsl(230,65%,40%)] text-primary-foreground rounded-tr-sm"
                    : "bg-card text-card-foreground rounded-tl-sm"
                  }`}
              >
                <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.content}</p>
              </div>
              {msg.role === "bot" && msg.confidence && (
                <div className="space-y-2 pl-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <ConfidenceBadge value={msg.confidence} />
                    {hybridSearch && (
                      <span className="text-[10px] text-muted-foreground bg-secondary px-2 py-0.5 rounded-full">
                        Hybrid Search
                      </span>
                    )}
                  </div>
                  {msg.sources && msg.sources.length > 0 && (
                    <div className="flex items-center gap-1 flex-wrap">
                      {msg.sources.map((s) => (
                        <span
                          key={s}
                          className="inline-flex items-center gap-1 text-[11px] text-primary bg-primary/10 px-2 py-0.5 rounded-full"
                        >
                          <FileText className="h-3 w-3" /> {s}
                        </span>
                      ))}
                    </div>
                  )}
                  {msg.chunks && msg.chunks.length > 0 && (
                    <div>
                      <button
                        onClick={() => setShowChunks((p) => ({ ...p, [msg.id]: !p[msg.id] }))}
                        className="text-[11px] text-muted-foreground hover:text-foreground transition-colors underline underline-offset-2"
                      >
                        {showChunks[msg.id] ? "Hide" : "Show"} retrieved chunks ({msg.chunks.length})
                      </button>
                      {showChunks[msg.id] && (
                        <div className="mt-2 space-y-1.5 animate-fade-in">
                          {msg.chunks.map((chunk, i) => (
                            <div
                              key={i}
                              className="text-[11px] text-muted-foreground bg-secondary/60 rounded-lg px-3 py-2 border-l-2 border-primary/30"
                            >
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

      {/* Input bar */}
      <div className="p-4 border-t bg-card/80 backdrop-blur-md shrink-0">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage();
          }}
          className="flex gap-2 max-w-4xl mx-auto"
        >
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask anything about the college..."
            className="flex-1 h-12 bg-secondary/50 text-sm rounded-xl"
            disabled={isTyping}
          />
          <Button
            type="submit"
            disabled={!input.trim() || isTyping}
            className="h-12 w-12 rounded-xl bg-gradient-to-br from-[hsl(217,71%,55%)] to-[hsl(230,65%,40%)] text-primary-foreground p-0 shrink-0 shadow-[0_4px_0_0_rgba(0,0,0,0.2)] hover:shadow-[0_2px_0_0_rgba(0,0,0,0.2)] hover:translate-y-[2px] active:translate-y-[4px] active:shadow-none transition-all duration-150"
          >
            {isTyping ? (
              <div className="h-4 w-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
          </Button>
        </form>
      </div>
    </div>
  );
};

export default ChatbotPage;
