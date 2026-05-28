import crypto from "crypto";

const JWT_SECRET = process.env.JWT_SECRET || "timesheet-super-secret-key-2024";

function base64url(str: string): string {
  return Buffer.from(str)
    .toString("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}

function base64urlFromBuffer(buf: Buffer): string {
  return buf
    .toString("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}

export function signJwt(payload: Record<string, any>): string {
  const header = { alg: "HS256", typ: "JWT" };
  const encodedHeader = base64url(JSON.stringify(header));
  const encodedPayload = base64url(JSON.stringify(payload));
  
  const signTarget = `${encodedHeader}.${encodedPayload}`;
  const hmac = crypto.createHmac("sha256", JWT_SECRET);
  hmac.update(signTarget);
  const signature = base64urlFromBuffer(hmac.digest());
  
  return `${signTarget}.${signature}`;
}
