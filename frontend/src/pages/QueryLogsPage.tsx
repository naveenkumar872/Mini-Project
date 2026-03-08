import { useEffect, useState } from "react";
import {
  ClipboardList, RefreshCw, AlertCircle, Loader2,
  User, Bot, FileText, Sparkles, ChevronDown, ChevronUp,
  Shield, GraduationCap, Briefcase, Inbox,
} from "lucide-react";
import { Button } from "@/components/ui/button";

interface LogEntry {
  timestamp: string;
  user_email: string;
  user_role: string;
  query: string;
  answer: string;
  sources: string[];
  confidence: number;
}

const LOGS_URL = "/api/logs";

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleString("en-US", {
      month: "short", day: "numeric", year: "numeric",
      hour: "2-digit", minute: "2-digit",
    });
  } catch { return iso; }
}

function confidenceLabel(c: number): { label: string; cls: string } {
  const pct = Math.round(c * 100);
  if (pct >= 70) return { label: `High · ${pct}%`, cls: "bg-emerald-50 text-emerald-700 border-emerald-200" };
  if (pct >= 40) return { label: `Med · ${pct}%`, cls: "bg-amber-50 text-amber-700 border-amber-200" };
  return { label: `Low · ${pct}%`, cls: "bg-red-50 text-red-700 border-red-200" };
}

function RoleIcon({ role }: { role: string }) {
  if (role === "Admin") return <Shield className="h-3.5 w-3.5" />;
  if (role === "Staff") return <Briefcase className="h-3.5 w-3.5" />;
  return <GraduationCap className="h-3.5 w-3.5" />;
}

function roleColor(role: string): string {
  if (role === "Admin") return "bg-amber-50 text-amber-700 border-amber-200";
  if (role === "Staff") return "bg-emerald-50 text-emerald-700 border-emerald-200";
  return "bg-blue-50 text-blue-700 border-blue-200";
}

