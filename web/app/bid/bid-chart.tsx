"use client";

import { useMemo } from "react";
import { motion } from "framer-motion";
import { Trophy, Zap } from "lucide-react";
import { formatInr } from "@/components/ui/lib/money";

interface BidChartProps {
  entries?: Array<{
    rank: number;
    business?: { name: string } | null;
    totalSpend?: { paise: string } | null;
  }>;
  minBidPaise?: string;
}

export function BidChart({ entries = [], minBidPaise = "50000" }: BidChartProps) {
  const topList = useMemo(() => {
    return entries.slice(0, 5).map((e) => ({
      rank: e.rank,
      name: e.business?.name || "Anonymous",
      amountInr: e.totalSpend ? Number(e.totalSpend.paise) / 100 : 0,
    }));
  }, [entries]);

  const maxAmount = useMemo(() => {
    const highest = Math.max(...topList.map((t) => t.amountInr), 1000);
    return highest * 1.15;
  }, [topList]);

  return (
    <div className="card-surface rounded-xl p-5 shadow-sm sm:p-6">
      <div className="flex items-center justify-between border-b border-border/60 pb-4">
        <div className="flex items-center gap-2">
          <Trophy className="h-4 w-4 text-primary" />
          <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">
            Spend Spectrum · Top 5
          </h3>
        </div>
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-live">
          <Zap className="h-3.5 w-3.5" /> Live Ladder
        </span>
      </div>

      <div className="mt-5 space-y-4">
        {topList.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border py-8 text-center text-xs text-muted-foreground">
            No bids recorded on this board yet. Be the first to claim Rank #1 for{" "}
            <strong className="text-foreground">
              {formatInr(Number(minBidPaise) / 100)}
            </strong>
            !
          </div>
        ) : (
          topList.map((item, idx) => {
            const pct = Math.min(100, Math.max(8, (item.amountInr / maxAmount) * 100));
            const isFirst = item.rank === 1;

            return (
              <div key={item.rank} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-2 font-semibold">
                    <span
                      className={`inline-flex h-5 w-5 items-center justify-center rounded-md text-[10px] font-extrabold ${
                        isFirst
                          ? "bg-primary text-primary-foreground"
                          : "border border-border bg-secondary text-foreground"
                      }`}
                    >
                      #{item.rank}
                    </span>
                    <span className={isFirst ? "font-bold text-foreground" : "text-foreground/85"}>
                      {item.name}
                    </span>
                  </span>
                  <span className="font-semibold tabular-nums text-foreground">
                    {formatInr(item.amountInr)}
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full border border-border/70 bg-background/80">
                  <motion.div
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{
                      duration: 0.6,
                      delay: idx * 0.05,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    style={{ width: `${pct}%`, transformOrigin: "left" }}
                    className={`h-full rounded-full ${
                      isFirst ? "bg-primary" : "bg-foreground/45"
                    }`}
                  />
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
