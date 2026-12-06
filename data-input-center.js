/* ==================================================
   DDOS - DATA INPUT CENTER (universal business data)
   Replaces sales-import.js.
   Load order at the end of dashboard.html:
   Chart.js -> data.js -> script.js -> SheetJS -> this file.

   Rules this file follows:
   - data.js and script.js are never modified or overwritten.
   - The original DDos dashboard is frozen in a snapshot when the
     page loads. "Restore Sample Data" re-applies that snapshot
     (KPIs, 4 charts, titles, tooltips, insights, employees) with
     NO page reload.
   - User data lives in memory only (it is lost on refresh).
   - All user text is inserted with textContent (never innerHTML).
================================================== */
(() => {
"use strict";

const root = document.getElementById("dataInputCenter");
if (!root) return;

const MAX_FILE = 15 * 1024 * 1024, MAX_ROWS = 50000, MAN_ROWS = 500, MAN_COLS = 20;

/* ---------- tiny helpers ---------- */
function h(tag, props, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === "class") e.className = v;
    else if (k.startsWith("on")) e.addEventListener(k.slice(2).toLowerCase(), v);
    else if (["value", "checked", "disabled", "hidden", "selected"].includes(k)) e[k] = v;
    else e.setAttribute(k, v === true ? "" : v);
  }
  e.append(...kids.flat(Infinity).filter(x => x != null && x !== false).map(x => x instanceof Node ? x : String(x)));
  return e;
}
const isBlank = v => v == null || String(v).trim() === "";
const sum = a => a.reduce((s, x) => s + x, 0);
const fmt = n => Number(n).toLocaleString("en-US", { maximumFractionDigits: 2 });
const short = (s, n) => { s = String(s); return s.length > n ? s.slice(0, n - 1) + "…" : s; };
function norm(s) {
  return String(s ?? "").toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, "").replace(/[أإآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه")
    .replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

/* ---------- business types (labels + templates only; the engine is generic) ---------- */
const E = "";
const BUSINESS = {
  cafe: { label: "Café", icon: "☕", item: "Item (drink / food)", qty: "Quantity (cups / items)", kpiQty: "Total Items Sold", top: "Top Selling Items", itemWord: "Item",
    desc: "Drinks, food items, sizes, daily sales.",
    head: ["Date", "Item", "Category", "Quantity", "Unit Price", "Expense Type", "Expense"],
    rows: [["2026-01-03", "Latte", "Hot", 12, 60, E, E], ["2026-01-03", "Iced Mocha", "Cold", 8, 95, E, E], ["2026-01-04", "Cappuccino", "Hot", 15, 75, E, E],
      ["2026-01-04", "Cold Brew", "Cold", 6, 90, E, E], ["2026-01-05", "Latte", "Hot", 10, 60, E, E], ["2026-01-05", "Iced Mocha", "Cold", 9, 95, E, E],
      ["2026-01-31", E, E, E, E, "Rent", 9000], ["2026-01-31", E, E, E, E, "Supplies", 2500]] },
  restaurant: { label: "Restaurant", icon: "🍽", item: "Meal / Dish", qty: "Quantity (meals)", kpiQty: "Total Meals Sold", top: "Top Selling Meals", itemWord: "Meal",
    desc: "Meals, orders, categories and kitchen costs.",
    head: ["Date", "Meal", "Category", "Quantity", "Unit Price", "Expense Type", "Expense"],
    rows: [["2026-01-03", "Grilled Chicken", "Main", 14, 180, E, E], ["2026-01-03", "Caesar Salad", "Starter", 9, 95, E, E], ["2026-01-04", "Beef Burger", "Main", 18, 150, E, E],
      ["2026-01-04", "Lemonade", "Drinks", 20, 40, E, E], ["2026-01-05", "Grilled Chicken", "Main", 11, 180, E, E], ["2026-01-05", "Chocolate Cake", "Dessert", 7, 85, E, E],
      ["2026-01-31", E, E, E, E, "Rent", 20000], ["2026-01-31", E, E, E, E, "Ingredients", 14000]] },
  clothing: { label: "Clothing Store", icon: "👕", item: "Item (clothing piece)", qty: "Quantity (pieces)", kpiQty: "Total Pieces Sold", top: "Top Selling Items", itemWord: "Item",
    desc: "Items, sizes, quantities and categories.",
    head: ["Date", "Item", "Category", "Size", "Quantity", "Unit Price", "Expense Type", "Expense"],
    rows: [["2026-01-03", "Classic T-Shirt", "Tops", "M", 6, 350, E, E], ["2026-01-03", "Slim Jeans", "Bottoms", "L", 4, 850, E, E], ["2026-01-04", "Hoodie", "Tops", "L", 3, 1200, E, E],
      ["2026-01-04", "Summer Dress", "Dresses", "S", 5, 990, E, E], ["2026-01-05", "Classic T-Shirt", "Tops", "L", 8, 350, E, E], ["2026-01-05", "Slim Jeans", "Bottoms", "M", 2, 850, E, E],
      ["2026-01-31", E, E, E, E, E, "Rent", 15000], ["2026-01-31", E, E, E, E, E, "Salaries", 12000]] },
  retail: { label: "Retail Store", icon: "🛒", item: "Product", qty: "Quantity (units)", kpiQty: "Total Units Sold", top: "Top Selling Products", itemWord: "Product",
    desc: "Products, units, sales and a currency column.",
    head: ["Date", "Product", "Category", "Units", "Unit Price", "Currency", "Expense Type", "Expense"],
    rows: [["2026-01-03", "USB Cable", "Accessories", 25, 6, "USD", E, E], ["2026-01-03", "Wireless Mouse", "Electronics", 10, 18, "USD", E, E], ["2026-01-04", "Phone Case", "Accessories", 30, 9, "USD", E, E],
      ["2026-01-04", "Desk Lamp", "Home", 7, 24, "USD", E, E], ["2026-01-05", "USB Cable", "Accessories", 20, 6, "USD", E, E], ["2026-01-05", "Wireless Mouse", "Electronics", 12, 18, "USD", E, E],
      ["2026-01-31", E, E, E, E, "USD", "Rent", 800], ["2026-01-31", E, E, E, E, "USD", "Utilities", 250]] },
  other: { label: "Other", icon: "✦", item: "Item / Product", qty: "Quantity", kpiQty: "Total Quantity", top: "Top Items", itemWord: "Item",
    desc: "Any activity: a date, a name and an amount is enough.",
    head: ["Date", "Item", "Category", "Amount", "Expense Type", "Expense"],
    rows: [["2026-01-03", "Consulting Hour", "Services", 400, E, E], ["2026-01-04", "Workshop", "Training", 1500, E, E], ["2026-01-05", "Consulting Hour", "Services", 800, E, E],
      ["2026-01-06", "Design Pack", "Products", 650, E, E], ["2026-01-31", E, E, E, "Software", 300], ["2026-01-31", E, E, E, "Marketing", 450]] }
};


/* ---------- column roles + synonyms (English + Arabic) ---------- */

const ROLE_KEYS = [
  "date", "item", "category", "quantity", "price",
  "amount", "expense", "expenseCategory", "currency"
];

const SYN = {
  date: ["date", "day", "order date", "sale date", "invoice date", "transaction date", "time", "تاريخ", "التاريخ", "يوم", "اليوم"],

  item: ["item", "product", "products", "name", "menu item", "meal", "dish", "drink", "sku", "article", "description", "منتج", "المنتج", "صنف", "الصنف", "اسم", "الاسم", "وجبة", "مشروب", "سلعة", "الوصف", "البيان"],

  category: ["category", "type", "group", "class", "department", "section", "فئة", "الفئة", "نوع", "النوع", "قسم", "القسم", "تصنيف", "التصنيف", "مجموعة"],

  quantity: ["quantity", "qty", "units", "units sold", "count", "pieces", "pcs", "cups", "items sold", "number sold", "كمية", "الكمية", "عدد", "العدد", "قطع", "وحدات"],

  price: ["price", "unit price", "price per unit", "rate", "selling price", "سعر", "السعر", "سعر الوحدة", "سعر البيع"],

  amount: [
    "sales amount", "sales amount row total", "row total",
    "total sales", "total price", "line total", "subtotal",
    "revenue", "income", "sales", "sale",
    "amount", "total", "value",
    "اجمالي", "الاجمالي", "المبلغ", "مبلغ",
    "ايراد", "الايراد", "مبيعات", "المبيعات",
    "دخل", "الدخل", "قيمه", "القيمه"
  ],

  expense: [
    "expense amount", "total expenses", "expenses", "expense",
    "cost amount", "costs", "cost", "spending",
    "expenditure", "outgoing",
    "مصروف", "مصروفات", "المصروفات", "المصاريف",
    "مصاريف", "تكلفه", "التكلفه", "تكاليف", "نفقات"
  ],

  expenseCategory: [
    "expense type", "expense category", "expense name",
    "expense item", "cost type", "cost category",
    "نوع المصروف", "بند المصروف", "نوع التكلفه", "بند"
  ],

  currency: ["currency", "curr", "ccy", "عمله", "العمله"]
};

const SYN_N = Object.fromEntries(
  Object.entries(SYN).map(([r, a]) => [r, a.map(norm)])
);

function nameScore(role, header) {
  const hn = norm(header);
  if (!hn) return 0;

  // Prevent sales columns from matching expense roles, and vice versa.
  const isExpense =
    /\b(expense|expenses|cost|costs|spending|expenditure)\b/.test(hn) ||
    /مصروف|مصاريف|تكلف|نفقات/.test(hn);

  const isSales =
    /\b(sales|sale|revenue|income)\b/.test(hn) ||
    /مبيعات|ايراد|دخل/.test(hn);

  if (role === "amount" && isExpense) return 0;
  if (role === "expense" && isSales) return 0;

  // Exact standard names get the highest confidence.
  if (SYN_N[role].includes(hn)) return 1;

  let best = 0;

  for (const s of SYN_N[role]) {
    if (
      s.includes(" ") &&
      (" " + hn + " ").includes(" " + s + " ")
    ) {
      best = Math.max(
        best,
        0.6 + 0.35 * Math.min(1, s.length / hn.length)
      );
    }
  }

  return best;
}

/* ---------- value parsing ---------- */
const AR = "٠١٢٣٤٥٦٧٨٩", FA = "۰۱۲۳۴۵۶۷۸۹";
const latin = s => s.replace(/[٠-٩]/g, d => AR.indexOf(d)).replace(/[۰-۹]/g, d => FA.indexOf(d));
function parseNumber(v) {
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  if (v == null) return null;
  let s = latin(String(v).trim()); if (!s) return null;
  s = s.replace(/٫/g, ".").replace(/[٬،]/g, ",").replace(/[\u200e\u200f\u00a0]/g, "").replace(/^[−–]/, "-");
  let neg = false;
  if (/^\(.*\)$/.test(s)) { neg = true; s = s.slice(1, -1); }
  s = s.replace(/(egp|usd|eur|sar|aed|gbp|l\.e\.?|le|ج\.?\s?م\.?|جنيه|ريال|درهم|دولار|[$€£])/gi, "").replace(/\s+/g, "");
  if (!/^[-+]?[\d.,]+$/.test(s)) return null;
  const lc = s.lastIndexOf(","), ld = s.lastIndexOf(".");
  if (lc > -1 && ld > -1) s = lc > ld ? s.replace(/\./g, "").replace(",", ".") : s.replace(/,/g, "");
  else if (lc > -1) { const p = s.split(","); s = (p.length > 2 || p[p.length - 1].length === 3) ? s.replace(/,/g, "") : s.replace(",", "."); }
  else if (ld > -1 && s.split(".").length > 2) s = s.replace(/\./g, "");
  const n = Number(s);
  return Number.isFinite(n) ? (neg ? -n : n) : null;
}
const MONTHS = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
function ymd(y, m, d) {
  if (m < 1 || m > 12 || d < 1 || y < 1900 || y > 2100) return null;
  const t = new Date(Date.UTC(y, m - 1, d));
  if (t.getUTCMonth() !== m - 1) return null;
  return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}
function parseDate(v, serial, ctx) {
  if (v instanceof Date) { if (isNaN(v)) return null; const r = new Date(Math.round(v.getTime() / 60000) * 60000); return ymd(r.getFullYear(), r.getMonth() + 1, r.getDate()); }
  if (typeof v === "number") { if (serial && v > 20000 && v < 80000) { const t = new Date(Math.round((Math.floor(v) - 25569) * 864e5)); return ymd(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate()); } return null; }
  if (v == null) return null;
  const s = latin(String(v).trim()); if (!s) return null;
  let m;
  if ((m = s.match(/^(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})(?:[T\s].*)?$/))) return ymd(+m[1], +m[2], +m[3]);
  if ((m = s.match(/^(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{2,4})(?:\s.*)?$/))) {
    let a = +m[1], b = +m[2], y = +m[3]; if (y < 100) y += 2000;
    if (a > 12) return ymd(y, b, a);
    if (b > 12) return ymd(y, a, b);
    if (ctx && a !== b) ctx.ambDates++;
    return ymd(y, b, a); // day-first assumed (reported to the user)
  }
  if ((m = s.match(/^(\d{1,2})[\s\-]([A-Za-z]{3,9})[\s\-,]*(\d{2,4})$/)) && MONTHS[m[2].slice(0, 3).toLowerCase()]) return ymd(+m[3] < 100 ? +m[3] + 2000 : +m[3], MONTHS[m[2].slice(0, 3).toLowerCase()], +m[1]);
  if ((m = s.match(/^([A-Za-z]{3,9})\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})$/)) && MONTHS[m[1].slice(0, 3).toLowerCase()]) return ymd(+m[3], MONTHS[m[1].slice(0, 3).toLowerCase()], +m[2]);
  if (serial && /^\d{5}(\.\d+)?$/.test(s)) return parseDate(Number(s), true);
  return null;
}
const CUR = { "$": "USD", usd: "USD", "us$": "USD", dollar: "USD", "دولار": "USD", "€": "EUR", eur: "EUR", euro: "EUR", "يورو": "EUR", "£": "GBP", gbp: "GBP",
  egp: "EGP", le: "EGP", "l.e": "EGP", "l.e.": "EGP", "ج م": "EGP", "جم": "EGP", "جنيه": "EGP", "جنيه مصري": "EGP", sar: "SAR", "ريال": "SAR", aed: "AED", "درهم": "AED" };
