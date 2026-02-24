import { useState, useCallback, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Upload, FileText, X, CloudUpload, CheckCircle, AlertCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface UploadedDoc {
  id: string;
  name: string;
  size: string;
  type: string;
  uploadedAt: string;
  s3Path?: string;
  status: "uploaded" | "error";
}

const FASTAPI_UPLOAD_URL = "/api/upload"; // proxied to http://localhost:8000/upload via vite proxy

const AdminUploadPage = () => {
  const [docs, setDocs] = useState<UploadedDoc[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<string>("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback(() => setIsDragging(false), []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    uploadFiles(Array.from(e.dataTransfer.files));
  }, []);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      uploadFiles(Array.from(e.target.files));
    }
  };

  const uploadFiles = async (files: File[]) => {
    const allowed = [".pdf", ".docx", ".doc"];
    const valid = files.filter((f) =>
      allowed.some((ext) => f.name.toLowerCase().endsWith(ext))
    );

    if (valid.length === 0) {
      toast({
        title: "Invalid file type",
        description: "Only PDF and DOCX files are supported.",
        variant: "destructive",
      });
      return;
    }

    setUploading(true);

    for (let i = 0; i < valid.length; i++) {
      const file = valid[i];
      setUploadProgress(`Uploading ${file.name} (${i + 1}/${valid.length})…`);

      try {
        const formData = new FormData();
        formData.append("file", file);

        const response = await fetch(FASTAPI_UPLOAD_URL, {
          method: "POST",
          body: formData,
        });

        if (!response.ok) {
          const err = await response.json().catch(() => ({ detail: response.statusText }));
          throw new Error(err.detail || "Upload failed");
        }

        const result = await response.json();

        const newDoc: UploadedDoc = {
          id: crypto.randomUUID(),
          name: file.name,
          size: `${(file.size / 1024 / 1024).toFixed(1)} MB`,
          type: file.name.split(".").pop()?.toUpperCase() || "FILE",
          uploadedAt: new Date().toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
          }),
          s3Path: result.s3_path,
          status: "uploaded",
        };

        setDocs((prev) => [newDoc, ...prev]);

        toast({
          title: "Upload successful",
          description: `${file.name} → ${result.s3_path}`,
        });
      } catch (err: any) {
        const errorDoc: UploadedDoc = {
          id: crypto.randomUUID(),
          name: file.name,
          size: `${(file.size / 1024 / 1024).toFixed(1)} MB`,
          type: file.name.split(".").pop()?.toUpperCase() || "FILE",
          uploadedAt: new Date().toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
          }),
          status: "error",
        };
        setDocs((prev) => [errorDoc, ...prev]);

        toast({
          title: `Upload failed — ${file.name}`,
          description: err.message || "Unknown error",
          variant: "destructive",
        });
      }
    }

    setUploading(false);
    setUploadProgress("");

    // Reset input so the same file can be re-selected
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const removeDoc = (id: string) => setDocs((prev) => prev.filter((d) => d.id !== id));

  return (
    <div className="p-4 md:p-6 space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center">
          <Upload className="h-5 w-5 text-primary-foreground" />
        </div>
        <div>
          <h2 className="font-display font-semibold text-xl">Upload Documents</h2>
          <p className="text-muted-foreground text-sm">
            Upload PDF/DOCX files — they'll be stored in S3 and indexed for the knowledge base
          </p>
        </div>
      </div>

      {/* Drop zone */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`relative border-2 border-dashed rounded-2xl p-10 text-center transition-all duration-300 ${isDragging
            ? "border-primary bg-primary/5 scale-[1.01]"
            : "border-border hover:border-primary/50 bg-card/50"
          }`}
      >
        {uploading ? (
          <div className="flex flex-col items-center gap-3 animate-pulse-soft">
            <div className="h-10 w-10 border-3 border-primary/30 border-t-primary rounded-full animate-spin" />
            <p className="text-sm text-muted-foreground">{uploadProgress || "Uploading…"}</p>
            <p className="text-xs text-muted-foreground/60">Sending to FastAPI → AWS S3</p>
          </div>
        ) : (
          <>
            <CloudUpload className="h-12 w-12 mx-auto text-primary/40 mb-3" />
            <p className="font-medium text-foreground">Drag &amp; drop files here</p>
            <p className="text-sm text-muted-foreground mt-1">
              or click to browse &bull; PDF, DOCX supported
            </p>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept=".pdf,.docx,.doc"
              onChange={handleFileSelect}
              className="absolute inset-0 opacity-0 cursor-pointer"
            />
          </>
        )}
      </div>

      {/* Documents list */}
      {docs.length > 0 && (
        <div className="space-y-3">
          <h3 className="font-display font-semibold text-sm text-muted-foreground uppercase tracking-wider">
            Uploaded in this session ({docs.length})
          </h3>
          <div className="space-y-2">
            {docs.map((doc, i) => (
              <div
                key={doc.id}
                className="glass-card rounded-xl px-4 py-3 flex items-center gap-3 group animate-fade-in"
                style={{ animationDelay: `${i * 40}ms` }}
              >
                <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                  <FileText className="h-4 w-4 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{doc.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {doc.size} &bull; {doc.uploadedAt}
                    {doc.s3Path && (
                      <span className="ml-1 text-primary/70">&bull; {doc.s3Path}</span>
                    )}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {doc.status === "uploaded" ? (
                    <CheckCircle className="h-4 w-4 text-success" title="Stored in S3" />
                  ) : (
                    <AlertCircle className="h-4 w-4 text-destructive" title="Upload failed" />
                  )}
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => removeDoc(doc.id)}
                    className="opacity-0 group-hover:opacity-100 transition-opacity h-8 w-8 p-0 text-muted-foreground hover:text-destructive"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminUploadPage;
