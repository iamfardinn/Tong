import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { clockTime, useBi, useLang } from "../i18n";
import { sample, useStore } from "../data/store";
import { questions } from "../data/practice";
import { useMediaUrl } from "../data/media";
import type { Media, Message } from "../data/types";
import { Mascot, type Mood, type Who } from "./Mascot";
import { WordSticker, WORDS } from "./Ink";
import { hue } from "./Avatar";

const isBn = (s: string) => /[\u0980-\u09FF]/.test(s);
export const clip = (secs: number) => `${Math.floor(secs / 60)}:${String(Math.floor(secs % 60)).padStart(2, "0")}`;
const fileSize = (n: number) => (n > 1e6 ? `${(n / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1000))} KB`);

/** One line describing a message, for the chat list and quotes. */
export function usePreview() {
  const { lang } = useLang();
  const { notes } = useStore();
  const bn = lang === "bn";
  return (m: Message): string => {
    if (m.deleted) return bn ? "মেসেজ মুছে ফেলা হয়েছে" : "Message deleted";
    if (m.text) return m.text;
    if (m.media) return { photo: bn ? "📷 ছবি" : "📷 Photo", voice: bn ? "🎤 ভয়েস মেসেজ" : "🎤 Voice message", file: `📄 ${m.media.name}` }[m.media.kind];
    if (m.noteId) return `📒 ${notes.find((n) => n.id === m.noteId)?.title ?? (bn ? "নোট" : "Note")}`;
    if (m.quizId) return bn ? "❓ একটা এমসিকিউ" : "❓ Quick question";
    return m.sticker?.startsWith("word:") ? WORDS[Number(m.sticker.slice(5))] : bn ? "স্টিকার" : "Sticker";
  };
}

/** Message text with links and @AI picked out. */
function Rich({ text }: { text: string }) {
  return <>{text.split(/(https?:\/\/[^\s]+|@ai\b)/i).map((s, i) =>
    /^https?:/i.test(s) ? <a key={i} href={s} target="_blank" rel="noopener noreferrer">{s}</a> : /^@ai$/i.test(s) ? <b key={i} className="at-ai">{s}</b> : s)}</>;
}

function MediaView({ m }: { m: Media }) {
  const { lang, num } = useLang();
  const url = useMediaUrl(m.id);
  const bn = lang === "bn";
  if (url === null) return <em className="gone">{bn ? "ফাইলটা এই ডিভাইসে নেই" : "This file isn't on this device"}</em>;
  if (m.kind === "photo")
    return <a href={url} target="_blank" rel="noopener noreferrer" className="photo" style={{ aspectRatio: `${m.w} / ${m.h}` }}>{url && <img src={url} alt={bn ? "পাঠানো ছবি" : "Shared photo"} />}</a>;
  if (m.kind === "voice") return <span className="voice"><audio controls src={url} preload="metadata" /><small>{num(clip(m.secs ?? 0))}</small></span>;
  // always a download: a shared web page must never run inside the app
  return <a className="card-in" href={url} download={m.name}><i aria-hidden="true">📄</i><span><b>{m.name}</b><small>{num(fileSize(m.size))}</small></span></a>;
}

function NoteCard({ id }: { id: string }) {
  const { lang, num, t } = useLang();
  const { notes } = useStore();
  const n = notes.find((x) => x.id === id);
  if (!n) return <em className="gone">{t("noNote")}</em>;
  return (
    <Link className="card-in" to={`/notes/${n.id}`}>
      <i aria-hidden="true">📒</i>
      <span><b lang={isBn(n.title) ? "bn" : undefined}>{n.title}</b><small>{sample.subjects[n.subject][lang]} · {num(n.pages)} {t("pages")}{n.verifiedBy ? ` · ✓ ${t("verified")}` : ""}</small></span>
    </Link>
  );
}

