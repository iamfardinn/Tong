import { NavLink } from "react-router-dom";
import { useLang } from "../i18n";
import { useStore } from "../data/store";

export function timeAgo(at: number, lang: "bn" | "en", num: (n: number | string) => string) {
  const m = Math.max(1, Math.round((Date.now() - at) / 60_000));
  if (m < 60) return lang === "bn" ? `${num(m)} মিনিট আগে` : `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return lang === "bn" ? `${num(h)} ঘণ্টা আগে` : `${h} h ago`;
  const d = Math.round(h / 24);
  return lang === "bn" ? `${num(d)} দিন আগে` : `${d} d ago`;
}

export function ChatRows({ limit }: { limit?: number }) {
  const { t, lang, num } = useLang();
  const { chats, messages, me, userById } = useStore();

  const rows = chats
    .filter((c) => me && (c.kind === "direct" || c.memberIds.includes(me.id)))
    .map((c) => {
      const last = messages.filter((m) => m.chatId === c.id).at(-1);
      return { c, last };
    })
    .sort((a, b) => (b.last?.at ?? 0) - (a.last?.at ?? 0))
    .slice(0, limit);

  return (
    <ul className="list">
      {rows.map(({ c, last }) => {
        const studying = c.study && c.study.endsAt > Date.now();
        const author = last ? (last.authorId === me?.id ? t("you") : userById(last.authorId)?.name) : "";
        return (
          <li key={c.id}>
            <NavLink to={`/chats/${c.id}`} className={({ isActive }) => (isActive ? "row active" : "row")}>
              <span className="avatar" aria-hidden="true">{c.name.slice(0, 1)}</span>
              <span className="main">
                <span className="title" style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                  {c.name}
                  {studying && <span className="tag tag-rust">{t("panelStudy")}</span>}
                </span>
                {last && (
                  <span className="sub" style={{ display: "block" }}>
                    {author}: {last.text}
                  </span>
                )}
              </span>
              {last && <small style={{ color: "var(--ink-soft)", flex: "none" }}>{timeAgo(last.at, lang, num)}</small>}
            </NavLink>
          </li>
        );
      })}
    </ul>
  );
}
