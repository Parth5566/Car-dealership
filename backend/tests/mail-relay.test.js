const { test } = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const {
  createMailRelay,
  relayPublicKey,
  useMailRelay,
} = require("../src/lib/mail-relay");
const secret = "isolated-mail-relay-secret-".repeat(3);
const config = { user: "sender@example.test", pass: "app-password" };
const message = {
  from: { name: "NCR Wheelz", address: config.user },
  to: "customer@example.test",
  subject: "Hello",
  text: "Text",
  html: "<p>Text</p>",
};

test("mail relay signs each message with a key only this API can produce", async () => {
  let sent;
  const relay = createMailRelay(config, {
    secret,
    site: "https://ncrwheelz.com",
    request: async (url, options) => {
      sent = { url: String(url), ...options };
      return Response.json({ accepted: ["customer@example.test"] });
    },
  });
  const info = await relay.sendMail(message);
  assert.deepEqual(info.accepted, ["customer@example.test"]);
  assert.equal(sent.url, "https://ncrwheelz.com/internal/mail");
  const verify = (key, body) =>
    crypto.verify(
      null,
      Buffer.from(body),
      crypto.createPublicKey({
        key: Buffer.from(key, "base64"),
        format: "der",
        type: "spki",
      }),
      Buffer.from(sent.headers["x-nw-signature"], "base64"),
    );
  assert.equal(verify(relayPublicKey(secret), sent.body), true);
  assert.equal(verify(relayPublicKey(secret), sent.body + " "), false);
  assert.equal(verify(relayPublicKey("another-secret"), sent.body), false);
  assert.ok(!relayPublicKey(secret).includes(secret));
});

test("mail relay reports delivery codes and is only automatic on Render", async () => {
  const relay = (request) =>
    createMailRelay(config, { secret, site: "https://ncrwheelz.com", request });
  await assert.rejects(
    relay(async () =>
      Response.json({ code: "EAUTH" }, { status: 502 }),
    ).sendMail(message),
    { code: "EAUTH" },
  );
  await assert.rejects(
    relay(async () => {
      throw new Error("offline");
    }).sendMail(message),
    { code: "ECONNECTION" },
  );
  assert.equal(useMailRelay({}), false);
  assert.equal(useMailRelay({ RENDER: "true" }), true);
  assert.equal(useMailRelay({ RENDER: "true", MAIL_RELAY: "off" }), false);
  assert.equal(useMailRelay({ MAIL_RELAY: "on" }), true);
});
