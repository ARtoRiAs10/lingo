import pino from "pino";
/** Structured server logging. Redacts secrets/signatures — never log raw
 *  webhook signatures, card data, or env values. */
export const logger = pino({
  level: process.env.LOG_LEVEL ?? "info",
  redact: { paths: ["*.signature","*.secret","*.password","*.authorization","req.headers.authorization","req.headers['x-razorpay-signature']"], censor: "[redacted]" },
  base: undefined,
});
export function logError(msg: string, err?: unknown, meta?: Record<string,unknown>) {
  logger.error({ err: err instanceof Error ? { message: err.message, stack: err.stack } : err, ...meta }, msg);
}
