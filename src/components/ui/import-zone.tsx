"use client";

import { useState, useRef } from "react";
import { cn } from "@/lib/utils";
import { IconLoader, IconCheck, IconX, IconUpload, IconLink, IconFileText } from "@/components/icons";

// ── Import Zone — reusable file/URL/text import component ────────────────────

type ImportMode = "file" | "url" | "text";

interface ImportZoneProps {
  onImport: (data: { type: ImportMode; content: string; filename?: string; url?: string }) => Promise<void>;
  compact?: boolean;
  placeholder?: string;
  className?: string;
}

export function ImportZone({ onImport, compact, placeholder, className }: ImportZoneProps) {
  const [mode, setMode] = useState<ImportMode>("file");
  const [importing, setImporting] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [urlInput, setUrlInput] = useState("");
  const [textInput, setTextInput] = useState("");
  const [dragOver, setDragOver] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  async function handleFile(file: File) {
    setImporting(true);
    setError(null);
    setResult(null);
    try {
      const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
      const binaryTypes = ["pdf", "doc", "docx", "png", "jpg", "jpeg", "webp", "svg"];

      let text: string;

      if (binaryTypes.includes(ext)) {
        // Binary files: upload to server for extraction (PDF via Claude Vision, etc.)
        const formData = new FormData();
        formData.append("file", file);

        const res = await fetch("/api/studio/upload", {
          method: "POST",
          body: formData,
        });

        if (!res.ok) {
          const err = await res.json().catch(() => ({ error: "Upload failed" }));
          throw new Error(err.error || `Upload failed (${res.status})`);
        }

        const data = await res.json();
        if (!data.text) {
          throw new Error(data.message || "Could not extract text from file.");
        }
        text = data.text;
      } else {
        // Text files: read client-side
        text = await file.text();
      }

      if (!text.trim()) {
        throw new Error("File appears to be empty.");
      }

      await onImport({ type: "file", content: text, filename: file.name });
      setResult(`Imported: ${file.name}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Import failed");
    } finally {
      setImporting(false);
    }
  }

  async function handleUrl() {
    if (!urlInput.trim()) return;
    setImporting(true);
    setError(null);
    setResult(null);
    try {
      await onImport({ type: "url", content: urlInput.trim(), url: urlInput.trim() });
      setResult(`Imported from URL`);
      setUrlInput("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Import failed");
    } finally {
      setImporting(false);
    }
  }

  async function handleText() {
    if (!textInput.trim()) return;
    setImporting(true);
    setError(null);
    setResult(null);
    try {
      await onImport({ type: "text", content: textInput.trim() });
      setResult("Text imported");
      setTextInput("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Import failed");
    } finally {
      setImporting(false);
    }
  }

  if (compact) {
    return (
      <div className={cn("flex items-center gap-1", className)}>
        <input ref={fileRef} type="file" className="hidden" accept=".pdf,.txt,.md,.csv,.json,.doc,.docx"
          onChange={e => { const f = e.target.files?.[0]; if (f) handleFile(f); }} />
        <button onClick={() => fileRef.current?.click()} disabled={importing}
          className="text-[8px] font-mono px-2 py-1 border border-border text-foreground-dim hover:text-foreground transition-colors disabled:opacity-50"
          title="Upload file">
          <IconUpload size={8} className="inline mr-0.5" /> File
        </button>
        <button onClick={() => { const url = prompt("Enter URL:"); if (url) onImport({ type: "url", content: url, url }); }}
          disabled={importing}
          className="text-[8px] font-mono px-2 py-1 border border-border text-foreground-dim hover:text-foreground transition-colors disabled:opacity-50"
          title="Import from URL">
          <IconLink size={8} className="inline mr-0.5" /> URL
        </button>
      </div>
    );
  }

  return (
    <div className={cn("border border-border bg-surface", className)}>
      {/* Mode tabs */}
      <div className="flex border-b border-border">
        {([
          { key: "file" as ImportMode, label: "Upload File", icon: IconUpload },
          { key: "url" as ImportMode, label: "From URL", icon: IconLink },
          { key: "text" as ImportMode, label: "Paste Text", icon: IconFileText },
        ]).map((tab, i) => {
          const Icon = tab.icon;
          return (
            <button key={tab.key} onClick={() => setMode(tab.key)}
              className={cn("flex items-center gap-1.5 px-3 py-2 text-[10px] font-mono uppercase tracking-wider transition-colors",
                i > 0 && "border-l border-border",
                mode === tab.key ? "bg-surface-raised text-foreground" : "text-foreground-dim hover:text-foreground")}>
              <Icon size={10} /> {tab.label}
            </button>
          );
        })}
      </div>

      {/* Content */}
      <div className="p-4">
        {mode === "file" && (
          <div
            onDragOver={e => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={e => { e.preventDefault(); setDragOver(false); const f = e.dataTransfer.files[0]; if (f) handleFile(f); }}
            onClick={() => fileRef.current?.click()}
            className={cn(
              "border-2 border-dashed p-8 text-center cursor-pointer transition-colors",
              dragOver ? "border-primary bg-primary/5" : "border-border hover:border-foreground-dim",
            )}
          >
            <input ref={fileRef} type="file" className="hidden" accept=".pdf,.txt,.md,.csv,.json,.doc,.docx,.png,.jpg,.svg"
              onChange={e => { const f = e.target.files?.[0]; if (f) handleFile(f); }} />
            <IconUpload size={20} className="mx-auto text-foreground-dim mb-2" />
            <p className="text-body-sm text-foreground-muted">Drop a file here or click to browse</p>
            <p className="text-[9px] font-mono text-foreground-dim mt-1">PDF, TXT, MD, CSV, JSON, DOC, images</p>
          </div>
        )}

        {mode === "url" && (
          <div className="space-y-2">
            <input type="url" value={urlInput} onChange={e => setUrlInput(e.target.value)}
              placeholder={placeholder ?? "https://example.com/brand-guide"}
              className="w-full bg-background border border-border px-3 py-2 text-body-sm text-foreground focus:border-primary focus:outline-none"
              onKeyDown={e => e.key === "Enter" && handleUrl()} />
            <button onClick={handleUrl} disabled={importing || !urlInput.trim()}
              className="flex items-center gap-2 px-4 py-2 border border-primary text-primary text-body-sm hover:bg-primary/5 transition-colors disabled:opacity-50">
              {importing ? <IconLoader size={12} className="animate-spin" /> : <IconLink size={12} />}
              Import from URL
            </button>
          </div>
        )}

        {mode === "text" && (
          <div className="space-y-2">
            <textarea value={textInput} onChange={e => setTextInput(e.target.value)}
              placeholder={placeholder ?? "Paste company description, meeting notes, brand data..."}
              rows={5}
              className="w-full bg-background border border-border px-3 py-2 text-body-sm text-foreground focus:border-primary focus:outline-none resize-y" />
            <button onClick={handleText} disabled={importing || !textInput.trim()}
              className="flex items-center gap-2 px-4 py-2 border border-primary text-primary text-body-sm hover:bg-primary/5 transition-colors disabled:opacity-50">
              {importing ? <IconLoader size={12} className="animate-spin" /> : <IconFileText size={12} />}
              Import text
            </button>
          </div>
        )}

        {/* Status */}
        {result && (
          <div className="flex items-center gap-2 mt-3 text-success">
            <IconCheck size={12} /> <span className="text-body-sm">{result}</span>
            <button onClick={() => setResult(null)} className="ml-auto text-foreground-dim"><IconX size={10} /></button>
          </div>
        )}
        {error && (
          <div className="flex items-center gap-2 mt-3 text-error">
            <IconX size={12} /> <span className="text-body-sm">{error}</span>
            <button onClick={() => setError(null)} className="ml-auto text-foreground-dim"><IconX size={10} /></button>
          </div>
        )}
      </div>
    </div>
  );
}
