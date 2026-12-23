// Creates a private password reset link for an account on the live website,
// for when reset emails do not arrive. Uses the database in backend/.env.live.
const fs = require("node:fs");
const path = require("node:path");
const dotenv = require("dotenv");
const { askPassword } = require("./copy-database");
(async () => {
  try {
    const live = dotenv.parse(
      fs.readFileSync(path.resolve(__dirname, "../.env.live")),
    );
    if (!live.DB_PASSWORD)
      live.DB_PASSWORD = await askPassword(
        "Paste the TiDB database password, then press Enter (it stays hidden): ",
      );
    // Values set here take priority over backend/.env.
    Object.assign(process.env, live, {
      APP_ORIGIN: "https://ncrwheelz.com",
      DB_SSL_CA: "",
      DB_SSL_CA_FILE: "",
    });
    require("./reset-link");
  } catch (error) {
    console.error(error.code || error.message);
    process.exitCode = 1;
  }
})();
