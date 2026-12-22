import type { ReactElement } from "react";
import { Link, useLocation } from "react-router-dom";
import { useLang, type TKey } from "../i18n";
import { useStore } from "../data/store";
import { Kanji } from "./PageHead";

// Simple line icons, drawn inline so no icon font is downloaded.
const icons: Record<string, ReactElement> = {
  chats: <path d="M4 5h16v11H10l-5 4v-4H4z" />,
  notes: <path d="M6 3h9l4 4v14H6zM14 3v5h5M9 12h7M9 16h7" />,
  practice: <path d="M9 7h11v14H9zM5 17V3h11M12.5 14l2 2 3.5-4" />,
  class: <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />,
};

const items: { to: string; icon: string; label: TKey }[] = [
  { to: "/", icon: "chats", label: "navChats" },
  { to: "/notes", icon: "notes", label: "navNotes" },
  { to: "/practice", icon: "practice", label: "navPractice" },
];

export function Nav() {
  const { t, num } = useLang();
  const { me, myChats, unread, muted } = useStore();
  const { pathname } = useLocation();
  // a chat and the help board belong to the tab they are opened from
  const tab = pathname.startsWith("/chats") ? "/" : pathname.startsWith("/help") ? "/practice" : `/${pathname.split("/")[1]}`;
  const waiting = myChats.filter((c) => !muted.includes(c.id) && unread(c.id) > 0).length;
  const shown = me?.role === "teacher" ? [...items, { to: "/class", icon: "class", label: "navClass" as TKey }] : items;
  return (
    <nav className="nav" aria-label="Main">
      <span className="rail-top" aria-hidden="true"><i lang="ja">学</i>PoraShona</span>
      <ul>
        {shown.map((i) => (
          <li key={i.to}>
            <Link to={i.to} className={tab === i.to ? "active" : undefined} aria-current={tab === i.to ? "page" : undefined}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
                {icons[i.icon]}
              </svg>
              {t(i.label)}
              {i.to === "/" && waiting > 0 && <span className="badge">{num(waiting)}</span>}
            </Link>
          </li>
        ))}
      </ul>
      <Kanji className="rail-foot">共に学ぶ</Kanji>
    </nav>
  );
}
