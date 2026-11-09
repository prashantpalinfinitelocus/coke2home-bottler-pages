/* Moon Beverages (MBL) bottler page — QA-approved script (moon-beverages.zip), moved out of the HTML for the folder CSP. */
/* =====================================================================
   ASSETS: image paths, relative to this file (images/ folder).
   Drop each downloaded Figma image into images/ as-is (no renaming). If a file is
   missing or the name doesn't match, a labelled placeholder shows instead.
   Using a different file name or extension? Just change it here.
   ===================================================================== */
const ASSETS = {
  logoTccc:          "images/tccc-logo.svg",                                  // header, Coca-Cola Company logo
  logoMoon:          "images/moon-logo.png",                                  // header, Moon Beverages logo
  heroBg:            "images/hero.jpg",                                       // hero strip background photo
  heroThumb:         "images/hero.jpg",                                       // hero thumbnail (same photo)
  explorePromotions: "images/explore-promotions.jpg",                         // Explore: Promotions & Experiences
  exploreLocally:    "images/explore-locally.jpg",                            // Explore: Locally Yours
};

const PLANTS = [
  { code: "KDS", name: "Dasna", state: "Uttar Pradesh", fssai: "10020051003319",
    address: "Moon Beverages Limited, 5th K.M. Milestone, Masuri Gulaothi Road, Tehsil Dhaulana, Distt. Hapur (Uttar Pradesh), 201015." },
  { code: "KDN", name: "Dasna New Unit", state: "Uttar Pradesh", fssai: "10020051003319",
    address: "Moon Beverages Limited (New Unit), 5th K.M. Milestone, Part A to H and P to S, 8844 sq.mtr, Masuri Gulaothi Road, Tehsil Dhaulana, Distt. Hapur, Uttar Pradesh, 201015." },
  { code: "KCN", name: "Greater Noida", state: "Uttar Pradesh", fssai: "10012051000360",
    address: "Moon Beverages Limited, 2B/1, Ecotech III Udyog Kendra, Greater Noida, Dadri Tehsil – 1, Gautam Buddha Nagar, Uttar Pradesh 201308" },
  { code: "KDH", name: "Dhaulana", state: "Uttar Pradesh", fssai: "12723999000558",
    address: "Moon Beverages Limited, Khasra No. 315 – 0.8434 hectare, Dhaulana Pilkhuwa Road, Kakrana, Dhaulana, Hapur, Uttar Pradesh 245301" },
  { code: "KSL", name: "Raninagar", state: "West Bengal", fssai: "10012031000019",
    address: "Moon Beverages Limited, Plot No. X-7–X-10, WBIIDC, Raninagar Growth Centre, Jalpaiguri, West Bengal 735133." },
  { code: "KSG", name: "Kanchankanya", state: "West Bengal", fssai: "12821999000024",
    address: "Moon Beverages Limited, Plot T, Mouza Patkata, J.L. No. 5, Raninagar Industrial Growth Centre, WBIIDC, Raninagar, Jalpaiguri, West Bengal 735101." },
  { code: "KWK", name: "Watercrafts Bottlers LLP — Plot B, Silver Drop", state: "Assam", fssai: "10322999000024",
    address: "Industrial Complex, Sila-Mohekhati, North Guwahati, Amingaon, Distt. Kamrup, Assam 781031" }
];

/* Brand order and pages from the Coca-Cola India sitemap; color = name colour on hover (same data as /mfgaddress) */
const BRANDS = [
  { name: "Coca‑Cola",   slug: "coca-cola",           color: "#e4002b" },
  { name: "Thums Up",    slug: "thums-up",            color: "#1d3c8f" },
  { name: "Sprite",      slug: "sprite",              color: "#00a650" },
  { name: "Fanta",       slug: "fanta",               color: "#f68b1f" },
  { name: "Limca",       slug: "limca",               color: "#6cb33f" },
  { name: "Kinley",      slug: "kinley",              color: "#0067b1" },
  { name: "Smartwater",  slug: "smartwater",          color: "#0098d8" },
  { name: "Maaza",       slug: "maaza",               color: "#e8501c" },
  { name: "Minute Maid", slug: "minute-maid",         color: "#f08a00" },
  { name: "Schweppes",   slug: "schweppes",           color: "#b88a00" },
  { name: "Charged",     slug: "charged-by-thums-up", color: "#3d9939" },
  { name: "Rimzim",      slug: "rimzim",              color: "#5a9e1f" }
];
const TRAIL_TILTS = [-12, 10, -9, 12, -14, 9];
const brandUrl = slug => `https://www.coca-cola.com/in/en/brands/${slug}`;
const BRAND_ROWS = [BRANDS.slice(0, 6), BRANDS.slice(6)]; // first six on row 1, the rest on row 2

