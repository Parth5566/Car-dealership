const crypto = require("node:crypto");

// Render's free plan blocks outgoing mail ports. There, messages are handed to
// the website (Vercel), which can reach Gmail. Requests are signed with a key
// derived from JWT_SECRET; the website reads the public half from this API, so
// no extra secret has to be configured anywhere.
const PKCS8 = Buffer.from("302e020100300506032b657004220420", "hex");
const audience = "ncr-wheelz-mail-relay";

function relayKey(secret) {
  const seed = crypto.createHmac("sha256", secret).update(audience).digest();
  return crypto.createPrivateKey({
    key: Buffer.concat([PKCS8, seed]),
    format: "der",
    type: "pkcs8",
  });
}
const relayPublicKey = (secret) =>
  crypto
    .createPublicKey(relayKey(secret))
    .export({ format: "der", type: "spki" })
    .toString("base64");

function useMailRelay(source = process.env) {
  if (source.MAIL_RELAY === "on") return true;
  return source.MAIL_RELAY !== "off" && source.RENDER === "true";
}

function createMailRelay(config, { secret, site, request = fetch }) {
  return {
    async sendMail({ from, to, replyTo, subject, text, html, messageId }) {
      const body = JSON.stringify({
        audience,
        issued_at: Date.now(),
        auth: { user: config.user, pass: config.pass },
        message: { from, to, replyTo, subject, text, html, messageId },
      });
      let response;
      try {
        response = await request(new URL("/internal/mail", site), {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "x-nw-signature": crypto
              .sign(null, Buffer.from(body), relayKey(secret))
              .toString("base64"),
          },
          body,
          redirect: "error",
          signal: AbortSignal.timeout(45000),
        });
      } catch {
        throw Object.assign(new Error("Mail relay unreachable"), {
          code: "ECONNECTION",
        });
      }
      const result = await response.json().catch(() => ({}));
      if (!response.ok)
        throw Object.assign(new Error("Mail relay refused the message"), {
          code: result.code || "EMAIL_DELIVERY_FAILED",
        });
      return { accepted: result.accepted || [] };
    },
    close() {},
  };
}
module.exports = { createMailRelay, relayPublicKey, useMailRelay };
