"use client";

import { useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { toast } from "sonner";
import {
  ArrowDown,
  ArrowRight,
  ExternalLink,
  Globe,
  ImagePlus,
  Layers,
  MapPin,
  ShieldCheck,
  Upload,
  Zap,
} from "lucide-react";
import { Navbar } from "@/components/ui/navbar";
import { Footer } from "@/components/ui/footer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

gsap.registerPlugin(useGSAP, ScrollTrigger);

const emptySubscribe = () => () => {};

const PILLARS = [
  {
    icon: Zap,
    title: "Deterministic Rank Protocol",
    body: "No opaque relevance algorithms, quality scores, or shadow bans. Rank on every board is strictly ordered by lifetime cumulative verified spend—highest total holds #1, with earlier transactions breaking ties.",
  },
  {
    icon: Globe,
    title: "Dual National & State Boards",
    body: "Compete pan-India on the National Board (₹200 minimum bid) or dominate local intent across any of India's 36 states and union territories on State Boards (₹100 minimum bid). Spend totals stay independent per board.",
  },
  {
    icon: ShieldCheck,
    title: "Optional Auth & Manage Keys",
    body: "Bid immediately without creating an account. Every anonymous listing generates a cryptographic one-time manage link so you can raise bids later—or claim the listing to a dashboard account whenever you choose.",
  },
  {
    icon: Layers,
    title: "Permanent Cumulative Spend",
    body: "Zero recurring monthly fees or expiring placements. Every rupee you spend compounds permanently. If someone outbids you, you only pay the difference to reclaim Rank #1.",
  },
];

export default function AboutPage() {
  const containerRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [photoMissing, setPhotoMissing] = useState(false);
  const [photoVersion, setPhotoVersion] = useState<number | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState(false);

  const isLocalHost = useSyncExternalStore(
    emptySubscribe,
    () => {
      const h = window.location.hostname;
      return h === "localhost" || h === "127.0.0.1" || h === "[::1]";
    },
    () => false
  );

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add(
        {
          isDesktop: "(min-width: 768px)",
          reduceMotion: "(prefers-reduced-motion: reduce)",
        },
        (context) => {
          const { isDesktop, reduceMotion } = context.conditions ?? {};
          if (!isDesktop || reduceMotion) return;

          const panels = gsap.utils.toArray<HTMLElement>(
            ".about-pinned-panel",
            containerRef.current
          );

          // Exact GSAP "Pinned panels with overscroll" pattern:
          // - Panels <= viewport height pin at "top top"
          // - Taller panels scroll naturally to "bottom bottom", then pin while the next panel slides over
          panels.forEach((panel, idx) => {
            const nextPanel =
              panels[idx + 1] ?? document.getElementById("about-section-4");

            ScrollTrigger.create({
              trigger: panel,
              start: () =>
                panel.offsetHeight <= window.innerHeight
                  ? "top top"
                  : "bottom bottom",
              end: () => `+=${nextPanel?.offsetHeight ?? window.innerHeight}`,
              pin: true,
              pinSpacing: false,
              anticipatePin: 1,
              invalidateOnRefresh: true,
              refreshPriority: 10 - idx,
            });
          });
        }
      );

      return () => mm.revert();
    },
    { scope: containerRef }
  );

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const handleUploadFile = async (file: File) => {
    const allowed = ["image/png", "image/jpeg", "image/jpg", "image/webp"];
    if (!allowed.includes(file.type)) {
      toast.error("Please choose a PNG, JPG, or WebP image.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      toast.error("Image must be 10 MB or smaller.");
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/founder-photo", {
        method: "POST",
        body: formData,
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };

      if (!res.ok || !data.ok) {
        toast.error(data.error || "Could not upload photo.");
        return;
      }

      setPhotoMissing(false);
      setPhotoVersion(Date.now());
      toast.success("Photo saved permanently to web/public/founder.png");
    } catch {
      toast.error("Upload failed. Make sure you are running on localhost.");
    } finally {
      setUploading(false);
      setIsDragging(false);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) void handleUploadFile(file);
  };

  const photoSrc =
    photoVersion !== null ? `/founder.png?v=${photoVersion}` : "/founder.png";

  return (
    <div
      ref={containerRef}
      className="min-h-screen bg-background text-foreground flex flex-col font-sans"
    >
      <Navbar fixed />

      <main className="flex-1">
        {/* ═══════════════════════════════════════════════════════════════
            SECTION 1: FULL-SCREEN BIG PICTURE + DRAG & DROP UPLOAD (PINNED)
            ═══════════════════════════════════════════════════════════════ */}
        <section
          id="about-section-1"
          onDragOver={(e) => {
            if (!isLocalHost && !photoMissing) return;
            e.preventDefault();
            if (!isDragging) setIsDragging(true);
          }}
          onDragLeave={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node)) {
              setIsDragging(false);
            }
          }}
          onDrop={(e) => {
            if (!isLocalHost && !photoMissing) return;
            handleDrop(e);
          }}
          className="about-pinned-panel relative z-10 h-[78dvh] w-full overflow-hidden border-b border-border/70 bg-[#16161A] md:h-dvh"
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void handleUploadFile(file);
              e.target.value = "";
            }}
          />

          {!photoMissing ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={photoSrc}
              alt="INDIAbids Founder"
              onLoad={(e) => {
                if (e.currentTarget.naturalWidth === 0) setPhotoMissing(true);
              }}
              onError={() => setPhotoMissing(true)}
              className="h-full w-full object-cover object-center"
            />
          ) : (
            <div className="halftone-stage flex h-full w-full flex-col items-center justify-center px-6 pt-12 text-center">
              <button
                type="button"
                disabled={uploading}
                onClick={() => fileInputRef.current?.click()}
                className={[
                  "group flex w-full max-w-md cursor-pointer flex-col items-center justify-center gap-4 rounded-3xl border-2 border-dashed p-8 transition-all duration-200 backdrop-blur-md sm:p-10",
                  isDragging
                    ? "scale-[1.02] border-[#60A5FA] bg-[#2F6FED]/20"
                    : "border-[#F5EFE2]/25 bg-[#1E1E24]/85 hover:border-[#2F6FED] hover:bg-[#1E1E24]",
                ].join(" ")}
              >
                <span className="flex h-16 w-16 items-center justify-center rounded-2xl border border-[#2F6FED]/40 bg-[#2F6FED]/15 text-[#60A5FA] transition-transform duration-200 group-hover:scale-105">
                  <ImagePlus className="h-8 w-8" />
                </span>
                <div className="space-y-1.5">
                  <p className="font-pixel text-base font-bold tracking-wide text-[#F5EFE2] sm:text-lg">
                    {uploading ? "SAVING PHOTO…" : "DRAG & DROP YOUR PHOTO"}
                  </p>
                  <p className="text-xs leading-relaxed text-[#B0A89B]">
                    Drop a PNG, JPG, or WebP here—or click to browse.
                    <br />
                    Saves directly into{" "}
                    <code className="rounded bg-[#16161A] px-1.5 py-0.5 font-mono text-[10.5px] text-[#60A5FA]">
                      web/public/founder.png
                    </code>
                  </p>
                </div>
                <span className="font-pixel inline-flex items-center gap-1.5 rounded-full bg-[#2F6FED] px-4 py-2 text-xs font-semibold text-[#FAF5EA]">
                  <Upload className="h-3.5 w-3.5" />
                  {uploading ? "Uploading…" : "Choose Image"}
                </span>
              </button>
            </div>
          )}

          {/* Drag-over overlay when replacing an existing photo on localhost */}
          {isDragging && !photoMissing && isLocalHost && (
            <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center border-4 border-dashed border-[#60A5FA] bg-[#16161A]/80 backdrop-blur-sm">
              <div className="rounded-2xl bg-[#1E1E24] px-6 py-4 text-center shadow-2xl">
                <p className="font-pixel text-base font-bold text-[#F5EFE2]">
                  DROP TO REPLACE FOUNDER PHOTO
                </p>
                <p className="mt-1 text-xs text-[#B0A89B]">
                  Updates web/public/founder.png immediately
                </p>
              </div>
            </div>
          )}

          {/* Localhost Replace Photo trigger */}
          {isLocalHost && !photoMissing && (
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
              className="font-pixel absolute right-4 top-20 z-20 inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#F5EFE2]/25 bg-[#16161A]/80 px-3.5 py-1.5 text-[11px] font-semibold text-[#F5EFE2] backdrop-blur-md transition-colors hover:border-[#2F6FED] hover:bg-[#2F6FED] sm:right-6"
            >
              <Upload className="h-3 w-3" />
              <span>{uploading ? "Saving…" : "Replace Photo"}</span>
            </button>
          )}

          {/* Subtle bottom gradient + Scroll Down cue */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 bottom-0 h-36 bg-gradient-to-t from-[#16161A]/85 via-[#16161A]/35 to-transparent"
          />
          <div className="absolute inset-x-0 bottom-6 flex justify-center px-4">
            <button
              type="button"
              onClick={() => scrollToSection("about-section-2")}
              className="font-pixel inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#F5EFE2]/25 bg-[#16161A]/80 px-5 py-2 text-xs font-semibold text-[#F5EFE2] backdrop-blur-md transition-colors hover:border-[#2F6FED] hover:bg-[#2F6FED]"
            >
              <span>Scroll Down · About INDIAbids</span>
              <ArrowDown className="h-3.5 w-3.5 animate-bounce" />
            </button>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════
            SECTION 2: HEADING, SUBHEADINGS, MANIFESTO & BUTTONS (OVERSCROLL)
            ═══════════════════════════════════════════════════════════════ */}
        <section
          id="about-section-2"
          className="about-pinned-panel relative z-20 flex min-h-dvh w-full items-center border-b border-border/70 bg-background px-4 py-20 text-foreground sm:px-6 md:py-28"
        >
          <div className="mx-auto w-full max-w-4xl space-y-7">
            {/* Heading & Subheading */}
            <div className="space-y-4 border-b border-border/70 pb-6">
              <Badge
                variant="outline"
                className="border-primary/35 bg-primary/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-primary"
              >
                About INDIAbids
              </Badge>

              <h1 className="text-3xl font-extrabold leading-[1.08] tracking-[-0.03em] text-foreground sm:text-5xl">
                <span className="text-foreground/75">Rank is what you pay.</span>{" "}
                <span className="text-primary">Relevance is where you compete.</span>
              </h1>

              <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
                An open, transparent paid leaderboard across 23 curated sectors
                and 36 Indian States &amp; UTs—replacing black-box ad auctions
                with clear cumulative rank.
              </p>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Button
                  asChild
                  className="rounded-full bg-primary px-6 text-xs font-semibold text-primary-foreground hover:bg-primary-hover"
                >
                  <Link href="/bid?scope=national">
                    Explore Live Boards <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                  </Link>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  className="rounded-full px-5 text-xs font-semibold"
                >
                  <Link href="/categories">Browse All 23 Categories</Link>
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => scrollToSection("about-section-3")}
                  className="rounded-full px-4 text-xs font-semibold text-muted-foreground hover:text-foreground"
                >
                  Inspiration and why INDIAbids <ArrowDown className="ml-1.5 h-3.5 w-3.5" />
                </Button>
              </div>
            </div>

            {/* Structured Subheadings & Full Narrative */}
            <div className="space-y-6 text-sm leading-relaxed text-foreground/85 sm:text-[15px]">
              <div className="space-y-2">
                <h2 className="text-base font-bold tracking-tight text-foreground sm:text-lg">
                  The Problem with Fragmented Ad Auctions
                </h2>
                <p>
                  Advertising today is fragmented, expensive, and opaque. Companies
                  spend across Google, Meta, Amazon, LinkedIn, X, YouTube, connected
                  TV, print, radio, OOH, influencers, sponsorships, events, and
                  agency-managed campaigns—each channel with its own bidding
                  algorithm, quality score, audience rules, attribution model,
                  creative requirements, and hidden margin. Whether a business
                  spends ₹10,000 or ₹10 crore, the same complexity applies: rising
                  CAC, confusing ad auctions, unclear pricing, and no simple answer
                  to &ldquo;what does visibility actually cost?&rdquo;
                </p>
              </div>

              <div className="space-y-2">
                <h2 className="text-base font-bold tracking-tight text-foreground sm:text-lg">
                  Built for Indian Startups, Local Businesses &amp; Creators
                </h2>
                <p>
                  INDIAbids is an open, transparent paid leaderboard built for Indian
                  startups, local businesses, creators, and agencies. Instead of
                  renting fleeting impressions inside complex ad auctions,
                  businesses compete openly within 23 curated sectors across
                  National and State boards. National boards give all-India
                  visibility. State boards let brands compete where their customers
                  actually are.
                </p>
              </div>

              <div className="space-y-2">
                <h2 className="text-base font-bold tracking-tight text-foreground sm:text-lg">
                  Transparent Pricing. Open Competition.
                </h2>
                <p>
                  The model is deliberately simple: Rank is what you pay. Relevance
                  is where you compete. Every board is public. Every rank has a
                  price. Every competitor can see the rules. You do not need to
                  decode a hidden auction to understand your position—you bid for
                  it openly, then win attention by being relevant, credible, and
                  useful to your audience.
                </p>
              </div>

              <div className="space-y-2">
                <h2 className="text-base font-bold tracking-tight text-foreground sm:text-lg">
                  A Direct Visibility Marketplace
                </h2>
                <p>
                  INDIAbids is not another impression auction or ad network. It is a
                  direct, transparent visibility marketplace for any company or
                  creator that wants a clearer way to compete: D2C brands, SaaS
                  startups, local service businesses, restaurants, clinics, real
                  estate, educators, creators, and agencies managing multiple
                  clients. Whether advertising spend is managed in-house or by an
                  agency, and whether it flows through search, social, video,
                  display, retail media, print, TV, radio, OOH, events, or
                  influencer marketing, INDIAbids offers a simpler alternative: a
                  paid leaderboard where rank is explicit and relevance is earned.
                </p>
              </div>

              <div className="rounded-2xl border border-primary/35 bg-primary/10 p-5">
                <p className="text-xs font-semibold uppercase tracking-[0.08em] text-primary">
                  In one line
                </p>
                <p className="mt-1.5 text-sm font-semibold leading-relaxed text-foreground sm:text-base">
                  INDIAbids turns visibility into an open, paid leaderboard—so
                  Indian businesses can stop guessing inside black-box ad auctions
                  and start competing where rank is clear and relevance wins.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════
            SECTION 3: INSPIRATION AND WHY INDIABIDS (PINNED)
            ═══════════════════════════════════════════════════════════════ */}
        <section
          id="about-section-3"
          className="about-pinned-panel relative z-30 flex min-h-dvh w-full items-center border-b border-border/70 bg-[#EEF2FA] px-4 py-20 text-foreground dark:bg-[#1A1B22] sm:px-6 md:py-28"
        >
          <div className="mx-auto w-full max-w-4xl">
            <div className="card-surface rounded-3xl p-7 shadow-xl sm:p-10">
              <div className="space-y-3 border-b border-border/60 pb-6">
                <Badge
                  variant="outline"
                  className="border-primary/35 bg-primary/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-primary"
                >
                  Founder Note
                </Badge>
                <h2 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-4xl">
                  Inspiration and why INDIAbids
                </h2>
              </div>

              <div className="mt-6 space-y-4 text-sm leading-relaxed text-foreground/85 sm:text-[15px]">
                <p>
                  I&rsquo;ve always been curious about how things
                  work&mdash;especially the systems we interact with every day
                  but rarely question. That curiosity led me to marketing and
                  advertising, and what I found genuinely shocked me: the amount
                  of money companies spend just to get attention is staggering.
                  Billions flow into ad auctions every year, often with little
                  transparency and rising costs. I kept thinking: if even a
                  fraction of that spend went into innovation, building better
                  products, or solving real problems, wouldn&rsquo;t that be a
                  far better use of resources?
                </p>

                <p>
                  The more I dug in, the clearer the pattern became.
                  Businesses&mdash;whether a local shop or a funded
                  startup&mdash;are stuck renting fleeting impressions inside
                  complex, opaque ad auctions. They compete on hidden
                  algorithms, quality scores, and ever-increasing CAC. The
                  system works, but it&rsquo;s not simple, and it&rsquo;s not
                  transparent.
                </p>

                <p>
                  That frustration turned into an idea: what if visibility
                  itself could be an open, paid leaderboard? Rank is what you
                  pay; relevance is where you compete. No black-box
                  auctions&mdash;just a clear, public board where businesses can
                  see exactly what position costs and earn attention by being
                  relevant.
                </p>

                <p>
                  So I started building. For two months, I worked
                  continuously&mdash;learning, prototyping, breaking things, and
                  rebuilding. Along the way, I came across{" "}
                  <a
                    href="https://outbid.lol"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-primary underline decoration-primary/40 underline-offset-4 hover:decoration-primary"
                  >
                    outbid.lol
                  </a>
                  , which was doing something very similar. Honestly, it was
                  validating. It confirmed the problem was real and worth
                  solving. I took some reference points from their approach, then
                  built INDIAbids with my own take: a transparent paid
                  leaderboard designed for Indian startups, local businesses,
                  creators, and agencies, with 23 curated sectors across
                  National and State boards.
                </p>

                <p>
                  Today, I&rsquo;m a fourth-year B.Tech student in Information
                  Technology, still learning, still building, and still
                  convinced that innovation deserves more of the spotlight.
                  INDIAbids is my attempt to make visibility honest and
                  accessible&mdash;and I&rsquo;m just getting started.
                </p>
              </div>

              <div className="mt-7 flex flex-col items-start justify-between gap-4 border-t border-border/60 pt-6 sm:flex-row sm:items-center">
                <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
                  You can see more of my work and projects at my portfolio:
                </p>
                <Button
                  asChild
                  className="rounded-full bg-primary px-5 text-xs font-semibold text-primary-foreground hover:bg-primary-hover"
                >
                  <a
                    href="https://tejasportfoilo.vercel.app/"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    tejasportfoilo.vercel.app
                    <ExternalLink className="ml-1.5 h-3.5 w-3.5" />
                  </a>
                </Button>
              </div>
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════
            SECTION 4: ARCHITECTURE PILLARS, METRICS & FOOTER (UNPINNED)
            ═══════════════════════════════════════════════════════════════ */}
        <section
          id="about-section-4"
          className="relative z-40 border-t border-border/70 bg-background px-4 py-20 sm:px-6"
        >
          <div className="mx-auto max-w-4xl">
            <div className="mb-10 space-y-2">
              <Badge
                variant="outline"
                className="border-primary/30 text-[11px] font-semibold uppercase tracking-wider text-primary"
              >
                Platform Architecture
              </Badge>
              <h2 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
                How the Leaderboard Works
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              {PILLARS.map((pillar) => {
                const Icon = pillar.icon;
                return (
                  <div
                    key={pillar.title}
                    className="card-surface h-full space-y-3 rounded-2xl p-6 transition-transform duration-200 hover:-translate-y-0.5 hover:border-primary/40"
                  >
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <Icon className="h-5 w-5" />
                    </span>
                    <h3 className="text-base font-bold text-foreground">
                      {pillar.title}
                    </h3>
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      {pillar.body}
                    </p>
                  </div>
                );
              })}
            </div>

            {/* Numbers strip */}
            <div className="mt-12 grid grid-cols-2 gap-6 rounded-2xl border border-border bg-card p-6 text-center sm:grid-cols-4 sm:p-8">
              <div>
                <p className="text-2xl font-extrabold text-foreground">23</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Industry Sectors
                </p>
              </div>
              <div>
                <p className="text-2xl font-extrabold text-foreground">36</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  States &amp; UTs
                </p>
              </div>
              <div>
                <p className="text-2xl font-extrabold text-primary">₹200 / ₹100</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Nat. / State Min
                </p>
              </div>
              <div>
                <p className="text-2xl font-extrabold text-live">0%</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Subscriptions
                </p>
              </div>
            </div>

            {/* CTA */}
            <div className="mt-12 flex flex-col items-center justify-between gap-4 rounded-2xl border border-primary/25 bg-primary/[0.06] p-6 sm:flex-row">
              <div className="space-y-1 text-center sm:text-left">
                <p className="flex items-center justify-center gap-2 text-sm font-bold text-foreground sm:justify-start">
                  <MapPin className="h-4 w-4 text-primary" />
                  Ready to claim your industry spot?
                </p>
                <p className="text-xs text-muted-foreground">
                  Pick a category and place an instant UPI or card bid via Razorpay.
                </p>
              </div>
              <Button
                asChild
                size="sm"
                className="rounded-full bg-primary px-5 text-xs font-semibold text-primary-foreground hover:bg-primary-hover"
              >
                <Link href="/bid?scope=national">
                  Place a Bid <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                </Link>
              </Button>
            </div>
          </div>
        </section>

        <div className="relative z-40 bg-background">
          <Footer />
        </div>
      </main>
    </div>
  );
}
