# 🧠 DocMind RAG — AI Document Intelligence Platform

![Next.js](https://img.shields.io/badge/Next.js-14-black?style=flat&logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-5-blue?style=flat&logo=typescript)
![LangChain](https://img.shields.io/badge/LangChain-0.2-green?style=flat)
![Pinecone](https://img.shields.io/badge/Pinecone-Vector_DB-purple?style=flat)
![OpenAI](https://img.shields.io/badge/GPT--4o-OpenAI-orange?style=flat)

> **Production-ready RAG system** that lets users upload documents and chat with them using AI. Built with LangChain, Pinecone vector search, and GPT-4o streaming.

---

## 🎯 What It Does

Upload any PDF or text file → Ask questions in natural language → Get accurate, cited answers pulled from the document using **Retrieval-Augmented Generation (RAG)**.

---

## ✨ Features

| Feature | Details |
|---------|---------|
| **RAG Pipeline** | LangChain + Pinecone vector store with semantic chunking |
| **Streaming AI** | Real-time token streaming via Vercel AI SDK |
| **Multi-document** | Upload and switch between multiple documents |
| **Source citations** | Every answer references the exact document chunk |
| **Async ingestion** | Documents process in background with status polling |
| **Persistent history** | Full chat history stored in PostgreSQL via Prisma |
| **Smart chunking** | RecursiveCharacterTextSplitter (1000 tokens, 200 overlap) |

---

## 🏗️ Architecture

```
User uploads PDF
      │
      ▼
Next.js API Route (/api/upload)
      │
      ▼
document-processor.ts
 - pdf-parse extracts text
 - RecursiveCharacterTextSplitter → chunks
      │
      ▼
OpenAI text-embedding-3-large → 1536-dim vectors
      │
      ▼
Pinecone Vector DB (namespaced by documentId)
      │
      ▼
User sends question → /api/chat
      │
      ▼
Pinecone similarity search (top-5 chunks)
      │
      ▼
LangChain RetrievalChain + GPT-4o
      │
      ▼
Streamed answer + source references
```

---

## 🛠️ Tech Stack

- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript
- **AI**: OpenAI GPT-4o + text-embedding-3-large
- **RAG**: LangChain JS + Pinecone
- **Database**: PostgreSQL + Prisma ORM
- **Streaming**: Vercel AI SDK
- **Styling**: Tailwind CSS
- **Deployment**: Vercel + Railway (PostgreSQL)

---

## 🚀 Quick Start

```bash
git clone https://github.com/YOUR_USERNAME/docmind-rag
cd docmind-rag
npm install

# Setup environment
cp .env.example .env
# Fill in OPENAI_API_KEY, PINECONE_API_KEY, DATABASE_URL

# Setup database
npx prisma db push

# Run dev server
npm run dev
```

---

## 🌐 Deploy

```bash
# Deploy to Vercel
vercel

# Setup PostgreSQL on Railway
railway new
railway add postgresql
railway variables  # copy DATABASE_URL to Vercel env vars
```

---

## 📈 Scalability

- **Horizontal**: Stateless API routes scale on Vercel Edge
- **Vector DB**: Pinecone auto-scales to billions of vectors
- **Database**: Connection pooling via PgBouncer on Railway
- **Chunking**: Async background processing keeps uploads fast

---

## 💼 Resume Description

> *Built a production RAG (Retrieval-Augmented Generation) platform using Next.js 14, LangChain, and Pinecone. Implemented semantic document chunking, vector embeddings with OpenAI text-embedding-3-large, and real-time streaming responses via GPT-4o. System handles multi-document chat with source attribution and persistent session history in PostgreSQL.*

---

## 📄 License

MIT
