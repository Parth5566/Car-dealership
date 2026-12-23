const { test, after } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const storage = require("node:fs").mkdtempSync(
  path.join(os.tmpdir(), "ncr-file-store-"),
);
process.env.JWT_SECRET = "isolated-file-store-secret-".repeat(3);
process.env.STORAGE_DIR = storage;
process.env.STORAGE_DRIVER = "database";
const database = require("../src/config/db");
let rows = [];
database.pool.execute = async (sql, values) => {
  if (sql.startsWith("INSERT INTO nw_files"))
    rows.push({
      key: values[0],
      part: values[1],
      data: Buffer.from(values[2]),
    });
  else if (sql.startsWith("DELETE FROM nw_files"))
    rows = rows.filter((row) => row.key !== values[0]);
  else if (sql.startsWith("SELECT data FROM nw_files"))
    return [
      rows
        .filter((row) => row.key === values[0])
        .sort((a, b) => a.part - b.part),
    ];
  else throw new Error("Unexpected query: " + sql);
  return [{}];
};
const store = require("../src/lib/file-store");
after(async () => {
  await fs.rm(storage, { recursive: true, force: true });
  await database.pool.end();
});

test("database storage restores uploads after the local disk is wiped", async () => {
  const photo = Buffer.alloc(2.5 * 1024 * 1024, 7);
  await store.saveFile("photo.webp", photo);
  await store.saveFile("photo.thumb.webp", Buffer.from("thumb"));
  assert.equal(rows.filter((row) => row.key === "photo.webp").length, 3);
  for (const name of await fs.readdir(storage))
    await fs.rm(path.join(storage, name));
  const restored = await Promise.all([
    store.imagePath("photo.webp", false),
    store.imagePath("photo.webp", false),
  ]);
  for (const file of restored)
    assert.ok((await fs.readFile(file)).equals(photo));
  assert.equal(
    await fs.readFile(await store.imagePath("photo.webp", true), "utf8"),
    "thumb",
  );
  assert.deepEqual((await fs.readdir(storage)).sort(), [
    "photo.thumb.webp",
    "photo.webp",
  ]);
  await store.removeFile("photo.webp");
  assert.equal(rows.length, 1);
  await assert.rejects(fs.access(await store.filePath("photo.webp")));
});
