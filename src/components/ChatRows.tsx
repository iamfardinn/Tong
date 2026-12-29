import { NavLink } from "react-router-dom";
import { clockTime, useLang } from "../i18n";
import { useStore } from "../data/store";
import { dayKey, addDays } from "../data/practice";
import { AiPic, ChatPic } from "./Avatar";
import { MamaFace } from "./Mama";
import { useBi } from "../i18n";
import { useAuthor, usePreview } from "./Bubble";
import { classify, matches } from "../data/boxes";

export function timeAgo(at: number, lang: "bn" | "en", num: (n: number | string) => string) {
  const m = Math.max(1, Math.round((Date.now() - at) / 60_000));
  if (m < 60) return lang === "bn" ? `${num(m)} মিনিট আগে` : `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return lang === "bn" ? `${num(h)} ঘণ্টা আগে` : `${h} h ago`;
  const d = Math.round(h / 24);
  return lang === "bn" ? `${num(d)} দিন আগে` : `${d} d ago`;
}

/** "Today", "Yesterday" or the date. */
export function dayLabel(at: number, lang: "bn" | "en") {
  const k = dayKey(new Date(at)), today = dayKey();
  if (k === today) return lang === "bn" ? "আজ" : "Today";
  if (k === addDays(today, -1)) return lang === "bn" ? "গতকাল" : "Yesterday";
  return new Date(at).toLocaleDateString(lang === "bn" ? "bn-BD" : "en-GB", { day: "numeric", month: "short" });
}

export type Filter = "all" | "unread" | "groups";

export function ChatRows({ query = "", filter = "all", anon = false }: { query?: string; filter?: Filter; anon?: boolean }) {
  const { t, lang, num } = useLang();
  const { myChats, messages, me, unread, muted, hidden, tutor, aiTyping, mama } = useStore();
  const tx = useBi();
  const authorOf = useAuthor();
  const preview = usePreview();
  const bn = lang === "bn";
  const q = query.trim().toLowerCase();

  const base = anon ? "/anon" : "/chats";
  const rows = myChats
    .filter((c) => !!c.anonOnly === anon)
    .map((c) => ({ c, last: messages.filter((m) => m.chatId === c.id && !hidden(m)).at(-1), n: unread(c.id) }))
    // a one-to-one chat that was opened but never used stays out of the list (it would only say "send the first message")
    .filter(({ c }) => c.kind !== "direct" || messages.some((m) => m.chatId === c.id))
    .filter(({ c, n }) => (filter === "unread" ? n > 0 : filter === "groups" ? c.kind === "group" : true))
    .filter(({ c }) => !q || c.name.toLowerCase().includes(q))
    .sort((a, b) => (b.last?.at ?? Infinity) - (a.last?.at ?? Infinity));
  // searching also looks inside messages
  const hits = q.length > 1
    ? messages.filter((m) => {
        const chat = myChats.find((c) => c.id === m.chatId);
        if (!chat || !!chat.anonOnly !== anon || m.deleted || hidden(m)) return false;
        if (m.text.toLowerCase().includes(q)) return true;
        // files are found by their name, box and tags too ("physics mcq")
        return !!m.media && m.media.kind !== "voice" && matches({ m, chat, ...classify(m.media.name, chat.name) }, q);
      }).slice(-20).reverse()
    : [];
  const ai = !anon && filter === "all" && (!q || "ai tutor এআই টিউটর".includes(q));
  const mamaRow = ai && me?.role === "student" && (!q || "mama মামা".includes(q));
  const mamaLast = [...(mama?.log ?? [])].reverse().find((l) => l.who === "mama");
  const mamaDue = (mama?.reminders ?? []).filter((r) => !r.done && r.at > Date.now()).length;
  const cls = ({ isActive }: { isActive: boolean }) => (isActive ? "chat-row active" : "chat-row");

  return (
    <>
      <ul className="chat-rows">
        {ai && (
          <li>
            <NavLink to="/ai" className={cls}>
              <AiPic />
              <span className="main">
                <span className="line"><b>{t("tutorTitle")}</b><small>{bn ? "সবসময় আছে" : "Always here"}</small></span>
                <span className="line"><span className="sub">{tutor.at(-1)?.text.replace(/\[\[.*?\]\]/g, "").trim() || (bn ? "যেকোনো প্রশ্ন করো, ধাপে ধাপে বুঝিয়ে দেব" : "Ask me anything. I'll explain step by step")}</span></span>
              </span>
            </NavLink>
          </li>
        )}
        {mamaRow && (
          <li>
            <NavLink to="/mama" className={cls}>
              <span className="pic pic-mama"><MamaFace size={46} /></span>
              <span className="main">
                <span className="line"><b>{bn ? "মামা" : "Mama"}</b><small>{mamaDue ? (bn ? `⏰ ${mamaDue}টা রিমাইন্ডার` : `⏰ ${mamaDue} reminder${mamaDue > 1 ? "s" : ""}`) : bn ? "তোমার সহকারী" : "Your assistant"}</small></span>
                <span className="line"><span className="sub">{mamaLast?.say ? tx(mamaLast.say).split("\n")[0] : bn ? "অ্যাপের সাহায্য, রিমাইন্ডার, গল্প... যা লাগে বলো" : "App help, reminders, a chat... just ask"}</span></span>
              </span>
            </NavLink>
          </li>
        )}
        {rows.map(({ c, last, n }) => {
          const studying = c.study && c.study.endsAt > Date.now();
          const author = !last ? "" : last.authorId === me?.id ? `${t("you")}: ` : c.kind === "group" ? `${last.authorId === "ai" ? "AI" : authorOf(last)}: ` : "";
          const quiet = muted.includes(c.id);
          return (
            <li key={c.id}>
              <NavLink to={`${base}/${c.id}`} className={cls}>
                <span className={studying ? "pic-wrap live" : "pic-wrap"}><ChatPic chat={c} /></span>
                <span className="main">
                  <span className="line"><b>{c.name}</b>{last && <small className={n && !quiet ? "new" : undefined}>{dayKey(new Date(last.at)) === dayKey() ? clockTime(last.at, lang) : dayLabel(last.at, lang)}</small>}</span>
                  <span className="line">
                    <span className="sub">
                      {aiTyping === c.id ? <em>{t("tutorThinking")}</em>
                        : studying ? <><em>{t("panelStudy")}</em> · {c.study!.topic}</>
                        : last ? author + preview(last) : bn ? "প্রথম মেসেজটা পাঠাও" : "Say hello"}
                    </span>
                    {quiet && <span aria-label={bn ? "নোটিফিকেশন বন্ধ" : "Muted"}>🔕</span>}
                    {n > 0 && <span className={quiet ? "badge quiet" : "badge"} aria-label={bn ? `${num(n)}টি নতুন মেসেজ` : `${n} unread`}>{num(n)}</span>}
                  </span>
                </span>
              </NavLink>
            </li>
          );
        })}
      </ul>
      {hits.length > 0 && (
        <>
          <h2 className="rows-title">{bn ? "মেসেজ" : "Messages"}</h2>
          <ul className="chat-rows">
            {hits.map((m) => (
              <li key={m.id}>
                <NavLink to={`${base}/${m.chatId}`} state={{ jump: m.id }} className="chat-row">
                  <span className="main">
                    <span className="line"><b>{myChats.find((c) => c.id === m.chatId)?.name}</b><small>{dayLabel(m.at, lang)}</small></span>
                    <span className="line"><span className="sub">{authorOf(m)}: {m.media && m.media.kind !== "voice" ? <><b>📄 {m.media.name}</b> <i className="file-box-tag">{classify(m.media.name, myChats.find((c) => c.id === m.chatId)?.name).box.label[lang]}</i> </> : null}{m.text}</span></span>
                  </span>
                </NavLink>
              </li>
            ))}
          </ul>
        </>
      )}
      {!ai && rows.length === 0 && hits.length === 0 && (
        <p className="rows-none">{q ? (bn ? "কিছু পাওয়া যায়নি।" : "Nothing found.") : filter === "unread" ? (bn ? "সব পড়া হয়ে গেছে।" : "You're all caught up.") : bn ? "এখনো কোনো গ্রুপ নেই।" : "No groups yet."}</p>
      )}
    </>
  );
}
