import { Link } from "react-router-dom";
import { useBi, useLang } from "../i18n";
import { sample, useStore } from "../data/store";
import { THEMES, loadTheme, themeOf } from "../themes";
import { ProfileCard } from "../components/ProfileCard";

// My profile: the card others see, and the theme picker. A theme re-skins the
// whole app for me straight away; classmates see it on my card.
export default function Profile() {
  const { lang } = useLang();
  const tx = useBi();
  const { me, setTheme } = useStore();
  const bn = lang === "bn";
  if (!me) return null;
  const current = themeOf(me.theme).id;
  const school = sample.schools.find((s) => s.id === me.schoolId)?.name[lang];

  return (
    <main className="profile">
      <header className="chat-bar">
        <Link to="/" className="back" aria-label={bn ? "ফিরে যাও" : "Back"}>‹</Link>
        <h1 className="profile-title">{bn ? "আমার প্রোফাইল" : "My profile"}</h1>
      </header>
      <ProfileCard user={me} school={school} />
      <p className="hint profile-hint">{bn ? "যে থিম বাছবে, পুরো অ্যাপ সেই রূপে সাজবে। তোমার প্রোফাইল খুললে বন্ধুরাও এটা দেখবে।" : "Your theme dresses the whole app for you. Friends see it when they open your profile."}</p>
      <h2 className="section-title">{bn ? "থিম বাছো" : "Pick a theme"}</h2>
      <ul className="theme-grid">
        {THEMES.map((t) => (
          <li key={t.id}>
            <button className="theme-pick" data-id={t.id} aria-pressed={current === t.id} onPointerEnter={() => loadTheme(t.id)} onClick={() => setTheme(t.id)}>
              <span className="tp-art" style={t.thumb ? { backgroundImage: `url(${t.thumb})` } : undefined} aria-hidden="true" />
              <b>{tx(t.name)}</b>
              <small>{tx(t.vibe)}</small>
              {current === t.id && <i className="tp-on">{bn ? "চালু" : "On"}</i>}
            </button>
          </li>
        ))}
      </ul>
    </main>
  );
}
