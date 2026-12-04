"use client";

import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { ArrowDown, ArrowRight, Scissors } from "lucide-react";

gsap.registerPlugin(useGSAP, ScrollTrigger);

interface ClippingData {
  id: string;
  kind: "newspaper" | "magazine" | "article" | "chart" | "verdict";
  masthead: string;
  issue: string;
  city?: string;
  headline: string;
  highlight?: string;
  excerpt: string;
  metricBadge: string;
  stamp?: string;
  redactedLine?: string;
  rotation: string;
  offsetY: string;
  widthClass: string;
  tape?: "top-left" | "top-center" | "corners";
}

const PRESS_CLIPPINGS: ClippingData[] = [
  {
    id: "clip-1",
    kind: "newspaper",
    masthead: "THE ECONOMIC CHRONICLE",
    issue: "VOL. XIV · NO. 118 · PRINT EDITION",
    city: "NEW DELHI · MUMBAI",
    headline:
      "Indian Brands Burn ₹1.08 Lakh Cr on Digital Ads—Yet 62% Never Reach Top-3 Visibility",
    highlight: "62% invisible below the fold",
    excerpt:
      "Mid-market startups report paying higher monthly CPCs every quarter only to lose top-of-page visibility the moment automated bids fluctuate.",
    metricBadge: "₹1.08L CR SPENT",
    stamp: "ZERO GUARANTEE",
    rotation: "-rotate-2",
    offsetY: "md:-translate-y-4",
    widthClass: "w-[310px] sm:w-[360px]",
    tape: "top-center",
  },
  {
    id: "clip-2",
    kind: "magazine",
    masthead: "MARKETING QUARTERLY",
    issue: "FEATURE TEAR-OUT · PAGE 42",
    headline: "Renting Attention: Why CAC Spiked 38% Year-over-Year",
    highlight: "₹420 per click—gone when budget pauses",
    excerpt:
      "Unlike durable brand equity, ad network placements behave like an endless lease. Stop paying for a single week and your ranking vanishes to zero.",
    metricBadge: "+38% CAC SPIKE",
    stamp: "RENTED REACH",
    rotation: "rotate-1",
    offsetY: "md:translate-y-5",
    widthClass: "w-[295px] sm:w-[340px]",
    tape: "corners",
  },
  {
    id: "clip-3",
    kind: "article",
    masthead: "TECH & CAPITAL REVIEW",
    issue: "INVESTIGATIVE BRIEF · 09",
    headline:
      "Inside the Black-Box Auction: Hidden Quality Scores Decide Rank, Not Spend",
    highlight: "Opaque algorithms override transparent budgets",
    excerpt:
      "Advertisers cannot inspect why a competitor sits above them or calculate the exact rupee amount required to reclaim Rank #1.",
    redactedLine: "INTERNAL WEIGHTING FACTOR: [REDACTED BY AD NETWORK]",
    metricBadge: "OPAQUE RANKING",
    stamp: "BLACK BOX",
    rotation: "-rotate-1",
    offsetY: "md:-translate-y-6",
    widthClass: "w-[315px] sm:w-[365px]",
    tape: "top-left",
  },
  {
    id: "clip-4",
    kind: "newspaper",
    masthead: "BENGALURU STARTUP DISPATCH",
    issue: "SPECIAL REPORT · Q3",
    city: "BENGALURU",
    headline:
      "74% of Ad Spend Absorbed by Middlemen, Agency Fees & Invalid Clicks",
    highlight: "Only ₹26 of every ₹100 reaches real buyers",
    excerpt:
      "Founders across SaaS and D2C report soaring impression counts paired with flat conversion rates as automated bots and intermediaries skim budgets.",
    metricBadge: "74% LEAKAGE",
    stamp: "AD TAX",
    rotation: "rotate-2",
    offsetY: "md:translate-y-3",
    widthClass: "w-[300px] sm:w-[350px]",
    tape: "top-center",
  },
  {
    id: "clip-5",
    kind: "magazine",
    masthead: "COMMERCE INDIA",
    issue: "REGIONAL BUSINESS ISSUE",
    headline:
      "Local Cafes & Regional Services Priced Out by National Keyword Wars",
    highlight: "Jaipur spots forced to outbid Mumbai unicorns",
    excerpt:
      "Without separate national and state-level ledgers, hyperlocal businesses end up competing against pan-India venture-backed ad budgets.",
    metricBadge: "LOCAL LOCKOUT",
    stamp: "NO STATE TIER",
    rotation: "-rotate-2",
    offsetY: "md:-translate-y-2",
    widthClass: "w-[305px] sm:w-[345px]",
    tape: "corners",
  },
  {
    id: "clip-6",
    kind: "article",
    masthead: "FOUNDER LEDGER",
    issue: "MEMO #204 · SUBSCRIPTION AUDIT",
    headline:
      "The Retainer Trap: ₹2.4L/Year Spent With Zero Permanent Rank Left Behind",
    highlight: "Every 30-day cycle resets your equity to ₹0",
    excerpt:
      "Businesses pour lakhs into recurring monthly ad subscriptions that evaporate the second an invoice isn't renewed.",
    metricBadge: "₹0 EQUITY KEPT",
    stamp: "EXPIRES MONTHLY",
    rotation: "rotate-1",
    offsetY: "md:translate-y-6",
    widthClass: "w-[310px] sm:w-[355px]",
    tape: "top-left",
  },
  {
    id: "clip-7",
    kind: "chart",
    masthead: "GROWTH BENCHMARK REPORT",
    issue: "DATA CUTOUT · SPEND VS RETURN",
    headline: "4.1x Spend Required Today for the Same 2021 Visibility",
    highlight: "Rising CPCs compress startup margins every quarter",
    excerpt:
      "Verified industry telemetry comparing ephemeral auction spend against permanent cumulative leaderboard equity.",
    metricBadge: "4.1X COST RISE",
    rotation: "-rotate-1",
    offsetY: "md:-translate-y-5",
    widthClass: "w-[320px] sm:w-[370px]",
    tape: "top-center",
  },
  {
    id: "clip-8",
    kind: "newspaper",
    masthead: "DECCAN BUSINESS HERALD",
    issue: "MARKETS DESK · PUNE & HYDERABAD",
    city: "PUNE · HYDERABAD",
    headline:
      "SMEs Wait 6 Months for Organic Rank While Paid Placements Double in Price",
    highlight: "No instant, deterministic way to claim #1",
    excerpt:
      "Emerging brands face a binary trap: wait months for uncertain SEO rankings or pay unpredictable auction premiums every week.",
    metricBadge: "2X CPC INFLATION",
    stamp: "BLIND BIDDING",
    rotation: "rotate-2",
    offsetY: "md:translate-y-4",
    widthClass: "w-[305px] sm:w-[350px]",
    tape: "corners",
  },
  {
    id: "clip-9",
    kind: "verdict",
    masthead: "THE FINAL CUTTING // PROTOCOL SHIFT",
    issue: "INDIABIDS MANIFESTO",
    headline:
      "Stop Renting Visibility. What If Every Rupee Paid Compounded Permanently?",
    highlight: "Exact math. Separate National & State boards. 0% subscriptions.",
    excerpt:
      "Rank is what you pay. Relevance is where you compete. Scroll down to enter the live INDIAbids platform.",
    metricBadge: "0% SUBSCRIPTIONS",
    stamp: "ENTER INDIABIDS ↓",
    rotation: "rotate-0",
    offsetY: "md:translate-y-0",
    widthClass: "w-[325px] sm:w-[390px]",
    tape: "top-center",
  },
];