function curCode(v) { const s = String(v ?? "").trim(); if (!s) return ""; return CUR[s.toLowerCase()] || CUR[norm(s)] || s.toUpperCase().slice(0, 6); }

/* ---------- text / JSON / sheet -> matrix ---------- */
function decodeText(buf) {
  const u = new Uint8Array(buf);
  if (u[0] === 0xFF && u[1] === 0xFE) return new TextDecoder("utf-16le").decode(u);
  if (u[0] === 0xFE && u[1] === 0xFF) return new TextDecoder("utf-16be").decode(u);
  try { return new TextDecoder("utf-8", { fatal: true }).decode(u); } catch (e) { /* not utf-8 */ }
  try { return new TextDecoder("windows-1256").decode(u); } catch (e) { /* unsupported */ }
  return new TextDecoder("utf-8").decode(u);
}
function detectDelimiter(text) {
  const sample = text.split(/\r?\n/).filter(l => l.trim()).slice(0, 10);
  let best = ",", bs = 0;
  for (const d of ["\t", ",", ";", "|"]) {
    const counts = sample.map(l => { let n = 0, q = false; for (const c of l) { if (c === '"') q = !q; else if (c === d && !q) n++; } return n; });
    const min = Math.min(...counts);
    const score = min > 0 ? min * 10 + (counts.every(c => c === counts[0]) ? 5 : 0) : 0;
    if (score > bs) { best = d; bs = score; }
  }
  return best;
}
function parseDelimited(text, delim) {
  text = text.replace(/^\uFEFF/, "");
  delim = delim || detectDelimiter(text);
  const rows = []; let row = [], cell = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
    else if (c === '"' && cell === "") q = true;
    else if (c === delim) { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") { if (c === "\r" && text[i + 1] === "\n") i++; row.push(cell); cell = ""; rows.push(row); row = []; }
    else cell += c;
  }
  row.push(cell); rows.push(row);
  return rows.map(r => r.map(x => x.trim()));
}
function jsonToMatrix(text) {
  let d;
  try { d = JSON.parse(text.replace(/^\uFEFF/, "")); } catch (e) { throw new Error("This file is not valid JSON (" + e.message + ")."); }
  const prim = v => v === null || ["string", "number", "boolean"].includes(typeof v);
  const cell = v => v == null ? "" : prim(v) ? v : JSON.stringify(v);
  const fromArr = a => {
    if (!a.length) throw new Error("The JSON file contains an empty list.");
    if (a.every(x => x && typeof x === "object" && !Array.isArray(x))) {
      const keys = []; a.forEach(o => Object.keys(o).forEach(k => { if (!keys.includes(k)) keys.push(k); }));
      return [keys, ...a.map(o => keys.map(k => cell(o[k])))];
    }
    if (a.every(Array.isArray)) return a.map(r => r.map(cell));
    if (a.every(prim)) return [["Value"], ...a.map(v => [cell(v)])];
    throw new Error("The JSON list mixes different kinds of items, so it can't be read as a table.");
  };
  if (Array.isArray(d)) return fromArr(d);
  if (d && typeof d === "object") {
    const vals = Object.values(d);
    if (vals.length && vals.every(v => Array.isArray(v) && v.every(prim))) {
      const keys = Object.keys(d), n = Math.max(...vals.map(v => v.length));
      return [keys, ...Array.from({ length: n }, (_, i) => keys.map(k => cell(d[k][i])))];
    }
    const nested = vals.find(v => Array.isArray(v) && v.length && typeof v[0] === "object");
    if (nested) return fromArr(nested);
    if (vals.length && vals.every(prim)) return [Object.keys(d), vals.map(cell)];
  }
  throw new Error("Couldn't find a table in this JSON. Use a list of records, e.g. [{\"Date\":\"2026-01-03\",\"Item\":\"Latte\",\"Amount\":60}].");
}
function sheetMatrix(ws) {
  return XLSX.utils.sheet_to_json(ws, { header: 1, defval: "", raw: true }).map(r => r.map(v => v instanceof Date ? (parseDate(v) || "") : v));
}
/* Which Excel-family formats does the LOADED SheetJS really handle?  We prove it
   with a write->read round trip in this browser; only passing formats are offered. */
