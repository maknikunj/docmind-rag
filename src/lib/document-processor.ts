// src/lib/document-processor.ts
import { Document } from "@langchain/core/documents";
import { RecursiveCharacterTextSplitter } from "langchain/text_splitter";
import pdf from "pdf-parse";

const splitter = new RecursiveCharacterTextSplitter({
  chunkSize: 1000,
  chunkOverlap: 200,
  separators: ["\n\n", "\n", ". ", " ", ""],
});

export async function processFile(
  buffer: Buffer,
  fileName: string,
  mimeType: string
): Promise<Document[]> {
  let text = "";

  if (mimeType === "application/pdf") {
    const data = await pdf(buffer);
    text = data.text;
  } else if (mimeType === "text/plain" || mimeType === "text/markdown") {
    text = buffer.toString("utf-8");
  } else {
    throw new Error(`Unsupported file type: ${mimeType}`);
  }

  const chunks = await splitter.createDocuments(
    [text],
    [{ source: fileName, uploadedAt: new Date().toISOString() }]
  );

  return chunks;
}

export function estimateTokens(text: string): number {
  // ~4 chars per token (rough estimate)
  return Math.ceil(text.length / 4);
}