const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

/* ---------- Cards ---------- */
const cardsEl = document.getElementById("cards");
cardsEl.innerHTML = PLANTS.map(p => `
  <article class="card" role="listitem" data-code="${esc(p.code.toLowerCase())}">
    <div class="card-top">
      <div class="card-id">
        <h3 class="card-name">${esc(p.name)}</h3>
        <p class="card-state">${esc(p.state)}</p>
      </div>
      <span class="code-badge" aria-label="Plant code ${esc(p.code)}">${esc(p.code)}</span>
    </div>
    <p class="card-addr">${esc(p.address)}</p>
    <div class="card-foot"><span class="lbl">FSSAI Lic.</span><span class="num">${esc(p.fssai)}</span></div>
  </article>`).join("");

/* ---------- Search ---------- */
const searchEl = document.getElementById("plant-search");
const emptyEl = document.getElementById("empty");
/* Plant code = first three characters of the batch number on the can: search by plant code only.
   A pasted batch number (longer than 3) falls back to its first three characters. */
function runSearch() {
  const raw = searchEl.value.trim();
  const q = raw.toLowerCase().replace(/\s+/g, "");
  const cards = [...cardsEl.querySelectorAll(".card")];
  let hits = cards.filter(card => card.dataset.code.startsWith(q));
  if (!hits.length && q.length > 3) hits = cards.filter(card => card.dataset.code === q.slice(0, 3));
  cards.forEach(card => {
    card.hidden = !hits.includes(card);
    card.style.order = q && card.dataset.code === q ? "-1" : ""; // exact code first
  });
  cardsEl.hidden = !hits.length;
  emptyEl.hidden = !!hits.length;
  if (!hits.length) emptyEl.textContent = `No plant found for “${raw}”. Check the first three characters of the batch number printed on the bottom of your can.`;
  cardsEl.scrollLeft = 0;
}
searchEl.addEventListener("input", runSearch);
document.getElementById("plant-search-form").addEventListener("submit", e => { e.preventDefault(); runSearch(); searchEl.blur(); });
searchEl.addEventListener("keydown", e => {
  if (e.key === "Escape" && searchEl.value) { searchEl.value = ""; runSearch(); }
});

/* ---------- Table ---------- */
document.getElementById("plants-rows").innerHTML = PLANTS.map(p => `
  <tr>
    <td><span class="t-code">${esc(p.code)}</span></td>
    <td>
      <p class="t-name">${esc(p.name)}</p>
      <p class="t-state">${esc(p.state)}</p>
      <p class="addr-inline">${esc(p.address)}</p>
    </td>
    <td class="col-addr"><p class="t-addr">${esc(p.address)}</p></td>
    <td>
      <p class="t-num">${esc(p.fssai)}</p>
      <button class="copy-btn" type="button" data-copy="${esc(p.fssai)}" aria-label="Copy FSSAI licence number for ${esc(p.name)}">Copy</button>
    </td>
  </tr>`).join("");

async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; }
  catch (e) {
    const t = document.createElement("textarea");
    t.value = text; t.setAttribute("readonly", ""); t.style.position = "fixed"; t.style.opacity = "0";
    document.body.appendChild(t); t.select();
    let ok = false; try { ok = document.execCommand("copy"); } catch (_) {}
    t.remove(); return ok;
  }
}
document.getElementById("plants-rows").addEventListener("click", async e => {
  const btn = e.target.closest(".copy-btn");
  if (!btn) return;
  const ok = await copyText(btn.dataset.copy);
  btn.textContent = ok ? "Copied" : "Copy failed";
  btn.classList.toggle("done", ok);
  clearTimeout(btn._t);
  btn._t = setTimeout(() => { btn.textContent = "Copy"; btn.classList.remove("done"); }, 1600);
});

