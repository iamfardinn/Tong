import { useLang } from "../i18n";
import { downloadCsv, printSheet } from "../data/exporter";

/** Two big buttons under a sheet: print (or save as PDF) and download for Excel. */
export function ExportBar({ title, subtitle, header, rows, file }: { title: string; subtitle: string; header: string[]; rows: (string | number)[][]; file: string }) {
  const { lang } = useLang();
  const bn = lang === "bn";
  return (
    <div className="tk-export" role="group" aria-label={bn ? "প্রিন্ট ও ডাউনলোড" : "Print and download"}>
      <button className="btn btn-ghost" onClick={() => printSheet(title, subtitle, header, rows)}>🖨 {bn ? "প্রিন্ট / PDF" : "Print / PDF"}</button>
      <button className="btn btn-ghost" onClick={() => downloadCsv(file, header, rows)}>📊 {bn ? "Excel-এ নিন" : "Excel file"}</button>
    </div>
  );
}