function TapeStrip({ position }: { position?: ClippingData["tape"] }) {
  if (!position) return null;
  if (position === "top-center") {
    return (
      <span
        aria-hidden
        className="pointer-events-none absolute -top-2.5 left-1/2 h-5 w-20 -translate-x-1/2 -rotate-2 bg-[#E5DBC4]/80 shadow-sm backdrop-blur-[1px]"
      />
    );
  }
  if (position === "top-left") {
    return (
      <span
        aria-hidden
        className="pointer-events-none absolute -top-2 left-4 h-4 w-16 -rotate-6 bg-[#E5DBC4]/80 shadow-sm"
      />
    );
  }
  return (
    <>
      <span
        aria-hidden
        className="pointer-events-none absolute -top-2 left-3 h-4 w-12 -rotate-12 bg-[#E5DBC4]/75 shadow-sm"
      />
      <span
        aria-hidden
        className="pointer-events-none absolute -top-2 right-3 h-4 w-12 rotate-12 bg-[#E5DBC4]/75 shadow-sm"
      />
    </>
  );
}

function PressClippingCard({ item }: { item: ClippingData }) {
  const isVerdict = item.kind === "verdict";

  return (
    <article
      className={[
        "press-clipping relative shrink-0 snap-center select-none will-change-transform",
        item.widthClass,
        item.rotation,
        item.offsetY,
      ].join(" ")}
    >
      <TapeStrip position={item.tape} />

      <div
        className={[
          "newsprint-sheet relative overflow-hidden p-5 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.85)] transition-transform duration-300 hover:scale-[1.015]",
          item.kind === "newspaper" ? "torn-clip-both" : "torn-clip-top",
          isVerdict
            ? "border-2 border-[#2F6FED] ring-4 ring-[#2F6FED]/20"
            : "border border-[#16161A]/20",
        ].join(" ")}
      >
        {/* Masthead */}
        <div className="border-b-2 border-[#16161A] pb-2">
          <div className="flex items-center justify-between gap-2 text-[9.5px] font-mono font-bold uppercase tracking-[0.14em] text-[#16161A]/70">
            <span className="inline-flex items-center gap-1">
              <Scissors className="h-3 w-3 text-[#2F6FED]" />
              {item.issue}
            </span>
            {item.city && <span>{item.city}</span>}
          </div>
          <p className="font-editorial mt-1 text-sm font-black uppercase tracking-[0.06em] text-[#16161A]">
            {item.masthead}
          </p>
        </div>

        {/* Metric Badge + Stamp */}
        <div className="mt-3 flex items-center justify-between gap-2">
          <span className="font-pixel inline-block bg-[#16161A] px-2.5 py-0.5 text-[10.5px] font-bold tracking-wider text-[#FAF5EA]">
            {item.metricBadge}
          </span>
          {item.stamp && (
            <span
              className={[
                "font-mono -rotate-3 border-2 px-2 py-0.5 text-[9.5px] font-extrabold uppercase tracking-[0.1em]",
                isVerdict
                  ? "border-[#2F6FED] bg-[#2F6FED] text-[#FAF5EA]"
                  : "border-[#2F6FED] text-[#2F6FED]",
              ].join(" ")}
            >
              {item.stamp}
            </span>
          )}
        </div>

        {/* Headline */}
        <h3 className="font-editorial mt-3 text-[18px] font-bold leading-[1.2] tracking-[-0.015em] text-[#16161A] sm:text-[19px]">
          {item.headline}
        </h3>

        {/* Highlighted strip */}
        {item.highlight && (
          <p className="mt-2.5 inline-block bg-[#2F6FED]/15 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-[#1D4ED8]">
            ▸ {item.highlight}
          </p>
        )}

        {/* Body excerpt */}
        <p className="mt-2.5 text-xs leading-relaxed text-[#16161A]/80">
          {item.excerpt}
        </p>

        {/* Special Chart or Redacted snippet */}
        {item.kind === "chart" && (
          <div className="mt-3.5 space-y-2 border-t border-[#16161A]/20 pt-3 font-mono text-[10px]">
            <div>
              <div className="flex justify-between font-bold text-[#16161A]/75">
                <span>OLD AD AUCTIONS (RENTED)</span>
                <span>VOLATILE</span>
              </div>
              <div className="mt-1 h-2 w-full bg-[#16161A]/15">
                <div className="h-full w-[86%] bg-[#16161A]" />
              </div>
            </div>
            <div>
              <div className="flex justify-between font-bold text-[#2563EB]">
                <span>CUMULATIVE LEDGER</span>
                <span>PERMANENT</span>
              </div>
              <div className="mt-1 h-2 w-full bg-[#16161A]/15">
                <div className="h-full w-[100%] bg-[#2F6FED]" />
              </div>
            </div>
          </div>
        )}

        {item.redactedLine && (
          <div className="mt-3 border-l-2 border-[#2F6FED] bg-[#16161A]/5 px-2.5 py-1.5 font-mono text-[10px] text-[#16161A]/75">
            <span className="mr-1.5 inline-block bg-[#16161A] px-1 text-[#16161A] select-none">
              REDACTED
            </span>
            {item.redactedLine}
          </div>
        )}

        {/* Footer action on the Verdict final clipping */}
        {isVerdict && (
          <div className="mt-4 border-t border-[#16161A]/20 pt-3">
            <a
              href="#main-site"
              className="font-pixel inline-flex items-center gap-1.5 rounded-full bg-[#2F6FED] px-4 py-1.5 text-xs font-semibold text-[#FAF5EA] transition-colors hover:bg-[#2563EB]"
            >
              <span>Enter Main Site</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </a>
          </div>
        )}
      </div>
    </article>
  );
}

