"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { Globe, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAuth } from "@/auth/auth-provider";
import { REAL_CATEGORIES } from "@/types/categories";
import { ALL_INDIAN_STATES } from "@/types/states";
import { formatInr } from "@/components/ui/lib/money";
import { Navbar } from "@/components/ui/navbar";
import { PressHorizontalGallery } from "@/components/ui/press-horizontal-gallery";
import { Hero } from "@/components/ui/hero";
import { SocialProof } from "@/components/ui/social-proof";
import { Footer } from "@/components/ui/footer";

gsap.registerPlugin(useGSAP, ScrollTrigger);

export default function Home() {
  const router = useRouter();
  const { user } = useAuth();
  const pageRef = useRef<HTMLDivElement>(null);

  // Hero Quick Jump state
  const [heroCategory, setHeroCategory] = useState(REAL_CATEGORIES[0].slug);
  const [heroScope, setHeroScope] = useState<"national" | "state">("national");
  const [heroState, setHeroState] = useState<string>("Delhi");

  // Estimator state
  const [calcUrl, setCalcUrl] = useState("");
  const [calcCategory, setCalcCategory] = useState(REAL_CATEGORIES[0].slug);
  const [calcScope, setCalcScope] = useState<"national" | "state">("national");
  const [calcState, setCalcState] = useState("Delhi");
  const [calcResult, setCalcResult] = useState<null | {
    minBid: number;
    categoryName: string;
    targetBoard: string;
  }>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(
        {
          reduceMotion: "(prefers-reduced-motion: reduce)",
        },
        (context) => {
          if (context.conditions?.reduceMotion) return;

          // 1. How It Works — Header + 3D perspective card stagger + scrubbed connector line
          gsap.from(".hiw-heading", {
            y: 26,
            autoAlpha: 0,
            duration: 0.7,
            ease: "power3.out",
            scrollTrigger: {
              trigger: "#how-it-works",
              start: "top 82%",
              once: true,
              refreshPriority: 2,
            },
          });

          gsap.from(".hiw-card", {
            y: 42,
            scale: 0.96,
            rotationX: 8,
            transformPerspective: 900,
            autoAlpha: 0,
            duration: 0.75,
            stagger: 0.14,
            ease: "power3.out",
            scrollTrigger: {
              trigger: ".hiw-grid",
              start: "top 82%",
              once: true,
              refreshPriority: 2,
            },
          });

          gsap.fromTo(
            ".hiw-connector",
            { scaleX: 0 },
            {
              scaleX: 1,
              ease: "none",
              scrollTrigger: {
                trigger: ".hiw-grid",
                start: "top 85%",
                end: "center 55%",
                scrub: 0.6,
                refreshPriority: 2,
              },
            }
          );

          // 2. Dual Board Strategy — Scrubbed opposing horizontal glide & tilt settle
          gsap.from(".boards-heading", {
            y: 24,
            autoAlpha: 0,
            duration: 0.65,
            ease: "power3.out",
            scrollTrigger: {
              trigger: ".boards-section",
              start: "top 84%",
              once: true,
              refreshPriority: 2,
            },
          });

          gsap.from(".board-card-left", {
            x: -44,
            y: 24,
            rotation: -1.2,
            autoAlpha: 0.25,
            ease: "none",
            scrollTrigger: {
              trigger: ".boards-grid",
              start: "top 90%",
              end: "center 60%",
              scrub: 0.75,
              refreshPriority: 2,
            },
          });

          gsap.from(".board-card-right", {
            x: 44,
            y: 24,
            rotation: 1.2,
            autoAlpha: 0.25,
            ease: "none",
            scrollTrigger: {
              trigger: ".boards-grid",
              start: "top 90%",
              end: "center 60%",
              scrub: 0.75,
              refreshPriority: 2,
            },
          });

          // 3. Rank Calculator — Scrubbed depth zoom-into-focus
          gsap.from(".calc-heading", {
            y: 24,
            autoAlpha: 0,
            duration: 0.65,
            ease: "power3.out",
            scrollTrigger: {
              trigger: ".calc-section",
              start: "top 85%",
              once: true,
              refreshPriority: 2,
            },
          });

          gsap.from(".calc-card", {
            y: 44,
            scale: 0.94,
            autoAlpha: 0.45,
            ease: "none",
            scrollTrigger: {
              trigger: ".calc-section",
              start: "top 92%",
              end: "center 60%",
              scrub: 0.7,
              refreshPriority: 2,
            },
          });
        }
      );

      return () => mm.revert();
    },
    { scope: pageRef }
  );

  function handleHeroNavigate(e: React.FormEvent) {
    e.preventDefault();
    if (heroScope === "national") {
      router.push(`/bid?scope=national&categorySlug=${heroCategory}`);
    } else {
      router.push(
        `/bid?scope=state&state=${encodeURIComponent(heroState)}&categorySlug=${heroCategory}`
      );
    }
  }

  function handleCalculate(e: React.FormEvent) {
    e.preventDefault();
    if (!calcUrl.trim()) return;

    const cat =
      REAL_CATEGORIES.find((c) => c.slug === calcCategory) || REAL_CATEGORIES[0];
    setCalcResult({
      minBid: calcScope === "national" ? 500 : 100,
      categoryName: cat.name,
      targetBoard:
        calcScope === "national" ? "National Board" : `State Board (${calcState})`,
    });
  }

  return (
    <div
      ref={pageRef}
      className="min-h-screen bg-background text-foreground flex flex-col font-sans selection:bg-primary/20 selection:text-primary overflow-x-clip"
    >
      {/* 1. NAVIGATION BAR */}
      <Navbar user={user} />

      {/* 2. SCROLL-DOWN HORIZONTAL NEWSPAPER & ARTICLE CLIPPINGS GALLERY */}
      <PressHorizontalGallery />

      {/* 3. MAIN SITE STAGE (Hero + Architecture + Strategy + Calculator) */}
      <div id="main-site" className="scroll-mt-14">
        <Hero
          heroCategory={heroCategory}
          setHeroCategory={setHeroCategory}
          heroScope={heroScope}
          setHeroScope={setHeroScope}
          heroState={heroState}
          setHeroState={setHeroState}
          handleHeroNavigate={handleHeroNavigate}
        />
      </div>

      {/* 3. HOW IT WORKS */}
      <section
        id="how-it-works"
        className="py-20 px-4 sm:px-6 bg-card/40 border-y border-border/60"
      >
        <div className="max-w-5xl mx-auto">
          <div className="hiw-heading text-center max-w-2xl mx-auto mb-14">
            <Badge
              variant="outline"
              className="text-xs font-semibold uppercase tracking-wider mb-2"
            >
              Three-Step Architecture
            </Badge>
            <h2 className="text-3xl font-bold tracking-tight text-foreground">
              How INDIAbids Operates
            </h2>
            <p className="text-sm text-muted-foreground mt-2">
              A transparent, deterministic protocol where verified spend defines rank without hidden algorithms.
            </p>
          </div>

          <div className="hiw-grid relative">
            {/* Scrubbed connector progress rail across desktop cards */}
            <div
              aria-hidden
              className="pointer-events-none absolute left-[16%] right-[16%] top-11 hidden h-[2px] bg-border/60 md:block"
            >
              <div className="hiw-connector h-full w-full origin-left bg-primary/70 will-change-transform" />
            </div>

            <div className="relative z-10 grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                {
                  step: "01",
                  title: "Select Scope & Board",
                  body: "Choose between the All-India National Board (₹500 min bid) or your state board (₹100 min bid). Each board maintains its own spend ladder.",
                },
                {
                  step: "02",
                  title: "Place Your Bid Instantly",
                  body: "Pay securely via UPI or cards. Auth is optional: anonymous bidders receive a cryptographic token to manage or raise bids later.",
                },
                {
                  step: "03",
                  title: "Compound & Defend Rank",
                  body: "Every rupee you spend accumulates permanently. If a competitor bids higher, you can reclaim Rank #1 by simply paying the difference.",
                },
              ].map((item) => (
                <div
                  key={item.step}
                  className="hiw-card group card-surface h-full rounded-xl p-6 space-y-3 transition-all duration-200 hover:-translate-y-1 hover:border-primary/40 will-change-transform"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/15 text-primary font-bold text-sm transition-transform duration-200 group-hover:scale-105">
                    {item.step}
                  </div>
                  <h3 className="text-base font-bold text-foreground">
                    {item.title}
                  </h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {item.body}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 4. TWO INDEPENDENT BOARDS BREAKDOWN */}
      <section className="boards-section py-20 px-4 sm:px-6 max-w-5xl mx-auto w-full overflow-x-clip">
        <div className="boards-heading text-center max-w-xl mx-auto mb-12">
          <Badge
            variant="outline"
            className="text-xs font-semibold uppercase tracking-wider mb-2"
          >
            Dual Board Architecture
          </Badge>
          <h2 className="text-3xl font-bold tracking-tight text-foreground">
            National vs State Strategy
          </h2>
          <p className="text-sm text-muted-foreground mt-2">
            Businesses can compete on both boards simultaneously with separate spend totals.
          </p>
        </div>

        <div className="boards-grid grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div className="board-card-left card-surface h-full rounded-xl p-6 border-l-4 border-l-primary flex flex-col justify-between transition-all duration-200 hover:-translate-y-1 hover:border-primary/40 will-change-transform">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-bold text-primary">
                  <Globe className="h-4 w-4" /> NATIONAL LEADERBOARD
                </span>
                <span className="text-xs font-semibold text-foreground">
                  ₹500 Min
                </span>
              </div>
              <h3 className="text-xl font-bold text-foreground">Pan-India Reach</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Built for digital products, D2C brands, nationwide agencies, and startups seeking national attention. Compete across all 1.4 billion people with a single cumulative ranking.
              </p>
            </div>
            <div className="mt-6 pt-4 border-t border-border/50">
              <Button
                asChild
                size="sm"
                className="w-full text-xs font-semibold active:scale-[0.98]"
              >
                <Link href="/bid?scope=national">Enter National Board →</Link>
              </Button>
            </div>
          </div>

          <div className="board-card-right card-surface h-full rounded-xl p-6 border-l-4 border-l-foreground/35 flex flex-col justify-between transition-all duration-200 hover:-translate-y-1 hover:border-primary/40 will-change-transform">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-bold text-muted-foreground">
                  <MapPin className="h-4 w-4 text-primary" /> STATE LEADERBOARDS
                </span>
                <span className="text-xs font-semibold text-foreground">
                  ₹100 Min
                </span>
              </div>
              <h3 className="text-xl font-bold text-foreground">
                Hyperlocal Dominance
              </h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Ideal for local businesses, restaurants, dhabas, regional services, and creators targeting audiences within Delhi, Maharashtra, Karnataka, or any of India&apos;s 36 states and UTs.
              </p>
            </div>
            <div className="mt-6 pt-4 border-t border-border/50">
              <Button
                asChild
                size="sm"
                variant="outline"
                className="w-full text-xs font-semibold active:scale-[0.98]"
              >
                <Link href="/bid?scope=state&state=Delhi">Enter State Boards →</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* 5. RANK ESTIMATOR TOOL */}
      <section className="calc-section py-20 px-4 sm:px-6 bg-card/40 border-t border-border/60">
        <div className="max-w-3xl mx-auto">
          <div className="calc-heading text-center mb-10">
            <Badge
              variant="outline"
              className="text-xs font-semibold uppercase tracking-wider mb-2"
            >
              Rank Calculator
            </Badge>
            <h2 className="text-3xl font-bold tracking-tight text-foreground">
              Calculate Your Entry Requirement
            </h2>
            <p className="text-sm text-muted-foreground mt-1">
              Select your target category and scope to see what it takes to secure Rank #1.
            </p>
          </div>

          <form
            onSubmit={handleCalculate}
            className="calc-card card-surface rounded-xl p-6 space-y-4 shadow-lg will-change-transform"
          >
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="text-xs font-semibold text-muted-foreground block mb-1">
                  Category
                </label>
                <Select value={calcCategory} onValueChange={setCalcCategory}>
                  <SelectTrigger className="h-9 text-xs w-full bg-background">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="max-h-60">
                    {REAL_CATEGORIES.map((c) => (
                      <SelectItem key={c.slug} value={c.slug} className="text-xs">
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="text-xs font-semibold text-muted-foreground block mb-1">
                  Board Scope
                </label>
                <Select
                  value={calcScope}
                  onValueChange={(v) => setCalcScope(v as "national" | "state")}
                >
                  <SelectTrigger className="h-9 text-xs w-full bg-background">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="national" className="text-xs">
                      National Board
                    </SelectItem>
                    <SelectItem value="state" className="text-xs">
                      State Board
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="text-xs font-semibold text-muted-foreground block mb-1">
                  State (If State Board)
                </label>
                <Select
                  value={calcState}
                  onValueChange={setCalcState}
                  disabled={calcScope !== "state"}
                >
                  <SelectTrigger className="h-9 text-xs w-full bg-background disabled:opacity-50">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="max-h-60">
                    {ALL_INDIAN_STATES.map((s) => (
                      <SelectItem key={s} value={s} className="text-xs">
                        {s}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-muted-foreground block mb-1">
                Your Website or Handle
              </label>
              <div className="flex gap-2">
                <Input
                  value={calcUrl}
                  onChange={(e) => setCalcUrl(e.target.value)}
                  placeholder="https://yourbrand.in"
                  className="h-9 text-xs bg-background"
                  required
                />
                <Button
                  type="submit"
                  size="sm"
                  className="h-9 px-5 text-xs font-semibold shrink-0 active:scale-[0.98]"
                >
                  Calculate
                </Button>
              </div>
            </div>

            <AnimatePresence>
              {calcResult && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 6 }}
                  transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                  className="mt-4 pt-4 border-t border-border/60 rounded-lg bg-background/60 p-4 flex flex-col sm:flex-row items-center justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <Badge className="bg-live/15 text-live border-live/30 text-[10px]">
                        Rank #1 Available
                      </Badge>
                      <span className="text-xs font-bold text-foreground">
                        {calcUrl}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                      Target: {calcResult.categoryName} · {calcResult.targetBoard}
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <span className="text-[10px] text-muted-foreground block">
                        Minimum Bid
                      </span>
                      <span className="text-base font-bold text-foreground tabular-nums">
                        {formatInr(calcResult.minBid)}
                      </span>
                    </div>
                    <Button
                      asChild
                      size="sm"
                      className="text-xs font-semibold shadow-sm active:scale-[0.98]"
                    >
                      <Link
                        href={`/bid?scope=${calcScope}&categorySlug=${calcCategory}&state=${encodeURIComponent(
                          calcState
                        )}&url=${encodeURIComponent(calcUrl)}`}
                      >
                        Claim Rank #1 →
                      </Link>
                    </Button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </form>
        </div>
      </section>

      {/* 6. TESTIMONIALS / SOCIAL PROOF MARQUEE */}
      <SocialProof />

      {/* 7. FOOTER */}
      <Footer />
    </div>
  );
}
