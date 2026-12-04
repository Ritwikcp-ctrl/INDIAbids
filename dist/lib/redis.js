import { Redis } from "ioredis";
import fs from "node:fs";
import { env } from "../config/env.js";
import { logger } from "./logger.js";
import { prisma } from "./prisma.js";
const globalForRedis = globalThis;
function createRedisClient() {
    const isServerless = Boolean(process.env.VERCEL);
    const retryStrategy = (times) => {
        if (isServerless && times > 5)
            return null;
        return Math.min(times * 100, 3000);
    };
    if (env.REDIS_SOCKET_PATH && fs.existsSync(env.REDIS_SOCKET_PATH)) {
        return new Redis({
            path: env.REDIS_SOCKET_PATH,
            lazyConnect: isServerless,
            retryStrategy,
            maxRetriesPerRequest: isServerless ? 1 : 3,
            connectTimeout: 4_000,
            commandTimeout: 3_500,
            enableReadyCheck: true,
        });
    }
    return new Redis(env.REDIS_URL, {
        lazyConnect: isServerless,
        retryStrategy,
        maxRetriesPerRequest: isServerless ? 1 : 3,
        connectTimeout: 4_000,
        commandTimeout: 3_500,
        enableReadyCheck: true,
    });
}
export const redis = globalForRedis.redis ?? createRedisClient();
if (!globalForRedis.redis) {
    globalForRedis.redis = redis;
    redis.on("connect", () => {
        logger.info("Redis connected successfully");
    });
    redis.on("error", (err) => {
        logger.warn({ err }, "Redis connection error, will retry");
    });
}
// Reference timestamp in seconds (~2096) for tie-breaking
export const MAX_TS = 4_000_000_000;
/**
 * Composite score: totalSpendPaise + fractional tie-breaker in [0, 1).
 * Because the time fraction is strictly < 1, higher totalSpendPaise ALWAYS outranks
 * lower totalSpendPaise regardless of bid timestamps. Equal spends tie-break by
 * earliest timestamp (smaller timestamp => larger timeFraction => higher score).
 */
export function calculateLeaderboardScore(totalSpendPaise, lastBidAt) {
    const spend = Number(totalSpendPaise);
    const lastBidTsSeconds = Math.floor((lastBidAt ? lastBidAt.getTime() : Date.now()) / 1000);
    const timeFraction = Math.min(0.999999, Math.max(0, MAX_TS - lastBidTsSeconds) / MAX_TS);
    return spend + timeFraction;
}
export function leaderboardKey(boardId) {
    return `leaderboard:v2:${boardId}`;
}
export function emptyLeaderboardKey(boardId) {
    return `leaderboard:v2:${boardId}:empty`;
}
/**
 * Update Redis leaderboard for a business on a board
 */
export async function updateRedisLeaderboard(boardId, businessId, totalSpendPaise, lastBidAt) {
    try {
        const score = calculateLeaderboardScore(totalSpendPaise, lastBidAt);
        const key = leaderboardKey(boardId);
        await redis
            .pipeline()
            .del(emptyLeaderboardKey(boardId))
            .zadd(key, score, businessId)
            .exec();
    }
    catch (err) {
        logger.error({ err, boardId, businessId }, "Failed to update Redis leaderboard");
    }
}
/**
 * Remove a business (e.g. suspended listing) from Redis leaderboard
 */
export async function removeBusinessFromRedisLeaderboard(boardId, businessId) {
    try {
        await redis.zrem(leaderboardKey(boardId), businessId);
    }
    catch (err) {
        logger.warn({ err, boardId, businessId }, "Failed to remove business from Redis leaderboard");
    }
}
/**
 * Reconciler: Rebuilds Redis leaderboard from Postgres source of truth
 */
