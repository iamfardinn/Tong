import { Link } from "react-router-dom";
import { useLang } from "../i18n";
import { useStore } from "../data/store";
import { OfflineBanner, TopBar } from "../components/TopBar";
import { ChatRows } from "../components/ChatRows";
import { Mascot } from "../components/Mascot";
import { DuoScene, Petals, StudyScene } from "../components/Scene";
import { TodayStrip } from "../components/Today";
import { Kanji } from "../components/PageHead";
import fuji from "../assets/fuji.webp";
import garden from "../assets/garden.webp";

const isBn = (s: string) => /[\u0980-\u09FF]/.test(s);

// Home opens on a painted landscape, then manga panels: Study Mode loudest, quieter ones around it.
export default function Home() {
  const { t, num } = useLang();
  const { chats, help, notes, me, userById } = useStore();
  const live = chats.find((c) => c.study && c.study.endsAt > Date.now());
  const openHelp = help.filter((h) => h.status === "open").length;
  const studying = live ? live.memberIds.filter((id) => id !== me?.id).slice(0, 3) : [];

  return (
    <main className="page-pad">
      <TopBar />
      <OfflineBanner />
      <header className="home-hero">
        <img src={fuji} alt="" width="1760" height="1100" />
        <Petals />
        <div className="hh-copy">
          <span className="ph-no" aria-hidden="true">{num("01")}</span>
          <h1 className="display">{t("homeHello")}</h1>
          <p>{t("tagline")}</p>
        </div>
        <DuoScene className="hh-duo" />
        <Kanji>共に学ぶ</Kanji>
      </header>

      <TodayStrip />

      <div className="panels">
        {me?.schoolId && live ? (
          <Link to={`/chats/${live.id}`} className="panel panel-study">
            <StudyScene className="study-art" />
            <span className="live">
              <span className="faces" aria-hidden="true">
                {studying.map((id) => <span key={id}>{userById(id)?.name.slice(0, 1)}</span>)}
              </span>
              {num(studying.length)} {t("panelStudyLive")}
            </span>
            <h3>{t("panelStudy")}</h3>
            <p lang={isBn(live.study!.topic) ? "bn" : undefined}>{live.study!.topic}</p>
            <span className="btn">{t("panelStudyJoin")}</span>
          </Link>
        ) : (
          <Link to="/tutor" className="panel panel-study">
            <StudyScene className="study-art" />
            <h3>{t("panelTutor")}</h3>
            <p>{t("panelTutorSub")}</p>
            <span className="btn">{t("navTutor")}</span>
          </Link>
        )}

        <Link to="/help" className="panel panel-help">
          <span className="ph-pic"><img src={garden} alt="" loading="lazy" width="1200" height="750" /></span>
          <span className="seal" aria-hidden="true">{num(openHelp)}</span>
          <h3>{t("panelHelp")}</h3>
          <p>{num(openHelp)}{t(openHelp === 1 ? "panelHelpCountOne" : "panelHelpCount")}</p>
        </Link>

        <Link to="/notes" className="panel panel-notes">
          <h3>{t("panelNotes")}</h3>
          <span className="slip">
            {notes.slice(0, 2).map((n) => (
              <span key={n.id} lang={isBn(n.title) ? "bn" : "en"}>{n.title}</span>
            ))}
          </span>
        </Link>

        {me?.schoolId && (
          <Link to="/tutor" className="panel panel-tutor">
            <div>
              <h3>{t("panelTutor")}</h3>
              <p>{t("panelTutorSub")}</p>
            </div>
            <Mascot mood="think" size={104} className="panel-mascot" />
          </Link>
        )}
      </div>

      {me?.schoolId && (
        <>
          <h2 className="section-title">{t("recentChats")}</h2>
          <ChatRows limit={3} />
        </>
      )}
    </main>
  );
}
