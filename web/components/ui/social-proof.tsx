"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ExternalLink,
  MessageSquarePlus,
  Send,
  Star,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Reveal } from "@/components/ui/reveal";
import {
  CATEGORY_ICON_MAP,
  FALLBACK_CATEGORY_ICON,
} from "@/lib/category-meta";
import type { TestimonialRecord } from "@/app/api/testimonials/route";

gsap.registerPlugin(useGSAP, ScrollTrigger);

const STORAGE_KEY = "indiabids_real_testimonials_v1";

const SECTOR_OPTIONS: { slug: string; label: string }[] = [
  { slug: "media-news", label: "Media & News" },
  { slug: "real-estate-property", label: "Real Estate & Property" },
  { slug: "travel-local-lifestyle", label: "Travel & Local Lifestyle" },
  { slug: "sales-lead-generation", label: "Sales & Lead Generation" },
  { slug: "podcasting", label: "Podcasting" },
  { slug: "youtube-channels", label: "YouTube Channels" },
  { slug: "instagram-creators", label: "Instagram Creators" },
  { slug: "ai-media-generation", label: "AI Media Generation" },
  { slug: "writing-content", label: "Writing & Content" },
  { slug: "fund-asking", label: "Fund Raising & Startups" },
  { slug: "ventures-capital", label: "Ventures & Capital" },
  { slug: "design-creative", label: "Design & Creative" },
  { slug: "product-management", label: "Product Management" },
  { slug: "games-entertainment", label: "Games & Entertainment" },
  { slug: "ecommerce-retail", label: "Ecommerce & Retail" },
  { slug: "restaurants-cafes", label: "Restaurants & Cafes" },
  { slug: "hotels-stays", label: "Hotels & Stays" },
  { slug: "local-dhaba", label: "Local Dhaba & Food" },
  { slug: "education-learning", label: "Education & Learning" },
  { slug: "hiring-jobs-careers", label: "Hiring, Jobs & Careers" },
  { slug: "health-fitness-wellness", label: "Health, Fitness & Wellness" },
  { slug: "developer-tools-github", label: "Developer Tools & GitHub" },
  { slug: "crypto-web3-investing", label: "Crypto & Web3 Investing" },
  { slug: "other", label: "Other Sector" },
];

function mergeTestimonials(
  serverItems: TestimonialRecord[],
  localItems: TestimonialRecord[]
): TestimonialRecord[] {
  const byId = new Map<string, TestimonialRecord>();
  for (const item of [...localItems, ...serverItems]) {
    if (item && typeof item.id === "string") {
      byId.set(item.id, item);
    }
  }
  return Array.from(byId.values()).sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

function readLocalCache(): TestimonialRecord[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as TestimonialRecord[]) : [];
  } catch {
    return [];
  }
}

function writeLocalCache(items: TestimonialRecord[]) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items.slice(0, 50)));
  } catch {
    // Ignore storage quota / private mode failures
  }
}

