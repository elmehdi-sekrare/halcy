// Build:  node scripts/build.mjs  →  dist/  (Cloudflare Workers static assets, see wrangler.toml)
//
// site/ is the finished static site (pages, scripts, styles, photos). The build copies it to dist/, writes the
// checkout script dist/shopify.js with the store settings (scripts/shopify-browser.js + SHOPIFY_STORE_DOMAIN and
// SHOPIFY_STOREFRONT_TOKEN from .env or the Cloudflare build variables) and the host files (_headers, robots.txt).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { shopifyEnv, API_VERSION, COUNTRY, PREFIX, OPTIONS } from "./shopify.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SRC = path.join(ROOT, "site");
const OUT = path.join(ROOT, "dist");

const env = shopifyEnv(ROOT);
// on Cloudflare a build without the store would deploy a shop that can't sell: stop, the last good deploy stays online
if (!env && process.env.WORKERS_CI) throw new Error("Set SHOPIFY_STORE_DOMAIN and SHOPIFY_STOREFRONT_TOKEN (Cloudflare → Settings → Build → Variables and secrets)");
const shop = env && { domain: env.domain, token: env.token, version: API_VERSION, country: COUNTRY, prefix: PREFIX, options: OPTIONS };

fs.rmSync(OUT, { recursive: true, force: true });
fs.cpSync(SRC, OUT, { recursive: true });
const browser = fs.readFileSync(path.join(ROOT, "scripts", "shopify-browser.js"), "utf8");
fs.writeFileSync(path.join(OUT, "shopify.js"), browser.replace("__HALCY_SHOP__", JSON.stringify(shop)));
fs.writeFileSync(path.join(OUT, "robots.txt"), "User-agent: *\nDisallow: /\n");
fs.writeFileSync(path.join(OUT, "_headers"), [
  "/*", "  X-Robots-Tag: noindex, nofollow", "  X-Content-Type-Options: nosniff", "  Referrer-Policy: strict-origin-when-cross-origin", "",
  "/shopify.js", "  Cache-Control: no-cache", "",
  "/_astro/*", "  Cache-Control: public, max-age=31536000, immutable", "",
  "/img/*", "  Cache-Control: public, max-age=604800", "",
].join("\n"));

let pages = 0, files = 0;
const count = (d) => { for (const f of fs.readdirSync(d, { withFileTypes: true })) f.isDirectory() ? count(path.join(d, f.name)) : f.name.endsWith(".html") ? pages++ : files++; };
count(OUT);
console.log(`dist/: ${pages} pages, ${files} files · checkout: ${shop ? `Shopify (${shop.domain})` : "not connected (no .env): the bag says so"}`);