export function PressHorizontalGallery() {
  const stageRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const stage = stageRef.current;
      const track = trackRef.current;
      if (!stage || !track) return;

      const mm = gsap.matchMedia();

      mm.add(
        {
          isDesktop: "(min-width: 768px)",
          reduceMotion: "(prefers-reduced-motion: reduce)",
        },
        (context) => {
          const { isDesktop, reduceMotion } = context.conditions ?? {};
          if (!isDesktop || reduceMotion) return;

          const getDistance = () =>
            Math.max(0, track.scrollWidth - window.innerWidth + 96);

          const horizontalTween = gsap.to(track, {
            x: () => -getDistance(),
            ease: "none",
            scrollTrigger: {
              trigger: stage,
              pin: true,
              pinSpacing: true,
              start: "top top",
              end: () => `+=${Math.max(900, getDistance())}`,
              scrub: 0.85,
              anticipatePin: 1,
              invalidateOnRefresh: true,
              refreshPriority: 10,
              onUpdate: (self) => {
                if (progressBarRef.current) {
                  progressBarRef.current.style.transform = `scaleX(${self.progress})`;
                }
              },
            },
          });

          const cards = gsap.utils.toArray<HTMLElement>(".press-clipping", track);
          cards.forEach((card, idx) => {
            gsap.fromTo(
              card,
              { y: idx % 2 === 0 ? 18 : -18 },
              {
                y: idx % 2 === 0 ? -14 : 14,
                ease: "none",
                scrollTrigger: {
                  trigger: card,
                  containerAnimation: horizontalTween,
                  start: "left right",
                  end: "right left",
                  scrub: true,
                },
              }
            );
          });
        }
      );

      return () => mm.revert();
    },
    { scope: stageRef }
  );

  return (
    <div className="relative md:-mt-[58px]">
      <section
        ref={stageRef}
        aria-label="Press clippings on advertising spend"
        className="halftone-stage relative z-10 border-b border-[#303039] text-[#F5EFE2] md:h-dvh md:min-h-[660px] md:overflow-hidden"
      >
      {/* Subtle Blue & Creamy Ambient Stage Glows */}
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          className="absolute -top-32 left-1/4 h-[360px] w-[520px] rounded-full opacity-55 blur-3xl"
          style={{
            background:
              "radial-gradient(50% 50% at 50% 50%, rgba(47, 111, 237, 0.24), transparent 70%)",
          }}
        />
        <div
          className="absolute -bottom-32 right-1/5 h-[320px] w-[460px] rounded-full opacity-40 blur-3xl"
          style={{
            background:
              "radial-gradient(50% 50% at 50% 50%, rgba(245, 239, 226, 0.08), transparent 70%)",
          }}
        />
      </div>

      <div className="relative flex h-full flex-col justify-between pb-6 pt-20 sm:pt-24">
        {/* Top "SCROLL DOWN" Editorial Header */}
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-4 sm:flex-row sm:items-end sm:justify-between sm:px-6">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-[#F5EFE2]/15 bg-[#1E1E24]/85 px-3 py-1 font-mono text-[10.5px] uppercase tracking-[0.14em] text-[#60A5FA]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#60A5FA] animate-pulse" />
              <span>SCROLL DOWN · PRESS ARCHIVE</span>
            </div>

            <div className="mt-2.5 flex flex-wrap items-center gap-3">
              <h2 className="font-pixel text-2xl font-bold tracking-[0.02em] text-[#F5EFE2] sm:text-3xl">
                WHERE AD BUDGETS DISAPPEAR
              </h2>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#2F6FED]/20 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#60A5FA]">
                <ArrowDown className="h-3 w-3 animate-bounce" />
                Scroll to scan cuttings
              </span>
            </div>
            <p className="mt-1 max-w-xl text-xs text-[#B0A89B] sm:text-[13px]">
              Newspaper &amp; magazine clippings on why businesses overspend on opaque ads—before entering the transparent INDIAbids ledger below.
            </p>
          </div>

          <a
            href="#main-site"
            className="font-pixel inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full border border-[#F5EFE2]/20 bg-[#1E1E24]/90 px-4 py-2 text-xs font-semibold text-[#F5EFE2] transition-colors hover:border-[#2F6FED] hover:bg-[#2F6FED] hover:text-[#FAF5EA]"
          >
            <span>Skip to Main Site</span>
            <ArrowDown className="h-3.5 w-3.5" />
          </a>
        </div>

        {/* Horizontal Cuttings Track (GSAP Scrubbed on Desktop, Swipeable on Mobile) */}
        <div className="my-6 flex-1 flex items-center overflow-x-auto px-4 pb-4 pt-3 snap-x snap-mandatory md:my-0 md:overflow-visible md:px-10 md:pb-0">
          <div
            ref={trackRef}
            className="flex w-max items-center gap-6 sm:gap-8 pr-10 md:pr-24"
          >
            {PRESS_CLIPPINGS.map((item) => (
              <PressClippingCard key={item.id} item={item} />
            ))}
          </div>
        </div>

        {/* Bottom Horizontal Scrub Indicator */}
        <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
          <div className="flex items-center justify-between gap-4 font-mono text-[10.5px] uppercase tracking-[0.12em] text-[#B0A89B]">
            <span>9 Press &amp; Article Cuttings · Industry Audit</span>
            <span className="hidden text-[#60A5FA] sm:inline">
              Keep scrolling for INDIAbids platform ↓
            </span>
          </div>
          <div className="mt-2 h-[2px] w-full overflow-hidden rounded-full bg-[#F5EFE2]/12">
            <div
              ref={progressBarRef}
              className="h-full w-full origin-left scale-x-0 bg-[#2F6FED] transition-transform duration-75 md:transition-none"
            />
          </div>
        </div>
      </div>
      </section>
    </div>
  );
}
