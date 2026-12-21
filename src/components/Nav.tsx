import type { ReactElement } from "react";
import { NavLink } from "react-router-dom";
import { useLang, type TKey } from "../i18n";
import { useStore } from "../data/store";
import { Kanji } from "./PageHead";

// Simple line icons, drawn inline so no icon font is downloaded.
const icons: Record<string, ReactElement> = {
  home: <path d="M3 11 12 4l9 7v9h-6v-6H9v6H3z" />,
  chats: <path d="M4 5h16v11H10l-5 4v-4H4z" />,
  notes: <path d="M6 3h9l4 4v14H6zM14 3v5h5M9 12h7M9 16h7" />,
  help: <path d="M12 21a9 9 0 1 1 0-18 9 9 0 0 1 0 18zM9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14M12 17.5v.5" />,
  tutor: <path d="M12 3 2 8l10 5 10-5zM6 10.5V16c2 2 10 2 12 0v-5.5M21 8v6" />,
  practice: <path d="M9 7h11v14H9zM5 17V3h11M12.5 14l2 2 3.5-4" />,
  class: <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />,
};

const items: { to: string; icon: string; label: TKey }[] = [
  { to: "/", icon: "home", label: "navHome" },
  { to: "/practice", icon: "practice", label: "navPractice" },
  { to: "/chats", icon: "chats", label: "navChats" },
  { to: "/notes", icon: "notes", label: "navNotes" },
  { to: "/help", icon: "help", label: "navHelp" },
  { to: "/tutor", icon: "tutor", label: "navTutor" },
];

export function Nav() {
  const { t } = useLang();
  const { me } = useStore();
  // teachers get their class view in place of the tutor tab
  const shown = me?.role === "teacher" ? items.map((i) => (i.to === "/tutor" ? { to: "/class", icon: "class", label: "navClass" as TKey } : i)) : items;
  return (
    <nav className="nav" aria-label="Main">
      <span className="rail-top" aria-hidden="true"><i lang="ja">学</i>PoraShona</span>
      <ul>
        {shown.map((i) => (
          <li key={i.to}>
            <NavLink to={i.to} end={i.to === "/"} className={({ isActive }) => (isActive ? "active" : undefined)}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
                {icons[i.icon]}
              </svg>
              {t(i.label)}
            </NavLink>
          </li>
        ))}
      </ul>
      <Kanji className="rail-foot">共に学ぶ</Kanji>
    </nav>
  );
}
