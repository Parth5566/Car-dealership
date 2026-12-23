const fs = require("node:fs/promises");
const path = require("node:path");
const crypto = require("node:crypto");
const env = require("../config/env");
const { query } = require("../config/db");

// Hosts without a persistent disk lose uploads whenever they restart. With
// STORAGE_DRIVER=database the database keeps every file and the local storage
// directory is only a cache that refills on demand.
// Files are split because hosted databases cap the size of a single row.
const PART_BYTES = 1024 * 1024;
const local = (key) => path.join(env.storage, key);
const inDatabase = () => env.storageDriver === "database";

async function saveFile(key, buffer, db) {
  await fs.mkdir(env.storage, { recursive: true, mode: 0o700 });
  await fs.writeFile(local(key), buffer, { mode: 0o600, flag: "wx" });
  if (inDatabase()) await saveParts(key, buffer, db);
}
async function saveParts(key, buffer, db) {
  for (let part = 0; part * PART_BYTES < buffer.length; part++)
    await query(
      "INSERT INTO nw_files(storage_key,part,data) VALUES (?,?,?)",
      [key, part, buffer.subarray(part * PART_BYTES, (part + 1) * PART_BYTES)],
      db,
    );
}
async function removeFile(key) {
  await fs.rm(local(key), { force: true });
  if (inDatabase())
    await query("DELETE FROM nw_files WHERE storage_key=?", [key]);
}
// Returns the local path, restoring a missing file from the database first.
// The path may still not exist when the file was never stored.
async function filePath(key) {
  const target = local(key);
  if (!inDatabase() || (await exists(target))) return target;
  const parts = await query(
    "SELECT data FROM nw_files WHERE storage_key=? ORDER BY part",
    [key],
  );
  if (!parts.length) return target;
  await fs.mkdir(env.storage, { recursive: true, mode: 0o700 });
  // Rename into place so a concurrent request never reads a partial file.
  const temporary = `${target}.${crypto.randomUUID()}.tmp`;
  await fs.writeFile(temporary, Buffer.concat(parts.map((row) => row.data)), {
    mode: 0o600,
    flag: "wx",
  });
  await fs.rename(temporary, target);
  return target;
}
async function exists(target) {
  try {
    await fs.access(target);
    return true;
  } catch {
    return false;
  }
}
// Thumbnails fall back to the full photo when none was generated.
async function imagePath(key, thumbnail) {
  if (thumbnail) {
    const thumb = await filePath(key.replace(".webp", ".thumb.webp"));
    if (await exists(thumb)) return thumb;
  }
  return filePath(key);
}
module.exports = { saveFile, saveParts, removeFile, filePath, imagePath };