function sheetFormats() {
  const ok = { xlsx: false, xls: false, ods: false };
  if (!window.XLSX || !XLSX.read || !XLSX.write || !XLSX.utils || !XLSX.utils.aoa_to_sheet) return ok;
  for (const [ext, bookType] of [["xlsx", "xlsx"], ["xls", "biff8"], ["ods", "ods"]]) {
    try {
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([["a", "b"], [1, "x"]]), "T");
      const back = XLSX.read(XLSX.write(wb, { type: "array", bookType }), { type: "array" });
      const m = XLSX.utils.sheet_to_json(back.Sheets[back.SheetNames[0]], { header: 1 });
      ok[ext] = m.length === 2 && m[1][0] === 1 && m[1][1] === "x";
    } catch (e) { ok[ext] = false; }
  }
  return ok;
}
const FMT = sheetFormats();

/* ---------- dataset + header detection ---------- */
function guessHeaderRow(m) {
  const width = m[0] ? m[0].length : 0;
  for (let i = 0; i < Math.min(m.length, 15); i++) {
    const cells = m[i].filter(v => !isBlank(v)); if (!cells.length) continue;
    if (cells.length < 2 && width >= 2) continue;               // title line, keep looking
    const textual = cells.filter(v => parseNumber(v) === null && parseDate(v, false) === null).length;
    const next = m.slice(i + 1).some(r => r.some(v => !isBlank(v)));
    return next && textual / cells.length >= 0.6 ? i : -1;       // -1 = first row is data
  }
  return -1;
}
function padMatrix(matrix) {
  const w = Math.max(0, ...matrix.map(r => r.length));
  return matrix.map(r => Array.from({ length: w }, (_, i) => r[i] ?? ""));
}
function buildDataset(matrix, headerIdx) {
  const raw = headerIdx >= 0 ? matrix[headerIdx].map(v => String(v ?? "").trim()) : (matrix[0] || []).map(() => "");
  let rows = [], srcRows = [];
  for (let i = headerIdx + 1; i < matrix.length; i++) if (matrix[i].some(v => !isBlank(v))) { rows.push(matrix[i]); srcRows.push(i + 1); }
  const truncated = rows.length > MAX_ROWS;
  if (truncated) { rows = rows.slice(0, MAX_ROWS); srcRows = srcRows.slice(0, MAX_ROWS); }
  const keep = raw.map((hd, c) => hd !== "" || rows.some(r => !isBlank(r[c])));
  const seen = {};
  const headers = [], idx = [];
  raw.forEach((hd, c) => {
    if (!keep[c]) return;
    let t = hd || `Column ${c + 1}`;
    if (seen[t]) { seen[t]++; t = `${t} (${seen[t]})`; } else seen[t] = 1;
    headers.push(t); idx.push(c);
  });
  return { headers, rows: rows.map(r => idx.map(c => r[c])), srcRows, truncated, headerRow: headerIdx + 1 };
}

/* ---------- column profiling + detection ---------- */
function profile(ds) {
  return ds.headers.map((name, c) => {
    const vals = ds.rows.map(r => r[c]).filter(v => !isBlank(v)), n = vals.length;
    const nums = vals.map(parseNumber).filter(x => x !== null);
    const dates = vals.filter(v => parseDate(v, false) !== null).length;
    return { c, name, n, numRatio: n ? nums.length / n : 0, dateRatio: n ? dates / n : 0,
      intRatio: nums.length ? nums.filter(Number.isInteger).length / nums.length : 0,
      textRatio: n ? (n - nums.length - dates) / n : 0, uniq: new Set(vals.map(v => String(v).trim().toLowerCase())).size };
  });
}
const textCat = p => p.n > 0 && p.textRatio >= 0.8 && p.uniq <= Math.max(20, p.n * 0.5);
const COMPAT = {
  date: p => p.n > 0 && p.dateRatio >= 0.8, item: p => p.n > 0 && p.textRatio >= 0.8, category: textCat, expenseCategory: textCat,
  quantity: p => p.n > 0 && p.numRatio >= 0.9 && p.intRatio >= 0.8, price: p => p.n > 0 && p.numRatio >= 0.9,
  amount: p => p.n > 0 && p.numRatio >= 0.9, expense: p => p.n > 0 && p.numRatio >= 0.9, currency: p => p.n > 0 && p.textRatio >= 0.8 && p.uniq <= 8
};
const CONTENT_GUESS = { date: 1, item: 1, category: 1 };
function detectMapping(ds) {
  const prof = profile(ds), cand = [];
  prof.forEach(p => ROLE_KEYS.forEach(role => {
    const ns = nameScore(role, p.name), ok = COMPAT[role](p);
    let s = 0;
    if (ns > 0) s = ns + (ok ? 0.2 : -0.4); else if (ok && CONTENT_GUESS[role]) s = 0.3;
    if (s > 0.25) cand.push({ role, c: p.c, ns, ok, s });
  }));
  cand.sort((a, b) => b.s - a.s);
  const M = {}, used = new Set();
  for (const x of cand) if (!M[x.role] && !used.has(x.c)) { M[x.role] = { col: x.c, ns: x.ns, ok: x.ok, s: x.s }; used.add(x.c); }
  // lone unexplained numeric column -> suggest as Sales Amount (always needs confirmation)
  if (!M.amount && !M.price && !M.quantity) {
    const left = prof.filter(p => !used.has(p.c) && COMPAT.amount(p));
    if (left.length === 1) { M.amount = { col: left[0].c, ns: 0, ok: true, s: 0.3, guess: true }; used.add(left[0].c); }
  }
  const dateCols = prof.filter(COMPAT.date).length;
  for (const role of ROLE_KEYS) {
    const m = M[role];
    if (!m) { M[role] = { col: -1, conf: "none", confirmed: true }; continue; }
    const rival = cand.find(x => x.role === role && x.c !== m.col && x.s > 0.5 && Math.abs(x.s - m.s) < 0.15);
    let conf = "low", reason = "";
    if (role === "date" && m.ns === 0 && dateCols === 1 && prof[m.col].dateRatio >= 0.95) conf = "high";
    else if (m.guess || (m.ns === 0)) reason = "Guessed from the values, not from the column name.";
    else if (!m.ok) reason = "The name matches, but the values don't look like this kind of data.";
    else if (rival) reason = `"${ds.headers[rival.c]}" could also be this column.`;
    else if (m.ns < 0.8) reason = "The column name only partly matches.";
    else conf = "high";
    M[role] = { col: m.col, conf, reason, confirmed: conf === "high" };
  }
  return M;
}

