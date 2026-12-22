import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { useBi, useLang } from "../i18n";
import { IS_LIVE, sample, useStore } from "../data/store";
import { allQuestions, quizPool } from "../data/practice";
import { MAX_FILE, saveFile, savePhoto, saveVoice } from "../data/media";
import type { Message } from "../data/types";
import { Mascot, type Mood, type Who } from "./Mascot";
import { Sensei, WordSticker, WORDS } from "./Ink";
import { Sheet } from "./Sheet";
import { clip, Mask } from "./Bubble";

type Extra = Pick<Message, "media" | "noteId" | "sticker" | "quizId" | "anon">;
const moods: Mood[] = ["happy", "cheer", "think", "read", "oops"];
const MAX_SECS = 180;

const Icon = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
);

/** The message box. With onExtra it also sends photos, files, voice, notes, questions and stickers. */
export function Composer({ onSend, onExtra, initial = "", placeholder, aiHint, busy, canAnon, forceAnon }: {
  onSend: (text: string, anon?: boolean) => void; onExtra?: (x: Extra) => void; initial?: string; placeholder: string; aiHint?: boolean; busy?: boolean;
  /** groups only: a mask switch that hides your name from classmates (teachers still see it) */
  canAnon?: boolean;
  /** anonymous rooms: always anonymous, no switch */
  forceAnon?: boolean;
}) {
  const { t, lang, num } = useLang();
  const tx = useBi();
  const { notes, me } = useStore();
  const bn = lang === "bn";
  const [text, setText] = useState(initial);
  const [masked, setMasked] = useState(false);
  const anon = !!forceAnon || (!!canAnon && masked);
  // everything sent while the mask is on goes out anonymously
  const extra = (x: Extra) => onExtra?.(anon ? { ...x, anon } : x);
  const [tray, setTray] = useState<"" | "attach" | "stickers">("");
  const [pick, setPick] = useState<"" | "note" | "quiz">("");
  const [error, setError] = useState("");
  const [rec, setRec] = useState<{ r: MediaRecorder; from: number } | null>(null);
  const [secs, setSecs] = useState(0);
  const box = useRef<HTMLTextAreaElement>(null);
  const live = useRef<MediaRecorder | null>(null);

  useEffect(() => {
    if (!error) return;
    const x = setTimeout(() => setError(""), 5000);
    return () => clearTimeout(x);
  }, [error]);
  useEffect(() => {
    if (!rec) return;
    const x = setInterval(() => {
      const s = (Date.now() - rec.from) / 1000;
      setSecs(s);
      if (s >= MAX_SECS && rec.r.state === "recording") rec.r.stop();
    }, 250);
    return () => clearInterval(x);
  }, [rec]);
  // leaving the chat while recording: drop it and release the microphone
  useEffect(() => () => { const r = live.current; if (r) { r.onstop = null; r.stream.getTracks().forEach((k) => k.stop()); } }, []);

  function submit(e?: FormEvent) {
    e?.preventDefault();
    if (!text.trim() || busy) return;
    onSend(text.trim(), anon);
    setText("");
    setTray("");
    box.current?.focus();
  }
  function key(e: KeyboardEvent) {
    // Enter sends on a computer; on a phone keyboard it makes a new line
    if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing || window.matchMedia("(pointer: coarse)").matches) return;
    submit(e);
  }
  async function attach(files: FileList | null, photo: boolean) {
    setTray("");
    for (const f of [...(files ?? [])].slice(0, 10)) {
      if (!photo && f.size > MAX_FILE) { setError(bn ? "ফাইলটা ১০ MB-এর বেশি। ছোট ফাইল দাও।" : "That file is over 10 MB. Send a smaller one."); continue; }
      try {
        extra({ media: await (photo ? savePhoto(f) : saveFile(f)) });
      } catch {
        setError(bn ? "ছবিটা খোলা যায়নি। JPG বা PNG দিয়ে দেখো।" : "Couldn't open that photo. Try a JPG or PNG.");
      }
    }
  }
  async function record() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const r = new MediaRecorder(stream), parts: Blob[] = [], from = Date.now();
      r.ondataavailable = (e) => parts.push(e.data);
      r.onstop = async () => {
        stream.getTracks().forEach((k) => k.stop());
        live.current = null;
        setRec(null);
        const len = (Date.now() - from) / 1000;
        if (len >= 1) extra({ media: await saveVoice(new Blob(parts, { type: r.mimeType }), len) });
        else setError(bn ? "রেকর্ডিং খুব ছোট।" : "That recording was too short.");
      };
      r.start();
      live.current = r;
      setSecs(0);
      setTray("");
      setRec({ r, from });
    } catch {
      setError(bn ? "মাইক্রোফোন পাওয়া যায়নি। ব্রাউজারে অনুমতি দাও।" : "Can't use the microphone. Allow it in your browser settings.");
    }
  }
  function cancelRec() {
    if (!rec) return;
    rec.r.onstop = null;
    rec.r.stop();
    rec.r.stream.getTracks().forEach((k) => k.stop());
    live.current = null;
    setRec(null);
  }

  const shareable = notes.filter((n) => n.schoolId === me?.schoolId || (n.visibility === "cross" && !n.pending));

  return (
    <div className="composer-wrap">
      {error && <p className="composer-error" role="alert">{error}</p>}
      {anon && (
        <p className="anon-note" role="status"><Mask />{forceAnon ? (bn ? "এখানে সবাই বেনামে। কেউ তোমার নাম দেখবে না।" : "Everyone here is anonymous. Nobody sees your name.") : bn ? "বেনামে পাঠাচ্ছ। কেউ তোমার নাম দেখবে না, শিক্ষকরাও না।" : "Sending anonymously. Nobody will see your name, not even teachers."}</p>
      )}
      {aiHint && /(^|\s)@$/.test(text) && (
        <button className="ai-suggest" onClick={() => { setText(text + "AI "); box.current?.focus(); }}>
          <Sensei size={32} /><span><b>@AI</b> {bn ? "এখানে প্রশ্ন করো, সবাই উত্তর দেখবে" : "Ask here and the whole group sees the answer"}</span>
        </button>
      )}
      {tray === "attach" && (
        <div className="tray">
          {/* photos, voice and files stay on this device until file storage is set up */}
          {!IS_LIVE && <>
          <label className="tile"><i>🖼️</i>{bn ? "ছবি" : "Photo"}<input type="file" accept="image/*" multiple onChange={(e) => void attach(e.target.files, true)} /></label>
          <label className="tile"><i>📷</i>{bn ? "ক্যামেরা" : "Camera"}<input type="file" accept="image/*" capture="environment" onChange={(e) => void attach(e.target.files, true)} /></label>
          <label className="tile"><i>📄</i>{bn ? "ফাইল" : "File"}<input type="file" multiple onChange={(e) => void attach(e.target.files, false)} /></label>
          </>}
                    <button className="tile" onClick={() => { setTray(""); setPick("note"); }}><i>📒</i>{bn ? "নোট" : "Note"}</button>
          <button className="tile" onClick={() => { setTray(""); setPick("quiz"); }}><i>❓</i>{bn ? "এমসিকিউ" : "Question"}</button>
        </div>
      )}
      {tray === "stickers" && (
        <div className="tray stickers">
          {WORDS.map((w, i) => <button key={w} className="wide" aria-label={w} onClick={() => { extra({ sticker: `word:${i}` }); setTray(""); }}><WordSticker n={i} /></button>)}
          {(["girl", "boy"] as Who[]).flatMap((w) => moods.map((m) => (
            <button key={w + m} aria-label={`${bn ? "স্টিকার" : "Sticker"}: ${w} ${m}`} onClick={() => { extra({ sticker: `${w}:${m}` }); setTray(""); }}><Mascot who={w} mood={m} size={64} /></button>
          )))}
        </div>
      )}

      {rec ? (
        <div className="composer recording" role="group" aria-label={bn ? "রেকর্ড হচ্ছে" : "Recording"}>
          <button type="button" className="ico" onClick={cancelRec} aria-label={t("cancel")}><Icon d="M6 6l12 12M18 6 6 18" /></button>
          <span className="rec-dot" aria-hidden="true" /><b>{num(clip(secs))}</b><span className="spacer" />
          <button type="button" className="send" onClick={() => rec.r.stop()} aria-label={t("send")}><Icon d="M4 12h15M13 5l7 7-7 7" /></button>
        </div>
      ) : (
        <form className={anon ? "composer anon" : "composer"} onSubmit={submit}>
          {onExtra && <button type="button" className="ico" aria-expanded={tray === "attach"} aria-label={bn ? "যোগ করো" : "Attach"} onClick={() => setTray(tray === "attach" ? "" : "attach")}><Icon d="M12 5v14M5 12h14" /></button>}
          <div className="pill">
            {canAnon && <button type="button" className={anon ? "ico mask on" : "ico mask"} aria-pressed={anon} aria-label={bn ? "বেনামে পাঠাও" : "Send anonymously"} title={bn ? "বেনামে পাঠাও" : "Send anonymously"} onClick={() => setMasked(!masked)}><Mask /></button>}
            <textarea ref={box} rows={1} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={key} placeholder={anon ? (bn ? "বেনামে প্রশ্ন করো…" : "Ask anonymously…") : placeholder} aria-label={placeholder} />
            {onExtra && <button type="button" className="ico" aria-expanded={tray === "stickers"} aria-label={bn ? "স্টিকার" : "Stickers"} onClick={() => setTray(tray === "stickers" ? "" : "stickers")}><Icon d="M12 21a9 9 0 1 1 9-9c0 1-4 1-6 3s-2 6-3 6zM9 10v.5M15 10v.5M8.500 14c1 1.300 2.500 1.800 4 1.500" /></button>}
          </div>
          {onExtra && !text.trim() && !IS_LIVE
            ? <button type="button" className="send" onClick={() => void record()} aria-label={bn ? "ভয়েস মেসেজ" : "Voice message"}><Icon d="M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5 11a7 7 0 0 0 14 0M12 18v3" /></button>
            : <button type="submit" className="send" disabled={!text.trim() || busy} aria-label={t("send")}><Icon d="M4 12h15M13 5l7 7-7 7" /></button>}
        </form>
      )}

      {pick === "note" && (
        <Sheet title={bn ? "নোট পাঠাও" : "Send a note"} onClose={() => setPick("")}>
          <ul className="pick-list">
            {shareable.map((n) => (
              <li key={n.id}><button onClick={() => { extra({ noteId: n.id }); setPick(""); }}><b>{n.title}</b><small>{sample.subjects[n.subject][lang]}{n.verifiedBy ? ` · ✓ ${t("verified")}` : ""}</small></button></li>
            ))}
          </ul>
        </Sheet>
      )}
      {pick === "quiz" && (
        <Sheet title={bn ? "সবাইকে প্রশ্ন দাও" : "Quiz the chat"} onClose={() => setPick("")}>
          <ul className="pick-list">
            {(quizPool(me?.classLevel).length ? quizPool(me?.classLevel) : allQuestions).map((q) => (
              <li key={q.id}><button onClick={() => { extra({ quizId: q.id }); setPick(""); }}><b>{tx(q.q)}</b><small>{sample.subjects[q.subject][lang]}</small></button></li>
            ))}
          </ul>
        </Sheet>
      )}
    </div>
  );
}
