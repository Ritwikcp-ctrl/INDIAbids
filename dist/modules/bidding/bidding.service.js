import { randomUUID } from "node:crypto";
import { prisma } from "../../lib/prisma.js";
import { AppError } from "../../lib/app-error.js";
import { logger } from "../../lib/logger.js";
import { env } from "../../config/env.js";
import { generateManageToken, hashManageToken } from "../../lib/manage-token.js";
import { getTopRankings, reconcileBoardLeaderboard, updateRedisLeaderboard, } from "../../lib/redis.js";
import { DEFAULT_BID_INCREMENT_PAISE, NATIONAL_MIN_BID_PAISE, resolveCanonicalState, slugifyStateName, STATE_MIN_BID_PAISE, } from "../boards/india-states.js";
import { getRazorpayClient } from "../payments/razorpay.js";
import { paiseToInr } from "./bidding.money.js";
import { slugify, createFallbackBusinessSlug, createUniqueallbackSlug } from "../../lib/slug.js";
function paymentExpiry() {
    return new Date(Date.now() + env.PAYMENT_ORDER_TTL_MINUTES * 60 * 1000);
}
export async function placeBid(userId, input) {
    // 1. Resolve Board
    let board = null;
    if (input.boardId) {
        board = await prisma.board.findUnique({
            where: { id: input.boardId },
            include: { category: true },
        });
    }
    else if (input.categorySlug) {
        const category = await prisma.category.findUnique({
            where: { slug: input.categorySlug },
        });
        if (!category) {
            throw new AppError(404, "CATEGORY_NOT_FOUND", `Category '${input.categorySlug}' not found.`);
        }
        const scope = input.scope || "NATIONAL";
        let key;
        let name;
        let canonicalState = null;
        let minBidPaise = NATIONAL_MIN_BID_PAISE; // Default ₹200 for National
        if (scope === "NATIONAL") {
            key = `${category.slug}-national`;
            name = `${category.name} - National`;
            minBidPaise = NATIONAL_MIN_BID_PAISE;
        }
        else {
            const trimmedState = input.state?.trim();
            if (!trimmedState) {
                throw new AppError(400, "STATE_REQUIRED", "State is required for state boards.");
            }
            canonicalState = resolveCanonicalState(trimmedState);
            if (!canonicalState) {
                throw new AppError(400, "INVALID_STATE", `Unsupported Indian state/UT '${trimmedState}'.`);
            }
            key = `${category.slug}-${slugifyStateName(canonicalState)}`;
            name = `${category.name} - ${canonicalState}`;
            minBidPaise = STATE_MIN_BID_PAISE; // Default ₹100 for State
        }
        board = await prisma.board.upsert({
            where: { key },
            update: {},
            create: {
                categoryId: category.id,
                key,
                name,
                scope,
                state: scope === "STATE" ? canonicalState : null,
                country: "IN",
                minBidPaise,
                bidIncrementPaise: DEFAULT_BID_INCREMENT_PAISE,
                status: "ACTIVE",
            },
            include: { category: true },
        });
    }
    if (!board) {
        throw new AppError(400, "BOARD_REQUIRED", "Either boardId or categorySlug must be provided.");
    }
    if (board.status !== "ACTIVE") {
        throw new AppError(409, "BOARD_UNAVAILABLE", "This board is not currently accepting bids.");
    }
    // 1b. Resolve manageToken business id upfront for strict idempotency checks
    let tokenBusinessId = null;
    if (input.manageToken) {
        const tokenHash = hashManageToken(input.manageToken);
        const matchedByToken = await prisma.business.findUnique({
            where: { manageTokenHash: tokenHash },
            select: { id: true },
        });
        if (!matchedByToken) {
            throw new AppError(404, "BUSINESS_NOT_FOUND", "No listing found for the provided manage token.");
        }
        if (input.businessId && matchedByToken.id !== input.businessId) {
            throw new AppError(400, "BUSINESS_TOKEN_MISMATCH", "Manage token does not match businessId.");
        }
        tokenBusinessId = matchedByToken.id;
    }
    // 1c. Check idempotency BEFORE creating any new Business/BoardMembership
    if (input.idempotencyKey) {
        const existingPayment = await prisma.payment.findUnique({
            where: { idempotencyKey: input.idempotencyKey },
            include: {
                business: { select: { id: true, ownerId: true } },
                membership: { select: { boardId: true } },
            },
        });
        if (existingPayment) {
            if (existingPayment.membership.boardId !== board.id ||
                existingPayment.amountPaise !== input.amountPaise ||
                (input.businessId && existingPayment.businessId !== input.businessId) ||
                (tokenBusinessId && existingPayment.businessId !== tokenBusinessId) ||
                (existingPayment.business.ownerId && existingPayment.business.ownerId !== userId) ||
                (existingPayment.initiatedById && existingPayment.initiatedById !== userId)) {
                throw new AppError(409, "IDEMPOTENCY_CONFLICT", "Idempotency key was already used with different bid parameters.");
            }
            if (existingPayment.status === "SUCCEEDED") {
                throw new AppError(409, "PAYMENT_ALREADY_SUCCEEDED", "This bid payment has already succeeded.");
            }
            if (existingPayment.status === "FAILED" ||
                existingPayment.status === "REFUNDED" ||
                existingPayment.status === "REFUND_PENDING" ||
                !existingPayment.providerOrderId) {
                throw new AppError(409, "PAYMENT_ALREADY_FAILED", "This payment attempt failed. Please submit a new bid request.");
            }
            if (existingPayment.expiresAt && existingPayment.expiresAt <= new Date()) {
                throw new AppError(409, "PAYMENT_ORDER_EXPIRED", "This payment order has expired. Please start a new bid.");
            }
            return {
                paymentId: existingPayment.id,
                orderId: existingPayment.providerOrderId,
                keyId: env.RAZORPAY_KEY_ID,
                amountPaise: existingPayment.amountPaise.toString(),
                currency: existingPayment.currency,
                businessId: existingPayment.businessId,
                boardId: board.id,
                manageToken: undefined,
            };
        }
    }
    // 2. Resolve or Create Business
    let business = null;
    let oneTimeManageToken = null;
    if (tokenBusinessId) {
        // Anonymous raising bid via manageToken
        business = await prisma.business.findUnique({
            where: { id: tokenBusinessId },
        });
        if (!business) {
            throw new AppError(404, "BUSINESS_NOT_FOUND", "No listing found for the provided manage token.");
        }
        if (business.status !== "ACTIVE") {
            throw new AppError(403, "BUSINESS_UNAVAILABLE", "This listing is not active.");
        }
        if (business.categoryId !== board.categoryId) {
            throw new AppError(409, "CATEGORY_MISMATCH", "Business category does not match the selected board.");
        }
    }
    else if (input.businessId) {
        // Authenticated owner raising bid via businessId
        if (!userId) {
            throw new AppError(401, "AUTHENTICATION_REQUIRED", "Authentication or a valid manage token is required to bid on an existing listing.");
        }
        business = await prisma.business.findUnique({
            where: { id: input.businessId },
        });
        if (!business) {
            throw new AppError(404, "BUSINESS_NOT_FOUND", "Business not found.");
        }
        if (!business.ownerId || business.ownerId !== userId) {
            throw new AppError(403, "FORBIDDEN", "You do not own this business.");
        }
        if (business.status !== "ACTIVE") {
            throw new AppError(403, "BUSINESS_UNAVAILABLE", "This listing is not active.");
        }
        if (business.categoryId !== board.categoryId) {
            throw new AppError(409, "CATEGORY_MISMATCH", "Business category does not match the selected board.");
        }
    }
    else {
        // New business creation
        if (!input.name || !input.name.trim()) {
            throw new AppError(400, "NAME_REQUIRED", "Business name is required.");
        }
        let ownerId = null;
        let manageTokenHash = null;
        if (userId) {
            // Authenticated user
            ownerId = userId;
            manageTokenHash = null;
            oneTimeManageToken = null;
        }
        else {
            // Anonymous user: gets one-time manageToken
            oneTimeManageToken = generateManageToken();
            manageTokenHash = hashManageToken(oneTimeManageToken);
        }
        const baseSlug = slugify(input.name) || createFallbackBusinessSlug();
        let slug = baseSlug;
        for (let attempt = 0; attempt < 3; attempt++) {
            try {
                business = await prisma.business.create({
                    data: {
                        name: input.name.trim(),
                        slug,
                        description: input.description ?? null,
                        website: input.website ?? null,
                        contactEmail: input.contactEmail ?? null,
                        contactPhone: input.contactPhone ?? null,
                        categoryId: board.categoryId,
                        ownerId,
                        manageTokenHash,
                        country: "IN",
                        state: board.state ?? input.state ?? null,
                        status: "ACTIVE",
                    },
                });
                break;
            }
            catch (err) {
                if (err.code === "P2002") {
                    slug = createUniqueallbackSlug(baseSlug);
                    continue;
                }
                throw err;
            }
        }
        if (!business) {
            throw new AppError(500, "CREATION_FAILED", "Could not create business listing.");
        }
    }
    // 3. Resolve or Create Board Membership
    const membership = await prisma.boardMembership.upsert({
        where: {
            businessId_boardId: {
                businessId: business.id,
                boardId: board.id,
            },
        },
        update: {},
        create: {
            businessId: business.id,
            boardId: board.id,
            totalSpendPaise: 0n,
        },
    });
    // 4. Validate Minimum Bid
    // Entering a board requires at least board.minBidPaise (₹200 National / ₹100 State).
    // Subsequent top-ups on the same board require at least board.bidIncrementPaise (₹1).
    const currentSpend = membership.totalSpendPaise;
    if (currentSpend === 0n) {
        if (input.amountPaise < board.minBidPaise) {
            throw new AppError(400, "BID_AMOUNT_TOO_LOW", `Minimum initial bid for this board is ₹${paiseToInr(board.minBidPaise)}.`, { minimumAdditionalPaise: board.minBidPaise.toString() });
        }
    }
    else if (input.amountPaise < board.bidIncrementPaise) {
        throw new AppError(400, "BID_AMOUNT_TOO_LOW", `Minimum bid increment is ₹${paiseToInr(board.bidIncrementPaise)}.`, { minimumAdditionalPaise: board.bidIncrementPaise.toString() });
    }
    // 5. Create Payment record in Postgres
    const idempotencyKey = input.idempotencyKey || `bid_${randomUUID()}`;
    const payment = await prisma.payment.create({
        data: {
            businessId: business.id,
            membershipId: membership.id,
            initiatedById: userId ?? null,
            provider: "razorpay",
            idempotencyKey,
            amountPaise: input.amountPaise,
            currency: "INR",
            status: "CREATED",
            expiresAt: paymentExpiry(),
        },
    });
    // 6. Create Razorpay order
    let providerOrderId;
    try {
        const amountNumber = Number(input.amountPaise);
        if (!Number.isSafeInteger(amountNumber) || amountNumber <= 0) {
            throw new AppError(400, "INVALID_AMOUNT", "Bid amount exceeds safe gateway range.");
        }
        const razorpay = getRazorpayClient();
        const order = await razorpay.orders.create({
            amount: amountNumber,
            currency: "INR",
            receipt: `bid_${payment.id.slice(0, 20)}`,
            notes: {
                paymentId: payment.id,
                businessId: business.id,
                boardId: board.id,
            },
        });
        providerOrderId = order.id;
    }
    catch (err) {
        if (env.NODE_ENV === "test") {
            logger.warn({ err }, "Razorpay API bypassed in test mode; using synthetic order ID");
            providerOrderId = `order_test_${randomUUID().replace(/-/g, "").slice(0, 14)}`;
        }
        else {
            logger.error({ err, paymentId: payment.id }, "Razorpay order creation failed");
            await prisma.payment.update({
                where: { id: payment.id },
                data: { status: "FAILED", failureReason: "Razorpay order creation failed" },
            });
            throw new AppError(502, "PAYMENT_GATEWAY_ERROR", "Unable to initialize payment with Razorpay. Please try again.");
        }
    }
    await prisma.payment.update({
        where: { id: payment.id },
        data: {
            providerOrderId,
            status: "PENDING",
        },
    });
    return {
        paymentId: payment.id,
        orderId: providerOrderId,
        keyId: env.RAZORPAY_KEY_ID,
        amountPaise: input.amountPaise.toString(),
        currency: "INR",
        businessId: business.id,
        boardId: board.id,
        manageToken: oneTimeManageToken ?? undefined, // returned once!
    };
}
export async function getBidQuote(boardId, input) {
    const board = await prisma.board.findUnique({
        where: { id: boardId },
        select: {
            id: true,
            key: true,
            name: true,
            scope: true,
            state: true,
            status: true,
            minBidPaise: true,
            bidIncrementPaise: true,
        },
    });
    if (!board) {
        throw new AppError(404, "BOARD_NOT_FOUND", "Board not found.");
    }
    let businessId = input.businessId;
    if (!businessId && input.manageToken) {
        const tokenHash = hashManageToken(input.manageToken);
        const biz = await prisma.business.findUnique({
            where: { manageTokenHash: tokenHash },
            select: { id: true },
        });
        if (biz)
            businessId = biz.id;
    }
    let currentSpend = 0n;
    let business = null;
    if (businessId) {
        const membership = await prisma.boardMembership.findUnique({
            where: {
                businessId_boardId: {
                    businessId,
                    boardId,
                },
            },
            include: {
                business: {
                    select: { id: true, name: true, slug: true, status: true },
                },
            },
        });
        if (membership) {
            currentSpend = membership.totalSpendPaise;
            business = membership.business;
        }
    }
    const competitor = await prisma.boardMembership.findFirst({
        where: {
            boardId,
            ...(businessId ? { businessId: { not: businessId } } : {}),
            totalSpendPaise: { gt: 0n },
            business: { status: "ACTIVE" },
        },
        orderBy: [
            { totalSpendPaise: "desc" },
            { lastBidAt: "asc" },
            { id: "asc" },
        ],
        select: {
            id: true,
            totalSpendPaise: true,
            business: {
                select: { id: true, name: true, slug: true },
            },
        },
    });
    let minimumAdditional = 0n;
    if (currentSpend === 0n) {
        minimumAdditional = board.minBidPaise;
    }
    if (competitor) {
        const targetSpend = competitor.totalSpendPaise + board.bidIncrementPaise;
        const additionalRequired = targetSpend > currentSpend ? targetSpend - currentSpend : 0n;
        if (additionalRequired > minimumAdditional) {
            minimumAdditional = additionalRequired;
        }
    }
    const alreadyLeading = competitor === null || currentSpend > competitor.totalSpendPaise;
    return {
        board: {
            id: board.id,
            key: board.key,
            name: board.name,
            scope: board.scope,
            state: board.state,
        },
        business: business ? { id: business.id, name: business.name } : null,
        currentSpend: {
            paise: currentSpend.toString(),
            inr: paiseToInr(currentSpend),
        },
        competitor: competitor
            ? {
                businessId: competitor.business.id,
                businessName: competitor.business.name,
                totalSpend: {
                    paise: competitor.totalSpendPaise.toString(),
                    inr: paiseToInr(competitor.totalSpendPaise),
                },
            }
            : null,
        alreadyLeading,
        minimumAdditionalBid: {
            paise: minimumAdditional.toString(),
            inr: paiseToInr(minimumAdditional),
        },
        rules: {
            minimumFirstBidPaise: board.minBidPaise.toString(),
            bidIncrementPaise: board.bidIncrementPaise.toString(),
        },
        generatedAt: new Date().toISOString(),
    };
}
/**
 * Leaderboard read model served from Redis in O(log N)
 */
