/**
 * Run a Prisma CLI command with the maintenance superuser.
 *
 * The web app connects as the least-privilege `paavai_app` role (DATABASE_URL).
 * Schema migrations need DDL rights, so this wrapper swaps in
 * DATABASE_ADMIN_URL only for CLI commands. It never affects the running site.
 *
 * Usage: node prisma/admin-cli.cjs migrate deploy
 */
const { spawnSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");

const envPath = path.join(__dirname, "..", ".env");
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const match = /^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/.exec(line);
    if (!match) continue;
    const [, key, raw] = match;
    if (process.env[key] === undefined) {
      process.env[key] = raw.replace(/^["']|["']$/g, "");
    }
  }
}

if (!process.env.DATABASE_ADMIN_URL) {
  console.error("DATABASE_ADMIN_URL is not set in .env.");
  process.exit(1);
}
process.env.DATABASE_URL = process.env.DATABASE_ADMIN_URL;

const cli = require.resolve("prisma/build/index.js");
const result = spawnSync(
  process.execPath,
  [cli, ...process.argv.slice(2)],
  { stdio: "inherit", env: process.env },
);
process.exit(result.status ?? 1);
