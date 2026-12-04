import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
const SCRYPT_N = 16_384;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const KEY_LEN = 64;
function deriveScrypt(password, salt) {
    return new Promise((resolve, reject) => {
        scrypt(password, salt, KEY_LEN, { N: SCRYPT_N, r: SCRYPT_R, p: SCRYPT_P }, (err, derivedKey) => {
            if (err)
                reject(err);
            else
                resolve(derivedKey);
        });
    });
}
export async function hashPassword(password) {
    const salt = randomBytes(16);
    const derived = await deriveScrypt(password, salt);
    return `scrypt$${salt.toString("hex")}$${derived.toString("hex")}`;
}
export async function verifyPassword(passwordHash, password) {
    if (passwordHash.startsWith("scrypt$")) {
        const parts = passwordHash.split("$");
        if (parts.length !== 3)
            return false;
        const salt = Buffer.from(parts[1], "hex");
        const expected = Buffer.from(parts[2], "hex");
        if (salt.length === 0 || expected.length === 0)
            return false;
        const derived = await deriveScrypt(password, salt);
        if (derived.length !== expected.length)
            return false;
        return timingSafeEqual(derived, expected);
    }
    if (passwordHash.startsWith("$argon2")) {
        const argon2 = (await import("argon2")).default;
        return argon2.verify(passwordHash, password);
    }
    return false;
}
