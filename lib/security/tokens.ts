import crypto from "crypto";

/**
 * Generates a URL-safe random token (store ONLY the hash in DB).
 */
export function generateToken(bytes = 32) {
  return crypto.randomBytes(bytes).toString("base64url");
}

/**
 * Hashes a token so you never store the raw token in your database.
 */
export function hashToken(token: string) {
  return crypto.createHash("sha256").update(token).digest("hex");
}
