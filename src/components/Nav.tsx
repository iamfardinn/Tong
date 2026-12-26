import type { ReactElement } from "react";
import { Link, useLocation } from "react-router-dom";
import { useLang, type TKey } from "../i18n";
import { useStore } from "../data/store";
import { Kanji } from "./PageHead";
import { ChaGuru } from "./ChaGuru";

// Simple line icons, drawn inline so no icon font is downloaded.
const icons: Record<string, ReactElement> = {
  chats: <path d="M4 5h16v11H10l-5 4v-4H4z" />,
  notes: <path d="M6 3h9l4 4v14H6zM14 3v5h5M9 12h7M9 16h7" />,
  anon: <path d="M3 6c3 1.500 6 1.500 9 0 3 1.500 6 1.500 9 0 .300 6-2.700 12-9 13C5.700 18 2.700 12 3 6zM7.500 10.500h3M13.500 10.500h3M9.500 14.500c1.600 1 3.400 1 5 0" />,
  practice: <path d="M9 7h11v14H9zM5 17V3h11M12.5 14l2 2 3.5-4" />,
  class: <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />,
  work: <path d="M4 7h16v12H4zM9 7V5h6v2M4 12h16" />,
  teachers: <path d="M3 9l9-5 9 5-9 5zM7 11.200V16c0 1.700 2.200 3 5 3s5-1.300 5-3v-4.800M21 9v6" />,
};

const items: { to: string; icon: string; label: TKey }[] = [
  { to: "/", icon: "chats", label: "navChats" },
  { to: "/anon", icon: "anon", label: "navAnon" },
  { to: "/ai", icon: "ai", label: "navAi" },
  { to: "/notes", icon: "notes", label: "navNotes" },
  { to: "/practice", icon: "practice", label: "navPractice" },
];

export function Nav() {
  const { t, num } = useLang();
  const { me, myChats, unread, muted } = useStore();
  const { pathname } = useLocation();
  // a chat and the help board belong to the tab they are opened from
  const tab = pathname.startsWith("/chats") ? "/" : pathname.startsWith("/help") ? "/practice" : pathname.startsWith("/teachers") ? "/work" : `/${pathname.split("/")[1]}`;
  const waitingIn = (anon: boolean) => myChats.filter((c) => !!c.anonOnly === anon && !muted.includes(c.id) && unread(c.id) > 0).length;
  const waiting = waitingIn(false), waitingAnon = waitingIn(true);
  // teachers: no flashcards or MCQ practice; their tools live in "My work"
  const shown = me?.role === "teacher"
    ? [...items.filter((i) => i.to !== "/practice" && i.to !== "/ai" && i.to !== "/anon"), { to: "/work", icon: "work", label: "navWork" as TKey }, { to: "/class", icon: "class", label: "navClass" as TKey }]
    : items;
  return (
    <nav className="nav" aria-label="Main">
      <span className="rail-top" aria-hidden="true"><i lang="bn">ট</i>টং</span>
      <ul style={{ gridTemplateColumns: `repeat(${shown.length}, 1fr)` }}>
        {shown.map((i) => (
          <li key={i.to}>
            <Link to={i.to} className={[tab === i.to ? "active" : "", i.icon === "ai" ? "nav-ai" : ""].join(" ").trim() || undefined} aria-current={tab === i.to ? "page" : undefined}>
              {i.icon === "ai" ? <span className="nav-ai-cup"><ChaGuru size={46} /></span> : (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
                  {icons[i.icon]}
                </svg>
              )}
              {t(i.label)}
              {i.to === "/" && waiting > 0 && <span className="badge">{num(waiting)}</span>}
              {i.to === "/anon" && waitingAnon > 0 && <span className="badge">{num(waitingAnon)}</span>}
            </Link>
          </li>
        ))}
      </ul>
      <Kanji className="rail-foot">共に学ぶ</Kanji>
    </nav>
  );
}
