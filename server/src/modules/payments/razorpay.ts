import Razorpay from "razorpay";

import { env } from "../../config/env.js";
import { AppError } from "../../lib/app-error.js";

let cachedClient: Razorpay | null = null;

export function getRazorpayClient(): Razorpay {
  if (!env.RAZORPAY_KEY_ID || !env.RAZORPAY_KEY_SECRET) {
    throw new AppError(
      503,
      "PAYMENT_NOT_CONFIGURED",
      "Razorpay credentials are not configured on the server."
    );
  }
  if (!cachedClient) {
    cachedClient = new Razorpay({
      key_id: env.RAZORPAY_KEY_ID,
      key_secret: env.RAZORPAY_KEY_SECRET,
    });
  }
  return cachedClient;
}
