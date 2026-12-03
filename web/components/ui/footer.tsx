"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import SocialFlipButton from "@/components/ui/social-flip-button";
import { Reveal } from "@/components/ui/reveal";
import { BrandLogo } from "@/components/ui/brand-logo";

const FOOTER_COLUMNS = [
  {
    heading: "Platform",
    links: [
      { label: "Stats", href: "/stats" },
      { label: "Rules", href: "/rules" },
      { label: "FAQ", href: "/faq" },
      { label: "About", href: "/about" },
    ],
  },
  {
    heading: "Legal",
    links: [
      { label: "Terms", href: "/terms" },
      { label: "Privacy", href: "/privacy" },
      { label: "Imprint", href: "/imprint" },
    ],
  },
];

const PORTFOLIO_URL =
  process.env.NEXT_PUBLIC_PORTFOLIO_URL?.trim() ||
  "https://tejasportfoilo.vercel.app/";

export function Footer() {
  const pathname = usePathname();

  return (
    <footer className="mt-auto border-t border-border/70 bg-card/50 text-foreground">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        {/* Main Footer Grid */}
        <Reveal direction="up" distance={16} scale={1}>
          <div className="grid grid-cols-1 gap-12 py-12 sm:py-16 lg:grid-cols-12 border-b border-border/60">
          {/* Brand + Social Flip Button */}
          <div className="lg:col-span-6 flex flex-col justify-between gap-8">
            <div className="space-y-3">
              <Link
                href="/"
                onClick={(e) => {
                  if (pathname === "/") {
                    e.preventDefault();
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }
                }}
                className="font-pixel inline-flex items-center"
              >
                <BrandLogo
                  variant="full"
                  sizeClass="h-12 w-12"
                  wordmarkClassName="text-xl"
                  className="gap-3"
                />
              </Link>
              <p className="max-w-md text-sm leading-relaxed text-muted-foreground">
                Rank is what you pay. Relevance is where you compete. A deterministic paid leaderboard across 23 industry sectors and 36 Indian states &amp; UTs.
              </p>
            </div>

            <div className="space-y-2.5 pt-2">
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                Connect with INDIAbids
              </p>
              <SocialFlipButton />
              <p className="pt-1 text-xs text-muted-foreground">
                Email:{" "}
                <a
                  href="mailto:su30rai213@gmail.com"
                  className="font-semibold text-foreground underline decoration-primary/40 underline-offset-4 transition-colors hover:text-primary hover:decoration-primary"
                >
                  su30rai213@gmail.com
                </a>
              </p>
            </div>
          </div>

          {/* Non-duplicative Platform & Legal Columns */}
          <nav
            aria-label="Footer navigation"
            className="lg:col-span-6 grid grid-cols-2 gap-8 sm:gap-12 lg:pl-8"
          >
            {FOOTER_COLUMNS.map((col) => (
              <div key={col.heading} className="space-y-4">
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-primary">
                  {col.heading}
                </p>
                <ul className="space-y-2.5">
                  {col.links.map((item) => (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        className="group flex items-center justify-between border-b border-border/50 pb-2 text-sm sm:text-base font-semibold tracking-tight text-foreground/85 transition-colors duration-200 hover:border-primary hover:text-primary"
                      >
                        <span>{item.label}</span>
                        <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
          </div>
        </Reveal>

        {/* Bottom Meta Bar */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 py-6 text-xs text-muted-foreground">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
            <span className="font-semibold text-foreground/85">
              &copy; {new Date().getFullYear()} INDIAbids
            </span>
            <span aria-hidden>·</span>
            <span>Permanent Cumulative Spend · Zero Subscriptions</span>
          </div>

          <div className="flex flex-wrap items-center justify-center sm:justify-end gap-2">
            <a
              href={PORTFOLIO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="group inline-flex items-center gap-1.5 text-xs text-muted-foreground transition-colors duration-200 hover:text-foreground"
            >
              <span>Made by</span>
              <span className="font-semibold text-foreground transition-colors duration-200 group-hover:text-primary">
                Tejas | Developer
              </span>
              <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary" />
            </a>
            <span aria-hidden>·</span>
            <span>All rights reserved.</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
