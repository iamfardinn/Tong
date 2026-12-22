import { useEffect } from "react";
import { classLabel, useBi, useLang } from "../i18n";
import { loadTheme, themeOf } from "../themes";
import type { User } from "../data/types";

/** Someone's profile card, dressed in their theme. */
export function ProfileCard({ user, school }: { user: User; school?: string }) {
  const { lang } = useLang();
  const tx = useBi();
  const theme = themeOf(user.theme);
  useEffect(() => loadTheme(theme.id), [theme.id]);
  const role = user.role === "teacher" ? (lang === "bn" ? "শিক্ষক" : "Teacher") : lang === "bn" ? "শিক্ষার্থী" : "Student";
  return (
    <article className="pcard" data-theme={theme.id} aria-label={user.name}>
      <div className="pc-banner" aria-hidden="true" />
      <div className="pc-body">
        <span className="pc-avatar" aria-hidden="true">{user.name.replace(/^Mr\. |^Ms\. /, "").slice(0, 1)}</span>
        <h2 className="pc-name" lang={/[\u0980-\u09FF]/.test(user.name) ? "bn" : undefined}>{user.name}</h2>
        <p className="pc-meta">{[role, school, user.className && classLabel(user.className, lang)].filter(Boolean).join(" · ")}</p>
        <span className="pc-badge">{tx(theme.name)}</span>
        <div className="pc-tag" aria-hidden="true"><b>HELLO</b><small>my name is</small><span>{user.name}</span></div>
      </div>
    </article>
  );
}
