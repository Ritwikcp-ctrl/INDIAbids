import Image from "next/image";
import { cn } from "@/lib/utils";

interface BrandEmblemProps {
  className?: string;
}

/**
 * Compact circular emblem extracted from the INDIAbids SVG logo (`/logo.svg`)
 * so small headers and navbar badges stay sharp without shrinking body text.
 */
export function BrandEmblem({ className }: BrandEmblemProps) {
  return (
    <span
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#EFE6D5]/25 bg-[#18191B] shadow-xs",
        className
      )}
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="132 95 326 326"
        className="h-full w-full"
        aria-hidden="true"
      >
        <rect x="132" y="95" width="326" height="326" fill="#18191B" />
        <path
          d="M 165 315 A 145 145 0 1 1 428 245"
          fill="none"
          stroke="#C85D32"
          strokeWidth="22"
          strokeLinecap="round"
        />
        <path
          d="M 185 305 A 122 122 0 1 1 405 245"
          fill="none"
          stroke="#EFE6D5"
          strokeWidth="10"
          strokeLinecap="round"
        />
        <path
          d="M 200 300 A 106 106 0 1 1 390 245"
          fill="none"
          stroke="#D99B38"
          strokeWidth="10"
          strokeLinecap="round"
        />
        <circle cx="222" cy="182" r="20" fill="#C85D32" stroke="#EFE6D5" strokeWidth="3" />
        <circle cx="216" cy="176" r="5" fill="#EFE6D5" />
        <path
          d="M 206 218 L 238 218 L 238 355 L 206 335 Z"
          fill="#C85D32"
          stroke="#EFE6D5"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <path d="M 218 224 L 228 224 L 228 338 L 218 332 Z" fill="#3A6B72" />
        <path
          d="M 265 180 L 335 180 C 375 180 385 225 352 248 C 392 268 385 325 335 325 L 265 325 Z"
          fill="none"
          stroke="#C85D32"
          strokeWidth="26"
          strokeLinejoin="round"
        />
        <path
          d="M 265 180 L 335 180 C 375 180 385 225 352 248 C 392 268 385 325 335 325 L 265 325 Z"
          fill="none"
          stroke="#EFE6D5"
          strokeWidth="14"
          strokeLinejoin="round"
        />
        <path
          d="M 265 180 L 335 180 C 375 180 385 225 352 248 C 392 268 385 325 335 325 L 265 325 Z"
          fill="none"
          stroke="#5F8D6A"
          strokeWidth="6"
          strokeLinejoin="round"
        />
        <path
          d="M 222 335 C 250 375 300 390 300 390 C 365 365 415 315 415 245"
          fill="none"
          stroke="#C85D32"
          strokeWidth="22"
          strokeLinecap="round"
        />
        <path
          d="M 222 335 C 250 375 300 390 300 390 C 365 365 415 315 415 245"
          fill="none"
          stroke="#5F8D6A"
          strokeWidth="12"
          strokeLinecap="round"
        />
        <polygon
          points="415,212 388,255 442,255"
          fill="#5F8D6A"
          stroke="#C85D32"
          strokeWidth="4"
          strokeLinejoin="round"
        />
        <path
          d="M 235 310 C 265 260 315 265 350 245"
          fill="none"
          stroke="#D99B38"
          strokeWidth="16"
          strokeLinecap="round"
        />
        <path
          d="M 235 315 C 265 268 315 272 350 252"
          fill="none"
          stroke="#3A6B72"
          strokeWidth="8"
          strokeLinecap="round"
        />
      </svg>
    </span>
  );
}

interface BrandLogoProps {
  variant?: "emblem" | "full";
  showWordmark?: boolean;
  sizeClass?: string;
  wordmarkClassName?: string;
  className?: string;
}

/**
 * INDIAbids brand lockup supporting the compact emblem + wordmark
 * and the full `/logo.svg` square emblem tile.
 */
export function BrandLogo({
  variant = "emblem",
  showWordmark = true,
  sizeClass,
  wordmarkClassName,
  className,
}: BrandLogoProps) {
  return (
    <span className={cn("font-pixel inline-flex items-center gap-2", className)}>
      {variant === "full" ? (
        <Image
          src="/logo.svg"
          alt="INDIAbids"
          width={64}
          height={64}
          className={cn(
            "shrink-0 rounded-xl border border-[#EFE6D5]/20 bg-[#18191B] object-contain shadow-sm",
            sizeClass ?? "h-12 w-12"
          )}
        />
      ) : (
        <BrandEmblem className={sizeClass ?? "h-8 w-8"} />
      )}
      {showWordmark && (
        <span
          className={cn(
            "text-[15px] font-bold tracking-[0.01em] text-foreground/75",
            wordmarkClassName
          )}
        >
          INDIA<span className="text-foreground">bids</span>
        </span>
      )}
    </span>
  );
}