/* ---------- Modal ---------- */
const dialog = document.getElementById("plants-dialog");
document.getElementById("view-all").addEventListener("click", () => {
  dialog.showModal();
  document.body.style.overflow = "hidden";
  dialog.querySelector(".modal-scroll").scrollTop = 0;
});
document.getElementById("close-dialog").addEventListener("click", () => dialog.close());
dialog.addEventListener("close", () => { document.body.style.overflow = ""; });
dialog.addEventListener("click", e => {
  const card = dialog.querySelector(".modal-card");
  const r = card.getBoundingClientRect();
  const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
  if (!inside && !e.target.closest(".modal-close")) dialog.close();
});

/* ---------- Asset resolver: load from images/, fall back to a labelled placeholder ---------- */
function toPlaceholder(img) {
  const ph = document.createElement("span");
  ph.className = img.className + " ph" + (img.dataset.ph === "quiet" ? " quiet" : "");
  if (img.alt) { ph.setAttribute("role", "img"); ph.setAttribute("aria-label", img.alt); }
  else ph.setAttribute("aria-hidden", "true");
  const label = document.createElement("span");
  label.textContent = img.dataset.label || img.alt || "Image";
  ph.appendChild(label);
  img.replaceWith(ph);
}
function resolveAssets(root) {
  root.querySelectorAll("img[data-asset]").forEach(img => {
    const src = ASSETS[img.dataset.asset];
    if (!src) { toPlaceholder(img); return; }
    img.addEventListener("error", () => toPlaceholder(img), { once: true });
    img.src = src;
  });
}
resolveAssets(document);

/* ---------- Brand trail: seamless loop, one set per 25s, Row 1 L→R, Row 2 R→L ---------- */
const el = (tag, className, children = []) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  node.append(...children);
  return node;
};
function brandItem(b, i, copy) {
  const a = el("a", "brand");
  a.href = brandUrl(b.slug);
  a.target = "_blank";
  a.rel = "noopener";
  a.dataset.brand = b.color;
  a.dataset.tilt = TRAIL_TILTS[i % TRAIL_TILTS.length];
  if (copy) { a.tabIndex = -1; a.setAttribute("aria-hidden", "true"); }
  else a.setAttribute("aria-label", `${b.name} (opens in a new tab)`);
  const img = document.createElement("img");
  img.src = `../img/brands/${b.slug}.webp`;
  img.alt = "";
  img.loading = "lazy";
  img.decoding = "async";
  a.append(
    el("span", "brand__mark", [el("span", "brand__circle"), el("span", "brand__bottle", [img]), el("span", "brand__cta", ["Explore"])]),
    el("span", "brand__name", [b.name, el("sup", "", ["®"])]),
  );
  return a;
}
let trailWidth = 0;
function buildTrail() {
  trailWidth = window.innerWidth;
  document.querySelectorAll(".trail__row").forEach((row, r) => {
    const track = row.querySelector(".trail__track");
    const items = copy => BRAND_ROWS[r].map((b, i) => brandItem(b, i + r * 3, copy));
    track.replaceChildren(...items(false));
    const set = track.scrollWidth;
    // repeat the set until one copy can scroll fully past the screen without showing a gap
    const copies = Math.max(2, Math.ceil(trailWidth / set) + 1);
    for (let c = 1; c < copies; c++) track.append(...items(true));
    track.style.setProperty("--set", `${set}px`);
    // CSP: no inline style attributes, so the per-brand custom properties are set through the CSSOM
    track.querySelectorAll(".brand").forEach(a => { a.style.setProperty("--brand", a.dataset.brand); a.style.setProperty("--tilt", a.dataset.tilt + "deg"); });
  });
}
buildTrail();
if (document.fonts) document.fonts.ready.then(buildTrail); // set width depends on the brand font
let trailTimer;
window.addEventListener("resize", () => {
  clearTimeout(trailTimer);
  trailTimer = setTimeout(() => { if (Math.abs(window.innerWidth - trailWidth) > 40) buildTrail(); }, 200);
});
