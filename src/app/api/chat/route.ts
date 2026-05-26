// src/app/api/chat/route.ts
import { NextRequest, NextResponse } from "next/server";
import { OpenAIStream, StreamingTextResponse } from "ai";
import { prisma } from "@/lib/prisma";
import { queryDocument } from "@/lib/rag";
import OpenAI from "openai";

export const runtime = "nodejs";
export const maxDuration = 30;

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export async function POST(req: NextRequest) {
  try {
    const { messages, documentId, sessionId } = await req.json();

    if (!documentId || !sessionId) {
      return NextResponse.json(
        { error: "documentId and sessionId are required" },
        { status: 400 }
      );
    }

    // Verify document is ready
    const document = await prisma.document.findUnique({
      where: { id: documentId },
    });

    if (!document || document.status !== "READY") {
      return NextResponse.json(
        { error: "Document is not ready for querying" },
        { status: 400 }
      );
    }

    const userMessage = messages[messages.length - 1].content;

    // Retrieve relevant context from Pinecone via LangChain RAG
    const { answer, sources } = await queryDocument(
      userMessage,
      documentId,
      messages.slice(0, -1)
    );

    // Save user message to DB
    await prisma.message.create({
      data: {
        role: "USER",
        content: userMessage,
        sessionId,
      },
    });

    // Save assistant message with sources
    await prisma.message.create({
      data: {
        role: "ASSISTANT",
        content: answer,
        sources: sources.map((s) => ({
          content: s.pageContent.slice(0, 200),
          metadata: s.metadata,
        })),
        sessionId,
      },
    });

    // Stream the response using Vercel AI SDK
    const stream = await openai.chat.completions.create({
      model: "gpt-4o",
      stream: true,
      messages: [
        {
          role: "system",
          content:
            "You are DocMind. Return the following answer exactly as provided:\n\n" +
            answer,
        },
        { role: "user", content: "Return the answer." },
      ],
    });

    const aiStream = OpenAIStream(stream);
    return new StreamingTextResponse(aiStream);
  } catch (error) {
    console.error("Chat error:", error);
    return NextResponse.json(
      { error: "Failed to process chat" },
      { status: 500 }
    );
  }
}
