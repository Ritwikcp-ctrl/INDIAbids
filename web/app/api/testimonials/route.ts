import { NextResponse } from "next/server";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";

export const dynamic = "force-dynamic";

export interface TestimonialRecord {
  id: string;
  brand: string;
  reviewerName?: string;
  role?: string;
  sectorSlug: string;
  sectorLabel: string;
  city: string;
  boardType: "National Board" | "State Board" | "General";
  rating: number;
  quote: string;
  websiteUrl?: string;
  createdAt: string;
}

const VALID_SECTORS: Record<string, string> = {
  "media-news": "Media & News",
  "real-estate-property": "Real Estate & Property",
  "travel-local-lifestyle": "Travel & Local Lifestyle",
  "sales-lead-generation": "Sales & Lead Generation",
  podcasting: "Podcasting",
  "youtube-channels": "YouTube Channels",
  "instagram-creators": "Instagram Creators",
  "ai-media-generation": "AI Media Generation",
  "writing-content": "Writing & Content",
  "fund-asking": "Fund Raising & Startups",
  "ventures-capital": "Ventures & Capital",
  "design-creative": "Design & Creative",
  "product-management": "Product Management",
  "games-entertainment": "Games & Entertainment",
  "ecommerce-retail": "Ecommerce & Retail",
  "restaurants-cafes": "Restaurants & Cafes",
  "hotels-stays": "Hotels & Stays",
  "local-dhaba": "Local Dhaba & Food",
  "education-learning": "Education & Learning",
  "hiring-jobs-careers": "Hiring, Jobs & Careers",
  "health-fitness-wellness": "Health, Fitness & Wellness",
  "developer-tools-github": "Developer Tools & GitHub",
  "crypto-web3-investing": "Crypto & Web3 Investing",
  other: "Other Sector",
};

const VALID_BOARDS = new Set<TestimonialRecord["boardType"]>([
  "National Board",
  "State Board",
  "General",
]);

function getRepoFilePath(): string {
  return path.join(process.cwd(), "data", "testimonials.json");
}

function getTmpFilePath(): string {
  return "/tmp/indiabids-testimonials.json";
}

async function readJsonArray(filePath: string): Promise<TestimonialRecord[]> {
  try {
    const raw = await readFile(filePath, "utf8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as TestimonialRecord[]) : [];
  } catch {
    return [];
  }
}

async function loadAllTestimonials(): Promise<TestimonialRecord[]> {
  const repoItems = await readJsonArray(getRepoFilePath());
  const tmpItems = await readJsonArray(getTmpFilePath());

  const merged = new Map<string, TestimonialRecord>();
  for (const item of [...tmpItems, ...repoItems]) {
    if (item && typeof item.id === "string") {
      merged.set(item.id, item);
    }
  }

  return Array.from(merged.values()).sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

function normalizeUrl(raw: unknown): string | undefined {
  if (typeof raw !== "string") return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return undefined;
    }
    return parsed.toString();
  } catch {
    return undefined;
  }
}

function cleanText(raw: unknown, maxLen: number): string {
  if (typeof raw !== "string") return "";
  return raw.replace(/\s+/g, " ").trim().slice(0, maxLen);
}

export async function GET() {
  const testimonials = await loadAllTestimonials();
  return NextResponse.json({ testimonials });
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as Record<string, unknown>;

    const brand = cleanText(body.brand, 60);
    const reviewerName = cleanText(body.reviewerName, 50) || undefined;
    const role = cleanText(body.role, 50) || undefined;
    const city = cleanText(body.city, 50);
    const quote = cleanText(body.quote, 280);

    const rawSector = typeof body.sectorSlug === "string" ? body.sectorSlug.trim() : "other";
    const sectorSlug = Object.prototype.hasOwnProperty.call(VALID_SECTORS, rawSector)
      ? rawSector
      : "other";
    const sectorLabel = VALID_SECTORS[sectorSlug];

    const rawBoard = typeof body.boardType === "string" ? body.boardType.trim() : "General";
    const boardType: TestimonialRecord["boardType"] = VALID_BOARDS.has(
      rawBoard as TestimonialRecord["boardType"]
    )
      ? (rawBoard as TestimonialRecord["boardType"])
      : "General";

    const parsedRating = Number(body.rating);
    const rating = Number.isFinite(parsedRating)
      ? Math.min(5, Math.max(1, Math.round(parsedRating)))
      : 5;

    const rawWebsite = typeof body.websiteUrl === "string" ? body.websiteUrl.trim() : "";
    const websiteUrl = normalizeUrl(rawWebsite);
    if (rawWebsite && !websiteUrl) {
      return NextResponse.json(
        { error: "Please enter a valid website URL (e.g. https://yourcompany.in)." },
        { status: 400 }
      );
    }

    if (brand.length < 2) {
      return NextResponse.json(
        { error: "Company or Brand name must be at least 2 characters." },
        { status: 400 }
      );
    }

    if (city.length < 2) {
      return NextResponse.json(
        { error: "Please enter your city or state." },
        { status: 400 }
      );
    }

    if (quote.length < 12) {
      return NextResponse.json(
        { error: "Feedback must be at least 12 characters long." },
        { status: 400 }
      );
    }

    const entry: TestimonialRecord = {
      id: crypto.randomUUID(),
      brand,
      reviewerName,
      role,
      sectorSlug,
      sectorLabel,
      city,
      boardType,
      rating,
      quote,
      websiteUrl,
      createdAt: new Date().toISOString(),
    };

    const repoFile = getRepoFilePath();
    const current = await loadAllTestimonials();
    const updated = [entry, ...current].slice(0, 100);

    let persistedToRepo = false;
    if (!process.env.VERCEL) {
      try {
        await mkdir(path.dirname(repoFile), { recursive: true });
        await writeFile(repoFile, `${JSON.stringify(updated, null, 2)}\n`, "utf8");
        persistedToRepo = true;
      } catch {
        persistedToRepo = false;
      }
    }

    if (!persistedToRepo) {
      try {
        await writeFile(getTmpFilePath(), `${JSON.stringify(updated, null, 2)}\n`, "utf8");
      } catch {
        // Client cache still preserves submission if ephemeral storage is unavailable
      }
    }

    return NextResponse.json(
      { ok: true, testimonial: entry, persistedToRepo },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Invalid feedback submission." },
      { status: 400 }
    );
  }
}
