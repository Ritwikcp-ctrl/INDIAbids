import { getAllowedOrigins, getRequestOrigin } from "../config/env.js";
import { AppError } from "../lib/app-error.js";
const allowedOrigins = getAllowedOrigins();
function isAllowedRequestOrigin(req, candidateOrigin) {
    const normalized = candidateOrigin.trim().replace(/\/+$/, "");
    if (allowedOrigins.includes(normalized)) {
        return true;
    }
    const sameRequestOrigin = getRequestOrigin({
        get: (name) => req.get(name),
        protocol: req.protocol,
    });
    return Boolean(sameRequestOrigin && normalized === sameRequestOrigin);
}
export function requireSameOrigin(req, res, next) {
    const origin = req.get("origin")?.trim().replace(/\/+$/, "");
    if (!origin) {
        const referer = req.get("referer");
        if (referer) {
            try {
                const refOrigin = new URL(referer).origin;
                if (!isAllowedRequestOrigin(req, refOrigin)) {
                    next(new AppError(403, "INVALID_ORIGIN", "Request origin is not allowed."));
                    return;
                }
            }
            catch {
                next(new AppError(403, "INVALID_ORIGIN", "Invalid referer header."));
                return;
            }
        }
        next();
        return;
    }
    if (!isAllowedRequestOrigin(req, origin)) {
        next(new AppError(403, "INVALID_ORIGIN", "Request origin is not allowed."));
        return;
    }
    next();
}
