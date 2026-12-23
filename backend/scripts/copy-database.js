// Copies this computer's database and uploaded files into an empty hosted
// database. Source: backend/.env. Target: DB_* values in backend/.env.live.
const fs = require("node:fs/promises");
const path = require("node:path");
const dotenv = require("dotenv");
const mysql = require("mysql2/promise");
const { databaseOptions } = require("../src/config/database-options");

// Sessions, reset links and queued email are never copied: they would sign
// people in, or email customers again, from the new server.
const tables = [
  "nw_users",
  "nw_submissions",
  "nw_vehicles",
  "nw_images",
  "nw_documents",
  "nw_leads",
  "nw_test_drives",
  "nw_favourites",
  "nw_history",
  "nw_audit",
  "nw_settings",
  "nw_offers",
  "nw_blog_posts",
  "nw_blog_media",
  "nw_blog_media_refs",
];
const PART_BYTES = 1024 * 1024;
const isLocal = (host) => ["127.0.0.1", "localhost", "::1"].includes(host);
// Keep every value exactly as stored; JSON would otherwise be parsed.
const typeCast = (field, next) =>
  field.type === "JSON" ? field.string("utf8") : next();

// Asks for the password without showing it, so it never has to be saved in a file.
function askPassword(prompt) {
  return new Promise((resolve, reject) => {
    if (!process.stdin.isTTY)
      return reject(new Error("Run this in Terminal to enter the password."));
    let value = "";
    process.stdout.write(prompt);
    process.stdin.setRawMode(true).setEncoding("utf8").resume();
    process.stdin.on("data", function read(chunk) {
      for (const character of chunk) {
        if (character === "\u0003") process.exit(130);
        if (character === "\r" || character === "\n") {
          process.stdin.off("data", read).setRawMode(false).pause();
          process.stdout.write("\n");
          return resolve(value.trim());
        }
        if (character === "\u007f") value = value.slice(0, -1);
        else value += character;
      }
    });
  });
}

// The new server creates its tables when it starts, a few minutes after a push.
async function waitForTables(target, attempts = 90, pause = 10000) {
  for (let attempt = 0; attempt < attempts; attempt++) {
    const [[row]] = await target.query(
      "SELECT COUNT(*) AS total FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='nw_files'",
    );
    if (Number(row.total)) return;
    if (!attempt)
      console.log(
        "Waiting for the new version to go live (up to 15 minutes)...",
      );
    await new Promise((resolve) => setTimeout(resolve, pause));
  }
  throw new Error(
    "The new version is not live yet. Check the deploy in Render, then run this again.",
  );
}

async function copyDatabase(source, target, storage, log = console.log) {
  const [[{ total }]] = await target.query(
    "SELECT COUNT(*) AS total FROM nw_users",
  );
  if (total)
    throw new Error(
      "The target database already has accounts, so nothing was copied.",
    );
  await target.query("SET SESSION foreign_key_checks=0");
  const missing = [];
  await target.beginTransaction();
  try {
    for (const table of tables) {
      const [rows] = await source.query(`SELECT * FROM \`${table}\``);
      // Date columns report DEFAULT_GENERATED; only computed columns are skipped.
      const [columns] = await target.query(
        "SELECT COLUMN_NAME AS name FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME=? AND EXTRA NOT LIKE '%VIRTUAL GENERATED%' AND EXTRA NOT LIKE '%STORED GENERATED%'",
        [table],
      );
      await target.query(`DELETE FROM \`${table}\``);
      for (const row of rows) {
        const names = columns
          .map((column) => column.name)
          .filter((name) => name in row);
        await target.query(
          `INSERT INTO \`${table}\` (${names.map((name) => `\`${name}\``).join(",")}) VALUES (${names.map(() => "?").join(",")})`,
          names.map((name) => row[name]),
        );
      }
      log(`${table}: ${rows.length}`);
    }
    // Test listings must never appear on the live website.
    const [samples] = await target.query(
      "UPDATE nw_vehicles SET status='archived' WHERE JSON_UNQUOTE(JSON_EXTRACT(data,'$.is_sample'))='true' AND status<>'archived'",
    );
    log(`Sample listings hidden: ${samples.affectedRows}`);
    const [keys] = await target.query(
      "SELECT storage_key FROM nw_images UNION SELECT storage_key FROM nw_documents UNION SELECT storage_key FROM nw_blog_media",
    );
    let files = 0;
    for (const { storage_key: key } of keys)
      for (const name of [
        key,
        ...(key.endsWith(".webp") && !key.startsWith("blog-")
          ? [key.replace(".webp", ".thumb.webp")]
          : []),
      ]) {
        let bytes;
        try {
          bytes = await fs.readFile(path.join(storage, path.basename(name)));
        } catch (error) {
          if (error.code !== "ENOENT") throw error;
          if (name === key) missing.push(key);
          continue;
        }
        for (let part = 0; part * PART_BYTES < bytes.length; part++)
          await target.query(
            "INSERT INTO nw_files(storage_key,part,data) VALUES (?,?,?)",
            [
              name,
              part,
              bytes.subarray(part * PART_BYTES, (part + 1) * PART_BYTES),
            ],
          );
        files++;
      }
    await target.commit();
    log(`Files copied: ${files}. Files missing here: ${missing.length}`);
    return { files, missing };
  } catch (error) {
    await target.rollback().catch(() => {});
    throw error;
  }
}

if (require.main === module)
  (async () => {
    const root = path.resolve(__dirname, "..");
    const read = async (name) =>
      dotenv.parse(await fs.readFile(path.join(root, name)));
    let source, target;
    try {
      const from = await read(".env");
      const to = await read(".env.live").catch(() => {
        throw new Error(
          "Create backend/.env.live with the new database's DB_* values.",
        );
      });
      if (isLocal((to.DB_HOST || "").trim()) || !to.DB_HOST)
        throw new Error(
          "DB_HOST in backend/.env.live must be the hosted database.",
        );
      if (!to.DB_PASSWORD)
        to.DB_PASSWORD = await askPassword(
          "Paste the new database password, then press Enter (it stays hidden): ",
        );
      source = await mysql.createConnection({
        ...databaseOptions(from),
        typeCast,
      });
      target = await mysql.createConnection(databaseOptions(to));
      await target.query("SET time_zone='+00:00'");
      await waitForTables(target);
      await copyDatabase(
        source,
        target,
        path.resolve(root, "..", "backend", from.STORAGE_DIR || "./storage"),
      );
      console.log("Done. Your data is in the new database.");
    } catch (error) {
      console.error("Copy failed:", error.code || "", error.message);
      process.exitCode = 1;
    } finally {
      await source?.end();
      await target?.end();
    }
  })();
module.exports = { askPassword, copyDatabase, typeCast, waitForTables };
