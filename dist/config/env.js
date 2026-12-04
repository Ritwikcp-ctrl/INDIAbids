import "dotenv/config";
import { z } from "zod";
const emptyToUndefined = (value) => typeof value === "string" && value.trim() === "" ? undefined : value;
const envSchema = z.object({
    NODE_ENV: z
        .enum(["development", "test", "production"])
        .default("development"),
    PORT: z.coerce.number().int().min(1).max(65_535).default(4000),
    DATABASE_URL: z.string().min(1),
    CORS_ORIGIN: z.string().min(1),
    LOG_LEVEL: z
        .enum(["fatal", "error", "warn", "info", "debug", "trace"])
        .default("info"),
    ACCESS_TOKEN_SECRET: z.string().min(43),
    ACCESS_TOKEN_ISSUER: z.string().min(1),
    ACCESS_TOKEN_AUDIENCE: z.string().min(1),
    ACCESS_TOKEN_TTL_MINUTES: z.coerce.number().int().min(5).max(60).default(15),
    REFRESH_TOKEN_TTL_DAYS: z.coerce.number().int().min(1).max(90).positive().default(30),
    TRUST_PROXY: z.coerce.number().int().min(0).default(0),
    RAZORPAY_KEY_ID: z.string().min(1),
    RAZORPAY_KEY_SECRET: z.string().min(1),
    RAZORPAY_WEBHOOK_SECRET: z.string().min(1),
    PAYMENT_ORDER_TTL_MINUTES: z.coerce.number().int().min(5).max(60).default(30),
    REDIS_URL: z.string().default("redis://127.0.0.1:6379"),
    REDIS_SOCKET_PATH: z.preprocess(emptyToUndefined, z.string().optional()),
    COOKIE_SAME_SITE: z.preprocess(emptyToUndefined, z.enum(["lax", "strict", "none"]).optional()),
    COOKIE_SECURE: z.preprocess(emptyToUndefined, z.enum(["true", "false"]).optional()),
    GOOGLE_CLIENT_ID: z.preprocess(emptyToUndefined, z.string().optional()),
    GOOGLE_CLIENT_SECRET: z.preprocess(emptyToUndefined, z.string().optional()),
    GOOGLE_REDIRECT_URI: z.preprocess(emptyToUndefined, z.string().url().optional()),
    FRONTEND_URL: z.preprocess(emptyToUndefined, z.string().url().optional()),
    SENTRY_DSN: z.preprocess(emptyToUndefined, z.string().url().optional()),
});
export const env = envSchema.parse(process.env);
/**
 * Normalized list of allowed browser origins parsed from CORS_ORIGIN + FRONTEND_URL.
 */
export function getAllowedOrigins() {
    const origins = env.CORS_ORIGIN.split(",")
        .map((o) => o.trim().replace(/\/+$/, ""))
        .filter(Boolean);
    if (env.FRONTEND_URL) {
        const normalizedFrontend = env.FRONTEND_URL.trim().replace(/\/+$/, "");
        if (normalizedFrontend && !origins.includes(normalizedFrontend)) {
            origins.push(normalizedFrontend);
        }
    }
    return origins;
}
