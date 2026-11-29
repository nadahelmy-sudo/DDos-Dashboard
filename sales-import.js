/* DDos Sales Data Import - add after script.js */
(() => {
  "use strict";

  const money = n => `${Number(n || 0).toLocaleString("en-US")} EGP`;
  const number = n => Number(n || 0).toLocaleString("en-US");

  function parseCSV(text) {
    const rows = [];
    let row = [], cell = "", quoted = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i], next = text[i + 1];
      if (c === '"' && quoted && next === '"') { cell += '"'; i++; }
      else if (c === '"') quoted = !quoted;
      else if (c === "," && !quoted) { row.push(cell.trim()); cell = ""; }
      else if ((c === "\n" || c === "\r") && !quoted) {
        if (c === "\r" && next === "\n") i++;
        row.push(cell.trim());
        if (row.some(v => v !== "")) rows.push(row);
        row = []; cell = "";
      } else cell += c;
    }
    row.push(cell.trim());
    if (row.some(v => v !== "")) rows.push(row);
    if (!rows.length) throw new Error("The CSV file is empty.");
    const headers = rows.shift().map(h => h.replace(/^\uFEFF/, "").trim().toLowerCase());
    return rows.map(values => Object.fromEntries(headers.map((h, i) => [h, values[i] ?? ""])));
  }

  function chartFor(id) {
    const canvas = document.getElementById(id);
    return canvas && window.Chart ? Chart.getChart(canvas) : null;
  }

  function injectStyles() {
    if (document.getElementById("ddos-import-styles")) return;
    const style = document.createElement("style");
    style.id = "ddos-import-styles";
    style.textContent = `
      .ddos-import-panel{margin:0 0 30px;padding:22px 24px;border:1px solid rgba(185,133,79,.42);border-radius:13px;background:linear-gradient(145deg,rgba(36,24,17,.96),rgba(16,11,8,.96));position:relative;z-index:2}
      .ddos-import-top{display:flex;justify-content:space-between;align-items:center;gap:14px;flex-wrap:wrap}
      .ddos-import-panel h2{color:#e8b779;font-size:21px;margin:0 0 6px}
      .ddos-import-panel p{color:#b9a99b;font-size:13px;line-height:1.6;margin:0}
      .ddos-import-actions{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-top:16px}
      .ddos-import-btn{border:1px solid #c9955b;background:#c9955b;color:#160e09;padding:11px 18px;border-radius:7px;font-weight:700;cursor:pointer}
      .ddos-import-btn.secondary{background:transparent;color:#e8b779}
      .ddos-import-status{margin-top:12px!important;font-size:13px!important}
      .ddos-import-status.ok{color:#45c98a!important}.ddos-import-status.err{color:#ff8c8c!important}
      .ddos-import-note{margin-top:10px!important;color:#928176!important;font-size:11px!important}
      @media(max-width:650px){.ddos-import-panel{padding:18px}.ddos-import-btn{width:100%}}
    `;
    document.head.appendChild(style);
  }

  function mountPanel() {
    if (document.getElementById("ddosImportPanel")) return;
    const page = document.querySelector(".dashboard-page");
    if (!page) return;
    const header = page.querySelector(".dashboard-header");
    const panel = document.createElement("section");
    panel.className = "ddos-import-panel";
    panel.id = "ddosImportPanel";
    panel.innerHTML = `
      <div class="ddos-import-top">
        <div><h2>Sales Data Import</h2><p>Upload a DDos sales Excel or CSV file to refresh dashboard KPIs and charts.</p></div>
      </div>
      <div class="ddos-import-actions">
        <input id="ddosCsvFile" type="file" accept=".csv,.xlsx,.xls,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel" hidden>
        <button class="ddos-import-btn" id="ddosChooseCsv" type="button">Choose Excel / CSV File</button>
        <button class="ddos-import-btn secondary" id="ddosResetData" type="button">Restore Sample Data</button>
      </div>
      <p id="ddosImportStatus" class="ddos-import-status" aria-live="polite">Using the original November 2026 illustrative sample data.</p>
      <p class="ddos-import-note">Required columns: Date, Product, Category, Size, Quantity, Unit Price (EGP). Uploads are processed in this browser session only; no database or permanent storage is used.</p>
    `;
    if (header) header.insertAdjacentElement("afterend", panel);
    else page.prepend(panel);

    const input = panel.querySelector("#ddosCsvFile");
    panel.querySelector("#ddosChooseCsv").addEventListener("click", () => input.click());
    input.addEventListener("change", async e => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
const isExcel = /\.(xlsx|xls)$/i.test(file.name);

let records;

if (isExcel) {
  if (!window.XLSX) {
    throw new Error("Excel library not loaded. Check your internet connection and reload the page.");
  }

  const buffer = await file.arrayBuffer();

  const workbook = XLSX.read(buffer, {
    type: "array",
    cellDates: true
  });

  const firstSheet = workbook.SheetNames[0];

  if (!firstSheet) {
    throw new Error("The Excel file contains no worksheets.");
  }

  const worksheet = workbook.Sheets[firstSheet];

  const data = XLSX.utils.sheet_to_json(worksheet, {
    header: 1,
    defval: "",
    raw: false,
    dateNF: "yyyy-mm-dd"
  });

  if (!data.length) {
    throw new Error("The Excel sheet is empty.");
  }

  const headers = data.shift().map(h =>
    String(h ?? "").replace(/^\uFEFF/, "").trim().toLowerCase()
  );

  records = data
    .filter(row => row.some(value => String(value).trim() !== ""))
    .map(row =>
      Object.fromEntries(
        headers.map((header, index) => [header, row[index] ?? ""])
      )
    );

} else {
  records = parseCSV(await file.text());
}

const sales = validateRows(records);
applySales(sales);
        setStatus(`Successfully imported ${sales.length} sales rows. Dashboard updated.`, "ok");
      } catch (err) {
        setStatus(err.message || "Could not import this file.", "err");
      } finally {
        input.value = "";
      }
    });
    panel.querySelector("#ddosResetData").addEventListener("click", () => {
      location.reload();
    });
  }

  function validateRows(rows) {
    const required = ["date", "product", "category", "size", "quantity"];
    const first = rows[0] || {};
    const keys = Object.keys(first);
    const unitPriceKey = keys.find(k => k === "unit price (egp)" || k === "unit price" || k === "price");
    const missing = required.filter(k => !keys.includes(k));
    if (missing.length || !unitPriceKey) {
      throw new Error("CSV columns are missing. Use the supplied DDos template with Date, Product, Category, Size, Quantity and Unit Price (EGP).");
    }

    const productMap = new Map(productsData.items.map(p => [p.name.toLowerCase(), p]));
    const clean = rows.filter(r => Object.values(r).some(v => String(v).trim() !== "")).map((r, i) => {
      const product = productMap.get(String(r.product).trim().toLowerCase());
      const category = String(r.category).trim().toLowerCase();
      const size = String(r.size).trim().toLowerCase();
      const date = String(r.date).trim();
      const qty = Number(r.quantity);
      const price = Number(String(r[unitPriceKey]).replace(/[, EGP]/g, ""));
      if (!product) throw new Error(`Row ${i + 2}: product "${r.product}" is not in the DDos menu.`);
      if (category !== product.category.toLowerCase()) throw new Error(`Row ${i + 2}: category does not match ${product.name}.`);
      if (!["medium", "large"].includes(size)) throw new Error(`Row ${i + 2}: Size must be Medium or Large.`);
      if (!date || Number.isNaN(Date.parse(date))) throw new Error(`Row ${i + 2}: enter a valid date (YYYY-MM-DD recommended).`);
      if (!Number.isInteger(qty) || qty <= 0) throw new Error(`Row ${i + 2}: Quantity must be a positive whole number.`);
      if (!Number.isFinite(price) || price <= 0) throw new Error(`Row ${i + 2}: Unit Price must be a positive number.`);
      const expectedPrice = size === "medium" ? product.mediumPrice : product.largePrice;
      if (price !== expectedPrice) throw new Error(`Row ${i + 2}: ${product.name} (${size}) price must be ${expectedPrice} EGP.`);
      return { date: new Date(date).toISOString().slice(0,10), product: product.name, category: product.category, size, quantity: qty, price, revenue: qty * price };
    });
    if (!clean.length) throw new Error("No completed sales rows found. Enter a date and quantity for at least one item.");
    return clean;
  }

  function applySales(rows) {
    const byDate = new Map(), byProduct = new Map();
    let total = 0, cups = 0, hot = 0, cold = 0;
    rows.forEach(r => {
      total += r.revenue; cups += r.quantity;
      if (r.category === "Hot") hot += r.revenue; else cold += r.revenue;
      byDate.set(r.date, (byDate.get(r.date) || 0) + r.revenue);
      const current = byProduct.get(r.product) || { qty: 0, revenue: 0 };
      current.qty += r.quantity; current.revenue += r.revenue;
      byProduct.set(r.product, current);
    });

    const dates = [...byDate.keys()].sort();
    const products = [...byProduct.keys()].sort((a,b) => byProduct.get(b).qty - byProduct.get(a).qty);
    const expenses = Number(expenseData.total);
    const profit = total - expenses;
    const best = products[0] || "—";

    const set = (id, value) => { const el = document.getElementById(id); if (el) el.textContent = value; };
    set("totalRevenue", money(total));
    set("netProfit", money(profit));
    set("totalCups", number(cups));
    set("bestProduct", `${best} (${number(byProduct.get(best)?.qty || 0)})`);

    const salesChart = chartFor("salesChart");
    if (salesChart) {
      salesChart.data.labels = dates.map(d => d.slice(5));
      salesChart.data.datasets[0].data = dates.map(d => rows.filter(r => r.date === d && r.category === "Hot").reduce((s,r)=>s+r.revenue,0));
      salesChart.data.datasets[1].data = dates.map(d => rows.filter(r => r.date === d && r.category === "Cold").reduce((s,r)=>s+r.revenue,0));
      salesChart.data.datasets[2].data = dates.map(d => byDate.get(d));
      salesChart.update();
    }

    const productsChart = chartFor("productsChart");
    if (productsChart) {
      productsChart.data.labels = products;
      productsChart.data.datasets[0].data = products.map(p => byProduct.get(p).qty);
      productsChart.update();
    }

    const financialChart = chartFor("financialChart");
    if (financialChart) {
      financialChart.data.datasets[0].data = [total, expenses, profit];
      financialChart.update();
    }

    const insights = document.querySelector(".insights-card");
    if (insights) {
      insights.innerHTML = `<h3>Imported Data Insights</h3><p>Total imported sales: ${money(total)} across ${number(cups)} cups. ${best} is the best-selling product with ${number(byProduct.get(best).qty)} cups. ${hot >= cold ? "Hot drinks" : "Cold drinks"} generated higher revenue. Estimated expenses remain ${money(expenses)} because the uploaded file contains sales only.</p>`;
    }
    const margin = total ? (profit / total * 100).toFixed(1) : "0.0";
    setStatus(`Imported ${rows.length} rows • Revenue ${money(total)} • Estimated profit ${money(profit)} • Profit margin ${margin}%.`, "ok");
  }

  function setStatus(message, type) {
    const el = document.getElementById("ddosImportStatus");
    if (!el) return;
    el.textContent = message;
    el.className = `ddos-import-status ${type || ""}`;
  }

  function start() {
    if (typeof productsData === "undefined" || typeof expenseData === "undefined") {
      console.error("DDos Import: data.js must load before sales-import.js.");
      return;
    }
    injectStyles();
    mountPanel();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