/* ---------- validation + record building ---------- */
function buildRecords(ds, M, opts) {
  const col = r => M[r].col, has = r => col(r) >= 0;
  const q = { invalid: {}, negatives: 0, dups: 0, ambDates: 0, unusable: 0 };
  const inv = (role, i) => { const o = q.invalid[role] || (q.invalid[role] = { n: 0, rows: [] }); o.n++; if (o.rows.length < 5) o.rows.push(ds.srcRows[i]); };
  const hint = ds.headers.map(x => (x.match(/\b(EGP|USD|EUR|SAR|AED|GBP)\b/i) || [])[1]).find(Boolean);
  const seen = new Set(); let recs = [];
  ds.rows.forEach((row, i) => {
    const sig = row.map(v => String(v).trim()).join("\u0001");
    if (seen.has(sig)) { q.dups++; if (opts.excludeDup) return; } else seen.add(sig);
    const r = { i };
    if (has("date")) { const v = row[col("date")]; if (!isBlank(v)) { const d = parseDate(v, true, q); d === null ? inv("date", i) : r.date = d; } }
    for (const role of ["quantity", "price", "amount", "expense"]) if (has(role)) {
      const v = row[col(role)]; if (isBlank(v)) continue;
      const n = parseNumber(v); if (n === null) inv(role, i); else { r[role] = n; if (n < 0) q.negatives++; }
    }
    for (const role of ["item", "category", "expenseCategory"]) if (has(role)) { const v = String(row[col(role)] ?? "").trim(); if (v) r[role] = v; }
    if (opts.currency !== "auto") r.cur = opts.currency;
    else if (has("currency")) r.cur = curCode(row[col("currency")]);
    else r.cur = "";
    r.revenue = r.amount != null ? r.amount : (r.quantity != null && r.price != null ? r.quantity * r.price : null);
    if (r.revenue == null && r.expense == null && r.quantity == null) { q.unusable++; return; }
    recs.push(r);
  });
  const counts = {}; recs.forEach(r => { if (r.cur) counts[r.cur] = (counts[r.cur] || 0) + 1; });
  const currencies = Object.keys(counts).sort((a, b) => counts[b] - counts[a]);
  let active = opts.activeCur && currencies.includes(opts.activeCur) ? opts.activeCur : currencies[0] || "";
  let excluded = 0;
  if (currencies.length > 1) { const before = recs.length; recs = recs.filter(r => !r.cur || r.cur === active); excluded = before - recs.length; }
  if (!active && opts.currency === "auto" && hint && !has("currency")) active = hint.toUpperCase();
  return { recs, q, currencies, active, excluded };
}
function evaluate(rv) {
  const ds = rv.ds, M = rv.map, out = { E: [], W: [], I: [], blockers: [], recs: [], q: null, currencies: [], active: "" };
  if (ds.truncated) out.W.push(`The file has more than ${fmt(MAX_ROWS)} rows. Only the first ${fmt(MAX_ROWS)} are used.`);
  if (!ds.rows.length) { out.E.push("No data rows were found below the header row. Check the Header row number or add data."); return out; }
  ROLE_KEYS.forEach(r => { if (M[r].conf === "low" && !M[r].confirmed) out.blockers.push(r); });
  const m = r => M[r].col >= 0;
  if (!(m("amount") || m("quantity") || (m("price") && m("quantity")))) out.E.push("There is nothing to measure yet. Choose a Sales Amount column, or a Quantity column (plus Unit Price for revenue).");
  if (m("price") && !m("quantity") && !m("amount")) out.W.push("Unit Price is selected without Quantity or Sales Amount, so revenue can't be calculated.");
  if (m("expenseCategory") && !m("expense")) out.W.push("Expense Type is selected but there is no Expense Amount column.");
  if (out.E.length) return out;
  const R = buildRecords(ds, M, rv.opts);
  Object.assign(out, { recs: R.recs, q: R.q, currencies: R.currencies, active: R.active });
  if (!R.recs.length) { out.E.push("No usable rows: every row is missing the numbers needed (quantity, price, amount or expense). Fill them in and try again."); return out; }
  const kinds = { date: "dates", quantity: "numbers", price: "numbers", amount: "numbers", expense: "numbers" };
  for (const [role, o] of Object.entries(R.q.invalid)) out.W.push(`${o.n} value${o.n > 1 ? "s" : ""} in "${ds.headers[M[role].col]}" aren't valid ${kinds[role]} (file rows ${o.rows.join(", ")}${o.n > 5 ? ", …" : ""}). They are ignored.`);
  if (R.q.negatives) out.W.push(`${R.q.negatives} negative number${R.q.negatives > 1 ? "s were" : " was"} found (refunds or typos?). They are included as entered.`);
  if (R.q.dups) out.W.push(`${R.q.dups} row${R.q.dups > 1 ? "s are" : " is"} exact duplicates of earlier rows. ${rv.opts.excludeDup ? "They are excluded." : "They are kept unless you tick the box below."}`);
  if (R.q.unusable) out.W.push(`${R.q.unusable} row${R.q.unusable > 1 ? "s have" : " has"} no quantity, amount or expense, so they can't contribute.`);
  if (R.q.ambDates) out.W.push(`${R.q.ambDates} date${R.q.ambDates > 1 ? "s" : ""} like 03/04/2026 could be day/month or month/day. They were read as DAY/MONTH/YEAR.`);
  if (R.excluded) out.W.push(`Several currencies were found (${R.currencies.join(", ")}). Only ${R.active} rows are analyzed; ${R.excluded} row${R.excluded > 1 ? "s" : ""} in other currencies were left out so currencies aren't mixed.`);
  if (R.currencies.length === 0 && rv.opts.currency === "auto" && !R.active) out.I.push("No currency was given, so amounts are shown as plain numbers. Pick a currency above if you want a label.");
  if (ds.headerRow === 0) out.I.push("No header row was detected, so columns are named Column 1, Column 2… Set the Header row number if your file has one.");
  const blanks = ["date", "item"].filter(m).map(r => [ds.headers[M[r].col], ds.rows.filter(row => isBlank(row[M[r].col])).length]).filter(x => x[1] > 0);
  if (blanks.length) out.I.push("Empty cells: " + blanks.map(([n, k]) => `${k} in "${n}"`).join(", ") + ".");
  out.I.push(`${fmt(R.recs.length)} of ${fmt(ds.rows.length)} rows will be analyzed.`);
  return out;
}

/* ---------- analysis engine (generic, uses only mapped data) ---------- */
function groupSum(recs, keyFn, valFn) {
  const map = new Map();
  recs.forEach(r => { const k = keyFn(r), v = valFn(r); if (k == null || v == null) return;
    const key = String(k).trim().toLowerCase().replace(/\s+/g, " ");
    const o = map.get(key) || { name: String(k).trim(), v: 0, n: 0 }; o.v += v; o.n++; map.set(key, o); });
  return [...map.values()].sort((a, b) => b.v - a.v);
}
function analyze(recs, active) {
  const R = { cur: active, n: recs.length };
  const rev = recs.filter(r => r.revenue != null), qs = recs.filter(r => r.quantity != null), ex = recs.filter(r => r.expense != null);
  R.hasRevenue = rev.length > 0; R.revenue = sum(rev.map(r => r.revenue)); R.revRecords = rev.length; R.avg = R.hasRevenue ? R.revenue / rev.length : null;
  R.hasQty = qs.length > 0; R.qty = sum(qs.map(r => r.quantity));
  R.hasExpense = ex.length > 0; R.expense = sum(ex.map(r => r.expense));
  R.profit = R.hasRevenue && R.hasExpense ? R.revenue - R.expense : null;
  R.measure = R.hasRevenue ? "revenue" : R.hasQty ? "quantity" : null;
  const mval = r => R.measure === "revenue" ? r.revenue : r.quantity;
  const dates = recs.filter(r => r.date && mval(r) != null).map(r => r.date).sort();
  R.period = dates.length ? (dates[0] === dates[dates.length - 1] ? dates[0] : `${dates[0]} to ${dates[dates.length - 1]}`) : "";
  // items (or categories when there is no item column)
  const metric = R.hasQty ? "quantity" : R.hasRevenue ? "revenue" : null; R.itemMetric = metric;
  const itemVal = r => metric === "quantity" ? r.quantity : metric === "revenue" ? r.revenue : null;
  let by = "item", items = metric ? groupSum(recs, r => r.item, itemVal) : [];
  if (!items.length && metric) { by = "category"; items = groupSum(recs, r => r.category, itemVal); }
  R.itemsBy = by; R.items = items; R.best = items[0] || null; R.itemsTotal = sum(items.map(x => x.v));
  // categories (for insight + extra lines)
  R.cats = R.measure ? groupSum(recs, r => r.category, mval) : [];
  // time series
  const pts = recs.filter(r => r.date && R.measure && mval(r) != null);
  if (pts.length) {
    const days = new Set(pts.map(r => r.date)); R.gran = days.size <= 62 ? "day" : "month";
    const key = r => R.gran === "day" ? r.date : r.date.slice(0, 7);
    const keys = [...new Set(pts.map(key))].sort();
    const tot = new Map(keys.map(k => [k, 0])); pts.forEach(r => tot.set(key(r), tot.get(key(r)) + mval(r)));
    const lines = [];
    if (R.cats.length >= 2) R.cats.slice(0, 3).forEach(c => {
      const mp = new Map(keys.map(k => [k, 0])); const nm = c.name.toLowerCase().replace(/\s+/g, " ");
      pts.forEach(r => { if (r.category && r.category.toLowerCase().replace(/\s+/g, " ") === nm) mp.set(key(r), mp.get(key(r)) + mval(r)); });
      lines.push({ name: c.name, data: keys.map(k => mp.get(k)) });
    });
    R.series = { keys, total: keys.map(k => tot.get(k)), lines };
    const t = R.series.total, hi = t.indexOf(Math.max(...t)), lo = t.indexOf(Math.min(...t));
    R.bestDay = { k: keys[hi], v: t[hi] }; R.worstDay = { k: keys[lo], v: t[lo] };
  }
  const ec = ex.filter(r => r.expenseCategory);
  R.expCats = ec.length ? groupSum(ec, r => r.expenseCategory, r => r.expense) : [];
  return R;
}

/* ---------- dashboard bindings + frozen snapshot of the original DDos state ---------- */
const CH = {};
[["sales", "salesChart"], ["products", "productsChart"], ["financial", "financialChart"], ["expenses", "expensesChart"]].forEach(([k, id]) => {
  const canvas = document.getElementById(id);
  CH[k] = { canvas, card: canvas ? canvas.closest(".chart-card") : null, chart: canvas && window.Chart && Chart.getChart ? Chart.getChart(canvas) : null };
});
const kpiCards = () => [...document.querySelectorAll(".kpi-grid .kpi-card")];
const empSection = () => document.querySelector(".employees-section");
const navEmp = () => document.querySelector('.dashboard-nav nav a[href="#employees"]');
const getTip = c => { try { return c.options.plugins.tooltip.callbacks.label; } catch (e) { return undefined; } };
function setTip(c, fn) {
  if (typeof fn === "function") { const p = c.options.plugins || (c.options.plugins = {}); const t = p.tooltip || (p.tooltip = {}); (t.callbacks || (t.callbacks = {})).label = fn; }
  else { try { delete c.options.plugins.tooltip.callbacks.label; } catch (e) { /* nothing to remove */ } }
}
const SNAP = Object.freeze((() => {
  const s = { kpis: kpiCards().map(c => c.innerHTML), insights: (document.querySelector(".insights-card") || {}).innerHTML, cards: {} };
  for (const [k, o] of Object.entries(CH)) {
    const p = o.card && o.card.querySelector("p"), t = o.card && o.card.querySelector("h3");
    let data = null; if (o.chart) data = JSON.stringify({ labels: o.chart.data.labels, datasets: o.chart.data.datasets });
    s.cards[k] = Object.freeze({ h3: t ? t.innerHTML : null, p: p ? p.innerHTML : null, data, tip: o.chart ? getTip(o.chart) : undefined });
  }
  return s;
})());