// ── Single log card ───────────────────────────────────────────────────────────
const LogCard = ({ entry, index }: { entry: LogEntry; index: number }) => {
  const [open, setOpen] = useState(false);
  const conf = confidenceLabel(entry.confidence);

  return (
    <div
      className="glass-card rounded-xl overflow-hidden animate-fade-in"
      style={{ animationDelay: `${index * 40}ms` }}
    >
      {/* Header row */}
      <button
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-start gap-4 px-5 py-4 text-left hover:bg-muted/30 transition-colors"
      >
        {/* User avatar */}
        <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
          <User className="h-4 w-4 text-primary" />
        </div>

        {/* Main content */}
        <div className="flex-1 min-w-0 space-y-1.5">
          {/* Query */}
          <p className="font-semibold text-sm text-foreground leading-snug line-clamp-2">
            {entry.query}
          </p>
          {/* Meta row */}
          <div className="flex items-center flex-wrap gap-2 text-xs text-muted-foreground">
            <span>{entry.user_email}</span>
            <span className="text-border">·</span>
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border font-medium text-[11px] ${roleColor(entry.user_role)}`}
            >
              <RoleIcon role={entry.user_role} />
              {entry.user_role}
            </span>
            <span className="text-border">·</span>
            <span>{formatDate(entry.timestamp)}</span>
            <span className="text-border">·</span>
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border font-semibold text-[11px] ${conf.cls}`}
            >
              <Sparkles className="h-2.5 w-2.5" />
              {conf.label}
            </span>
          </div>
        </div>

        {/* Expand icon */}
        <div className="shrink-0 text-muted-foreground mt-1">
          {open ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </div>
      </button>

      {/* Expanded answer */}
      {open && (
        <div className="border-t border-border/40 px-5 py-4 space-y-4 animate-fade-in">
          {/* Answer */}
          <div className="flex items-start gap-3">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-[hsl(221,83%,53%)] to-[hsl(234,70%,40%)] flex items-center justify-center shrink-0 shadow-sm">
              <Bot className="h-3.5 w-3.5 text-white" />
            </div>
            <p className="text-sm text-foreground leading-relaxed whitespace-pre-wrap flex-1 bg-muted/40 rounded-xl px-4 py-3 border border-border/40">
              {entry.answer}
            </p>
          </div>

          {/* Sources */}
          {entry.sources && entry.sources.length > 0 && (
            <div className="flex items-center gap-2 flex-wrap pl-10">
              <span className="text-xs text-muted-foreground font-medium">Sources:</span>
              {entry.sources.map((s) => (
                <span
                  key={s}
                  className="inline-flex items-center gap-1 text-[11px] text-blue-600 bg-blue-50 border border-blue-100 px-2 py-0.5 rounded-full font-medium"
                >
                  <FileText className="h-2.5 w-2.5" />
                  {s.length > 35 ? s.slice(0, 35) + "…" : s}
                </span>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

// ── Page ─────────────────────────────────────────────────────────────────────
const QueryLogsPage = () => {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<"all" | "Student" | "Staff" | "Admin">("all");

  const fetchLogs = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(LOGS_URL);
      if (!res.ok) throw new Error(`Server error: ${res.status}`);
      const data = await res.json();
      setLogs(data.logs ?? []);
    } catch (e: any) {
      setError(e.message || "Failed to load logs");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchLogs(); }, []);

  const filtered = filter === "all"
    ? logs
    : logs.filter((l) => l.user_role === filter);

  return (
    <div className="p-4 md:p-6 space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center">
            <ClipboardList className="h-5 w-5 text-primary-foreground" />
          </div>
          <div>
            <h2 className="font-display font-semibold text-xl">Query Logs</h2>
            <p className="text-muted-foreground text-sm">
              All student & staff queries — stored in S3
            </p>
          </div>
        </div>
        <Button variant="outline" size="sm" onClick={fetchLogs} disabled={loading} className="gap-2">
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </div>

      {/* Filter pills */}
      {!loading && !error && logs.length > 0 && (
        <div className="flex items-center gap-2 flex-wrap">
          {(["all", "Student", "Staff", "Admin"] as const).map((role) => (
            <button
              key={role}
              onClick={() => setFilter(role)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all ${filter === role
                  ? "bg-primary text-primary-foreground border-primary shadow-sm"
                  : "bg-card text-muted-foreground border-border hover:border-primary/50"
                }`}
            >
              {role === "all" ? `All (${logs.length})` : `${role} (${logs.filter((l) => l.user_role === role).length})`}
            </button>
          ))}
        </div>
      )}

      {/* Loading */}
      {loading && (
        <div className="flex flex-col items-center justify-center py-16 gap-3 text-muted-foreground">
          <Loader2 className="h-8 w-8 animate-spin text-primary/50" />
          <p className="text-sm">Fetching logs from S3…</p>
        </div>
      )}

      {/* Error */}
      {!loading && error && (
        <div className="glass-card rounded-xl p-6 flex items-start gap-3 border-destructive/20 bg-destructive/5">
          <AlertCircle className="h-5 w-5 text-destructive shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-destructive text-sm">Failed to load logs</p>
            <p className="text-xs text-muted-foreground mt-1">{error}</p>
          </div>
        </div>
      )}

      {/* Empty */}
      {!loading && !error && logs.length === 0 && (
        <div className="flex flex-col items-center justify-center py-16 gap-3 text-muted-foreground">
          <Inbox className="h-12 w-12 text-muted-foreground/30" />
          <p className="font-medium text-sm">No queries logged yet</p>
          <p className="text-xs text-muted-foreground/60">
            Logs appear here after students or staff send their first query.
          </p>
        </div>
      )}

      {/* Log list */}
      {!loading && !error && filtered.length > 0 && (
        <div className="space-y-3">
          {filtered.map((entry, i) => (
            <LogCard key={`${entry.timestamp}-${i}`} entry={entry} index={i} />
          ))}
        </div>
      )}

      {/* Footer */}
      {!loading && !error && logs.length > 0 && (
        <p className="text-xs text-muted-foreground text-right">
          Showing {filtered.length} of {logs.length} log{logs.length !== 1 ? "s" : ""} (newest first · max 200)
        </p>
      )}
    </div>
  );
};

export default QueryLogsPage;
