// src/lib/rag.ts
import { OpenAIEmbeddings } from "@langchain/openai";
import { ChatOpenAI } from "@langchain/openai";
import { PineconeStore } from "@langchain/community/vectorstores/pinecone";
import { Pinecone } from "@pinecone-database/pinecone";
import { createRetrievalChain } from "langchain/chains/retrieval";
import { createStuffDocumentsChain } from "langchain/chains/combine_documents";
import { ChatPromptTemplate } from "@langchain/core/prompts";
import { Document } from "@langchain/core/documents";

const pinecone = new Pinecone({
  apiKey: process.env.PINECONE_API_KEY!,
});

const embeddings = new OpenAIEmbeddings({
  openAIApiKey: process.env.OPENAI_API_KEY,
  modelName: "text-embedding-3-large",
});

// ── Ingest documents into Pinecone ──────────────────────────────────────────
export async function ingestDocument(
  chunks: Document[],
  documentId: string
): Promise<string[]> {
  const index = pinecone.Index(process.env.PINECONE_INDEX!);

  // Tag every chunk with the documentId for later retrieval filtering
  const taggedChunks = chunks.map((doc) => ({
    ...doc,
    metadata: { ...doc.metadata, documentId },
  }));

  const vectorStore = await PineconeStore.fromDocuments(
    taggedChunks,
    embeddings,
    { pineconeIndex: index, namespace: documentId }
  );

  return taggedChunks.map((_, i) => `${documentId}-chunk-${i}`);
}

// ── Answer a question with RAG ───────────────────────────────────────────────
export async function queryDocument(
  question: string,
  documentId: string,
  chatHistory: { role: string; content: string }[] = []
): Promise<{ answer: string; sources: Document[] }> {
  const index = pinecone.Index(process.env.PINECONE_INDEX!);

  const vectorStore = await PineconeStore.fromExistingIndex(embeddings, {
    pineconeIndex: index,
    namespace: documentId,
  });

  const retriever = vectorStore.asRetriever({
    k: 5,
    filter: { documentId },
  });

  const llm = new ChatOpenAI({
    openAIApiKey: process.env.OPENAI_API_KEY,
    modelName: "gpt-4o",
    temperature: 0.2,
    streaming: true,
  });

  const systemPrompt = `You are DocMind, an expert AI assistant that answers questions based on the provided document context.

Rules:
- Only answer based on the context provided
- If the answer isn't in the context, say "I couldn't find that in the document"
- Cite specific sections when possible
- Be concise but thorough
- Format answers with markdown when helpful

Context:
{context}`;

  const prompt = ChatPromptTemplate.fromMessages([
    ["system", systemPrompt],
    ...chatHistory.slice(-6).map((m) => [m.role as "human" | "assistant", m.content] as const),
    ["human", "{input}"],
  ]);

  const combineDocsChain = await createStuffDocumentsChain({ llm, prompt });
  const retrievalChain = await createRetrievalChain({
    retriever,
    combineDocsChain,
  });

  const result = await retrievalChain.invoke({ input: question });

  return {
    answer: result.answer,
    sources: result.context || [],
  };
}

// ── Delete document vectors ──────────────────────────────────────────────────
export async function deleteDocumentVectors(documentId: string): Promise<void> {
  const index = pinecone.Index(process.env.PINECONE_INDEX!);
  await index.namespace(documentId).deleteAll();
}
