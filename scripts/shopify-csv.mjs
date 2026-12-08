// Shopify product CSV:  node scripts/shopify-csv.mjs   (SITE_URL=https://… if the site lives somewhere else)
//
// Writes shopify-products.csv (Shopify's product import format) for every product page in site/products/:
// options Colour × Size, MAD prices from the site's catalog, sold-out sizes with 0 in stock, every photo of every
// colour (each variant shows its colour's front photo). Images are the live site's own files: deploy first, then import.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PREFIX, OPTIONS } from "./shopify.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SITE = path.join(ROOT, "site");
const SITE_URL = (process.env.SITE_URL || "https://halcy.elmehdii.workers.dev").replace(/\/$/, "");
const VENDOR = "Halcy by El Mehdi";

const decode = (s) => s.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&nbsp;/g, " ");
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const lines = (html) => html.slice(html.indexOf("<main"), html.indexOf("</main>"))
  .replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<svg[\s\S]*?<\/svg>/g, "").replace(/<[^>]+>/g, "\n")
  .split("\n").map((s) => decode(s.trim())).filter(Boolean);
const between = (t, a, b) => { const i = t.indexOf(a), j = t.indexOf(b, i + 1); return i >= 0 && j > i ? t.slice(i + 1, j) : []; };
const json = (html, id) => JSON.parse(new RegExp(`<script type="application/json" id="${id}">([\\s\\S]*?)</script>`).exec(html)[1]);

// shop cards: type, fit, list position (for the SKU) per product
const shop = fs.readFileSync(path.join(SITE, "shop", "index.html"), "utf8");
const cards = {};
for (const [, attrs] of shop.matchAll(/<div class="it" ([^>]*data-h="[^"]+"[^>]*)>/g)) {
  const a = Object.fromEntries([...attrs.matchAll(/data-([a-z]+)(?:="([^"]*)")?/g)].map((m) => [m[1], decode(m[2] || "")]));
  cards[a.h] = a;
}

const HEAD = ["Handle", "Title", "Body (HTML)", "Vendor", "Product Category", "Type", "Tags", "Published",
  "Option1 Name", "Option1 Value", "Option2 Name", "Option2 Value", "Option3 Name", "Option3 Value",
  "Variant SKU", "Variant Grams", "Variant Inventory Tracker", "Variant Inventory Qty", "Variant Inventory Policy",
  "Variant Fulfillment Service", "Variant Price", "Variant Compare At Price", "Variant Requires Shipping", "Variant Taxable",
  "Variant Barcode", "Image Src", "Image Position", "Image Alt Text", "Gift Card", "SEO Title", "SEO Description",
  "Variant Image", "Variant Weight Unit", "Cost per item", "Status"];
const rows = [];
let products = 0, variants = 0, images = 0;

for (const dir of fs.readdirSync(path.join(SITE, "products")).sort()) {
  const html = fs.readFileSync(path.join(SITE, "products", dir, "index.html"), "utf8");
  const p = json(html, "pdata"), cat = json(html, "cat").cat[p.h];
  const card = cards[p.h] || {};
  const t = lines(html);
  const desc = decode(/<meta name="description" content="([^"]*)"/.exec(html)?.[1] || "");
  const details = between(t, "Details", "Fabric and care");
  const fabric = between(t, "Fabric and care", "Where it is made");
  const made = between(t, "Where it is made", "Delivery and returns");
  let body = `<p>${esc(desc)}</p>`;
  if (details.length) body += `<ul>${details.map((d) => `<li>${esc(d)}</li>`).join("")}</ul>`;
  if (fabric.length) body += `<h3>Fabric and care</h3>${fabric.map((d) => `<p>${esc(d)}</p>`).join("")}`;
  if (made.length) body += `<h3>Where it is made</h3><p>${esc(made.join(" "))}</p>`;

  const colours = Object.keys(p.gallery);
  const imgs = colours.flatMap((c) => p.gallery[c].map((g) => ({ src: g.src, alt: g.alt, colour: c })));
  for (const i of imgs) if (!fs.existsSync(path.join(SITE, i.src))) throw new Error(`${p.h}: photo missing in site/: ${i.src}`);
  const vs = colours.flatMap((c) => p.sizes.map((s) => ({ c, s, sold: (p.sold[c] || []).includes(s), low: (p.low[c] || []).includes(s) })));
  const code = (s) => s.replace(/[^A-Z0-9]/gi, "").toUpperCase().slice(0, 4) || "OS";
  const sku = (v) => `HLC-${String(card.pos || products + 1).padStart(3, "0")}-${v.c.slice(0, 3).toUpperCase()}-${v.s === "One size" ? "OS" : code(v.s)}`;
  const front = Object.fromEntries(colours.map((c) => [c, p.gallery[c][0].src]));
  const tags = [cat.g === "women" ? "Women" : cat.g === "men" ? "Men" : "Unisex", card.type, card.fit, ...colours].filter(Boolean);

  const n = Math.max(vs.length, imgs.length);
  for (let i = 0; i < n; i++) {
    const r = Object.fromEntries(HEAD.map((h) => [h, ""]));
    r.Handle = PREFIX + p.h;
    if (i === 0) Object.assign(r, {
      Title: cat.t, "Body (HTML)": body, Vendor: VENDOR, Type: card.type || "", Tags: tags.join(", "), Published: "TRUE",
      "Option1 Name": OPTIONS.colour, "Option2 Name": OPTIONS.size, "Gift Card": "FALSE",
      "SEO Title": `${cat.t} · ${VENDOR}`, "SEO Description": desc, Status: "active",
    });
    const v = vs[i];
    if (v) Object.assign(r, {
      "Option1 Value": v.c, "Option2 Value": v.s, "Variant SKU": sku(v), "Variant Grams": "400", "Variant Inventory Tracker": "shopify",
      "Variant Inventory Qty": v.sold ? "0" : v.low ? "3" : "20", "Variant Inventory Policy": "deny", "Variant Fulfillment Service": "manual",
      "Variant Price": cat.p.toFixed(2), "Variant Requires Shipping": "TRUE", "Variant Taxable": "TRUE",
      "Variant Image": SITE_URL + front[v.c], "Variant Weight Unit": "g",
    });
    const img = imgs[i];
    if (img) Object.assign(r, { "Image Src": SITE_URL + img.src, "Image Position": String(i + 1), "Image Alt Text": img.alt });
    rows.push(r);
  }
  products++; variants += vs.length; images += imgs.length;
}

const cell = (s) => (/[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);
fs.writeFileSync(path.join(ROOT, "shopify-products.csv"), [HEAD, ...rows.map((r) => HEAD.map((h) => r[h]))].map((r) => r.map(cell).join(",")).join("\n") + "\n");
console.log(`shopify-products.csv: ${products} products, ${variants} variants, ${images} photos, ${rows.length} rows · photos on ${SITE_URL}`);