function setChartAvailability(k, ok, msg) {
  const o = CH[k]; if (!o.canvas) return;
  const box = o.canvas.parentElement; let ov = box.querySelector(".dic-na-box");
  if (ok) { if (ov) ov.remove(); o.canvas.style.visibility = ""; if (!o.canvas.getAttribute("style")) o.canvas.removeAttribute("style"); return; }
  if (!ov) { ov = h("div", { class: "dic-na-box" }); box.append(ov); }
  ov.textContent = msg; o.canvas.style.visibility = "hidden";
}
function setCardText(k, title, sub) {
  const c = CH[k].card; if (!c) return;
  const t = c.querySelector("h3"), p = c.querySelector("p");
  if (t && title != null) t.textContent = title; if (p && sub != null) p.textContent = sub;
}
function pushChart(k, labels, datasets, tip) {
  const c = CH[k].chart; if (!c) return;
  c.data.labels = labels; c.data.datasets = datasets; setTip(c, tip || SNAP.cards[k].tip);
  c.update();
}
function setKpi(i, label, value, sub, na) {
  const c = kpiCards()[i]; if (!c) return;
  const p = c.querySelector("p"), v = c.querySelector("h3"), s = c.querySelector("span");
  if (p) p.textContent = label; if (v) { v.textContent = value; v.classList.toggle("dic-na", !!na); } if (s) s.textContent = sub;
}

function applyOriginal() {
  kpiCards().forEach((c, i) => { if (SNAP.kpis[i] != null) c.innerHTML = SNAP.kpis[i]; });
  for (const [k, o] of Object.entries(CH)) {
    const sn = SNAP.cards[k], c = o.card; if (!c) continue;
    const t = c.querySelector("h3"), p = c.querySelector("p");
    if (t && sn.h3 != null) t.innerHTML = sn.h3; if (p && sn.p != null) p.innerHTML = sn.p;
    setChartAvailability(k, true);
    if (o.chart && sn.data) { const d = JSON.parse(sn.data); o.chart.data.labels = d.labels; o.chart.data.datasets = d.datasets; setTip(o.chart, sn.tip); o.chart.update(); if (o.chart.resize) o.chart.resize(); }
  }
  const ins = document.querySelector(".insights-card"); if (ins && SNAP.insights != null) ins.innerHTML = SNAP.insights;
  const e = empSection(); if (e) e.classList.remove("dic-hidden");
  const n = navEmp(); if (n) n.classList.remove("dic-hidden");
}

const PALETTE = ["#45C98A", "#E58AAE", "#399AD6", "#D6AD75", "#A77BCA", "#69B8B0", "#E5A45D", "#B9854F", "#8FCB9B", "#6F9ED6", "#D77B91", "#C9955B", "#B58AAE", "#77B8D8", "#A6B66B", "#D68B68"];
const lineDS = (label, data, color) => ({ label, data, borderColor: color, backgroundColor: color + "1F", pointBackgroundColor: color, pointBorderColor: "#ffffff", pointRadius: 3, pointHoverRadius: 7, borderWidth: 3, tension: 0.4, fill: false });
function dayLabel(k, gran, multiYear) {
  if (gran === "month") return new Date(k + "-01T00:00:00Z").toLocaleDateString("en-US", { month: "short", year: "numeric", timeZone: "UTC" });
  return multiYear ? k : new Date(k + "T00:00:00Z").toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
}

function applyUser(R, B) {
  const money = n => fmt(n) + (R.cur ? " " + R.cur : "");
  const NA = "Data not available";
  // KPI cards (same 4 cards, same design)
  R.hasRevenue ? setKpi(0, "Total Revenue", money(R.revenue), R.period ? `Sales income · ${R.period}` : "Sum of your sales amounts") : setKpi(0, "Total Revenue", NA, "Add a sales amount, or quantity + unit price", true);
  R.profit != null ? setKpi(1, "Profit", money(R.profit), "Revenue minus the expenses you entered") : setKpi(1, "Profit", NA, R.hasExpense ? "Needs revenue data too" : "Add an expense column to calculate it", true);
  R.hasQty ? setKpi(2, B.kpiQty, fmt(R.qty), "Sum of your quantity column") : setKpi(2, B.kpiQty, NA, "Add a quantity column", true);
  R.best ? setKpi(3, R.itemsBy === "item" ? `Best-Selling ${B.itemWord}` : "Best-Selling Category", `${R.best.name} (${fmt(R.best.v)})`, R.itemMetric === "quantity" ? "Highest quantity sold" : "Highest revenue", false)
    : setKpi(3, `Best-Selling ${B.itemWord}`, NA, "Add an item and a quantity or amount column", true);

  // Sales over time
  const ser = R.series;
  if (ser) {
    const multi = new Set(ser.keys.map(k => k.slice(0, 4))).size > 1, labels = ser.keys.map(k => dayLabel(k, R.gran, multi));
    const what = R.measure === "revenue" ? "Revenue" : "Quantity";
    const ds = ser.lines.map((l, i) => lineDS(`${l.name} ${what}`, l.data, PALETTE[(i + 1) % PALETTE.length]));
    ds.push(lineDS(`Total ${what}`, ser.total, PALETTE[0]));
    setCardText("sales", "Sales Performance", `${R.gran === "day" ? "Daily" : "Monthly"} ${what.toLowerCase()}${ser.lines.length ? " by category and total" : ""} (${R.period})`);
    pushChart("sales", labels, ds, R.measure === "revenue" ? c => `${c.dataset.label}: ${money(c.parsed.y)}` : c => `${c.dataset.label}: ${fmt(c.parsed.y)}`);
    setChartAvailability("sales", true);
  } else { setCardText("sales", "Sales Performance", "Sales over time"); setChartAvailability("sales", false, `${NA}: map a Date column and a sales amount or quantity column.`); }

  // Top items
  if (R.items.length) {
    const top = R.items.slice(0, 16), isQ = R.itemMetric === "quantity";
    setCardText("products", R.itemsBy === "item" ? B.top : "Performance by Category", `${isQ ? "Quantity sold" : "Revenue"} across ${R.items.length} ${R.itemsBy === "item" ? "items" : "categories"}${R.items.length > 16 ? " (top 16 shown)" : ""}`);
    const base = SNAP.cards.products.data ? JSON.parse(SNAP.cards.products.data).datasets[0] : {};
    pushChart("products", top.map(x => x.name), [Object.assign({}, base, { label: isQ ? "Quantity Sold" : "Revenue", data: top.map(x => x.v), backgroundColor: top.map((_, i) => PALETTE[(i + 1) % PALETTE.length]) })], isQ ? null : c => `${c.dataset.label}: ${money(c.parsed.y)}`);
    setChartAvailability("products", true);
  } else { setCardText("products", B.top, "Items ranked by sales"); setChartAvailability("products", false, `${NA}: map an Item (or Category) column and a quantity or amount column.`); }

  // Financial overview (only with real revenue AND expenses)
  if (R.profit != null) {
    const base = JSON.parse(SNAP.cards.financial.data || "{\"datasets\":[{}]}").datasets[0];
    setCardText("financial", "Financial Overview", "Revenue, expenses and profit from the data you entered");
    pushChart("financial", ["Revenue", "Expenses", "Profit"], [Object.assign({}, base, { label: "Amount" + (R.cur ? ` (${R.cur})` : ""), data: [R.revenue, R.expense, R.profit] })], c => money(c.parsed.y));
    setChartAvailability("financial", true);
  } else { setCardText("financial", "Financial Overview", "Revenue, expenses and profit"); setChartAvailability("financial", false, `${NA}: needs both revenue and expense data.`); }

  // Expense breakdown
  if (R.expCats.length) {
    const base = JSON.parse(SNAP.cards.expenses.data || "{\"datasets\":[{}]}").datasets[0];
    setCardText("expenses", "Expense Breakdown", "Expenses by type from the data you entered");
    pushChart("expenses", R.expCats.map(x => x.name), [Object.assign({}, base, { label: "Expenses", data: R.expCats.map(x => x.v), backgroundColor: R.expCats.map((_, i) => PALETTE[(i + 1) % PALETTE.length]) })],
      c => { const t = c.dataset.data.reduce((s, x) => s + x, 0); return `${c.label}: ${money(c.parsed)} (${(c.parsed / t * 100).toFixed(1)}%)`; });
    setChartAvailability("expenses", true);
  } else { setCardText("expenses", "Expense Breakdown", "Expenses by type"); setChartAvailability("expenses", false, `${NA}: needs an Expense Amount column and an Expense Type column.`); }

  // Insights (written only from real calculations)
  const L = [];
  L.push(`Analyzed ${fmt(R.n)} records${R.period ? ` from ${R.period}` : ""}.`);
  if (R.hasRevenue) L.push(`Total revenue is ${money(R.revenue)} across ${fmt(R.revRecords)} sales records, about ${money(R.avg)} per record.`);
  if (R.profit != null) L.push(`Expenses you entered total ${money(R.expense)}, which leaves a profit of ${money(R.profit)}${R.revenue ? ` (${(R.profit / R.revenue * 100).toFixed(1)}% of revenue)` : ""}.`);
  else L.push(R.hasExpense ? `Expenses total ${money(R.expense)}. Profit isn't calculated because there is no revenue data.` : "Profit isn't calculated because no expense data was provided.");
  if (R.best && R.itemsTotal) L.push(`${R.best.name} leads ${R.itemsBy === "item" ? "all items" : "all categories"} with ${fmt(R.best.v)} ${R.itemMetric === "quantity" ? "units" : (R.cur || "in revenue")}, ${(R.best.v / R.itemsTotal * 100).toFixed(1)}% of the total.`);
  if (R.cats.length >= 2) L.push(`${R.cats[0].name} is the strongest category with ${(R.cats[0].v / sum(R.cats.map(x => x.v)) * 100).toFixed(1)}% of ${R.measure}.`);
  if (R.series && R.gran === "day" && R.series.keys.length > 1) L.push(`Best day: ${dayLabel(R.bestDay.k, "day", true)} (${R.measure === "revenue" ? money(R.bestDay.v) : fmt(R.bestDay.v)}). Lowest day: ${dayLabel(R.worstDay.k, "day", true)} (${R.measure === "revenue" ? money(R.worstDay.v) : fmt(R.worstDay.v)}).`);
  const ins = document.querySelector(".insights-card");
  if (ins) ins.replaceChildren(h("h3", null, "Insights From Your Data"), ...L.map(t => h("p", null, t)));

  // Employee Performance is DDos-only sample data: hide it while user data is shown
  const e = empSection(); if (e) e.classList.add("dic-hidden");
  const n = navEmp(); if (n) n.classList.add("dic-hidden");
}

