// Shared pieces for the teacher screens: big, plain and one step at a time,
// because many teachers are not used to apps.
import type { ReactNode } from "react";
import { Link, Navigate } from "react-router-dom";
import { useLang } from "../i18n";
import { useStore } from "../data/store";
import { batchesOf } from "../data/teacher";
import type { Chat } from "../data/types";
import { TopBar } from "./TopBar";
import { PageHead } from "./PageHead";

export function TeacherPage({ title, sub, children, back = true }: { title: string; sub?: string; children: ReactNode; back?: boolean }) {
  const { lang } = useLang();
  const { me } = useStore();
  if (me?.role !== "teacher") return <Navigate to="/" replace />;
  return (
    <main className="page-pad tk">
      <TopBar />
      <PageHead kanji="先生" title={title}>
        {back && <Link to="/work" className="tk-back">‹ {lang === "bn" ? "আমার কাজ" : "My work"}</Link>}
        {sub && <p>{sub}</p>}
      </PageHead>
      <div className="tk-body">{children}</div>
    </main>
  );
}

/** The teacher's batches as big buttons. Returns nothing useful until one exists. */
export function useBatches() {
  const { me, myChats } = useStore();
  return batchesOf(me, myChats);
}

export function BatchPicker({ value, onChange }: { value: string; onChange: (id: string) => void }) {
  const { lang } = useLang();
  const batches = useBatches();
  if (batches.length <= 1) return null;
  return (
    <div className="tk-batches" role="group" aria-label={lang === "bn" ? "ব্যাচ" : "Batch"}>
      <span className="tk-label">{lang === "bn" ? "ব্যাচ বাছুন" : "Choose a batch"}</span>
      <div className="tk-chips">
        {batches.map((b: Chat) => <button key={b.id} aria-pressed={value === b.id} onClick={() => onChange(b.id)}>{b.name}</button>)}
      </div>
    </div>
  );
}

export function NoBatches() {
  const { lang } = useLang();
  const bn = lang === "bn";
  return (
    <div className="tk-empty">
      <p>{bn ? "আপনার এখনো কোনো ব্যাচ নেই। আগে শিক্ষার্থীদের নিয়ে একটা গ্রুপ বানান।" : "You don't have a batch yet. First make a group with your students."}</p>
      <p className="tk-steps">{bn ? "চ্যাট → নিচের + বোতাম → নতুন গ্রুপ → \"কোচিং / ব্যাচ\"" : "Chats → the + button → New group → \"Coaching / batch\""}</p>
      <Link to="/" className="btn tk-big">{bn ? "চ্যাটে যান" : "Go to chats"}</Link>
    </div>
  );
}

export const taka = (n: number, num: (n: number | string) => string) => `৳${num(n.toLocaleString("en-IN"))}`;
