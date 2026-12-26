// Print / save as PDF / open in Excel, for result sheets, fee lists and attendance.

/** A CSV file that Excel opens with Bangla intact (UTF-8 with a BOM). */
export function downloadCsv(filename: string, header: string[], rows: (string | number)[][]) {
  const esc = (v: string | number) => { const s = String(v ?? ""); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const csv = "\ufeff" + [header, ...rows].map((r) => r.map(esc).join(",")).join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  a.download = filename.replace(/[\\/:*?"<>|]+/g, "-") + ".csv";
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}

const html = (s: string | number) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

/** A clean printable page (the browser's print lets you pick "Save as PDF"). */
export function printSheet(title: string, subtitle: string, header: string[], rows: (string | number)[][], foot = "") {
  const w = window.open("", "_blank");
  if (!w) return false;
  w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${html(title)}</title>
<style>
  body { font-family: "Hind Siliguri", "Noto Sans Bengali", system-ui, sans-serif; margin: 28px; color: #111; }
  h1 { font-size: 20px; margin: 0 0 4px; } p { margin: 0 0 14px; color: #444; font-size: 13px; }
  table { width: 100%; border-collapse: collapse; font-size: 14px; }
  th, td { border: 1px solid #999; padding: 6px 8px; text-align: left; }
  th { background: #eee; } tr:nth-child(even) td { background: #fafafa; }
  .foot { margin-top: 14px; font-size: 12px; color: #555; }
  @media print { body { margin: 12mm; } }
</style></head><body>
<h1>${html(title)}</h1><p>${html(subtitle)}</p>
<table><thead><tr>${header.map((h) => `<th>${html(h)}</th>`).join("")}</tr></thead>
<tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${html(c)}</td>`).join("")}</tr>`).join("")}</tbody></table>
${foot ? `<p class="foot">${html(foot)}</p>` : ""}
<script>window.onload = () => setTimeout(() => window.print(), 300);</script>
</body></html>`);
  w.document.close();
  return true;
}

/** Print any ready-made HTML (used by the question paper). */
export function printHtml(title: string, bodyHtml: string, css = "") {
  const w = window.open("", "_blank");
  if (!w) return false;
  w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${html(title)}</title><style>
  body { font-family: "Hind Siliguri", "Noto Sans Bengali", system-ui, sans-serif; margin: 28px; color: #111; line-height: 1.55; }
  @media print { body { margin: 14mm; } .page-break { page-break-before: always; } } ${css}</style></head><body>${bodyHtml}
<script>window.onload = () => setTimeout(() => window.print(), 300);</script></body></html>`);
  w.document.close();
  return true;
}
export { html as escapeHtml };
