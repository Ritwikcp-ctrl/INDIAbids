"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ScrollSmoother } from "gsap/ScrollSmoother";
import { useGSAP } from "@gsap/react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowDown,
  ArrowRight,
  Globe,
  Layers,
  LayoutGrid,
  List,
  MapPin,
  RotateCcw,
  Search,
} from "lucide-react";
import { Navbar } from "@/components/ui/navbar";
import { Footer } from "@/components/ui/footer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { REAL_CATEGORIES } from "@/types/categories";
import { ALL_INDIAN_STATES } from "@/types/states";
import {
  CATEGORY_GROUPS,
  CATEGORY_ICON_MAP,
  FALLBACK_CATEGORY_ICON,
} from "@/lib/category-meta";

gsap.registerPlugin(useGSAP, ScrollTrigger, ScrollSmoother);

type ViewMode = "grid" | "list";

export default function CategoriesPage() {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLElement>(null);
  const smootherRef = useRef<ScrollSmoother | null>(null);

  const [draftQuery, setDraftQuery] = useState("");
  const [query, setQuery] = useState("");
  const [activeGroup, setActiveGroup] = useState<string>("all");
  const [scope, setScope] = useState<"national" | "state">("national");
  const [selectedState, setSelectedState] = useState<string>("Delhi");
  const [viewMode, setViewMode] = useState<ViewMode>("grid");

  const slugToGroup = useMemo(() => {
    const map = new Map<string, string>();
    for (const g of CATEGORY_GROUPS) {
      for (const s of g.slugs) map.set(s, g.id);
    }
    return map;
  }, []);

  const filteredCategories = useMemo(() => {
    const q = query.trim().toLowerCase();
    return REAL_CATEGORIES.map((cat, idx) => ({
      ...cat,
      index: idx + 1,
      groupId: slugToGroup.get(cat.slug) ?? "other",
    })).filter((cat) => {
      if (activeGroup !== "all" && cat.groupId !== activeGroup) return false;
      if (!q) return true;
      return (
        cat.name.toLowerCase().includes(q) ||
        cat.description.toLowerCase().includes(q) ||
        cat.slug.toLowerCase().includes(q)
      );
    });
  }, [query, activeGroup, slugToGroup]);

  // Distribute cards evenly across 3 stable columns on desktop so ScrollSmoother
  // column lag glides cards cleanly without any card-to-card overlap.
  const desktopColumns = useMemo(() => {
    const cols: Array<typeof filteredCategories> = [[], [], []];
    filteredCategories.forEach((cat, idx) => {
      cols[idx % 3].push(cat);
    });
    return cols;
  }, [filteredCategories]);

  // 1. Initialize GSAP ScrollSmoother + header entrance
  useGSAP(() => {
    const wrapper = wrapperRef.current;
    const content = contentRef.current;
    if (!wrapper || !content) return;

    const mm = gsap.matchMedia();

    mm.add(
      {
        isDesktop: "(min-width: 1024px)",
        reduceMotion: "(prefers-reduced-motion: reduce)",
      },
      (context) => {
        const { isDesktop, reduceMotion } = context.conditions ?? {};
        if (reduceMotion) return;

        const smoother = ScrollSmoother.create({
          wrapper,
          content,
          smooth: isDesktop ? 1.4 : 0.9,
          effects: Boolean(isDesktop),
          normalizeScroll: Boolean(isDesktop),
        });
        smootherRef.current = smoother;

        if (isDesktop) {
          gsap.from(".cat-hero-stagger", {
            y: 22,
            autoAlpha: 0,
            duration: 0.65,
            stagger: 0.08,
            ease: "power3.out",
            clearProps: "transform",
          });
        }

        return () => {
          smootherRef.current = null;
          smoother.kill();
        };
      }
    );

    return () => {
      smootherRef.current = null;
      mm.revert();
    };
  }, []);

  // 2. Batch-animate visible cards & refresh ScrollSmoother height on filter/view changes
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add({ reduceMotion: "(prefers-reduced-motion: reduce)" }, (context) => {
        if (context.conditions?.reduceMotion) return;

        const cards = gsap.utils
          .toArray<HTMLElement>(".cat-grid-card", gridRef.current)
          .filter((el) => el.offsetParent !== null);

        if (cards.length) {
          gsap.set(cards, { autoAlpha: 0, y: 24, scale: 0.97 });
          ScrollTrigger.batch(cards, {
            start: "top 92%",
            once: true,
            onEnter: (batch) =>
              gsap.to(batch, {
                autoAlpha: 1,
                y: 0,
                scale: 1,
                duration: 0.5,
                stagger: 0.045,
                ease: "power3.out",
                overwrite: true,
                clearProps: "transform",
              }),
          });
        }
      });

      requestAnimationFrame(() => {
        smootherRef.current?.refresh();
        ScrollTrigger.refresh();
      });

      return () => mm.revert();
    },
    {
      scope: gridRef,
      dependencies: [activeGroup, query, scope, viewMode],
      revertOnUpdate: true,
    }
  );

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      smootherRef.current?.refresh();
    });
    return () => cancelAnimationFrame(id);
  }, [selectedState]);

  const buildBoardHref = (slug: string) =>
    scope === "national"
      ? `/bid?scope=national&categorySlug=${slug}`
      : `/bid?scope=state&state=${encodeURIComponent(selectedState)}&categorySlug=${slug}`;

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setQuery(draftQuery);
  };

  const handleResetFilters = () => {
    setDraftQuery("");
    setQuery("");
    setActiveGroup("all");
    setViewMode("grid");
  };

  const handleJumpToSectors = () => {
    if (smootherRef.current) {
      smootherRef.current.scrollTo("#categories-grid", true, "top 96px");
    } else {
      document
        .getElementById("categories-grid")
        ?.scrollIntoView({ behavior: "smooth" });
    }
  };

  const renderCard = (
    cat: (typeof filteredCategories)[number],
    compactList = false
  ) => {
    const icon = CATEGORY_ICON_MAP[cat.slug] ?? FALLBACK_CATEGORY_ICON;

    if (compactList) {
      return (
        <div
          key={cat.slug}
          className="cat-grid-card card-surface group flex flex-col gap-3 rounded-2xl px-4 py-3.5 shadow-sm transition-all duration-200 hover:border-primary/45 sm:flex-row sm:items-center sm:justify-between will-change-transform"
        >
          <div className="flex items-start gap-3 sm:items-center">
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary">
              <HugeiconsIcon icon={icon} size={18} strokeWidth={1.8} />
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-[10.5px] font-semibold text-primary">
                  Sector #{cat.index < 10 ? `0${cat.index}` : cat.index}
                </span>
                <h2 className="text-sm font-bold text-foreground transition-colors group-hover:text-primary">
                  {cat.name}
                </h2>
                <Badge variant="secondary" className="text-[10px] font-normal">
                  {scope === "national" ? "National" : selectedState}
                </Badge>
              </div>
              <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">
                {cat.description}
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between gap-4 border-t border-border/50 pt-2.5 sm:shrink-0 sm:border-t-0 sm:pt-0">
            <span className="text-xs text-muted-foreground tabular-nums">
              Min{" "}
              <strong className="text-foreground">
                {scope === "national" ? "₹200" : "₹100"}
              </strong>
            </span>
            <Button
              asChild
              size="sm"
              className="h-8 rounded-full bg-primary px-4 text-xs font-semibold text-primary-foreground hover:bg-primary-hover"
            >
              <Link href={buildBoardHref(cat.slug)}>
                View Board <ArrowRight className="ml-1 h-3.5 w-3.5" />
              </Link>
            </Button>
          </div>
        </div>
      );
    }

    return (
      <div
        key={cat.slug}
        className="cat-grid-card card-surface group flex min-h-[214px] flex-col justify-between rounded-2xl p-5 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-primary/50 hover:shadow-xl will-change-transform"
      >
        <div>
          <div className="mb-3 flex items-center justify-between">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-primary/15 text-primary transition-transform duration-200 group-hover:scale-105">
              <HugeiconsIcon icon={icon} size={18} strokeWidth={1.8} />
            </span>
            <div className="flex items-center gap-2">
              <span className="font-mono text-[11px] font-semibold text-primary">
                Sector #{cat.index < 10 ? `0${cat.index}` : cat.index}
              </span>
              <Badge variant="secondary" className="text-[10px] font-normal">
                {scope === "national" ? "National" : selectedState}
              </Badge>
            </div>
          </div>

          <h2 className="text-base font-bold text-foreground transition-colors group-hover:text-primary">
            {cat.name}
          </h2>
          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
            {cat.description}
          </p>
        </div>

        <div className="mt-5 flex items-center justify-between border-t border-border/60 pt-3.5">
          <span className="text-xs text-muted-foreground tabular-nums">
            Min bid{" "}
            <strong className="text-foreground">
              {scope === "national" ? "₹200" : "₹100"}
            </strong>
          </span>
          <Button
            asChild
            size="sm"
            variant="ghost"
            className="h-8 rounded-full text-xs font-semibold transition-colors group-hover:bg-primary group-hover:text-primary-foreground"
          >
            <Link href={buildBoardHref(cat.slug)}>
              View Board
              <ArrowRight className="ml-1 h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-background text-foreground font-sans">
      {/* Fixed Navbar outside #smooth-wrapper for ScrollSmoother */}
      <Navbar fixed />

      <div id="smooth-wrapper" ref={wrapperRef}>
        <div
          id="smooth-content"
          ref={contentRef}
          className="categories-blueprint flex min-h-screen flex-col pt-20 sm:pt-24"
        >
          <main className="flex-1">
            {/* Hero / Structured Header & Command Deck */}
            <section className="relative overflow-hidden border-b border-border/70 bg-background/85 px-4 py-12 backdrop-blur-sm sm:px-6 sm:py-16">
              <div className="relative mx-auto max-w-6xl space-y-6">
                {/* Heading & Subheading */}
                <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
                  <div className="max-w-2xl space-y-3">
                    <Badge
                      variant="outline"
                      className="cat-hero-stagger border-primary/30 text-[11px] font-semibold uppercase tracking-wider text-primary"
                    >
                      All 23 Industry Sectors
                    </Badge>
                    <h1 className="cat-hero-stagger text-3xl font-extrabold tracking-tight text-foreground sm:text-5xl">
                      Browse Every Category Leaderboard
                    </h1>
                    <p className="cat-hero-stagger text-sm leading-relaxed text-muted-foreground sm:text-base">
                      Each sector runs an independent National Board (₹200 min bid) and 36 State &amp; UT Boards (₹100 min bid). Pick a category to inspect live rankings or claim Rank #1.
                    </p>
                    <div className="cat-hero-stagger pt-1">
                      <Button
                        type="button"
                        size="sm"
                        onClick={handleJumpToSectors}
                        className="rounded-full bg-primary px-5 text-xs font-semibold text-primary-foreground shadow-sm hover:bg-primary-hover active:scale-[0.98]"
                      >
                        Jump to Sectors
                        <ArrowDown className="ml-1.5 h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                </div>

                {/* Organized Controls Card: National/State, List Type, Search + Search Button, Sector Group Filters */}
                <div className="cat-hero-stagger rounded-3xl border border-border bg-card/90 p-4 shadow-lg backdrop-blur-xl sm:p-5 space-y-4">
                  {/* Row 1: National/State Board + List Type */}
                  <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="inline-flex flex-wrap items-center gap-1 rounded-full border border-border bg-background/85 p-1">
                        <button
                          type="button"
                          onClick={() => setScope("national")}
                          className={`font-pixel tracking-[0.02em] relative inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                            scope === "national"
                              ? "text-primary-foreground"
                              : "text-muted-foreground hover:text-foreground"
                          }`}
                        >
                          {scope === "national" && (
                            <motion.span
                              layoutId="categories-scope-pill"
                              transition={{
                                type: "spring",
                                stiffness: 320,
                                damping: 28,
                              }}
                              className="absolute inset-0 z-0 rounded-full bg-primary shadow-sm"
                            />
                          )}
                          <Globe className="relative z-10 h-3.5 w-3.5" />
                          <span className="relative z-10">National (₹200 Min)</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setScope("state")}
                          className={`font-pixel tracking-[0.02em] relative inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                            scope === "state"
                              ? "text-primary-foreground"
                              : "text-muted-foreground hover:text-foreground"
                          }`}
                        >
                          {scope === "state" && (
                            <motion.span
                              layoutId="categories-scope-pill"
                              transition={{
                                type: "spring",
                                stiffness: 320,
                                damping: 28,
                              }}
                              className="absolute inset-0 z-0 rounded-full bg-primary shadow-sm"
                            />
                          )}
                          <MapPin className="relative z-10 h-3.5 w-3.5" />
                          <span className="relative z-10">State Board (₹100 Min)</span>
                        </button>
                      </div>

                      {scope === "state" && (
                        <Select
                          value={selectedState}
                          onValueChange={setSelectedState}
                        >
                          <SelectTrigger className="h-9 w-full rounded-full bg-background text-xs sm:w-[175px]">
                            <SelectValue placeholder="Select State / UT" />
                          </SelectTrigger>
                          <SelectContent className="max-h-60">
                            {ALL_INDIAN_STATES.map((s) => (
                              <SelectItem key={s} value={s} className="text-xs">
                                {s}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    </div>

                    {/* List Type Toggle */}
                    <div className="flex items-center justify-between gap-2 sm:justify-end">
                      <span className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                        List Type
                      </span>
                      <div className="inline-flex items-center gap-1 rounded-full border border-border bg-background/85 p-1">
                        {(
                          [
                            { id: "grid", label: "Grid", icon: LayoutGrid },
                            { id: "list", label: "List", icon: List },
                          ] as const
                        ).map((mode) => {
                          const Icon = mode.icon;
                          const active = viewMode === mode.id;
                          return (
                            <button
                              key={mode.id}
                              type="button"
                              onClick={() => setViewMode(mode.id)}
                              className={`font-pixel tracking-[0.02em] relative inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[11px] font-semibold transition-colors ${
                                active
                                  ? "text-background"
                                  : "text-muted-foreground hover:text-foreground"
                              }`}
                            >
                              {active && (
                                <motion.span
                                  layoutId="categories-view-pill"
                                  transition={{
                                    type: "spring",
                                    stiffness: 320,
                                    damping: 28,
                                  }}
                                  className="absolute inset-0 z-0 rounded-full bg-foreground"
                                />
                              )}
                              <Icon className="relative z-10 h-3 w-3" />
                              <span className="relative z-10">{mode.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Row 2: Search Input + Search Button */}
                  <form
                    onSubmit={handleSearchSubmit}
                    className="flex flex-col gap-2 border-t border-border/60 pt-3.5 sm:flex-row"
                  >
                    <div className="relative flex-1">
                      <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        value={draftQuery}
                        onChange={(e) => {
                          setDraftQuery(e.target.value);
                          setQuery(e.target.value);
                        }}
                        placeholder="Search categories (e.g. Podcasts, Dhaba, SaaS)…"
                        className="h-10 rounded-full bg-background pl-10 text-xs"
                      />
                    </div>
                    <div className="flex gap-2">
                      <Button
                        type="submit"
                        className="h-10 flex-1 rounded-full bg-primary px-6 text-xs font-semibold text-primary-foreground hover:bg-primary-hover sm:flex-none"
                      >
                        <Search className="mr-1.5 h-3.5 w-3.5" />
                        Search
                      </Button>
                      {(query || activeGroup !== "all" || viewMode !== "grid") && (
                        <Button
                          type="button"
                          variant="outline"
                          onClick={handleResetFilters}
                          className="h-10 rounded-full px-4 text-xs"
                        >
                          <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
                          Reset
                        </Button>
                      )}
                    </div>
                  </form>

                  {/* Row 3: Sector Group Filter Pills */}
                  <div className="flex flex-wrap items-center gap-1.5 border-t border-border/60 pt-3.5">
                    <button
                      type="button"
                      onClick={() => setActiveGroup("all")}
                      className={`font-pixel tracking-[0.02em] relative cursor-pointer rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                        activeGroup === "all"
                          ? "font-semibold text-background"
                          : "border border-border bg-background text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {activeGroup === "all" && (
                        <motion.span
                          layoutId="categories-group-pill"
                          transition={{
                            type: "spring",
                            stiffness: 320,
                            damping: 28,
                          }}
                          className="absolute inset-0 z-0 rounded-full bg-foreground"
                        />
                      )}
                      <span className="relative z-10">
                        All ({REAL_CATEGORIES.length})
                      </span>
                    </button>
                    {CATEGORY_GROUPS.map((g) => (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => setActiveGroup(g.id)}
                        className={`font-pixel tracking-[0.02em] relative cursor-pointer rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                          activeGroup === g.id
                            ? "font-semibold text-background"
                            : "border border-border bg-background text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        {activeGroup === g.id && (
                          <motion.span
                            layoutId="categories-group-pill"
                            transition={{
                              type: "spring",
                              stiffness: 320,
                              damping: 28,
                            }}
                            className="absolute inset-0 z-0 rounded-full bg-foreground"
                          />
                        )}
                        <span className="relative z-10">{g.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </section>

            {/* Categories Grid / List with ScrollSmoother Column Lag */}
            <section
              id="categories-grid"
              ref={gridRef}
              className="mx-auto max-w-6xl px-4 py-12 sm:px-6"
            >
              <div className="mb-6 flex items-center justify-between text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <Layers className="h-3.5 w-3.5 text-primary" />
                  Showing{" "}
                  <strong className="text-foreground">
                    {filteredCategories.length}
                  </strong>{" "}
                  of {REAL_CATEGORIES.length} leaderboards
                </span>
                <span className="hidden font-mono text-[11px] lg:inline">
                  {viewMode === "grid" ? "Grid View" : "List View"}
                </span>
              </div>

              {filteredCategories.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-border bg-card/60 p-12 text-center space-y-3">
                  <p className="text-sm font-semibold text-foreground">
                    No categories match &ldquo;{query}&rdquo;
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="rounded-full text-xs"
                    onClick={handleResetFilters}
                  >
                    Reset filters
                  </Button>
                </div>
              ) : viewMode === "list" ? (
                <div className="space-y-3">
                  {filteredCategories.map((cat) => renderCard(cat, true))}
                </div>
              ) : (
                <>
                  {/* Mobile & Tablet (< lg): clean 1/2 column grid */}
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:hidden">
                    {filteredCategories.map((cat) => renderCard(cat, false))}
                  </div>

                  {/* Desktop (lg+): 3-column ScrollSmoother lag-staggered layout */}
                  <div className="hidden lg:grid lg:grid-cols-3 lg:items-start lg:gap-5">
                    {desktopColumns.map((col, colIdx) => {
                      const lagValue =
                        colIdx === 0 ? "0" : colIdx === 1 ? "0.09" : "0.18";
                      return (
                        <div
                          key={`col-${colIdx}`}
                          data-lag={lagValue}
                          className="flex flex-col gap-5 will-change-transform"
                        >
                          {col.map((cat) => renderCard(cat, false))}
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </section>
          </main>

          <Footer />
        </div>
      </div>
    </div>
  );
}
