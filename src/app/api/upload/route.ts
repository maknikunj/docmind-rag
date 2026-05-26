// src/app/api/upload/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { processFile } from "@/lib/document-processor";
import { ingestDocument } from "@/lib/rag";
import { v4 as uuidv4 } from "uuid";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File;
    const userId = formData.get("userId") as string;

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    const allowedTypes = ["application/pdf", "text/plain", "text/markdown"];
    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json(
        { error: "Only PDF, TXT, and MD files are supported" },
        { status: 400 }
      );
    }

    if (file.size > 10 * 1024 * 1024) {
      return NextResponse.json(
        { error: "File size must be under 10MB" },
        { status: 400 }
      );
    }

    // Create document record in DB with PROCESSING status
    const document = await prisma.document.create({
      data: {
        id: uuidv4(),
        name: file.name,
        size: file.size,
        type: file.type,
        status: "PROCESSING",
        vectorIds: [],
        userId: userId || "demo-user",
      },
    });

    // Process async (don't await — return immediately and process in background)
    processAndIngest(document.id, file).catch(async (err) => {
      console.error("Ingestion failed:", err);
      await prisma.document.update({
        where: { id: document.id },
        data: { status: "FAILED" },
      });
    });

    return NextResponse.json({ documentId: document.id, status: "PROCESSING" });
  } catch (error) {
    console.error("Upload error:", error);
    return NextResponse.json({ error: "Upload failed" }, { status: 500 });
  }
}

async function processAndIngest(documentId: string, file: File) {
  const buffer = Buffer.from(await file.arrayBuffer());
  const chunks = await processFile(buffer, file.name, file.type);
  const vectorIds = await ingestDocument(chunks, documentId);

  await prisma.document.update({
    where: { id: documentId },
    data: { status: "READY", vectorIds },
  });
}
