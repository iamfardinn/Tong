import { useState, type ReactNode } from "react";
import { useLang, type TKey } from "../i18n";
import { useStore } from "../data/store";
import { Ronin, Sensei } from "../components/Ink";
import { Brand } from "../components/Brand";
import { Kanji } from "../components/PageHead";

// First-time welcome: three ink posters, one idea each. Shown once after sign-in.
const steps: { title: TKey; body: TKey; art?: ReactNode; kanji: string }[] = [
  { title: "welcome1Title", body: "welcome1", art: <Ronin />, kanji: "対話" },
  { title: "welcome2Title", body: "welcome2", kanji: "共に学ぶ" },
  { title: "welcome3Title", body: "welcome3", art: <Sensei size={260} />, kanji: "質問" },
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
        <Brand />
        <button className="linkish" onClick={finishWelcome}>{t("skip")}</button>
      </div>

      <section className="welcome-panel" key={i} aria-live="polite">
        <span className="welcome-step" aria-hidden="true">{num(i + 1)}/{num(list.length)}</span>
        <div className={step.art ? "welcome-art" : "welcome-art only-kanji"}>
          {step.art}
          <Kanji>{step.kanji}</Kanji>
        </div>
        <div className="welcome-copy">
          <h1 className="display">{t(step.title)}</h1>
          <p>{t(step.body)}</p>
        </div>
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
