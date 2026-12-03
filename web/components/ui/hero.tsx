"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useTheme } from "next-themes";
import { AnimatePresence, motion } from "framer-motion";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { ArrowRight, ChevronDown, Layers } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import HeroHeader from "@/components/ui/main-heading";
import BranchedMenu, { type BranchedMenuItem } from "@/components/ui/branched-menu";
import { ALL_INDIAN_STATES } from "@/types/states";
import { REAL_CATEGORIES } from "@/types/categories";
import {
  CATEGORY_GROUPS,
  CATEGORY_ICON_MAP,
  FALLBACK_CATEGORY_ICON,
} from "@/lib/category-meta";

gsap.registerPlugin(useGSAP, ScrollTrigger);

interface HeroProps {
  heroCategory: string;
  setHeroCategory: (v: string) => void;
  heroScope: "national" | "state";
  setHeroScope: (v: "national" | "state") => void;
  heroState: string;
  setHeroState: (v: string) => void;
  handleHeroNavigate: (e: React.FormEvent) => void;
}

const emptySubscribe = () => () => {};
const EASE_OUT_EXPO: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function Hero({
  heroCategory,
  setHeroCategory,
  heroScope,
  setHeroScope,
  heroState,
  setHeroState,
  handleHeroNavigate,
}: HeroProps) {
  const { resolvedTheme } = useTheme();
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const heroRef = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(
        {
          reduceMotion: "(prefers-reduced-motion: reduce)",
        },
        (context) => {
          if (context.conditions?.reduceMotion) return;

          // Subtle scrubbed scroll parallax on glows and crisp reveal on hero stage
          gsap.to(".hero-glow-primary", {
            y: 80,
            scale: 1.08,
            ease: "none",
            scrollTrigger: {
              trigger: heroRef.current,
              start: "top bottom",
              end: "bottom top",
              scrub: 0.7,
              refreshPriority: 5,
            },
          });

          gsap.to(".hero-glow-secondary", {
            x: -45,
            y: 60,
            ease: "none",
            scrollTrigger: {
              trigger: heroRef.current,
              start: "top bottom",
              end: "bottom top",
              scrub: 0.9,
              refreshPriority: 5,
            },
          });

          gsap.from(".hero-stage-inner", {
            y: 28,
            autoAlpha: 0.75,
            duration: 0.7,
            ease: "power3.out",
            clearProps: "transform",
            scrollTrigger: {
              trigger: heroRef.current,
              start: "top 85%",
              once: true,
              refreshPriority: 5,
            },
          });
        }
      );
      return () => mm.revert();
    },
    { scope: heroRef }
  );

  useEffect(() => {
    if (!categoriesOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setCategoriesOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setCategoriesOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [categoriesOpen]);

  const isDark = !mounted || resolvedTheme === "dark";

  const branchedCategoryItems: BranchedMenuItem[] = useMemo(() => {
    const bySlug = new Map(REAL_CATEGORIES.map((c) => [c.slug, c]));
    return CATEGORY_GROUPS.map((group) => ({
      label: group.label,
      children: group.slugs
        .map((slug) => bySlug.get(slug))
        .filter((c): c is NonNullable<typeof c> => Boolean(c))
        .map((cat) => ({
          value: cat.slug,
          label: cat.name,
          icon: CATEGORY_ICON_MAP[cat.slug] ?? FALLBACK_CATEGORY_ICON,
          href: `/bid?scope=national&categorySlug=${cat.slug}`,
        })),
    }));
  }, []);

  const activeCategoryName =
    REAL_CATEGORIES.find((c) => c.slug === heroCategory)?.name ??
    REAL_CATEGORIES[0].name;

  return (
    <section
      ref={heroRef}
      className="relative border-b border-border/70 bg-background px-4 py-20 transition-colors duration-300 sm:px-6 sm:py-24"
    >
      {/* Subtle monochrome/blue stage glow with GSAP scroll parallax */}
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          className="hero-glow-primary absolute inset-x-0 -top-40 h-[420px] opacity-60 blur-3xl dark:opacity-80 will-change-transform"
          style={{
            background:
              "radial-gradient(50% 50% at 50% 50%, var(--hero-glow-1), transparent 70%)",
          }}
        />
        <div
          className="hero-glow-secondary absolute -bottom-32 right-0 h-[360px] w-[520px] opacity-55 blur-3xl dark:opacity-65 will-change-transform"
          style={{
            background:
              "radial-gradient(50% 50% at 50% 50%, var(--hero-glow-2), transparent 70%)",
          }}
        />
      </div>

      <div className="hero-stage-inner relative mx-auto max-w-5xl will-change-transform">
        <div className="flex flex-col items-center space-y-7 text-center">
          {/* ── PILL BADGE ── */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: EASE_OUT_EXPO }}
            className="inline-flex items-center gap-2 rounded-full border border-border bg-card/80 px-3.5 py-1.5 text-[11.5px] font-medium text-foreground/75 backdrop-blur-md"
          >
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-live opacity-65" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-live" />
            </span>
            <span>
              Verified Paid Leaderboard · 23 Categories · 36 States &amp; UTs
            </span>
          </motion.div>

          {/* ── HEADLINE ── */}
          <HeroHeader />

          {/* ── SUBHEAD ── */}
          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.12, ease: EASE_OUT_EXPO }}
            className="mx-auto max-w-2xl text-[15px] leading-relaxed text-muted-foreground sm:text-[16px]"
          >
            Businesses and creators bid for rank within their industry across
            independent National and State boards. No subscriptions. Permanent
            cumulative spend. Instant fulfillment.
          </motion.p>

          {/* ── GLASS COMMAND BAR ── */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2, ease: EASE_OUT_EXPO }}
            className="mx-auto mt-6 w-full max-w-3xl"
          >
            <div className="rounded-[26px] border border-border bg-card/85 p-2 shadow-xl backdrop-blur-2xl backdrop-saturate-150">
              <form
                onSubmit={handleHeroNavigate}
                className="grid grid-cols-1 gap-2 sm:grid-cols-4"
              >
                {/* Category */}
                <div className="text-left sm:col-span-2">
                  <label className="mb-1.5 block px-2 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                    Category
                  </label>
                  <Select value={heroCategory} onValueChange={setHeroCategory}>
                    <SelectTrigger className="h-10 w-full rounded-2xl border-border bg-background/80 text-xs text-foreground">
                      <SelectValue placeholder="Select Category" />
                    </SelectTrigger>
                    <SelectContent className="max-h-60 border-border bg-popover text-popover-foreground">
                      {REAL_CATEGORIES.map((c) => (
                        <SelectItem key={c.slug} value={c.slug} className="text-xs">
                          {c.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Scope */}
                <div className="text-left">
                  <label className="mb-1.5 block px-2 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                    Scope
                  </label>
                  <Select
                    value={heroScope}
                    onValueChange={(v) => setHeroScope(v as "national" | "state")}
                  >
                    <SelectTrigger className="h-10 w-full rounded-2xl border-border bg-background/80 text-xs text-foreground">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="border-border bg-popover text-popover-foreground">
                      <SelectItem value="national" className="text-xs">
                        National (All-India)
                      </SelectItem>
                      <SelectItem value="state" className="text-xs">
                        State Board
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* State or Action */}
                <div className="flex flex-col justify-end text-left">
                  {heroScope === "state" ? (
                    <div>
                      <label className="mb-1.5 block px-2 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                        State / UT
                      </label>
                      <Select value={heroState} onValueChange={setHeroState}>
                        <SelectTrigger className="h-10 w-full rounded-2xl border-border bg-background/80 text-xs text-foreground">
                          <SelectValue placeholder="Select State" />
                        </SelectTrigger>
                        <SelectContent className="max-h-60 border-border bg-popover text-popover-foreground">
                          {ALL_INDIAN_STATES.map((s) => (
                            <SelectItem key={s} value={s} className="text-xs">
                              {s}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  ) : (
                    <Button
                      type="submit"
                      className="group h-10 w-full rounded-2xl bg-primary text-xs font-semibold text-primary-foreground shadow-sm transition-all duration-200 hover:bg-primary-hover active:scale-[0.98]"
                    >
                      View Board
                      <ArrowRight className="ml-1.5 h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
                    </Button>
                  )}
                </div>
              </form>

              <AnimatePresence initial={false}>
                {heroScope === "state" && (
                  <motion.div
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
                    className="mt-2 flex justify-end border-t border-border/60 px-2 pt-2"
                  >
                    <Button
                      onClick={handleHeroNavigate}
                      className="group h-9 rounded-2xl bg-primary px-6 text-xs font-semibold text-primary-foreground shadow-sm transition-all duration-200 hover:bg-primary-hover active:scale-[0.98]"
                    >
                      View {heroState} Board
                      <ArrowRight className="ml-1.5 h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
                    </Button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>

          {/* ── BROWSE CATEGORIES BRANCHED MENU DROPDOWN ── */}
          <motion.div
            id="categories"
            ref={dropdownRef}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.26, ease: EASE_OUT_EXPO }}
            className="relative z-30 flex flex-col items-center"
          >
            <button
              type="button"
              onClick={() => setCategoriesOpen((prev) => !prev)}
              aria-expanded={categoriesOpen}
              className={[
                "font-pixel tracking-[0.02em] inline-flex cursor-pointer items-center gap-2.5 rounded-full border px-5 py-2.5 text-xs font-semibold transition-all duration-200 backdrop-blur-md active:scale-[0.98]",
                categoriesOpen
                  ? "border-foreground/40 bg-secondary text-foreground"
                  : "border-border bg-card/85 text-foreground/85 hover:border-foreground/30 hover:text-foreground",
              ].join(" ")}
            >
              <Layers className="h-3.5 w-3.5 text-primary" />
              <span>Browse All 23 Categories</span>
              <span className="hidden rounded-full bg-secondary px-2.5 py-0.5 text-[10.5px] font-medium text-muted-foreground sm:inline">
                {activeCategoryName}
              </span>
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform duration-200 ${
                  categoriesOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            <AnimatePresence>
              {categoriesOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 10, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 8, scale: 0.98 }}
                  transition={{ duration: 0.22, ease: EASE_OUT_EXPO }}
                  className="mt-3 w-[min(660px,calc(100vw-1.5rem))] rounded-3xl border border-border bg-card/95 p-5 text-left shadow-2xl backdrop-blur-2xl sm:p-7"
                >
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-border/70 pb-3.5">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                        Industry Leaderboards · 23 Sectors
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        Pick a sector to open its live National board, or explore the full directory
                      </p>
                    </div>
                    <Link
                      href="/categories"
                      className="inline-flex items-center gap-1 rounded-full bg-secondary px-3 py-1.5 text-xs font-semibold text-foreground transition-colors hover:bg-primary hover:text-primary-foreground"
                      onClick={() => setCategoriesOpen(false)}
                    >
                      View All →
                    </Link>
                  </div>

                  <div className="max-h-[540px] overflow-x-auto overflow-y-auto pr-2">
                    <BranchedMenu
                      items={branchedCategoryItems}
                      defaultOpen={[0, 1]}
                      defaultActive={heroCategory}
                      onSelect={(value) => {
                        setHeroCategory(value);
                        setCategoriesOpen(false);
                      }}
                      color={isDark ? "#B8B0A0" : "#4A4640"}
                      accentColor={isDark ? "#60A5FA" : "#2563EB"}
                      lineColor={isDark ? "#26262E" : "#DDD3BF"}
                      width={580}
                      rowHeight={40}
                      indent={44}
                      trunk={16}
                      radius={11}
                      lineWidth={1.6}
                      fontSize={14.5}
                      drawDuration={350}
                      foldDuration={280}
                    />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>

          {/* ── METRICS — hairline-divided, no boxes ── */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.32, ease: EASE_OUT_EXPO }}
            className="mx-auto mt-10 grid w-full max-w-3xl grid-cols-2 gap-y-8 border-t border-border/70 pt-8 sm:grid-cols-4 sm:divide-x sm:divide-border/70"
          >
            {[
              { value: "23", label: "Industry Sectors", accent: false },
              { value: "36", label: "States & UTs Covered", accent: false },
              {
                value: "₹200 / ₹100",
                label: "National / State Min Bid",
                accent: false,
              },
              {
                value: "0%",
                label: "Recurring Subscriptions",
                accent: true,
              },
            ].map((m) => (
              <motion.div
                key={m.label}
                whileHover={{ y: -2 }}
                transition={{ type: "spring", stiffness: 320, damping: 24 }}
                className="px-2"
              >
                <p
                  className={[
                    "text-2xl font-bold tracking-[-0.02em] tabular-nums sm:text-[26px]",
                    m.accent ? "text-live" : "text-foreground",
                  ].join(" ")}
                >
                  {m.value}
                </p>
                <p className="mt-1 text-[11px] tracking-[0.01em] text-muted-foreground">
                  {m.label}
                </p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </div>
    </section>
  );
}