/* ---------- UI state ---------- */
const S = { biz: "cafe", cur: "auto", tab: "table", tbl: { headers: [], rows: [], touched: false }, rv: null, stage: 0, source: "ddos", srcName: "" };
const B = () => BUSINESS[S.biz];
const ROLE_LABEL = r => ({ date: "Date", item: B().item, category: "Category", quantity: B().qty, price: "Unit Price", amount: "Sales Amount (row total)", expense: "Expense Amount", expenseCategory: "Expense Type (Rent, Salaries…)", currency: "Currency" }[r]);
const el = {};
const STEPS = ["Input", "Preview", "Validation", "Analyze", "Results"];

function setStatus(msg, type) { el.status.className = "dic-status " + (type || ""); el.status.textContent = msg; }
function renderSteps() { [...el.steps.children].forEach((li, i) => li.className = i < S.stage ? "done" : i === S.stage ? "now" : ""); }
function renderSource() {
  el.chip.textContent = S.source === "ddos" ? "Showing: DDos sample data (illustrative · November 2026)" : `Showing: your data · ${S.srcName} · ${B().label}`;
  el.chip.className = "dic-chip " + (S.source === "ddos" ? "" : "user");
  el.restore.hidden = S.source === "ddos";
}
function acceptList() { return [".csv", ".tsv", ".txt", ".json", ...Object.entries(FMT).filter(([, ok]) => ok).map(([e]) => "." + e)].join(","); }

/* ----- manual table ----- */

function newTable(rows, cols) {
    S.tbl = {
        headers: Array(cols).fill(""),
        rows: Array.from(
            { length: rows },
            () => Array(cols).fill("")
        ),
        touched: false
    };

    renderGrid();
}

function renderGrid() {
  const wrap = el.grid, { headers, rows } = S.tbl; wrap.replaceChildren();
  const table = h("table", { class: "dic-table" });
  table.append(h("thead", null, h("tr", null, h("th", { class: "dic-corner" }, "#"),
    headers.map((x, c) => h("th", null, h("div", { class: "dic-hcell" }, h("input", { class: "dic-h", "data-h": c, value: x, "aria-label": `Column ${c + 1} name`, placeholder: "Column name" }),
      headers.length > 1 ? h("button", { type: "button", class: "dic-x", "data-delcol": c, title: "Remove column", "aria-label": `Remove column ${c + 1}` }, "×") : null))))));
  table.append(h("tbody", null, rows.map((r, i) => h("tr", null,
    h("th", { class: "dic-rown" }, h("span", null, i + 1), rows.length > 1 ? h("button", { type: "button", class: "dic-x", "data-delrow": i, title: "Remove row", "aria-label": `Remove row ${i + 1}` }, "×") : null),
    r.map((v, c) => h("td", null, h("input", { class: "dic-c", "data-r": i, "data-c": c, value: v, "aria-label": `Row ${i + 1}, ${headers[c] || "column " + (c + 1)}` })))))));
  wrap.append(table);
  el.gridInfo.textContent = `${rows.length} rows × ${headers.length} columns`;
}
function gridClick(e) {
  const b = e.target.closest("button"); if (!b) return;
  const t = S.tbl; t.touched = true;
  if (b.dataset.delcol !== undefined) { const c = +b.dataset.delcol; t.headers.splice(c, 1); t.rows.forEach(r => r.splice(c, 1)); renderGrid(); }
  if (b.dataset.delrow !== undefined) { t.rows.splice(+b.dataset.delrow, 1); renderGrid(); }
}
function addRow() { if (S.tbl.rows.length >= MAN_ROWS) return toast(`The table is limited to ${MAN_ROWS} rows.`); S.tbl.rows.push(Array(S.tbl.headers.length).fill("")); S.tbl.touched = true; renderGrid(); }

function addCol() {
    if (S.tbl.headers.length >= MAN_COLS)
        return toast(`The table is limited to ${MAN_COLS} columns.`);

    S.tbl.headers.push("");
    S.tbl.rows.forEach(r => r.push(""));
    S.tbl.touched = true;
    renderGrid();
}

function toast(msg) { setStatus(msg, "info"); }
function gridPaste(e) {
  const t = e.target; if (!(t instanceof HTMLInputElement)) return;
  const txt = ((e.clipboardData || window.clipboardData).getData("text") || "").replace(/[\r\n]+$/, "");
  if (!/[\t\r\n]/.test(txt)) return;                 // single value -> normal paste
  e.preventDefault();
  let m = parseDelimited(txt, txt.includes("\t") ? "\t" : undefined), r0 = 0, c0 = 0;
  const T = S.tbl; T.touched = true;
  const w = Math.max(...m.map(r => r.length));
  if (t.dataset.h !== undefined) c0 = +t.dataset.h; else { r0 = +t.dataset.r; c0 = +t.dataset.c; }
  while (T.headers.length < Math.min(MAN_COLS, c0 + w)) { T.headers.push(`Column ${T.headers.length + 1}`); T.rows.forEach(r => r.push("")); }
  if (t.dataset.h !== undefined) { m[0].forEach((v, j) => { if (c0 + j < T.headers.length) T.headers[c0 + j] = v; }); m = m.slice(1); }
  while (T.rows.length < Math.min(MAN_ROWS, r0 + m.length)) T.rows.push(Array(T.headers.length).fill(""));
  m.forEach((row, i) => row.forEach((v, j) => { if (T.rows[r0 + i] && c0 + j < T.headers.length) T.rows[r0 + i][c0 + j] = v; }));
  const clipped = (c0 + w > MAN_COLS) || (r0 + m.length > MAN_ROWS);
  renderGrid(); toast(`Pasted ${m.length} rows × ${w} columns.${clipped ? " Some cells were cut off by the table size limit." : ""}`);
}
function gridInput(e) {
  const t = e.target; if (!(t instanceof HTMLInputElement)) return;
  S.tbl.touched = true;
  if (t.dataset.h !== undefined) S.tbl.headers[+t.dataset.h] = t.value; else if (t.dataset.r !== undefined) S.tbl.rows[+t.dataset.r][+t.dataset.c] = t.value;
}
function gridKey(e) {
  if (e.key !== "Enter" || !(e.target instanceof HTMLInputElement) || e.target.dataset.r === undefined) return;
  e.preventDefault(); const n = el.grid.querySelector(`input[data-r="${+e.target.dataset.r + 1}"][data-c="${e.target.dataset.c}"]`); if (n) n.focus();
}
function checkTable() {
  const m = [S.tbl.headers.map(x => x.trim()), ...S.tbl.rows];
  if (!S.tbl.rows.some(r => r.some(v => !isBlank(v)))) return setStatus("The table is empty. Type or paste some data first (or generate a table from a template).", "err");
  openReview(m, { name: "your table", kind: "table" });
}

/* ----- files ----- */
async function handleFile(file) {
  try {
    if (!file) return;
    if (file.size === 0) throw new Error("This file is empty.");
    if (file.size > MAX_FILE) throw new Error(`This file is ${(file.size / 1048576).toFixed(1)} MB; the limit is 15 MB. Try a smaller file.`);
    const ext = (file.name.split(".").pop() || "").toLowerCase();
    setStatus("Reading your file…", "info");
    let matrix, sheets = null;
    if (["csv", "tsv", "txt"].includes(ext)) matrix = parseDelimited(decodeText(await file.arrayBuffer()), ext === "tsv" ? "\t" : undefined);
    else if (ext === "json") matrix = jsonToMatrix(decodeText(await file.arrayBuffer()));
    else if (FMT[ext] === true) {
      const wb = XLSX.read(await file.arrayBuffer(), { type: "array", cellDates: true });
      sheets = wb.SheetNames.map(name => ({ name, matrix: sheetMatrix(wb.Sheets[name]) })).filter(s => s.matrix.some(r => r.some(v => !isBlank(v))));
      if (!sheets.length) throw new Error("This workbook has no sheet with data.");
      matrix = sheets[0].matrix;
    } else if (["xlsx", "xls", "ods"].includes(ext)) throw new Error(`The ${ext.toUpperCase()} reader isn't available in this browser session (the spreadsheet library didn't load or failed its self-check). Save the sheet as CSV, or use the Create Table tab and paste your cells.`);
    else if (["pdf", "png", "jpg", "jpeg", "gif", "webp", "bmp", "doc", "docx"].includes(ext)) throw new Error(`${ext.toUpperCase()} files can't be read here because they aren't tables. Copy the table from the file and paste it into the Create Table tab, or save it as CSV.`);
    else throw new Error(`".${ext}" isn't a supported file type. Supported: ${acceptList().replace(/\./g, "").replace(/,/g, ", ")}.`);
    if (!matrix.length || !matrix.some(r => r.some(v => !isBlank(v)))) throw new Error("No data was found in this file.");
    openReview(matrix, { name: file.name, kind: "file", sheets });
  } catch (err) { setStatus(err.message || "Could not read this file.", "err"); }
}

