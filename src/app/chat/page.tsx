"use client";
// src/app/chat/page.tsx
import { useState, useRef, useEffect } from "react";
import { useChat } from "ai/react";
import { Upload, Send, FileText, Loader2, Bot, User, Paperclip, Trash2 } from "lucide-react";
import ReactMarkdown from "react-markdown";

interface Document {
  id: string;
  name: string;
  status: "PROCESSING" | "READY" | "FAILED";
  size: number;
}

export default function ChatPage() {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [activeDocId, setActiveDocId] = useState<string | null>(null);
  const [sessionId] = useState(() => crypto.randomUUID());
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const { messages, input, handleInputChange, handleSubmit, isLoading } = useChat({
    api: "/api/chat",
    body: { documentId: activeDocId, sessionId },
  });

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleFileUpload = async (file: File) => {
    setUploading(true);
    const formData = new FormData();
    formData.append("file", file);
    formData.append("userId", "demo-user");

    try {
      const res = await fetch("/api/upload", { method: "POST", body: formData });
      const data = await res.json();

      const newDoc: Document = {
        id: data.documentId,
        name: file.name,
        status: "PROCESSING",
        size: file.size,
      };
      setDocuments((prev) => [newDoc, ...prev]);
      setActiveDocId(data.documentId);

      // Poll for ready status
      const poll = setInterval(async () => {
        const r = await fetch(`/api/documents/${data.documentId}`);
        const d = await r.json();
        if (d.status === "READY" || d.status === "FAILED") {
          clearInterval(poll);
          setDocuments((prev) =>
            prev.map((doc) => (doc.id === data.documentId ? { ...doc, status: d.status } : doc))
          );
        }
      }, 2000);
    } finally {
      setUploading(false);
    }
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFileUpload(file);
  };

  const formatSize = (bytes: number) =>
    bytes < 1024 * 1024 ? `${Math.round(bytes / 1024)}KB` : `${(bytes / 1024 / 1024).toFixed(1)}MB`;

  return (
    <div className="flex h-screen bg-[#0a0a0b] text-white font-['DM_Sans',sans-serif]">
      {/* Sidebar */}
      <aside className="w-72 border-r border-white/[0.06] flex flex-col bg-[#0d0d10]">
        <div className="p-5 border-b border-white/[0.06]">
          <div className="flex items-center gap-2 mb-1">
            <div className="w-7 h-7 rounded-lg bg-violet-600 flex items-center justify-center">
              <Bot size={14} />
            </div>
            <span className="font-semibold text-sm tracking-tight">DocMind RAG</span>
          </div>
          <p className="text-xs text-white/40 ml-9">AI Document Intelligence</p>
        </div>

        {/* Upload zone */}
        <div className="p-4">
          <div
            onDrop={onDrop}
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onClick={() => fileInputRef.current?.click()}
            className={`border-2 border-dashed rounded-xl p-4 text-center cursor-pointer transition-all ${
              dragOver
                ? "border-violet-500 bg-violet-500/10"
                : "border-white/10 hover:border-violet-500/50 hover:bg-white/[0.02]"
            }`}
          >
            {uploading ? (
              <Loader2 size={20} className="animate-spin mx-auto text-violet-400 mb-2" />
            ) : (
              <Upload size={20} className="mx-auto text-white/30 mb-2" />
            )}
            <p className="text-xs text-white/40">
              {uploading ? "Uploading..." : "Drop PDF / TXT here"}
            </p>
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.txt,.md"
              className="hidden"
              onChange={(e) => e.target.files?.[0] && handleFileUpload(e.target.files[0])}
            />
          </div>
        </div>

        {/* Document list */}
        <div className="flex-1 overflow-y-auto px-3 pb-4 space-y-1">
          {documents.map((doc) => (
            <button
              key={doc.id}
              onClick={() => setActiveDocId(doc.id)}
              className={`w-full flex items-start gap-3 p-3 rounded-xl text-left transition-all ${
                activeDocId === doc.id
                  ? "bg-violet-600/20 border border-violet-500/30"
                  : "hover:bg-white/[0.04] border border-transparent"
              }`}
            >
              <FileText size={16} className="text-violet-400 mt-0.5 shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium truncate">{doc.name}</p>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-[10px] text-white/30">{formatSize(doc.size)}</span>
                  <span
                    className={`text-[10px] px-1.5 py-0.5 rounded-full ${
                      doc.status === "READY"
                        ? "bg-emerald-500/20 text-emerald-400"
                        : doc.status === "FAILED"
                        ? "bg-red-500/20 text-red-400"
                        : "bg-amber-500/20 text-amber-400"
                    }`}
                  >
                    {doc.status === "PROCESSING" ? (
                      <span className="flex items-center gap-1">
                        <Loader2 size={8} className="animate-spin" /> processing
                      </span>
                    ) : (
                      doc.status.toLowerCase()
                    )}
                  </span>
                </div>
              </div>
            </button>
          ))}
        </div>
      </aside>

      {/* Main chat area */}
      <main className="flex-1 flex flex-col">
        {/* Header */}
        <header className="h-14 border-b border-white/[0.06] flex items-center px-6 gap-3">
          <div className="flex-1">
            {activeDocId ? (
              <p className="text-sm font-medium">
                {documents.find((d) => d.id === activeDocId)?.name || "Document"}
              </p>
            ) : (
              <p className="text-sm text-white/30">Select a document to start chatting</p>
            )}
          </div>
          <span className="text-xs text-white/20 bg-white/[0.04] px-3 py-1 rounded-full">
            GPT-4o · RAG
          </span>
        </header>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {messages.length === 0 && (
            <div className="flex flex-col items-center justify-center h-full text-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-violet-600/20 border border-violet-500/20 flex items-center justify-center">
                <Bot size={28} className="text-violet-400" />
              </div>
              <div>
                <h2 className="text-lg font-semibold mb-1">DocMind RAG</h2>
                <p className="text-sm text-white/40 max-w-sm">
                  Upload a PDF or text file, then ask any question about its contents.
                  Powered by GPT-4o and Pinecone vector search.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2 mt-2">
                {["Summarize this document", "What are the key points?", "Find action items", "Explain section 3"].map((q) => (
                  <button
                    key={q}
                    onClick={() => handleInputChange({ target: { value: q } } as any)}
                    className="text-xs bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] rounded-lg px-3 py-2 transition-all text-white/60 hover:text-white/80"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((msg) => (
            <div key={msg.id} className={`flex gap-3 ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
              {msg.role === "assistant" && (
                <div className="w-7 h-7 rounded-lg bg-violet-600/30 border border-violet-500/30 flex items-center justify-center shrink-0 mt-0.5">
                  <Bot size={13} className="text-violet-400" />
                </div>
              )}
              <div
                className={`max-w-[72%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                  msg.role === "user"
                    ? "bg-violet-600 text-white rounded-tr-sm"
                    : "bg-white/[0.06] border border-white/[0.08] text-white/85 rounded-tl-sm"
                }`}
              >
                <ReactMarkdown className="prose prose-invert prose-sm max-w-none">
                  {msg.content}
                </ReactMarkdown>
              </div>
              {msg.role === "user" && (
                <div className="w-7 h-7 rounded-lg bg-white/10 flex items-center justify-center shrink-0 mt-0.5">
                  <User size={13} />
                </div>
              )}
            </div>
          ))}

          {isLoading && (
            <div className="flex gap-3">
              <div className="w-7 h-7 rounded-lg bg-violet-600/30 border border-violet-500/30 flex items-center justify-center">
                <Bot size={13} className="text-violet-400" />
              </div>
              <div className="bg-white/[0.06] border border-white/[0.08] rounded-2xl rounded-tl-sm px-4 py-3">
                <div className="flex gap-1">
                  {[0, 1, 2].map((i) => (
                    <div
                      key={i}
                      className="w-1.5 h-1.5 bg-violet-400 rounded-full animate-bounce"
                      style={{ animationDelay: `${i * 0.15}s` }}
                    />
                  ))}
                </div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        <form
          onSubmit={handleSubmit}
          className="p-4 border-t border-white/[0.06]"
        >
          <div className="flex gap-3 bg-white/[0.04] border border-white/[0.08] rounded-2xl px-4 py-3 focus-within:border-violet-500/40 transition-all">
            <input
              value={input}
              onChange={handleInputChange}
              placeholder={
                activeDocId
                  ? "Ask anything about your document..."
                  : "Upload a document first..."
              }
              disabled={!activeDocId || isLoading}
              className="flex-1 bg-transparent text-sm outline-none placeholder:text-white/25 disabled:opacity-40"
            />
            <button
              type="submit"
              disabled={!input.trim() || !activeDocId || isLoading}
              className="w-8 h-8 bg-violet-600 hover:bg-violet-500 disabled:opacity-30 disabled:cursor-not-allowed rounded-xl flex items-center justify-center transition-all"
            >
              <Send size={14} />
            </button>
          </div>
          <p className="text-[10px] text-white/20 text-center mt-2">
            Powered by GPT-4o · LangChain RAG · Pinecone Vector DB
          </p>
        </form>
      </main>
    </div>
  );
}
