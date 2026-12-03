import { NextResponse } from "next/server";
import { stat, writeFile } from "node:fs/promises";
import path from "node:path";

const ALLOWED_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/webp",
]);

const MAX_BYTES = 10 * 1024 * 1024; // 10 MB

function isLocalRequest(req: Request): boolean {
  if (process.env.VERCEL) return false;
  const host = (req.headers.get("host") || "").toLowerCase();
  return (
    host.startsWith("localhost") ||
    host.startsWith("127.0.0.1") ||
    host.startsWith("[::1]")
  );
}

function getFounderPhotoPath(): string {
  return path.join(process.cwd(), "public", "founder.png");
}

export async function GET() {
  try {
    const info = await stat(getFounderPhotoPath());
    return NextResponse.json({ exists: info.size > 0, size: info.size });
  } catch {
    return NextResponse.json({ exists: false, size: 0 });
  }
}

export async function POST(req: Request) {
  if (!isLocalRequest(req)) {
    return NextResponse.json(
      { error: "Photo upload is only enabled on localhost." },
      { status: 403 }
    );
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No file provided." }, { status: 400 });
    }

    if (!ALLOWED_TYPES.has(file.type)) {
      return NextResponse.json(
        { error: "Unsupported format. Please upload PNG, JPG, or WebP." },
        { status: 400 }
      );
    }

    if (file.size <= 0 || file.size > MAX_BYTES) {
      return NextResponse.json(
        { error: "Image must be between 1 byte and 10 MB." },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    await writeFile(getFounderPhotoPath(), buffer);

    return NextResponse.json({
      ok: true,
      path: "/founder.png",
      size: buffer.length,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to save founder photo.",
      },
      { status: 500 }
    );
  }
}
