// Store check:  node scripts/shopify-check.mjs   (after importing shopify-products.csv)
// For every product page, asks the store (Storefront API, the same token the site uses) for the product and checks
// that each Colour × Size of the site has a variant with the site's price. Exit code 1 if anything is missing.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { shopifyEnv, storefront, COUNTRY, PREFIX, OPTIONS } from "./shopify.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SITE = path.join(ROOT, "site");
const env = shopifyEnv(ROOT);
if (!env) throw new Error("Set SHOPIFY_STORE_DOMAIN and SHOPIFY_STOREFRONT_TOKEN (in .env)");
const Q = `query P($h: String!, $country: CountryCode) @inContext(country: $country) { product(handle: $h) { title variants(first: 250) { nodes { availableForSale price { amount currencyCode } selectedOptions { name value } } } } }`;

const problems = [];
let ok = 0, sold = 0;
for (const dir of fs.readdirSync(path.join(SITE, "products")).sort()) {
  const html = fs.readFileSync(path.join(SITE, "products", dir, "index.html"), "utf8");
  const p = JSON.parse(/id="pdata">([\s\S]*?)<\/script>/.exec(html)[1]);
  const price = JSON.parse(/id="cat">([\s\S]*?)<\/script>/.exec(html)[1]).cat[p.h].p;
  const { product } = await storefront(env, Q, { h: PREFIX + p.h, country: COUNTRY });
  if (!product) { problems.push(`${PREFIX + p.h}: not in the store (imported? active on the Headless / Online Store channel?)`); continue; }
  const opt = (v, n) => v.selectedOptions.find((o) => o.name === n)?.value;
  for (const c of Object.keys(p.gallery)) for (const s of p.sizes) {
    const v = product.variants.nodes.find((v) => opt(v, OPTIONS.colour) === c && opt(v, OPTIONS.size) === s);
    if (!v) { problems.push(`${p.h}: no variant ${c} / ${s}`); continue; }
    if (Number(v.price.amount) !== price) problems.push(`${p.h} ${c} / ${s}: store ${v.price.amount} ${v.price.currencyCode}, site ${price} MAD`);
    v.availableForSale ? ok++ : sold++;
  }
}
console.log(`${env.domain}: ${ok} variants for sale, ${sold} sold out (as on the site)`);
if (problems.length) { console.error(problems.slice(0, 40).join("\n")); process.exitCode = 1; }
