// Browser side of the checkout. The build writes this to dist/shopify.js with the store settings filled in.
// The bag's "Check out" button calls window.halcyCheckout(noteElement):
//   1. reads the bag (localStorage "halcy-bag": [{ h: handle, c: colour, s: size, q: quantity }])
//   2. finds each line's Shopify variant by product handle + Colour + Size (one Storefront query)
//   3. cartCreate → userErrors / short cart are written in the note under the button, never a silent failure
//   4. otherwise the shopper goes to Shopify's secure checkout (cart.checkoutUrl)
(() => {
  const C = __HALCY_SHOP__; // { domain, token, version, country, prefix, options } or null when the store isn't set
  const say = (el, t) => { if (el) { el.textContent = t; el.setAttribute("role", "alert"); } };
  let busy = false;

  async function gql(query, variables) {
    const res = await fetch(`https://${C.domain}/api/${C.version}/graphql.json`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Shopify-Storefront-Access-Token": C.token },
      body: JSON.stringify({ query, variables }),
    });
    const json = await res.json().catch(() => null);
    if (!res.ok || !json || json.errors) throw new Error(json?.errors?.[0]?.message || `Shopify answered ${res.status}`);
    return json.data;
  }

  window.halcyCheckout = async (note) => {
    if (!C) return say(note, "Checkout isn't connected to a store yet.");
    if (busy) return;
    let bag = [];
    try { bag = JSON.parse(localStorage.getItem("halcy-bag")) || []; } catch (e) {}
    bag = bag.filter((i) => i && i.h && i.q > 0);
    if (!bag.length) return say(note, "Your bag is empty.");
    busy = true;
    say(note, "Taking you to secure checkout…");
    try {
      // 1 query for every product in the bag
      const handles = [...new Set(bag.map((i) => C.prefix + i.h))];
      const vars = handles.map((_, n) => `$h${n}: String!`).join(", ");
      const fields = handles.map((_, n) => `p${n}: product(handle: $h${n}) { handle title variants(first: 250) { nodes { id availableForSale selectedOptions { name value } } } }`).join("\n");
      const data = await gql(`query HalcyBag(${vars}, $country: CountryCode) @inContext(country: $country) {\n${fields}\n}`,
        Object.assign({ country: C.country }, ...handles.map((h, n) => ({ ["h" + n]: h }))));
      const products = Object.fromEntries(handles.map((h, n) => [h, data["p" + n]]));
      const lines = [], problems = [];
      for (const i of bag) {
        const p = products[C.prefix + i.h];
        const opt = (v, name) => v.selectedOptions.find((o) => o.name === name)?.value;
        const v = p && p.variants.nodes.find((v) => opt(v, C.options.colour) === i.c && (opt(v, C.options.size) ?? i.s) === i.s);
        if (!v) problems.push(`${p ? p.title : "An item"} (${i.c}, ${i.s}) isn't sold any more.`);
        else if (!v.availableForSale) problems.push(`${p.title} in ${i.c}, size ${i.s}, is sold out.`);
        else lines.push({ merchandiseId: v.id, quantity: i.q });
      }
      if (problems.length) return say(note, problems.join(" ") + " Remove it from your bag and try again.");

      const { cartCreate } = await gql(`mutation HalcyCheckout($input: CartInput!, $country: CountryCode) @inContext(country: $country) {
  cartCreate(input: $input) { cart { checkoutUrl totalQuantity } userErrors { message } warnings { message } }
}`, { input: { lines, buyerIdentity: { countryCode: C.country } }, country: C.country });
      const { cart, userErrors, warnings } = cartCreate;
      if (userErrors.length) return say(note, userErrors.map((e) => e.message).join(" "));
      if (!cart?.checkoutUrl) return say(note, "Checkout isn't available right now. Please try again.");
      const wanted = lines.reduce((n, l) => n + l.quantity, 0);
      if (warnings.length && cart.totalQuantity < wanted) return say(note, warnings.map((w) => w.message).join(" "));
      window.location.assign(cart.checkoutUrl);
    } catch (e) {
      console.error("Checkout failed:", e);
      say(note, "Checkout failed. Please check your connection and try again.");
    } finally {
      busy = false;
    }
  };
})();