export async function getLeaderboard(boardId, limit = 50) {
    const board = await prisma.board.findUnique({
        where: { id: boardId },
        select: {
            id: true,
            key: true,
            name: true,
            scope: true,
            state: true,
            status: true,
            minBidPaise: true,
            bidIncrementPaise: true,
        },
    });
    if (!board || board.status !== "ACTIVE") {
        throw new AppError(404, "BOARD_NOT_FOUND", "Board not found.");
    }
    // Read top ranks from Redis Sorted Set in O(log N)
    const redisEntries = await getTopRankings(board.id, limit);
    if (redisEntries.length === 0) {
        return {
            board: {
                id: board.id,
                key: board.key,
                name: board.name,
                scope: board.scope,
                state: board.state,
                minBidPaise: board.minBidPaise.toString(),
                bidIncrementPaise: board.bidIncrementPaise.toString(),
            },
            entries: [],
        };
    }
    // Fetch business & membership details for the top ranking businesses
    const businessIds = redisEntries.map((e) => e.businessId);
    const memberships = await prisma.boardMembership.findMany({
        where: {
            boardId: board.id,
            businessId: { in: businessIds },
        },
        include: {
            business: {
                select: {
                    id: true,
                    name: true,
                    slug: true,
                    website: true,
                    description: true,
                    status: true,
                },
            },
        },
    });
    const activeMemberships = memberships
        .filter((m) => m.business.status === "ACTIVE" && m.totalSpendPaise > 0n)
        .sort((a, b) => {
        if (b.totalSpendPaise !== a.totalSpendPaise) {
            return b.totalSpendPaise > a.totalSpendPaise ? 1 : -1;
        }
        const aTime = a.lastBidAt?.getTime() ?? Number.MAX_SAFE_INTEGER;
        const bTime = b.lastBidAt?.getTime() ?? Number.MAX_SAFE_INTEGER;
        return aTime - bTime;
    });
    if (activeMemberships.length < redisEntries.length) {
        void reconcileBoardLeaderboard(board.id);
    }
    const entries = activeMemberships.map((m, idx) => ({
        rank: idx + 1,
        business: {
            id: m.business.id,
            name: m.business.name,
            slug: m.business.slug,
            website: m.business.website,
            description: m.business.description,
        },
        totalSpend: {
            paise: m.totalSpendPaise.toString(),
            inr: paiseToInr(m.totalSpendPaise),
        },
        lastBidAt: m.lastBidAt?.toISOString() ?? null,
    }));
    return {
        board: {
            id: board.id,
            key: board.key,
            name: board.name,
            scope: board.scope,
            state: board.state,
            minBidPaise: board.minBidPaise.toString(),
            bidIncrementPaise: board.bidIncrementPaise.toString(),
        },
        entries,
    };
}
