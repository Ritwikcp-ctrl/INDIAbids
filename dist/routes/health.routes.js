import { Router } from "express";
import { prisma } from "../lib/prisma.js";
import { redis } from "../lib/redis.js";
import { logger } from "../lib/logger.js";
const router = Router();
router.get("/", (_req, res) => {
    res.status(200).json({
        success: true,
        data: {
            status: "ok",
            service: "INDIAbids-api",
        },
    });
});
router.get("/health", (_req, res) => {
    res.status(200).json({
        success: true,
        data: {
            status: "ok",
            service: "INDIAbids-api",
        },
    });
});
router.get("/ready", async (req, res) => {
    try {
        await prisma.$queryRaw `SELECT 1`;
        let redisStatus = "degraded";
        try {
            const pong = await redis.ping();
            if (pong === "PONG")
                redisStatus = "connected";
        }
        catch {
            redisStatus = "degraded";
        }
        res.status(200).json({
            success: true,
            data: {
                status: "ready",
                database: "connected",
                redis: redisStatus,
            },
        });
    }
    catch (error) {
        logger.error({ err: error }, "Readiness check failed");
        res.status(503).json({
            success: false,
            error: {
                code: "SERVICE_UNAVAILABLE",
                message: "Database readiness check failed.",
            },
        });
    }
});
export default router;