function FeedbackCard({
  item,
  marqueeWidth = false,
}: {
  item: TestimonialRecord;
  marqueeWidth?: boolean;
}) {
  const sectorIcon =
    CATEGORY_ICON_MAP[item.sectorSlug] ?? FALLBACK_CATEGORY_ICON;

  return (
    <article
      className={[
        "rounded-2xl border border-border bg-card/85 p-4 sm:p-5 backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 hover:border-foreground/30 flex flex-col justify-between gap-3",
        marqueeWidth ? "w-[310px] sm:w-[350px] shrink-0" : "h-full w-full",
      ].join(" ")}
    >
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <HugeiconsIcon icon={sectorIcon} size={18} strokeWidth={1.8} />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 min-w-0">
                <p className="truncate text-xs font-bold text-foreground sm:text-sm">
                  {item.brand}
                </p>
                {item.websiteUrl && (
                  <a
                    href={item.websiteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Visit ${item.brand}`}
                    className="shrink-0 text-muted-foreground hover:text-primary transition-colors"
                  >
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
              <p className="truncate text-[11px] text-muted-foreground">
                {item.sectorLabel} · {item.city}
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1 shrink-0 rounded-full border border-primary/30 bg-primary/10 px-2.5 py-0.5 text-[10px] font-semibold text-primary">
            {item.boardType}
          </span>
        </div>

        <div
          className="mt-3 flex items-center gap-0.5"
          aria-label={`${item.rating} out of 5 stars`}
        >
          {Array.from({ length: 5 }).map((_, idx) => (
            <Star
              key={idx}
              className={
                idx < item.rating
                  ? "h-3.5 w-3.5 fill-amber-400 text-amber-400"
                  : "h-3.5 w-3.5 text-muted-foreground/30"
              }
            />
          ))}
        </div>

        <p className="mt-2.5 text-xs leading-relaxed text-foreground/85 sm:text-[13px]">
          &ldquo;{item.quote}&rdquo;
        </p>
      </div>

      {(item.reviewerName || item.role) && (
        <div className="border-t border-border/50 pt-2.5 text-[11px] text-muted-foreground">
          <span className="font-semibold text-foreground/90">
            {item.reviewerName || item.brand}
          </span>
          {item.role ? <span> · {item.role}</span> : null}
        </div>
      )}
    </article>
  );
}

export function SocialProof() {
  const sectionRef = useRef<HTMLElement>(null);

  const [items, setItems] = useState<TestimonialRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);

  // Form state
  const [brand, setBrand] = useState("");
  const [reviewerName, setReviewerName] = useState("");
  const [role, setRole] = useState("");
  const [sectorSlug, setSectorSlug] = useState("fund-asking");
  const [city, setCity] = useState("");
  const [boardType, setBoardType] =
    useState<TestimonialRecord["boardType"]>("National Board");
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [rating, setRating] = useState(5);
  const [quote, setQuote] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    const localItems = readLocalCache();

    fetch("/api/testimonials", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : { testimonials: [] }))
      .then((data: { testimonials?: TestimonialRecord[] }) => {
        if (!active) return;
        const merged = mergeTestimonials(data.testimonials ?? [], localItems);
        setItems(merged);
        writeLocalCache(merged);
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setItems(localItems);
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!modalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setModalOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [modalOpen]);

  const { topRow, bottomRow } = useMemo(() => {
    if (items.length < 4) return { topRow: items, bottomRow: [] as TestimonialRecord[] };
    if (items.length < 6) return { topRow: items, bottomRow: [] as TestimonialRecord[] };
    const mid = Math.ceil(items.length / 2);
    return {
      topRow: items.slice(0, mid),
      bottomRow: items.slice(mid),
    };
  }, [items]);

  useGSAP(
    () => {
      if (items.length < 4) return;
      const mm = gsap.matchMedia();
      mm.add(
        { reduceMotion: "(prefers-reduced-motion: reduce)" },
        (context) => {
          if (context.conditions?.reduceMotion) return;

          if (document.querySelector(".marquee-parallax-top")) {
            gsap.fromTo(
              ".marquee-parallax-top",
              { x: 48 },
              {
                x: -48,
                ease: "none",
                scrollTrigger: {
                  trigger: sectionRef.current,
                  start: "top bottom",
                  end: "bottom top",
                  scrub: 0.85,
                  refreshPriority: 1,
                },
              }
            );
          }

          if (document.querySelector(".marquee-parallax-bottom")) {
            gsap.fromTo(
              ".marquee-parallax-bottom",
              { x: -48 },
              {
                x: 48,
                ease: "none",
                scrollTrigger: {
                  trigger: sectionRef.current,
                  start: "top bottom",
                  end: "bottom top",
                  scrub: 0.85,
                  refreshPriority: 1,
                },
              }
            );
          }
        }
      );
      return () => mm.revert();
    },
    { scope: sectionRef, dependencies: [items.length] }
  );

  const resetForm = () => {
    setBrand("");
    setReviewerName("");
    setRole("");
    setSectorSlug("fund-asking");
    setCity("");
    setBoardType("National Board");
    setWebsiteUrl("");
    setRating(5);
    setQuote("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (brand.trim().length < 2) {
      toast.error("Please enter your company or brand name.");
      return;
    }
    if (city.trim().length < 2) {
      toast.error("Please enter your city or state.");
      return;
    }
    if (quote.trim().length < 12) {
      toast.error("Please write at least 12 characters of feedback.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/testimonials", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          brand,
          reviewerName,
          role,
          sectorSlug,
          city,
          boardType,
          websiteUrl,
          rating,
          quote,
        }),
      });

      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        testimonial?: TestimonialRecord;
      };

      if (!res.ok || !data.testimonial) {
        toast.error(data.error || "Could not save feedback. Please check your inputs.");
        return;
      }

      const nextItems = mergeTestimonials([data.testimonial], items);
      setItems(nextItems);
      writeLocalCache(nextItems);
      resetForm();
      setModalOpen(false);
      toast.success("Thank you! Your feedback is now live.");
    } catch {
      toast.error("Network error while submitting feedback. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      ref={sectionRef}
      id="community-feedback"
      className="py-20 border-t border-border/60 bg-background overflow-hidden"
    >
      <Reveal className="mx-auto max-w-5xl px-4 sm:px-6 text-center mb-10">
        <Badge
          variant="outline"
          className="text-xs font-semibold uppercase tracking-wider mb-2"
        >
          Social Proof
        </Badge>
        <h2 className="text-3xl font-bold tracking-tight text-foreground">
          Trusted by Bidders Across India
        </h2>
        <p className="text-sm text-muted-foreground mt-2 max-w-xl mx-auto">
          Startups, local spots, creators, and agencies claiming permanent
          visibility across National and State leaderboards.
        </p>

        <div className="mt-6 flex justify-center">
          <Button
            type="button"
            onClick={() => setModalOpen(true)}
            className="font-pixel rounded-full bg-primary px-6 text-xs font-semibold text-primary-foreground hover:bg-primary-hover"
          >
            <MessageSquarePlus className="mr-2 h-4 w-4" />
            Share Your Feedback
          </Button>
        </div>
      </Reveal>

      {loading ? (
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((skeleton) => (
              <div
                key={skeleton}
                className="h-40 animate-pulse rounded-2xl border border-border/60 bg-card/50"
              />
            ))}
          </div>
        </div>
      ) : items.length === 0 ? (
        <div className="mx-auto max-w-2xl px-4 sm:px-6">
          <div className="rounded-3xl border border-dashed border-border bg-card/60 p-8 text-center shadow-sm sm:p-10">
            <p className="text-base font-bold text-foreground sm:text-lg">
              Be the first company or creator to leave feedback
            </p>
            <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-muted-foreground sm:text-sm">
              If you have used INDIAbids, browsed a board, or listed your
              business, share your experience here for everyone to see.
            </p>
            <Button
              type="button"
              variant="outline"
              onClick={() => setModalOpen(true)}
              className="mt-5 rounded-full px-5 text-xs font-semibold"
            >
              Write the First Review
            </Button>
          </div>
        </div>
      ) : items.length < 4 ? (
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <div
            className={[
              "grid grid-cols-1 gap-4",
              items.length === 1
                ? "max-w-lg mx-auto"
                : items.length === 2
                  ? "sm:grid-cols-2 max-w-3xl mx-auto"
                  : "sm:grid-cols-2 lg:grid-cols-3",
            ].join(" ")}
          >
            {items.map((item) => (
              <FeedbackCard key={item.id} item={item} />
            ))}
          </div>
        </div>
      ) : (
        <div className="marquee-group space-y-4">
          <div
            className="relative flex overflow-hidden"
            style={{
              maskImage:
                "linear-gradient(to right, transparent, black 8%, black 92%, transparent)",
              WebkitMaskImage:
                "linear-gradient(to right, transparent, black 8%, black 92%, transparent)",
            }}
          >
            <div className="marquee-parallax-top flex w-max will-change-transform">
              <div className="animate-marquee-left flex w-max gap-4 pr-4">
                {[...topRow, ...topRow].map((item, idx) => (
                  <FeedbackCard
                    key={`top-${item.id}-${idx}`}
                    item={item}
                    marqueeWidth
                  />
                ))}
              </div>
            </div>
          </div>

          {bottomRow.length > 0 && (
            <div
              className="relative flex overflow-hidden"
              style={{
                maskImage:
                  "linear-gradient(to right, transparent, black 8%, black 92%, transparent)",
                WebkitMaskImage:
                  "linear-gradient(to right, transparent, black 8%, black 92%, transparent)",
              }}
            >
              <div className="marquee-parallax-bottom flex w-max will-change-transform">
                <div className="animate-marquee-right flex w-max gap-4 pr-4">
                  {[...bottomRow, ...bottomRow].map((item, idx) => (
                    <FeedbackCard
                      key={`bot-${item.id}-${idx}`}
                      item={item}
                      marqueeWidth
                    />
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="relative max-h-[90dvh] overflow-y-auto sm:max-w-lg">
          <button
            type="button"
            aria-label="Close feedback modal"
            onClick={() => setModalOpen(false)}
            className="absolute right-4 top-4 rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>

          <DialogHeader>
            <DialogTitle className="text-lg font-bold">
              Share Your Feedback
            </DialogTitle>
            <p className="text-xs text-muted-foreground">
              Submit authentic feedback from your company, startup, or creator
              experience on INDIAbids.
            </p>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="fb-brand" className="text-xs font-semibold">
                  Company / Brand Name *
                </Label>
                <Input
                  id="fb-brand"
                  required
                  maxLength={60}
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  placeholder="e.g. Acme Labs"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="fb-city" className="text-xs font-semibold">
                  City / State *
                </Label>
                <Input
                  id="fb-city"
                  required
                  maxLength={50}
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="e.g. Bengaluru, KA"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="fb-name" className="text-xs font-semibold">
                  Your Name (optional)
                </Label>
                <Input
                  id="fb-name"
                  maxLength={50}
                  value={reviewerName}
                  onChange={(e) => setReviewerName(e.target.value)}
                  placeholder="e.g. Aarav Sharma"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="fb-role" className="text-xs font-semibold">
                  Role (optional)
                </Label>
                <Input
                  id="fb-role"
                  maxLength={50}
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  placeholder="e.g. Founder / Marketing Lead"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="fb-sector" className="text-xs font-semibold">
                  Sector / Category
                </Label>
                <select
                  id="fb-sector"
                  value={sectorSlug}
                  onChange={(e) => setSectorSlug(e.target.value)}
                  className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-xs text-foreground shadow-xs outline-none transition-colors focus-visible:border-ring focus-visible:ring-1 focus-visible:ring-ring"
                >
                  {SECTOR_OPTIONS.map((opt) => (
                    <option key={opt.slug} value={opt.slug}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="fb-board" className="text-xs font-semibold">
                  Board Used
                </Label>
                <select
                  id="fb-board"
                  value={boardType}
                  onChange={(e) =>
                    setBoardType(
                      e.target.value as TestimonialRecord["boardType"]
                    )
                  }
                  className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-xs text-foreground shadow-xs outline-none transition-colors focus-visible:border-ring focus-visible:ring-1 focus-visible:ring-ring"
                >
                  <option value="National Board">National Board</option>
                  <option value="State Board">State Board</option>
                  <option value="General">General</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:items-end">
              <div className="space-y-1.5">
                <Label htmlFor="fb-website" className="text-xs font-semibold">
                  Website URL (optional)
                </Label>
                <Input
                  id="fb-website"
                  type="text"
                  inputMode="url"
                  value={websiteUrl}
                  onChange={(e) => setWebsiteUrl(e.target.value)}
                  placeholder="https://yourcompany.in"
                />
              </div>

              <div className="space-y-1.5">
                <span className="block text-xs font-semibold">Rating</span>
                <div className="flex h-9 items-center gap-1 rounded-md border border-input bg-background px-3">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      aria-label={`Rate ${star} out of 5`}
                      className="cursor-pointer p-0.5 transition-transform hover:scale-110"
                    >
                      <Star
                        className={
                          star <= rating
                            ? "h-4 w-4 fill-amber-400 text-amber-400"
                            : "h-4 w-4 text-muted-foreground/35"
                        }
                      />
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="fb-quote" className="text-xs font-semibold">
                  Your Feedback *
                </Label>
                <span className="text-[11px] text-muted-foreground">
                  {quote.trim().length}/280
                </span>
              </div>
              <textarea
                id="fb-quote"
                required
                rows={3}
                minLength={12}
                maxLength={280}
                value={quote}
                onChange={(e) => setQuote(e.target.value)}
                placeholder="Share what you liked, how transparent bidding felt, or results your brand saw..."
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-xs leading-relaxed text-foreground shadow-xs outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-1 focus-visible:ring-ring"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setModalOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={submitting}
                className="font-pixel rounded-full bg-primary px-5 text-xs font-semibold text-primary-foreground hover:bg-primary-hover"
              >
                <Send className="mr-1.5 h-3.5 w-3.5" />
                {submitting ? "Submitting…" : "Publish Feedback"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </section>
  );
}
