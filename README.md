<div align="center">

# Halcy by El Mehdi<sup>●</sup>

### A calm clothing store: 100 pieces in nine colours, real filters, a bag and Shopify checkout

Everyday clothes for women and men, shown in nine colours that all go together. Filter the shop by colour, size,
type, fit, price and fabric, switch colours on a product and watch the photos change, fill the bag and check out
through Shopify. Prices in MAD, fully responsive, served as static files on Cloudflare.

[![Live demo](https://img.shields.io/badge/Live_demo-halcy.elmehdii.workers.dev-111111?style=for-the-badge&logo=cloudflare&logoColor=white)](https://halcy.elmehdii.workers.dev)

![Cloudflare](https://img.shields.io/badge/Deployed_on-Cloudflare_Workers-F38020?style=flat-square&logo=cloudflare&logoColor=white)
![Shopify](https://img.shields.io/badge/Checkout-Shopify_Storefront_API-7AB55C?style=flat-square&logo=shopify&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-ES_modules-F7DF1E?style=flat-square&logo=javascript&logoColor=black)
![Node](https://img.shields.io/badge/Node-20+-339933?style=flat-square&logo=node.js&logoColor=white)
![Responsive](https://img.shields.io/badge/Responsive-desktop_·_tablet_·_phone-111111?style=flat-square)

<br>

<a href="https://halcy.elmehdii.workers.dev"><img src="docs/hero.gif" alt="Halcy home page: the hero with five friends in calm colours, then scrolling into Nine colours and New this autumn" width="100%"></a>

</div>

<br>

## ✦ Highlights

- **100 products, 9 colours**: knitwear, shirts, trousers, denim, outerwear, dresses and accessories for women and men, each in the same nine colours (Oxblood, Chalk, Ecru, Oat, Sage, Stone, Harbour, Cocoa, Ink).
- **Shop filters**: colour, size, type, fit, price and fabric, sorting (featured, newest, price), removable filter chips and a live piece count.
- **Product pages**: colour swatches swap the whole gallery (front, back, full outfit, close up), a size picker that knows sold-out and low-stock sizes per colour, reviews you can filter and sort, and "Wear it with" suggestions.
- **Bag**: drawer with quantities, a free-shipping meter (free over 1500 MAD) and quick add from any product card; it is kept in the browser between visits.
- **Shopify checkout**: "Check out" finds each item's Shopify variant (product + colour + size), creates a cart with the Storefront API and opens Shopify's secure checkout. Sold-out or unknown items get a clear message instead.
- **Product CSV**: `npm run csv` writes the whole catalogue as a Shopify import file (710 variants, 624 photos, MAD prices, stock per size).
- **My details**: the brand reads **Halcy by El Mehdi**, the footer, help and about pages carry my email, phone, WhatsApp and address in Mohammedia, with the Built by El Mehdi badge and a footer credit.
- **Calm motion**: smooth scrolling and soft reveals, switched off for people who ask their system for reduced motion.

<br>

## ✦ Screenshots

<table>
  <tr>
    <td width="50%"><img src="docs/desktop-home.webp" alt="Home: Good clothes, calm colours"><p align="center"><b>Home</b>: good clothes, calm colours</p></td>
    <td width="50%"><img src="docs/desktop-shop.webp" alt="Shop: all hundred pieces with colour filters"><p align="center"><b>Shop</b>: 100 pieces, filters</p></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/desktop-products-everyday-tee-women.webp" alt="Product page: Everyday Tee in Chalk, 380 MAD"><p align="center"><b>Product</b>: colours, sizes, stock</p></td>
    <td width="50%"><img src="docs/desktop-about.webp" alt="About: Fewer, better everyday clothes"><p align="center"><b>About</b>: fewer, better</p></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/desktop-our-mills.webp" alt="Our mills: six family mills"><p align="center"><b>Our mills</b>: where it is made</p></td>
    <td width="50%"><img src="docs/phone.webp" alt="Home, shop and a product page on a phone"><p align="center"><b>Phone</b>: home, shop, product</p></td>
  </tr>
</table>

<br>

## ✦ Pages

| Page | What's there |
|---|---|
| Home `/` | Hero with "Shop the look", nine colours, new this autumn (women / men) and more |
| Shop `/shop/` | All 100 pieces + Women, Men, New in, Accessories and every category, with filters and sorting |
| Product `/products/<name>/` | 100 pages: gallery per colour, sizes and stock, details, fabric and care, reviews, wear it with |
| About · Our mills | The story, the nine colours, what we will not do, the six mills |
| Help | Delivery, returns, size guide, care and repairs, contact |
| Search · Account | Search across the catalogue, an account area with sample orders, addresses and repairs |
| Privacy · Terms | Legal pages |

<br>

## ✦ Stack

| | |
|---|---|
| **Site** | Pre-rendered static pages (HTML, CSS, JavaScript modules), Lenis smooth scrolling |
| **Checkout** | Shopify Storefront API (`cartCreate` → `checkoutUrl`), [`scripts/shopify-browser.js`](scripts/shopify-browser.js) |
| **Build** | [`scripts/build.mjs`](scripts/build.mjs): Node, no dependencies, `site/` → `dist/` + the checkout script with the store settings |
| **Hosting** | Cloudflare Workers, static assets ([`wrangler.toml`](wrangler.toml)) |

<br>

## ✦ Getting started

```bash
git clone https://github.com/elmehdi-sekrare/halcy.git
cd halcy
cp .env.example .env   # store domain + Storefront token (optional: without it the bag says checkout isn't connected)
npm start              # builds dist/ and serves it on http://localhost:5345
```

Node 20+. No packages to install.

| Command | What it does |
|---|---|
| `npm run build` | builds the site into `dist/` |
| `npm start` | build + local preview on port 5345 |
| `npm run csv` | writes `shopify-products.csv` (Shopify product import) |
| `npm run check-store` | checks that every product, colour and size is in the store at the site's price |

<br>

## ✦ Shopify

1. Shopify admin → **Settings → Apps → Develop apps** → create an app with the Storefront API (`unauthenticated_read_product_listings`, `unauthenticated_write_checkouts`) → copy the **Storefront access token**.
2. Put the store domain and token in `.env` (local) and in Cloudflare's build variables (below).
3. **Products → Import** → [`shopify-products.csv`](shopify-products.csv). The photos are downloaded from the live site, so deploy first.
4. `npm run check-store` → every variant found at the right price. The checkout works right away: it looks the variants up when the shopper checks out.

<br>

## ✦ Deploy

1. Cloudflare → **Workers & Pages → Create → Import a repository** → pick `halcy`, project name **halcy**.
2. Build command: leave empty. Deploy command: `npx wrangler deploy` ([`wrangler.toml`](wrangler.toml) runs the build and uploads `dist/`).
3. **Settings → Build → Variables and secrets**: `SHOPIFY_STORE_DOMAIN` and `SHOPIFY_STOREFRONT_TOKEN` (Text). The build stops without them, so a shop that can't sell never goes live.
4. **Deploy.** The site is live at `https://halcy.elmehdii.workers.dev`, and every push to `main` redeploys.

<br>

## ✦ Project structure

```
.
├── site/                  the site: pages, _astro/ scripts and styles, img/ photos, fonts
├── scripts/
│   ├── build.mjs          site/ → dist/ + shopify.js + headers
│   ├── shopify-browser.js checkout in the browser (variant lookup + cartCreate)
│   ├── shopify.mjs        store settings (API version, market, handles)
│   ├── shopify-csv.mjs    product CSV for Shopify
│   ├── shopify-check.mjs  store check after the import
│   └── serve.mjs          local preview server
├── shopify-products.csv   ready to import
├── docs/                  README images
└── wrangler.toml          Cloudflare build + deploy settings
```

<br>

## ✦ Contact

**El Mehdi Sekrare**: web developer, Mohammedia, Morocco

[![LinkedIn](https://img.shields.io/badge/LinkedIn-El_Mehdi_Sekrare-0A66C2?style=flat-square&logo=linkedin&logoColor=white)](https://www.linkedin.com/in/el-mehdi-sekrare-77000629b)
[![Email](https://img.shields.io/badge/Email-elmehdisekrare%40gmail.com-EA4335?style=flat-square&logo=gmail&logoColor=white)](mailto:elmehdisekrare@gmail.com)
[![GitHub](https://img.shields.io/badge/GitHub-elmehdi--sekrare-181717?style=flat-square&logo=github&logoColor=white)](https://github.com/elmehdi-sekrare)
[![Portfolio](https://img.shields.io/badge/Portfolio-elmehdii.workers.dev-111111?style=flat-square&logo=cloudflare&logoColor=white)](https://portfolio.elmehdii.workers.dev/)