export async function reconcileBoardLeaderboard(boardId) {
    try {
        const memberships = await prisma.boardMembership.findMany({
            where: {
                boardId,
                totalSpendPaise: { gt: 0n },
                business: { status: "ACTIVE" },
            },
            select: {
                businessId: true,
                totalSpendPaise: true,
                lastBidAt: true,
            },
            orderBy: [
                { totalSpendPaise: "desc" },
                { lastBidAt: "asc" },
            ],
        });
        const key = leaderboardKey(boardId);
        const emptyKey = emptyLeaderboardKey(boardId);
        await redis.del(key);
        if (memberships.length > 0) {
            const pipeline = redis.pipeline();
            pipeline.del(emptyKey);
            for (const m of memberships) {
                const score = calculateLeaderboardScore(m.totalSpendPaise, m.lastBidAt);
                pipeline.zadd(key, score, m.businessId);
            }
            await pipeline.exec();
        }
        else {
            await redis.set(emptyKey, "1", "EX", 60);
        }
    }
    catch (err) {
        logger.error({ err, boardId }, "Failed to reconcile Redis leaderboard from Postgres");
    }
}
/**
 * Reads top-N ranks from Redis sorted set in O(log N).
 * If Redis key doesn't exist, rebuilds from Postgres.
 */
export async function getTopRankings(boardId, limit = 100) {
    const key = leaderboardKey(boardId);
    try {
        const exists = await redis.exists(key);
        if (!exists) {
            const isCachedEmpty = await redis.exists(emptyLeaderboardKey(boardId));
            if (isCachedEmpty)
                return [];
            await reconcileBoardLeaderboard(boardId);
        }
        const raw = await redis.zrevrange(key, 0, limit - 1, "WITHSCORES");
        const results = [];
        for (let i = 0; i < raw.length; i += 2) {
            const businessId = raw[i];
            const score = Number.parseFloat(raw[i + 1]);
            results.push({
                rank: Math.floor(i / 2) + 1,
                businessId,
                score,
            });
        }
        return results;
    }
    catch (err) {
        logger.warn({ err, boardId }, "Redis read failed, falling back to Postgres for leaderboard");
        // Fallback directly to Postgres
        const memberships = await prisma.boardMembership.findMany({
            where: {
                boardId,
                totalSpendPaise: { gt: 0n },
                business: { status: "ACTIVE" },
            },
            select: {
                businessId: true,
                totalSpendPaise: true,
                lastBidAt: true,
            },
            orderBy: [
                { totalSpendPaise: "desc" },
                { lastBidAt: "asc" },
            ],
            take: limit,
        });
        return memberships.map((m, idx) => ({
            rank: idx + 1,
            businessId: m.businessId,
            score: calculateLeaderboardScore(m.totalSpendPaise, m.lastBidAt),
        }));
    }
}
/**
 * Get 1-based rank for a business on a board in O(log N)
 */
export async function getBusinessRank(boardId, businessId) {
    const key = leaderboardKey(boardId);
    try {
        const exists = await redis.exists(key);
        if (!exists) {
            const isCachedEmpty = await redis.exists(emptyLeaderboardKey(boardId));
            if (isCachedEmpty)
                return null;
            await reconcileBoardLeaderboard(boardId);
        }
        const zeroBasedRank = await redis.zrevrank(key, businessId);
        return zeroBasedRank === null ? null : zeroBasedRank + 1;
    }
    catch (err) {
        logger.warn({ err, boardId, businessId }, "Redis zrevrank failed, falling back to Postgres");
        const target = await prisma.boardMembership.findUnique({
            where: {
                businessId_boardId: { businessId, boardId },
            },
            select: {
                totalSpendPaise: true,
                lastBidAt: true,
                business: { select: { status: true } },
            },
        });
        if (!target || target.totalSpendPaise <= 0n || target.business.status !== "ACTIVE") {
            return null;
        }
        const aheadCount = await prisma.boardMembership.count({
            where: {
                boardId,
                business: { status: "ACTIVE" },
                OR: [
                    { totalSpendPaise: { gt: target.totalSpendPaise } },
                    ...(target.lastBidAt
                        ? [
                            {
                                totalSpendPaise: target.totalSpendPaise,
                                lastBidAt: { lt: target.lastBidAt },
                            },
                        ]
                        : []),
                ],
            },
        });
        return aheadCount + 1;
    }
}
