import { createPublicKey, verify } from "node:crypto";
import nodemailer from "nodemailer";
import { base } from "@/lib/server";

// Sends mail for the API, whose free host blocks mail ports. Only requests
// signed by our own API are accepted; see backend/src/lib/mail-relay.js.
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 40;
const reply = (status: number, body: object) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(request: Request) {
  const raw = await request.text();
  const signature = request.headers.get("x-nw-signature") || "";
  if (!signature || raw.length > 200000)
    return reply(403, { code: "FORBIDDEN" });
  try {
    const response = await fetch(base + "/api/v1/mail-key", {
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });
    const { key } = await response.json();
    const trusted = verify(
      null,
      Buffer.from(raw),
      createPublicKey({
        key: Buffer.from(key, "base64"),
        format: "der",
        type: "spki",
      }),
      Buffer.from(signature, "base64"),
    );
    if (!trusted) return reply(403, { code: "FORBIDDEN" });
  } catch {
    return reply(503, { code: "ECONNECTION" });
  }
  const { audience, issued_at, auth, message } = JSON.parse(raw);
  if (
    audience !== "ncr-wheelz-mail-relay" ||
    Math.abs(Date.now() - issued_at) > 120000
  )
    return reply(403, { code: "FORBIDDEN" });
  const transport = nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    auth: { user: auth.user, pass: auth.pass },
    tls: { minVersion: "TLSv1.2", rejectUnauthorized: true },
    connectionTimeout: 15000,
    greetingTimeout: 10000,
    socketTimeout: 20000,
    disableFileAccess: true,
    disableUrlAccess: true,
  });
  try {
    const info = await transport.sendMail({
      from: message.from,
      to: message.to,
      replyTo: message.replyTo,
      subject: message.subject,
      text: message.text,
      html: message.html,
      messageId: message.messageId,
    });
    return reply(200, { accepted: info.accepted });
  } catch (error) {
    // Codes only: SMTP responses can contain addresses and account details.
    return reply(502, {
      code: (error as { code?: string }).code || "EMAIL_DELIVERY_FAILED",
    });
  } finally {
    transport.close();
  }
}
