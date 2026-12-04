export const NATIONAL_MIN_BID_PAISE = 20000n; // ₹200
export const STATE_MIN_BID_PAISE = 10000n; // ₹100
export const DEFAULT_BID_INCREMENT_PAISE = 100n; // ₹1
export const INDIAN_STATES = [
    "Delhi",
    "Maharashtra",
    "Karnataka",
    "Tamil Nadu",
    "Telangana",
    "Gujarat",
    "Uttar Pradesh",
    "West Bengal",
    "Rajasthan",
    "Kerala",
    "Punjab",
    "Haryana",
    "Andhra Pradesh",
    "Madhya Pradesh",
    "Bihar",
    "Odisha",
    "Assam",
    "Goa",
    "Jharkhand",
    "Chhattisgarh",
    "Uttarakhand",
    "Himachal Pradesh",
    "Jammu and Kashmir",
    "Chandigarh",
    "Puducherry",
    "Tripura",
    "Meghalaya",
    "Manipur",
    "Nagaland",
    "Arunachal Pradesh",
    "Mizoram",
    "Sikkim",
    "Ladakh",
    "Andaman and Nicobar Islands",
    "Dadra and Nagar Haveli and Daman and Diu",
    "Lakshadweep",
];
export function slugifyStateName(state) {
    return state
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");
}
const STATE_BY_SLUG = new Map(INDIAN_STATES.map((state) => [slugifyStateName(state), state]));
/**
 * Resolves user or board-key input to the canonical Indian State/UT name,
 * or returns null if it does not match any of the 36 official States/UTs.
 */
export function resolveCanonicalState(raw) {
    const normalized = slugifyStateName(raw);
    if (!normalized)
        return null;
    return STATE_BY_SLUG.get(normalized) ?? null;
}
