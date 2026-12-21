import { useState, type ReactNode } from "react";
import { useLang, type TKey } from "../i18n";
import { useStore } from "../data/store";
import { Mascot } from "../components/Mascot";
import { DuoScene, Petals, StudyScene } from "../components/Scene";

// First-time welcome: three manga panels, one idea each. Shown once after sign-in.
const steps: { title: TKey; body: TKey; art: ReactNode }[] = [
  { title: "welcome1Title", body: "welcome1", art: <DuoScene /> },
  { title: "welcome2Title", body: "welcome2", art: <StudyScene /> },
  { title: "welcome3Title", body: "welcome3", art: <Mascot mood="think" size={230} className="scene" /> },
];

export default function Welcome() {
  const { t, num } = useLang();
  const { finishWelcome, me } = useStore();
  const [i, setI] = useState(0);
  // independent students have no class chat, so they skip the first page
  const list = me?.schoolId ? steps : steps.slice(2);
  const step = list[Math.min(i, list.length - 1)];
  const last = i >= list.length - 1;

  return (
    <main className="app welcome">
      <div className="welcome-top">
        <span className="brand">PoraShona</span>
        <button className="linkish" onClick={finishWelcome}>{t("skip")}</button>
      </div>

      <section className="welcome-panel" key={i} aria-live="polite">
        <span className="welcome-step" aria-hidden="true">{num(i + 1)}/{num(list.length)}</span>
        <Petals />
        <div className="welcome-art">{step.art}</div>
        <h1 className="display">{t(step.title)}</h1>
        <p>{t(step.body)}</p>
      </section>

      <div className="welcome-dots" aria-hidden="true">
        {list.map((_, d) => <span key={d} className={d === i ? "on" : undefined} />)}
      </div>

      <div style={{ padding: "0 16px" }}>
        <button className="btn btn-block" onClick={() => (last ? finishWelcome() : setI(i + 1))}>
          {last ? t("letsGo") : t("next")}
        </button>
      </div>
    </main>
  );
}