function QuizCard({ m }: { m: Message }) {
  const { lang, num } = useLang();
  const tx = useBi();
  const { me, answerQuiz } = useStore();
  const q = questions.find((x) => x.id === m.quizId);
  // option 0 is the right one, so everybody sees the same mixed order
  const order = useMemo(() => {
    const r = [...m.id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7), a = q?.options.map((_, i) => i) ?? [];
    for (let i = a.length - 1, s = r; i > 0; i--, s = (s * 1103515245 + 12345) >>> 0) { const j = (s >>> 8) % (i + 1); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }, [m.id, q]);
  if (!q) return null;
  const mine = me ? m.answers?.[me.id] : undefined;
  const all = Object.values(m.answers ?? {});
  const right = all.filter((x) => x === 0).length;
  const bn = lang === "bn";
  return (
    <div className="quiz-in">
      <small>{sample.subjects[q.subject][lang]} · {bn ? "এমসিকিউ" : "Quick question"}</small>
      <b>{tx(q.q)}</b>
      {order.map((i) => (
        <button key={i} disabled={mine !== undefined} className={mine === undefined ? undefined : i === 0 ? "right" : i === mine ? "wrong" : "rest"} onClick={() => answerQuiz(m.id, i)}>
          {tx(q.options[i])}{mine !== undefined && i === 0 && " ✓"}{mine === i && i !== 0 && " ✗"}
        </button>
      ))}
      {mine !== undefined && <p>{tx(q.why)}</p>}
      <small>{mine !== undefined
        ? bn ? `${num(all.length)} জন উত্তর দিয়েছে, ${num(right)} জন ঠিক` : `${all.length} answered, ${right} got it right`
        : bn ? `${num(all.length)} জন উত্তর দিয়েছে` : `${all.length} answered`}</small>
    </div>
  );
}

export function Bubble({ m, first, group, onMenu, onQuote }: { m: Message; first: boolean; group: boolean; onMenu: () => void; onQuote: (id: string) => void }) {
  const { t, lang, num } = useLang();
  const { me, userById, messages, react } = useStore();
  const preview = usePreview();
  const [big, setBig] = useState(false);
  const author = userById(m.authorId);
  const mine = m.authorId === me?.id;
  const quoted = m.replyTo ? messages.find((x) => x.id === m.replyTo) : undefined;
  const reactions = Object.entries(m.reactions ?? {});
  const [who, mood] = (m.sticker ?? "").split(":");

  return (
    <div id={`m-${m.id}`} className={`msg${mine ? " mine" : ""}${first ? " first" : ""}${m.sticker ? " sticker" : ""}${m.authorId === "ai" ? " from-ai" : ""}`}
      onContextMenu={(e) => { if (m.deleted) return; e.preventDefault(); onMenu(); }}>
      <div className="bub">
        {first && !mine && group && (
          <span className={`who ink-${hue(m.authorId)}`}>
            {m.authorId === "ai" ? t("tutorTitle") : author?.name}
            {author?.role === "teacher" && <span className="tag">{t("teacherBadge")}</span>}
          </span>
        )}
        {quoted && (
          <button className="quote" onClick={() => onQuote(quoted.id)}>
            <b>{quoted.authorId === me?.id ? t("you") : quoted.authorId === "ai" ? t("tutorTitle") : userById(quoted.authorId)?.name}</b>
            <span>{preview(quoted)}</span>
          </button>
        )}
        {m.deleted && <em className="gone">{preview(m)}</em>}
        {m.media && <MediaView m={m.media} />}
        {m.noteId && <NoteCard id={m.noteId} />}
        {m.quizId && <QuizCard m={m} />}
        {m.sticker && <button className="stick" aria-label={preview(m)} onClick={() => setBig(!big)}>{who === "word" ? <WordSticker key={String(big)} n={Number(mood)} /> : <Mascot key={String(big)} who={who as Who} mood={mood as Mood} size={132} className={big ? "hop" : undefined} />}</button>}
        {m.text && <span className="body" lang={isBn(m.text) ? "bn" : undefined}><Rich text={m.text} /></span>}
        <span className={`meta${m.status === "queued" ? " queued" : ""}`}>
          {m.status === "queued" ? t("queued") : clockTime(m.at, lang)}
          {mine && m.status === "sent" && !m.deleted && <span aria-label={t("sent")}> ✓</span>}
        </span>
        {!m.deleted && <button className="more" aria-label={lang === "bn" ? "মেসেজের অপশন" : "Message options"} onClick={onMenu}>⌄</button>}
      </div>
      {reactions.length > 0 && (
        <div className="reacts">
          {reactions.map(([e, ids]) => <button key={e} aria-pressed={!!me && ids.includes(me.id)} onClick={() => react(m.id, e)}>{e}{ids.length > 1 && ` ${num(ids.length)}`}</button>)}
        </div>
      )}
    </div>
  );
}
