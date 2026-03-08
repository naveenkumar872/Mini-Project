import { useEffect, useState } from "react";
import { ScrollText, FileText, RefreshCw, AlertCircle, FileArchive, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

interface Document {
  name: string;
  s3_key: string;
  size_bytes: number;
  uploaded_at: string;
}

const DOCS_URL = "/api/documents";

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  } catch {
    return iso;
  }
}

function fileType(name: string): string {
  const ext = name.split(".").pop()?.toLowerCase();
  if (ext === "pdf") return "PDF";
  if (ext === "docx" || ext === "doc") return "DOCX";
  return ext?.toUpperCase() || "FILE";
}

const PoliciesPage = () => {
  const [docs, setDocs] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchDocs = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(DOCS_URL);
      if (!res.ok) throw new Error(`Server error: ${res.status}`);
      const data = await res.json();
      setDocs(data.documents ?? []);
    } catch (e: any) {
      setError(e.message || "Failed to load documents");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDocs();
  }, []);

  return (
    <div className="p-4 md:p-6 space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center">
            <ScrollText className="h-5 w-5 text-primary-foreground" />
          </div>
          <div>
            <h2 className="font-display font-semibold text-xl">Policies & Documents</h2>
            <p className="text-muted-foreground text-sm">All documents uploaded by the admin</p>
          </div>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={fetchDocs}
          disabled={loading}
          className="gap-2 text-sm"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </div>

      {/* Loading */}
      {loading && (
        <div className="flex flex-col items-center justify-center py-16 gap-3 text-muted-foreground">
          <Loader2 className="h-8 w-8 animate-spin text-primary/50" />
          <p className="text-sm">Loading documents…</p>
        </div>
      )}

      {/* Error */}
      {!loading && error && (
        <div className="glass-card rounded-xl p-6 flex items-start gap-3 border-destructive/20 bg-destructive/5">
          <AlertCircle className="h-5 w-5 text-destructive shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-destructive text-sm">Failed to load documents</p>
            <p className="text-xs text-muted-foreground mt-1">{error}</p>
          </div>
        </div>
      )}

      {/* Empty state */}
      {!loading && !error && docs.length === 0 && (
        <div className="flex flex-col items-center justify-center py-16 gap-3 text-muted-foreground">
          <FileArchive className="h-12 w-12 text-muted-foreground/30" />
          <p className="font-medium text-sm">No documents uploaded yet</p>
          <p className="text-xs text-muted-foreground/60">
            Ask the admin to upload PDF or DOCX files via the Upload Documents page.
          </p>
        </div>
      )}

      {/* Document grid */}
      {!loading && !error && docs.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2">
          {docs.map((doc, i) => {
            const type = fileType(doc.name);
            const isPDF = type === "PDF";
            return (
              <div
                key={doc.s3_key}
                className="glass-card rounded-xl p-5 hover:shadow-lg transition-all duration-200 hover:-translate-y-px animate-fade-in flex items-start gap-4"
                style={{ animationDelay: `${i * 55}ms` }}
              >
                {/* Icon */}
                <div
                  className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${isPDF
                      ? "bg-red-500/10 text-red-500"
                      : "bg-blue-500/10 text-blue-500"
                    }`}
                >
                  <FileText className="h-5 w-5" />
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <h3
                      className="font-semibold text-base leading-tight break-words"
                      title={doc.name}
                    >
                      {doc.name}
                    </h3>
                    <span
                      className={`shrink-0 text-[10px] font-bold px-2 py-0.5 rounded-full border ${isPDF
                          ? "bg-red-500/10 text-red-500 border-red-500/20"
                          : "bg-blue-500/10 text-blue-500 border-blue-500/20"
                        }`}
                    >
                      {type}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">
                    {formatSize(doc.size_bytes)} &bull; Uploaded {formatDate(doc.uploaded_at)}
                  </p>
                  <p className="text-xs text-muted-foreground/50 mt-1 truncate" title={doc.s3_key}>
                    {doc.s3_key}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Footer count */}
      {!loading && !error && docs.length > 0 && (
        <p className="text-xs text-muted-foreground text-right">
          {docs.length} document{docs.length !== 1 ? "s" : ""} in knowledge base
        </p>
      )}
    </div>
  );
};

export default PoliciesPage;
