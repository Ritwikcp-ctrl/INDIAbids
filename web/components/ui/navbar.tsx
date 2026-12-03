"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Mail, Menu, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CreepyButton } from "@/components/ui/creepy-button";
import { ThemeToggle } from "@/components/theme-toggle";
import { GoogleAuthButton } from "@/components/ui/google-auth-button";
import { BrandLogo, BrandEmblem } from "@/components/ui/brand-logo";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useAuth } from "@/auth/auth-provider";

interface NavbarProps {
  user?: { name?: string | null; email?: string } | null;
  fixed?: boolean;
}

export function Navbar({ user: userProp, fixed = false }: NavbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const auth = useAuth();
  const user = userProp !== undefined ? userProp : auth.user;

  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [authDialogOpen, setAuthDialogOpen] = useState(false);
  const [spotlightVisible, setSpotlightVisible] = useState(false);

  const navCapsuleRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 24);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const navLinks = [
    { href: "/categories", label: "Categories", isActive: pathname === "/categories" },
    { href: "/bid?scope=national", label: "National", isActive: pathname === "/bid" },
    { href: "/bid?scope=state&state=Delhi", label: "States", isActive: false },
    { href: "/#how-it-works", label: "How It Works", isActive: false },
    { href: "/about", label: "About", isActive: pathname === "/about" },
  ];

  const nextAfterLogin =
    pathname && !pathname.startsWith("/login") && !pathname.startsWith("/register")
      ? pathname
      : "/dashboard";

  const handleCapsulePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = navCapsuleRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty("--spotlight-x", `${e.clientX - rect.left}px`);
    if (!spotlightVisible) setSpotlightVisible(true);
  };

  return (
    <>
      <header
        className={[
          fixed ? "fixed inset-x-0 z-50" : "sticky z-50",
          "mx-auto w-full max-w-5xl px-3 sm:px-6 transition-all duration-200 ease-out",
          scrolled ? "top-2" : "top-3",
        ].join(" ")}
      >
        <div
          ref={navCapsuleRef}
          onPointerMove={handleCapsulePointerMove}
          onPointerLeave={() => setSpotlightVisible(false)}
          className={[
            "relative flex w-full items-center justify-between gap-2 sm:gap-3",
            "rounded-full border border-border",
            "bg-[#FAF5EA]/90 dark:bg-[#16161A]/90 backdrop-blur-2xl backdrop-saturate-150 transition-all duration-200 ease-out",
            scrolled ? "px-3 py-1.5" : "px-3.5 py-2",
            "shadow-[0_1px_0_rgba(255,253,248,0.85)_inset,0_16px_40px_-24px_rgba(11,11,14,0.16)]",
            "dark:shadow-[0_1px_0_rgba(245,239,226,0.05)_inset,0_20px_50px_-30px_rgba(0,0,0,0.92)]",
          ].join(" ")}
        >
          {/* Clipped spotlight glow layer only — never clips buttons */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 overflow-hidden rounded-full"
          >
            <div
              className="absolute inset-0 transition-opacity duration-300"
              style={{
                opacity: spotlightVisible ? 1 : 0,
                background:
                  "radial-gradient(180px circle at var(--spotlight-x, 50%) 100%, rgba(47, 111, 237, 0.16), transparent 65%)",
              }}
            />
          </div>

          {/* ── BRAND ── */}
          <Link
            href="/"
            onClick={(e) => {
              setMobileOpen(false);
              if (pathname === "/") {
                e.preventDefault();
                window.scrollTo({ top: 0, behavior: "smooth" });
              }
            }}
            className="font-pixel relative z-10 flex shrink-0 items-center"
          >
            <BrandLogo
              sizeClass="h-8 w-8"
              wordmarkClassName="hidden text-[15px] sm:inline"
            />
          </Link>

          {/* ── CENTERED NAV CAPSULE ── */}
          <nav className="relative z-10 hidden items-center gap-0.5 rounded-full border border-black/[0.06] bg-black/[0.03] p-0.5 dark:border-white/[0.06] dark:bg-white/[0.03] md:flex">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={[
                  "relative whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium tracking-[-0.01em]",
                  "transition-colors duration-200 active:scale-[0.98]",
                  link.isActive
                    ? "text-primary font-semibold"
                    : "text-foreground/65 hover:text-foreground",
                ].join(" ")}
              >
                {link.isActive && (
                  <motion.span
                    layoutId="navbar-active-pill"
                    transition={{ type: "spring", stiffness: 320, damping: 30 }}
                    className="absolute inset-0 z-0 rounded-full bg-primary/15 border border-primary/25"
                  />
                )}
                <span className="relative z-10">{link.label}</span>
              </Link>
            ))}
          </nav>

          {/* ── ACTIONS ── */}
          <div className="relative z-10 flex shrink-0 items-center gap-1.5 sm:gap-2">
            {user ? (
              <Button
                asChild
                variant="outline"
                size="sm"
                className={[
                  "h-7 rounded-full px-2.5 text-xs font-medium active:scale-[0.98]",
                  pathname === "/dashboard"
                    ? "border-primary/40 bg-primary/10 text-foreground"
                    : "border-border bg-transparent text-foreground/80 hover:bg-secondary hover:text-foreground",
                ].join(" ")}
              >
                <Link href="/dashboard">Dashboard</Link>
              </Button>
            ) : (
              <CreepyButton
                type="button"
                onClick={() => setAuthDialogOpen(true)}
                className="rounded-full text-[11px] min-w-[5.25em]"
                coverClassName="rounded-full px-2.5 py-1 text-[11px] font-semibold min-w-[5.25em]"
              >
                Sign In
              </CreepyButton>
            )}

            <Button
              asChild
              size="sm"
              className="group h-7 rounded-full bg-primary px-3 text-xs font-semibold text-primary-foreground shadow-sm transition-all duration-200 hover:bg-primary-hover active:scale-[0.98]"
            >
              <Link href="/bid?scope=national">
                <span>List</span>
                <span className="hidden sm:inline">&nbsp;Business</span>
                <ArrowRight className="ml-1 h-3 w-3 transition-transform duration-200 group-hover:translate-x-0.5" />
              </Link>
            </Button>

            <ThemeToggle compact />

            {/* Mobile Menu Toggle */}
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileOpen}
              className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full border border-border bg-secondary/80 text-foreground transition-colors hover:bg-secondary md:hidden"
            >
              {mobileOpen ? <X className="h-3.5 w-3.5" /> : <Menu className="h-3.5 w-3.5" />}
            </button>
          </div>
        </div>

        {/* Mobile Sheet below pill */}
        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ opacity: 0, y: -8, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.98 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="mt-2 rounded-3xl border border-border bg-card/95 p-3 shadow-2xl backdrop-blur-2xl md:hidden"
            >
              <nav className="flex flex-col gap-1">
                {navLinks.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setMobileOpen(false)}
                    className={[
                      "rounded-2xl px-3.5 py-2 text-xs font-semibold transition-colors",
                      link.isActive
                        ? "bg-secondary text-foreground"
                        : "text-foreground/75 hover:bg-secondary/70 hover:text-foreground",
                    ].join(" ")}
                  >
                    {link.label}
                  </Link>
                ))}
              </nav>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Sign-In Choice Modal: Google OAuth or Manual Sign In */}
      <Dialog open={authDialogOpen} onOpenChange={setAuthDialogOpen}>
        <DialogContent className="max-w-sm rounded-3xl border-border/80 bg-card/95 p-6 backdrop-blur-2xl">
          <DialogHeader className="space-y-1.5 text-center sm:text-center">
            <div className="mx-auto mb-1 flex justify-center">
              <BrandEmblem className="h-11 w-11" />
            </div>
            <DialogTitle className="text-lg font-bold tracking-tight">
              Sign in to INDIAbids
            </DialogTitle>
            <p className="text-xs text-muted-foreground">
              Choose Google authentication or manual email &amp; password sign in
            </p>
          </DialogHeader>

          <div className="mt-5 space-y-3">
            <GoogleAuthButton
              nextPath={nextAfterLogin}
              onBeforeRedirect={() => setAuthDialogOpen(false)}
            />

            <div className="relative flex items-center py-1">
              <div className="flex-grow border-t border-border/60" />
              <span className="mx-3 shrink-0 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                or
              </span>
              <div className="flex-grow border-t border-border/60" />
            </div>

            <Button
              type="button"
              onClick={() => {
                setAuthDialogOpen(false);
                router.push(`/login?next=${encodeURIComponent(nextAfterLogin)}`);
              }}
              className="h-10 w-full rounded-xl bg-primary text-xs font-semibold text-primary-foreground hover:bg-primary-hover active:scale-[0.98]"
            >
              <Mail className="mr-2 h-3.5 w-3.5" />
              Manual Sign In (Email &amp; Password)
            </Button>
          </div>

          <p className="mt-4 text-center text-[11px] text-muted-foreground">
            New here?{" "}
            <Link
              href="/register"
              onClick={() => setAuthDialogOpen(false)}
              className="font-semibold text-foreground underline"
            >
              Create an account
            </Link>{" "}
            or{" "}
            <Link
              href="/bid"
              onClick={() => setAuthDialogOpen(false)}
              className="underline hover:text-foreground"
            >
              bid anonymously
            </Link>
          </p>
        </DialogContent>
      </Dialog>
    </>
  );
}
