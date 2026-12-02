"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { formatInr } from "@/components/ui/lib/money";
import { api } from "@/api/client";
import { useMyBusinesses } from "@/api/hooks";
import { loadRazorpay } from "@/api/razorpay";
import { useAuth } from "@/auth/auth-provider";
import { ShieldCheck, UserCheck, ArrowRight, Lock, X } from "lucide-react";
import type { Scope } from "@/types/api";
import { REAL_CATEGORIES } from "@/types/categories";

interface BidFormProps {
  scope: Scope;
  state: string;
  categorySlug: string;
  onCategoryChange: (slug: string) => void;
  initialBusinessId?: string;
  initialWebsite?: string;
  initialName?: string;
  initialAmount?: number;
}

interface BidCreateResponse {
  keyId?: string;
  amountPaise: string | number;
  orderId: string;
  paymentId: string;
  businessId: string;
  manageToken?: string;
}

export function BidForm({
  scope,
  state,
  categorySlug,
  initialBusinessId,
  initialWebsite,
  initialName,
  initialAmount,
}: BidFormProps) {
  const router = useRouter();
  const { user } = useAuth();
  const { data: myBizData } = useMyBusinesses(Boolean(user));

  const currentCategory =
    REAL_CATEGORIES.find((c) => c.slug === categorySlug) || REAL_CATEGORIES[0];

  // Existing listing target if raising from Dashboard
  const [targetBusinessId, setTargetBusinessId] = useState<string | null>(
    initialBusinessId ?? null
  );

  const targetBusiness = myBizData?.businesses.find(
    (b) => b.id === targetBusinessId
  );

  // Form state
  const [nameOverride, setNameOverride] = useState<string | null>(
    initialName ?? null
  );
  const [websiteOverride, setWebsiteOverride] = useState<string | null>(
    initialWebsite ?? null
  );
  const [descriptionOverride, setDescriptionOverride] = useState<string | null>(
    null
  );
  const [emailOverride, setEmailOverride] = useState<string | null>(null);

  const name = nameOverride ?? targetBusiness?.name ?? "";
  const website = websiteOverride ?? targetBusiness?.website ?? "";
  const description = descriptionOverride ?? targetBusiness?.description ?? "";
  const contactEmail = emailOverride ?? user?.email ?? "";
  const [contactPhone] = useState("");

  // Check if targetBusiness already has active spend on this exact board
  const existingMembership = targetBusiness?.memberships.find((m) => {
    if (targetBusiness.category.slug !== categorySlug) return false;
    if (m.board.scope !== scope) return false;
    if (scope === "STATE") {
      return (m.board.state || "").toLowerCase() === state.toLowerCase();
    }
    return true;
  });
  const hasExistingSpendOnBoard = Boolean(
    existingMembership && BigInt(existingMembership.totalSpendPaise) > BigInt(0)
  );

  // Amount in INR
  const minBidInr = hasExistingSpendOnBoard ? 1 : scope === "NATIONAL" ? 500 : 100;
  const [amount, setAmount] = useState(
    initialAmount && initialAmount >= minBidInr
      ? initialAmount
      : scope === "NATIONAL"
      ? 500
      : 100
  );
  const effectiveAmount = Math.max(amount, minBidInr);
  const sliderMax = Math.max(minBidInr * 25, effectiveAmount * 2, 2500);
  const [busy, setBusy] = useState(false);

  // Listen to prefill events from leaderboard ("Outbid" button)
  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (
        e as CustomEvent<{
          targetRank?: number;
          targetBusinessName?: string;
          suggestedAmount?: number;
        }>
      ).detail;

      if (detail.suggestedAmount) {
        const nextAmount = Math.max(detail.suggestedAmount, minBidInr);
        setAmount(nextAmount);
        if (detail.targetBusinessName && detail.targetRank) {
          toast.info(
            `Bid set to ${formatInr(nextAmount)} to overtake #${detail.targetRank} (${detail.targetBusinessName})`
          );
        }
      }

      document
        .getElementById("bid-form")
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
    };

    document.addEventListener("indiabids:prefill-bid", handler);
    return () => document.removeEventListener("indiabids:prefill-bid", handler);
  }, [minBidInr]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    const trimmedName = name.trim();
    if (!trimmedName && !targetBusinessId) {
      return toast.error("Please enter a business name");
    }

    if (!contactEmail.trim()) {
      return toast.error("Receipt email is required");
    }

    if (effectiveAmount < minBidInr) {
      return toast.error(`Minimum bid for this board is ${formatInr(minBidInr)}`);
    }

    setBusy(true);

    try {
      const amountPaise = String(Math.round(effectiveAmount * 100));
      const idempotencyKey =
        typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
          ? `bid_${crypto.randomUUID()}`
          : undefined;

      const res = await api.post<BidCreateResponse>("/bids", {
        ...(targetBusinessId
          ? { businessId: targetBusinessId }
          : {
              name: trimmedName,
              website: website.trim() || undefined,
              description: description.trim() || undefined,
              contactEmail: contactEmail.trim(),
              contactPhone: contactPhone.trim() || undefined,
            }),
        categorySlug,
        scope,
        state: scope === "STATE" ? state : undefined,
        amountPaise,
        idempotencyKey,
      });

      // Anonymous users receive one-time manageToken
      if (res.manageToken) {
        sessionStorage.setItem("manageToken", res.manageToken);
      }

      const razorpayKey =
        res.keyId || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;

      if (!razorpayKey) {
        toast.error("Razorpay key is not configured. Please contact support.");
        setBusy(false);
        return;
      }

      // Load Razorpay Checkout modal
      try {
        await loadRazorpay();
        const rzp = new window.Razorpay({
          key: razorpayKey,
          amount: Number(res.amountPaise),
          currency: "INR",
          name: "INDIAbids",
          description: `${scope === "NATIONAL" ? "National" : `State · ${state}`} Board Rank Bid`,
          order_id: res.orderId,
          prefill: {
            name: trimmedName,
            email: contactEmail,
            contact: contactPhone,
          },
          notes: {
            paymentId: res.paymentId,
            businessId: res.businessId,
          },
          handler: async (response) => {
            try {
              await api.post("/payments/verify", {
                razorpayOrderId: response.razorpay_order_id,
                razorpayPaymentId: response.razorpay_payment_id,
                razorpaySignature: response.razorpay_signature,
              });
            } catch {
              // Webhook reconciliation handles fallback if verify call times out
            } finally {
              router.push(`/success/${res.paymentId}`);
            }
          },
          modal: {
            ondismiss: () => {
              setBusy(false);
              router.push(`/success/${res.paymentId}`);
            },
          },
        });
        rzp.open();
      } catch {
        toast.info("Navigating to payment confirmation…");
        router.push(`/success/${res.paymentId}`);
      }
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Bid placement failed. Please try again.";
      toast.error(message);
      setBusy(false);
    }
  }

  return (
    <div
      id="bid-form"
      className="card-surface rounded-xl p-5 sm:p-6 shadow-md border border-border/80"
    >
      <div className="pb-4 border-b border-border/50">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-foreground">
            {targetBusinessId ? "Raise Listing Bid" : "Place Your Bid"}
          </h2>
          <Badge variant="outline" className="text-[10px] uppercase font-semibold">
            {scope === "NATIONAL" ? "National" : state}
          </Badge>
        </div>

        <p className="text-xs text-muted-foreground mt-1">
          {user ? (
            <span className="flex items-center gap-1 text-live">
              <UserCheck className="h-3.5 w-3.5" /> Bidding as {user.email}
            </span>
          ) : (
            <span className="flex items-center gap-1 text-muted-foreground">
              <ShieldCheck className="h-3.5 w-3.5 text-primary" /> Auth optional · You receive a secure manage link
            </span>
          )}
        </p>
      </div>

      <div className="pt-4">
        <form onSubmit={handleSubmit} className="space-y-4">
          {targetBusinessId && (
            <div className="rounded-lg border border-primary/30 bg-primary/10 px-3 py-2 text-xs flex items-center justify-between gap-2">
              <span className="text-foreground">
                Raising spend for <strong>{targetBusiness?.name || "selected listing"}</strong>
              </span>
              <button
                type="button"
                onClick={() => {
                  setTargetBusinessId(null);
                  setNameOverride("");
                  setWebsiteOverride("");
                  setDescriptionOverride("");
                }}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-muted-foreground hover:text-foreground shrink-0 cursor-pointer"
              >
                <X className="h-3 w-3" /> New listing
              </button>
            </div>
          )}

          {/* Target Board Summary */}
          <div className="rounded-lg bg-card/60 p-3 border border-border/60 text-xs flex justify-between items-center">
            <span className="text-muted-foreground">Target Board:</span>
            <span className="font-semibold text-foreground">
              {currentCategory.name} · {scope === "NATIONAL" ? "National" : state}
            </span>
          </div>

          {!targetBusinessId && (
            <>
              {/* Business Name */}
              <div className="space-y-1">
                <Label className="text-xs font-semibold text-foreground">
                  Business or Brand Name
                </Label>
                <Input
                  required
                  value={name}
                  onChange={(e) => setNameOverride(e.target.value)}
                  placeholder="e.g. Acme Technologies"
                  className="h-9 text-xs bg-background"
                />
              </div>

              {/* Website URL */}
              <div className="space-y-1">
                <Label className="text-xs font-semibold text-foreground">
                  Website or Profile Link
                </Label>
                <Input
                  type="url"
                  value={website}
                  onChange={(e) => setWebsiteOverride(e.target.value)}
                  placeholder="https://yourbrand.in"
                  className="h-9 text-xs bg-background"
                />
              </div>

              {/* Short Description */}
              <div className="space-y-1">
                <Label className="text-xs font-semibold text-foreground">
                  Tagline / Short Description (Optional)
                </Label>
                <Input
                  value={description}
                  onChange={(e) => setDescriptionOverride(e.target.value)}
                  placeholder="e.g. India's fastest B2B logistics network"
                  className="h-9 text-xs bg-background"
                />
              </div>
            </>
          )}

          {/* Receipt Email */}
          <div className="space-y-1">
            <Label className="text-xs font-semibold text-foreground">Receipt Email</Label>
            <Input
              type="email"
              required
              value={contactEmail}
              onChange={(e) => setEmailOverride(e.target.value)}
              placeholder="receipt@yourbrand.in"
              className="h-9 text-xs bg-background"
            />
          </div>

          {/* Bid Amount & Quick Bump Chips */}
          <div className="space-y-2 pt-3 border-t border-border/50">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="bid-amount-input" className="text-xs font-semibold text-foreground">
                Your Bid Amount (₹)
              </Label>
              <div className="flex items-center gap-1.5">
                <Input
                  id="bid-amount-input"
                  type="number"
                  min={minBidInr}
                  step={1}
                  value={effectiveAmount}
                  onChange={(e) => {
                    const next = Number(e.target.value);
                    if (Number.isFinite(next)) {
                      setAmount(Math.max(0, Math.round(next)));
                    }
                  }}
                  className="h-8 w-28 text-right font-bold text-sm tabular-nums bg-background"
                />
              </div>
            </div>

            <Slider
              min={minBidInr}
              max={sliderMax}
              step={minBidInr === 1 ? 10 : 50}
              value={[Math.min(effectiveAmount, sliderMax)]}
              onValueChange={([val]) => setAmount(val)}
              className="py-1.5"
            />

            <div className="grid grid-cols-4 gap-1.5 pt-1">
              {[+100, +500, +1000, +5000].map((bump) => (
                <button
                  key={bump}
                  type="button"
                  className="font-pixel tracking-[0.02em] rounded-lg border border-border/80 bg-background hover:bg-muted text-muted-foreground hover:text-foreground text-[11px] h-7 font-semibold transition-all cursor-pointer active:scale-[0.97]"
                  onClick={() => setAmount((curr) => Math.max(curr, minBidInr) + bump)}
                >
                  +{bump}
                </button>
              ))}
            </div>
          </div>

          {/* Submit Action */}
          <Button
            type="submit"
            className="w-full mt-3 h-10 rounded-full bg-primary text-xs font-semibold text-primary-foreground shadow-sm hover:bg-primary-hover active:scale-[0.98]"
            disabled={busy}
          >
            {busy ? (
              "Initializing payment gateway…"
            ) : (
              <>
                Confirm &amp; Pay {formatInr(effectiveAmount)}
                <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
              </>
            )}
          </Button>

          <div className="flex items-center justify-center gap-1.5 text-[11px] text-muted-foreground pt-1">
            <Lock className="h-3 w-3 text-live" />
            <span>Fulfilled instantly via Razorpay · Bids never expire</span>
          </div>
        </form>
      </div>
    </div>
  );
}
