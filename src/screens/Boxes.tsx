import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useBi, useLang } from "../i18n";
import { useStore } from "../data/store";
import { groupBoxes, indexFiles, matches, OTHER, type Box, type FileItem } from "../data/boxes";
import { useMediaUrl } from "../data/media";
import { TopBar } from "../components/TopBar";
import { PageHead } from "../components/PageHead";
import { dayLabel } from "../components/ChatRows";
import { fileSize, useAuthor } from "../components/Bubble";

/**
 * My boxes: every file and photo shared in my chats, sorted into topic boxes by
 * name ("Physics 1st paper MCQ" → Physics · 1st paper · MCQ) and searchable by keyword.
 * Opening a file once keeps a copy on this phone.
 */
export default function Boxes() {
  const { lang, num } = useLang();
  const tx = useBi();
  const { messages, myChats, hidden, fileBoxes } = useStore();
  const author = useAuthor();
  const bn = lang === "bn";
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const files = useMemo(() => indexFiles(messages, myChats, hidden, fileBoxes), [messages, myChats, hidden, fileBoxes]);
  const boxes = groupBoxes(files);
  const found = query.trim() ? files.filter((f) => matches(f, query, f.m.anon ? "" : author(f.m, false))) : null;
  const inBox = open ? boxes.find((b) => b.box.key === open) : null;

  return (
    <main className="page-pad boxes">
      <TopBar />
      <PageHead kanji="帳面" title={bn ? "আমার বাক্স" : "My boxes"}>
        <Link to="/notes" className="crumb">‹ {bn ? "নোট" : "Notes"}</Link>
        <p>{bn ? "চ্যাটে পাওয়া সব ফাইল, বিষয় ধরে বাক্সে সাজানো। নাম, বিষয় বা কথা লিখে খোঁজো।" : "Every file from your chats, sorted into boxes by subject. Search by name, subject or any word."}</p>
      </PageHead>
      <div className="form box-search">
        <input className="field" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={bn ? "যেমন: physics mcq, রসায়ন সাজেশন" : "e.g. physics mcq, chemistry suggestion"} aria-label={bn ? "ফাইল খোঁজো" : "Search files"} />
      </div>

      {found ? (
        found.length ? <ul className="list file-list">{found.map((f) => <FileRow key={f.m.id} f={f} boxes={boxes.map((b) => b.box)} />)}</ul>
          : <p className="rows-none">{bn ? "এই কথায় কোনো ফাইল পাওয়া যায়নি।" : "No files match those words."}</p>
      ) : inBox ? (
        <>
          <button className="linkish back-boxes" onClick={() => setOpen(null)}>‹ {bn ? "সব বাক্স" : "All boxes"}</button>
          <h2 className="section-title">{tx(inBox.box.label)}</h2>
          <ul className="list file-list">{inBox.files.map((f) => <FileRow key={f.m.id} f={f} boxes={boxes.map((b) => b.box)} />)}</ul>
        </>
      ) : boxes.length ? (
        <ul className="box-grid">
          {boxes.map(({ box, files: list }) => (
            <li key={box.key}>
              <button className={box.key === "other" ? "box-card other" : "box-card"} onClick={() => setOpen(box.key)}>
                <span className="box-lid" aria-hidden="true" />
                <b>{tx(box.label)}</b>
                <small>{bn ? `${num(list.length)}টি ফাইল` : `${list.length} ${list.length === 1 ? "file" : "files"}`}</small>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="rows-none">{bn ? "চ্যাটে কেউ ফাইল বা ছবি পাঠালে এখানে নিজে থেকেই জমা হবে।" : "Files and photos sent in your chats collect here by themselves."}</p>
      )}
    </main>
  );
}

function FileRow({ f, boxes }: { f: FileItem; boxes: Box[] }) {
  const { lang, num } = useLang();
  const tx = useBi();
  const { setFileBox } = useStore();
  const author = useAuthor();
  const navigate = useNavigate();
  const bn = lang === "bn";
  const [move, setMove] = useState(false);
  const url = useMediaUrl(f.m.media!.id, f.m.media!.path, f.m.media!.bucket);
  const media = f.m.media!;
  return (
    <li className="row file-row">
      <span className="file-ico" aria-hidden="true">{media.kind === "photo" ? "🖼️" : /\.pdf$/i.test(media.name) ? "📕" : "📄"}</span>
      <span className="file-main">
        <b>{media.name}</b>
        <span className="file-tags"><i>{tx(f.box.label)}</i>{f.tags.map((x) => <i key={x.en}>{tx(x)}</i>)}</span>
        <small>{[...new Set([f.chat.name, author(f.m)])].filter(Boolean).join(" · ")} · {dayLabel(f.m.at, lang)} · {num(fileSize(media.size))}</small>
        <span className="file-actions">
          {url ? <a className="btn btn-ghost" href={url} download={media.name}>{bn ? "খোলো" : "Open"}</a>
            : <span className="hint">{url === null ? (bn ? "এই ফোনে নেই" : "Not on this phone") : bn ? "আনছে…" : "Getting it…"}</span>}
          <button className="btn btn-ghost" onClick={() => navigate(`${f.chat.anonOnly ? "/anon" : "/chats"}/${f.chat.id}`, { state: { jump: f.m.id } })}>{bn ? "চ্যাটে দেখো" : "Show in chat"}</button>
          <button className="linkish" onClick={() => setMove(!move)}>{bn ? "বাক্স বদলাও" : "Move"}</button>
        </span>
        {move && (
          <select className="field" value={f.box.key} onChange={(e) => { const b = [...boxes, OTHER].find((x) => x.key === e.target.value); if (b) setFileBox(media.id, b); setMove(false); }} aria-label={bn ? "বাক্স" : "Box"}>
            {[...boxes.filter((b) => b.key !== "other"), OTHER].map((b) => <option key={b.key} value={b.key}>{tx(b.label)}</option>)}
          </select>
        )}
      </span>
    </li>
  );
}
