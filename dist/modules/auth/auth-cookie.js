import { env } from "../../config/env.js";
const usesHttps = (env.FRONTEND_URL || env.CORS_ORIGIN)
    .toLowerCase()
    .includes("https://");
export const isSecureCookie = env.COOKIE_SECURE
    ? env.COOKIE_SECURE === "true"
    : env.NODE_ENV === "production" && usesHttps;
export const cookieSameSite = env.COOKIE_SAME_SITE ?? (isSecureCookie ? "none" : "lax");
export const REFRESH_COOKIE_NAME = isSecureCookie
    ? "__Host-INDIAbids_refresh"
    : "INDIAbids_refresh";
const refreshMaxAge = env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000;
export function setRefreshCookie(res, token) {
    res.cookie(REFRESH_COOKIE_NAME, token, {
        httpOnly: true,
        secure: isSecureCookie,
        sameSite: cookieSameSite,
        path: "/",
        maxAge: refreshMaxAge,
    });
}
export function clearRefreshCookie(res) {
    res.clearCookie(REFRESH_COOKIE_NAME, {
        httpOnly: true,
        secure: isSecureCookie,
        sameSite: cookieSameSite,
        path: "/",
    });
}