/* ----- templates ----- */
function csvOf(head, rows) {
  const q = v => { const s = String(v ?? ""); return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  return "\uFEFF" + [head, ...rows].map(r => r.map(q).join(",")).join("\r\n") + "\r\n";
}
function downloadTemplate(k) {
  const b = BUSINESS[k], blob = new Blob([csvOf(b.head, b.rows)], { type: "text/csv;charset=utf-8" });
  const a = h("a", { href: URL.createObjectURL(blob), download: `DDos_${b.label.replace(/\W+/g, "_")}_Illustrative_Template.csv` });
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  setStatus(`Downloaded the ${b.label} template. Its rows are illustrative examples, not real business records.`, "ok");
}
function useTemplate(k) {
  const b = BUSINESS[k]; S.biz = k;
  S.tbl = { headers: [...b.head], rows: b.rows.map(r => r.map(v => v === E ? "" : v)), touched: true };
  renderBiz(); showTab("table"); renderGrid();
  setStatus(`The ${b.label} template is loaded into the table (illustrative sample rows). Edit them or replace them with your own, then press "Check My Data".`, "ok");
}

/* ----- review (preview + mapping + validation + analyze) ----- */
function openReview(matrix, meta) {
  const m = padMatrix(matrix);
  S.rv = { matrix: m, name: meta.name, kind: meta.kind, sheets: meta.sheets || null, sheetIdx: 0, headerIdx: meta.kind === "table" ? 0 : guessHeaderRow(m), opts: { excludeDup: false, currency: S.cur, activeCur: null } };
  deriveReview(); S.stage = 2; renderSteps(); renderReview();
  setStatus(`Loaded ${S.rv.ds.rows.length} rows from ${meta.name}. Check the preview and column mapping below, then press Analyze.`, "info");
  el.review.scrollIntoView({ behavior: "smooth", block: "nearest" });
}
function deriveReview() { const rv = S.rv; rv.ds = buildDataset(rv.matrix, rv.headerIdx); rv.map = detectMapping(rv.ds); }
function renderReview() {
  const rv = S.rv, box = el.review; box.replaceChildren(); if (!rv) return;
  rv.opts.currency = S.cur;
  const ds = rv.ds, V = evaluate(rv), M = rv.map;
  const head = h("div", { class: "dic-rv-head" }, h("div", null, h("h3", null, "Preview & Validation"), h("p", null, `${rv.name} · ${ds.rows.length} rows × ${ds.headers.length} columns`)));
  const ctl = h("div", { class: "dic-rv-ctl" });
  if (rv.sheets && rv.sheets.length > 1) ctl.append(h("label", null, "Sheet ", h("select", { onchange: e => { rv.sheetIdx = +e.target.value; rv.matrix = padMatrix(rv.sheets[rv.sheetIdx].matrix); rv.headerIdx = guessHeaderRow(rv.matrix); deriveReview(); renderReview(); } },
    rv.sheets.map((s, i) => h("option", { value: i, selected: i === rv.sheetIdx }, s.name)))));
  if (rv.kind !== "table") ctl.append(h("label", null, "Header row ", h("input", { type: "number", min: 0, max: 15, value: ds.headerRow, onchange: e => { const n = Math.max(0, Math.min(15, parseInt(e.target.value, 10) || 0)); rv.headerIdx = n - 1; deriveReview(); renderReview(); } }), h("small", null, " (0 = none)")));
  head.append(ctl); box.append(head);
  // preview table
  const pv = h("table", { class: "dic-prev" });
  pv.append(h("thead", null, h("tr", null, h("th", null, "#"), ds.headers.map(x => h("th", null, short(x, 24))))));
  pv.append(h("tbody", null, ds.rows.slice(0, 8).map((r, i) => h("tr", null, h("td", { class: "dic-rown" }, ds.srcRows[i]), r.map(v => h("td", null, short(isBlank(v) ? "" : String(v), 28)))))));
  box.append(h("div", { class: "dic-scroll" }, pv), h("p", { class: "dic-note" }, ds.rows.length > 8 ? `Showing the first 8 of ${fmt(ds.rows.length)} rows.` : `Showing all ${ds.rows.length} rows.`));
  // mapping
  const grid = h("div", { class: "dic-map" });
  ROLE_KEYS.forEach(role => {
    const m = M[role], sample = c => { const v = ds.rows.map(r => r[c]).find(x => !isBlank(x)); return v === undefined ? "" : " — e.g. " + short(String(v), 16); };
    const sel = h("select", { "aria-label": ROLE_LABEL(role), onchange: e => { const c = +e.target.value; M[role] = { col: c, conf: c < 0 ? "none" : "user", confirmed: true, reason: "" };
      if (c >= 0) ROLE_KEYS.forEach(o => { if (o !== role && M[o].col === c) M[o] = { col: -1, conf: "none", confirmed: true }; }); renderReview(); } },
      h("option", { value: -1, selected: m.col < 0 }, "— not in my data —"), ds.headers.map((x, c) => h("option", { value: c, selected: m.col === c }, x + sample(c))));
    let badge;
    if (m.col < 0) badge = h("span", { class: "dic-b none" }, "Not used");
    else if (m.conf === "low" && !m.confirmed) badge = h("span", { class: "dic-b warn" }, "⚠ Please confirm. " + m.reason, " ", h("button", { type: "button", class: "dic-mini", onclick: () => { m.confirmed = true; renderReview(); } }, "Yes, this is right"));
    else badge = h("span", { class: "dic-b ok" }, m.conf === "user" ? "✓ Chosen by you" : m.conf === "low" ? "✓ Confirmed" : "✓ Detected");
    grid.append(h("div", { class: "dic-maprow" }, h("div", { class: "dic-maplab" }, ROLE_LABEL(role)), sel, badge));
  });
  box.append(h("h4", { class: "dic-sub" }, "What is in each column?"), h("p", { class: "dic-note" }, `We matched your columns by name and by their values. Anything we're unsure about is marked, and nothing is analyzed until you confirm it. Tuned for: ${B().label} (${B().desc})`), grid);
  // metric preview
  const has = r => M[r].col >= 0, rev = has("amount") || (has("price") && has("quantity"));
  const chips = [["Revenue", rev], ["Profit", rev && has("expense")], [B().kpiQty, has("quantity")], ["Best seller", (has("item") || has("category")) && (has("quantity") || rev)], ["Sales over time", has("date") && (rev || has("quantity"))], ["Expense breakdown", has("expense") && has("expenseCategory")]];
  box.append(h("div", { class: "dic-chips" }, chips.map(([n, ok]) => h("span", { class: "dic-chipm " + (ok ? "on" : "off"), title: ok ? "Will be calculated" : "Data not available with the current columns" }, (ok ? "✓ " : "✕ ") + n))));
  // validation
  const items = [...V.E.map(t => ["err", "✕", t]), ...V.blockers.map(r => ["warn", "⚠", `Please confirm the "${ROLE_LABEL(r)}" column above.`]), ...V.W.map(t => ["warn", "⚠", t]), ...V.I.map(t => ["info", "ℹ", t])];
  box.append(h("h4", { class: "dic-sub" }, "Validation"), h("ul", { class: "dic-val" }, items.map(([c, i, t]) => h("li", { class: c }, h("b", null, i), " ", t))));
  const opts = h("div", { class: "dic-opts" });
  if (V.currencies.length > 1) opts.append(h("label", null, "Analyze currency ", h("select", { onchange: e => { rv.opts.activeCur = e.target.value; renderReview(); } }, V.currencies.map(c => h("option", { value: c, selected: c === V.active }, c)))));
  if (V.q && V.q.dups) opts.append(h("label", { class: "dic-check" }, h("input", { type: "checkbox", checked: rv.opts.excludeDup, onchange: e => { rv.opts.excludeDup = e.target.checked; renderReview(); } }), ` Exclude ${V.q.dups} duplicate row${V.q.dups > 1 ? "s" : ""}`));
  box.append(opts);
  const blocked = V.E.length > 0 || V.blockers.length > 0;
  const btn = h("button", { type: "button", class: "dic-btn", id: "dicAnalyze", disabled: blocked, onclick: () => runAnalysis(btn) }, "Analyze My Data");
  box.append(h("div", { class: "dic-actions" }, btn, blocked ? h("span", { class: "dic-note" }, V.E.length ? "Fix the red items first." : "Confirm the marked columns to continue.") : h("span", { class: "dic-note ok" }, "Ready to analyze.")));
}
function runAnalysis(btn) {
  btn.disabled = true; btn.textContent = "Analyzing…"; setStatus("Analyzing your data…", "info");
  setTimeout(() => {
    try {
      const rv = S.rv, V = evaluate(rv);
      if (V.E.length || V.blockers.length) { renderReview(); return; }
      const R = analyze(V.recs, V.active);
      applyUser(R, B());
      S.source = "user"; S.srcName = rv.name; S.stage = 4; renderSteps(); renderSource();
      const w = V.W.length ? ` ${V.W.length} warning${V.W.length > 1 ? "s" : ""} noted above.` : "";
      setStatus(`Done. ${fmt(R.n)} rows analyzed${R.hasRevenue ? ` · Revenue ${fmt(R.revenue)}${R.cur ? " " + R.cur : ""}` : ""}. The dashboard below now shows your data.${w}`, "ok");
      const k = document.querySelector(".kpi-grid"); if (k) k.scrollIntoView({ behavior: "smooth", block: "start" });
    } catch (err) { setStatus("Something went wrong while analyzing: " + (err.message || err), "err"); }
    renderReview();
  }, 30);
}
function restoreSample() {
  applyOriginal(); S.source = "ddos"; S.stage = S.rv ? 2 : 0; renderSteps(); renderSource();
  setStatus("The original DDos sample dashboard (November 2026, illustrative data) has been restored. Your data is still in the form above.", "ok");
}

/* ---------- build the section ---------- */
function renderBiz() {
  el.biz.replaceChildren(...Object.entries(BUSINESS).map(([k, b]) => h("button", { type: "button", class: "dic-pill", "aria-pressed": k === S.biz, onclick: () => {
    S.biz = k; renderBiz(); if (!S.tbl.touched) newTable(S.tbl.rows.length, S.tbl.headers.length); if (S.rv) renderReview(); if (S.source === "user") renderSource(); } }, h("span", null, b.icon), " ", b.label)));
}
function showTab(t) {
  S.tab = t;
  el.tabs.forEach(b => { const on = b.dataset.tab === t; b.setAttribute("aria-selected", on); b.classList.toggle("on", on); });
  Object.entries(el.panels).forEach(([k, p]) => p.hidden = k !== t);
}
function build() {
  el.steps = h("ol", { class: "dic-steps" }, STEPS.map(s => h("li", null, s)));
  el.status = h("p", { class: "dic-status", role: "status", "aria-live": "polite" }, "Pick your business type, then choose how to add your data.");
  el.chip = h("span", { class: "dic-chip" });
  el.restore = h("button", { type: "button", class: "dic-btn ghost", id: "ddosResetData", onclick: restoreSample, hidden: true }, "Restore Sample Data");
  el.biz = h("div", { class: "dic-pills", role: "group", "aria-label": "Business type" });
  const cur = h("label", { class: "dic-cur" }, "Currency ", h("select", { onchange: e => { S.cur = e.target.value; if (S.rv) renderReview(); } },
    [["auto", "Not specified / from my data"], ["EGP", "EGP"], ["USD", "USD"], ["EUR", "EUR"], ["SAR", "SAR"], ["AED", "AED"], ["GBP", "GBP"]].map(([v, t]) => h("option", { value: v }, t))));
  const tabDefs = [["table", "▦", "Create My Own Table", "Type or paste (Ctrl+V) — no file needed"], ["file", "⇪", "Upload My File", ""], ["tpl", "❐", "Sample Templates", "Illustrative examples per business"]];
  el.tabs = tabDefs.map(([k, ic, t, d]) => h("button", { type: "button", role: "tab", class: "dic-tab", "data-tab": k, onclick: () => showTab(k) }, h("span", { class: "dic-ic" }, ic), h("b", null, t), h("small", null, k === "file" ? "CSV, JSON" + (FMT.xlsx || FMT.xls || FMT.ods ? ", Excel" : "") + " — any column names" : d)));
  // table panel

const rowsIn = h("input", {
    type: "number",
    min: 1,
    max: MAN_ROWS,
    value: 3,
    id: "dicRows"
});

const colsIn = h("input", {
    type: "number",
    min: 1,
    max: MAN_COLS,
    value: 3,
    id: "dicCols"
});
  el.grid = h("div", { class: "dic-gridwrap", onclick: gridClick, oninput: gridInput, onpaste: gridPaste, onkeydown: gridKey });
  el.gridInfo = h("span", { class: "dic-note" });
  const gen = () => { const r = parseInt(rowsIn.value, 10), c = parseInt(colsIn.value, 10);
    if (!(r >= 1 && r <= MAN_ROWS && c >= 1 && c <= MAN_COLS)) return setStatus(`Rows must be 1–${MAN_ROWS} and columns 1–${MAN_COLS}.`, "err");
    if (S.tbl.touched && !window.confirm("Replace the current table with a new empty one?")) return; newTable(r, c); setStatus(`A ${r} × ${c} table is ready. Type your data, or copy cells from Excel and press Ctrl+V.`, "info"); };
  const tablePanel = h("div", { class: "dic-panel" },
    h("div", { class: "dic-gen" }, h("label", null, "Rows ", rowsIn), h("label", null, "Columns ", colsIn), h("button", { type: "button", class: "dic-btn", onclick: gen }, "Generate Table")),
    h("p", { class: "dic-note" }, "Name your columns in the top row (any language). Tip: copy cells in Excel, click a cell here and press Ctrl+V — the table grows to fit."),
    el.grid, h("div", { class: "dic-actions" }, h("button", { type: "button", class: "dic-btn ghost", onclick: addRow }, "+ Row"), h("button", { type: "button", class: "dic-btn ghost", onclick: addCol }, "+ Column"),
      h("button", { type: "button", class: "dic-btn ghost", onclick: () => { if (!S.tbl.touched || window.confirm("Clear all cells?")) { S.tbl.rows = S.tbl.rows.map(r => r.map(() => "")); S.tbl.touched = false; renderGrid(); } } }, "Clear cells"), el.gridInfo,
      h("button", { type: "button", class: "dic-btn push", onclick: checkTable }, "Check My Data →")));
  // file panel
  const input = h("input", { type: "file", id: "dicFile", accept: acceptList(), hidden: true, onchange: e => { const f = e.target.files && e.target.files[0]; e.target.value = ""; handleFile(f); } });
  const drop = h("div", { class: "dic-drop", tabindex: 0, role: "button", "aria-label": "Choose a file or drop it here", onclick: () => input.click(),
    onkeydown: e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); input.click(); } },
    ondragover: e => { e.preventDefault(); drop.classList.add("over"); }, ondragleave: () => drop.classList.remove("over"),
    ondrop: e => { e.preventDefault(); drop.classList.remove("over"); handleFile(e.dataTransfer.files && e.dataTransfer.files[0]); } },
    h("div", { class: "dic-dropic" }, "⇪"), h("b", null, "Drop your file here, or click to browse"), h("small", null, "Your file never leaves this browser."));
  const fmts = [".csv", ".tsv", ".txt", ".json", FMT.xlsx && ".xlsx", FMT.xls && ".xls", FMT.ods && ".ods"].filter(Boolean);
  const filePanel = h("div", { class: "dic-panel" }, input, drop,
    h("p", { class: "dic-note" }, "Accepted here: " + fmts.join(" ") + ". Column names can be anything (English or Arabic) — you'll confirm the meaning of each column before analysis."),
    (FMT.xlsx || FMT.xls || FMT.ods) ? null : h("p", { class: "dic-note warn" }, "Excel files can't be read right now (the spreadsheet library didn't load or didn't pass its self-check). Save as CSV, or paste your cells into the Create Table tab."),
    h("p", { class: "dic-note" }, "PDF or image files can't be read (they aren't tables). Copy the table and paste it into the Create Table tab."));
  // templates panel
  const tplPanel = h("div", { class: "dic-panel" }, h("p", { class: "dic-note" }, "Templates contain illustrative sample records — not actual business data. Replace them with your own."),
    h("div", { class: "dic-tpls" }, Object.entries(BUSINESS).map(([k, b]) => h("div", { class: "dic-tpl" }, h("h4", null, b.icon + " " + b.label), h("p", null, b.desc), h("small", null, "Columns: " + b.head.join(", ")),
      h("div", { class: "dic-actions" }, h("button", { type: "button", class: "dic-btn ghost", onclick: () => downloadTemplate(k) }, "Download CSV"), h("button", { type: "button", class: "dic-btn ghost", onclick: () => useTemplate(k) }, "Use in table"))))));
  el.panels = { table: tablePanel, file: filePanel, tpl: tplPanel };
  el.review = h("div", { class: "dic-review", id: "dicReview" });
  root.append(
    h("div", { class: "dic-top" }, h("div", null, h("p", { class: "dashboard-label" }, "DDOS / DATA INPUT CENTER"), h("h2", null, "Analyze Any Business"),
      h("p", { class: "dic-lead" }, "Bring your own data in any layout. We read it, check it, and update the dashboard below — nothing is analyzed until you confirm it.")), el.steps),
    h("div", { class: "dic-row" }, h("div", null, h("b", { class: "dic-k" }, "1 · Business type"), el.biz), cur),
    h("div", { class: "dic-tabs", role: "tablist" }, el.tabs), tablePanel, filePanel, tplPanel, el.review,
    h("div", { class: "dic-foot" }, el.chip, el.restore), el.status,
    h("p", { class: "dic-note small" }, "Privacy & storage: your data is processed only in this browser tab and is not uploaded or saved. It disappears when you refresh. Restore Sample Data brings back the original DDos dashboard without reloading."));
renderBiz(); showTab("table"); newTable(3, 3); renderSteps(); renderSource();
  if (!window.Chart) setStatus("Charts could not load (Chart.js unavailable, are you offline?). KPIs and insights will still update.", "err");
}
build();
})();
