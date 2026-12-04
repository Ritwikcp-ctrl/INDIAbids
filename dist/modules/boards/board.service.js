import { Prisma } from "../../generated/prisma/client.js";
import { prisma } from "../../lib/prisma.js";
import { AppError } from "../../lib/app-error.js";
import { createBoardKey } from "./board-key.js";
import { DEFAULT_BID_INCREMENT_PAISE, NATIONAL_MIN_BID_PAISE, resolveCanonicalState, STATE_MIN_BID_PAISE, } from "./india-states.js";
const boardSelect = {
    id: true,
    key: true,
    name: true,
    scope: true,
    country: true,
    state: true,
    city: true,
    minBidPaise: true,
    bidIncrementPaise: true,
    status: true,
    category: {
        select: {
            id: true,
            name: true,
            slug: true,
        },
    },
    createdAt: true,
    updatedAt: true,
};
export async function createfBoard(input) {
    const category = await prisma.category.findUnique({
        where: {
            id: input.categoryId,
        },
        select: {
            id: true,
            name: true,
            slug: true,
        },
    });
    if (!category) {
        throw new AppError(404, "CATEGORY_NOT_FOUND", "Selected category does not exist.");
    }
    const canonicalState = input.state
        ? resolveCanonicalState(input.state)
        : undefined;
    if (input.state && !canonicalState) {
        throw new AppError(400, "INVALID_STATE", `Unsupported Indian state/UT '${input.state}'.`);
    }
    const key = createBoardKey({
        categorySlug: category.slug,
        country: input.country,
        state: canonicalState ?? undefined,
        city: input.city,
    });
    const isNational = !canonicalState && !input.city;
    const name = input.city
        ? `${category.name} - ${input.city}`
        : canonicalState
            ? `${category.name} - ${canonicalState}`
            : `${category.name} - National`;
    try {
        return await prisma.board.create({
            data: {
                categoryId: category.id,
                key,
                name,
                scope: isNational ? "NATIONAL" : "STATE",
                country: input.country,
                state: canonicalState ?? null,
                city: input.city ?? null,
                minBidPaise: isNational ? NATIONAL_MIN_BID_PAISE : STATE_MIN_BID_PAISE,
                bidIncrementPaise: DEFAULT_BID_INCREMENT_PAISE,
                status: "ACTIVE",
            },
            select: boardSelect,
        });
    }
    catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError &&
            error.code === "P2002") {
            throw new AppError(409, "BOARD_ALREADY_EXIST", `Board "${name}" already exists.`);
        }
        if (error instanceof Prisma.PrismaClientKnownRequestError &&
            error.code === "P2003") {
            throw new AppError(404, "CATEGORY_NOT_FOUND", "Selected category does not exist. ");
        }
        throw error;
    }
}
export async function listBoards(query) {
    return prisma.board.findMany({
        where: {
            status: "ACTIVE",
            ...(query.scope ? { scope: query.scope } : {}),
            ...(query.category
                ? {
                    category: {
                        slug: query.category,
                    },
                }
                : {}),
            ...(query.state
                ? {
                    state: {
                        equals: query.state,
                        mode: "insensitive",
                    },
                }
                : {}),
            ...(query.city
                ? {
                    city: {
                        equals: query.city,
                        mode: "insensitive",
                    },
                }
                : {}),
        },
        orderBy: {
            name: "asc",
        },
        select: boardSelect,
    });
}
export async function getBoardByKey(key) {
    const existing = await prisma.board.findUnique({
        where: { key },
        select: boardSelect,
    });
    if (existing) {
        if (existing.status !== "ACTIVE") {
            throw new AppError(404, "BOARD_NOT_FOUND", "Board not found.");
        }
        return existing;
    }
    // Attempt auto-resolution from key (handles multi-word states like madhya-pradesh)
    const isNational = key.endsWith("-national");
    const categories = await prisma.category.findMany({
        select: { id: true, name: true, slug: true },
    });
    const matchedCategory = isNational
        ? categories.find((c) => `${c.slug}-national` === key)
        : categories
            .filter((c) => key.startsWith(`${c.slug}-`))
            .sort((a, b) => b.slug.length - a.slug.length)[0];
    if (!matchedCategory) {
        throw new AppError(404, "BOARD_NOT_FOUND", "Board not found.");
    }
    const statePart = isNational
        ? null
        : key.slice(matchedCategory.slug.length + 1).trim();
    if (!isNational && !statePart) {
        throw new AppError(404, "BOARD_NOT_FOUND", "Board not found.");
    }
    const stateName = isNational
        ? null
        : resolveCanonicalState(statePart || "");
    if (!isNational && !stateName) {
        throw new AppError(404, "BOARD_NOT_FOUND", "Board not found.");
    }
    return prisma.board.upsert({
        where: { key },
        update: {},
        create: {
            categoryId: matchedCategory.id,
            key,
            name: isNational
                ? `${matchedCategory.name} - National`
                : `${matchedCategory.name} - ${stateName}`,
            scope: isNational ? "NATIONAL" : "STATE",
            state: stateName,
            country: "IN",
            minBidPaise: isNational ? NATIONAL_MIN_BID_PAISE : STATE_MIN_BID_PAISE,
            bidIncrementPaise: DEFAULT_BID_INCREMENT_PAISE,
            status: "ACTIVE",
        },
        select: boardSelect,
    });
}
export function hasPrismaErrorCode(error) {
    return (typeof error === "object" &&
        error !== null &&
        "code" in error &&
        typeof error.code === "string");
}
