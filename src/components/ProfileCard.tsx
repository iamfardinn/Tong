import { useEffect } from "react";
import { classLabel, useBi, useLang } from "../i18n";
import { loadTheme, themeOf } from "../themes";
import type { User } from "../data/types";
import { CITIES, INTERESTS, MONTHS } from "../data/profile";
import { useClassLabel } from "./ClassPicker";
import { badgeOf } from "../data/karma";

/** Someone's profile card, dressed in their theme. */
export function ProfileCard({ user, school }: { user: User; school?: string }) {
  const { lang, num } = useLang();
  const tx = useBi();
  const theme = themeOf(user.theme);
  const clsLabel = useClassLabel();
  useEffect(() => loadTheme(theme.id), [theme.id]);
  const role = user.role === "teacher" ? (lang === "bn" ? "শিক্ষক" : "Teacher") : lang === "bn" ? "শিক্ষার্থী" : "Student";
  return (
    <article className="pcard" data-theme={theme.id} aria-label={user.name}>
      <div className="pc-banner" aria-hidden="true" />
      <div className="pc-body">
        <span className={`pc-avatar${user.avatar ? " emoji" : ""}${user.frame ? ` frame-${user.frame}` : ""}`} aria-hidden="true">{user.avatar || user.name.replace(/^Mr\. |^Ms\. /, "").slice(0, 1)}</span>
        {user.status && <span className="pc-status">{user.status}</span>}
        <h2 className="pc-name" lang={/[\u0980-\u09FF]/.test(user.name) ? "bn" : undefined}>{user.name}</h2>
        {badgeOf(user) && <span className="pc-level">{badgeOf(user)!.icon} {tx(badgeOf(user)!.name)}</span>}
        <p className="pc-meta">{[role, clsLabel(user.classLevel, user.group) || undefined, user.batch, CITIES.find((c) => c.id === user.city) && tx(CITIES.find((c) => c.id === user.city)!.label), school, user.className && classLabel(user.className, lang)].filter(Boolean).join(" · ")}</p>
        {user.birthday && <p className="pc-bday">🎂 {lang === "bn" ? `${num(user.birthday.day)} ${MONTHS[user.birthday.month - 1].bn}` : `${user.birthday.day} ${MONTHS[user.birthday.month - 1].en}`}</p>}
        {user.bio && <p className="pc-bio">{user.bio}</p>}
        {!!user.interests?.length && (
          <ul className="pc-tags">{user.interests.map((i) => { const x = INTERESTS.find((y) => y.id === i); return x ? <li key={i}>{tx(x.label)}</li> : null; })}</ul>
        )}
        <span className="pc-badge">{tx(theme.name)}</span>
        <div className="pc-tag" aria-hidden="true"><b>HELLO</b><small>my name is</small><span>{user.name}</span></div>
      </div>
    </article>
  );
}
