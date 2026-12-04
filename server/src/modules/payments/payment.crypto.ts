import { createHmac, timingSafeEqual } from "node:crypto";

import { env } from "../../config/env.js";

function safeCompare(expected: string, received: string): boolean {
  const expectedBuffer = Buffer.from(expected, "utf8");

  const receivedBuffer = Buffer.from(received, "utf8");

  if (expectedBuffer.length !== receivedBuffer.length) {
    return false;
  }
  return timingSafeEqual(expectedBuffer, receivedBuffer);
}

export function verifyCheckoutSignature(
  orderId: string,
  paymentId: string,
  signature: string
): boolean {
  if (!env.RAZORPAY_KEY_SECRET) return false;
  const message = `${orderId}|${paymentId}`;

  const expected = createHmac("sha256", env.RAZORPAY_KEY_SECRET)
    .update(message, "utf8")
    .digest("hex");

  return safeCompare(expected, signature);
}

export function verifyWebhookSignature(
  rawBody: Buffer,
  receivedSignature: string
): boolean {
  if (!env.RAZORPAY_WEBHOOK_SECRET) return false;
  const expected = createHmac("sha256", env.RAZORPAY_WEBHOOK_SECRET)
    .update(rawBody)
    .digest("hex");

  return safeCompare(expected, receivedSignature);
}
