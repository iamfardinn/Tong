import { useEffect, useRef, useState } from "react";
import { useLang } from "../i18n";

// The phone's own speech-to-text (free, built into Chrome on Android and desktop).
type Rec = { lang: string; interimResults: boolean; continuous: boolean; start(): void; stop(): void; onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> ; resultIndex: number }) => void) | null; onend: (() => void) | null; onerror: ((e: { error: string }) => void) | null };
const Ctor = (): (new () => Rec) | undefined =>
  (window as unknown as { SpeechRecognition?: new () => Rec; webkitSpeechRecognition?: new () => Rec }).SpeechRecognition
  ?? (window as unknown as { webkitSpeechRecognition?: new () => Rec }).webkitSpeechRecognition;
export const canDictate = () => typeof window !== "undefined" && !!Ctor();

/** 🎤 Speak instead of typing: adds what you say (Bangla or English) to the text. */
export function VoiceButton({ onText, className }: { onText: (text: string) => void; className?: string }) {
  const { lang } = useLang();
  const bn = lang === "bn";
  const [on, setOn] = useState(false);
  const [err, setErr] = useState("");
  const rec = useRef<Rec | null>(null);
  useEffect(() => () => rec.current?.stop(), []);
  if (!canDictate()) return null;
  const start = () => {
    const C = Ctor()!;
    const r = new C();
    r.lang = bn ? "bn-BD" : "en-US";
    r.interimResults = false;
    r.continuous = true;
    r.onresult = (e) => {
      for (let i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) onText(e.results[i][0].transcript.trim());
    };
    r.onend = () => setOn(false);
    r.onerror = (e) => { setOn(false); setErr(e.error === "not-allowed" ? (bn ? "মাইক্রোফোনের অনুমতি দিন" : "Allow the microphone") : bn ? "শোনা গেল না, আবার চেষ্টা করুন" : "Couldn't hear that, try again"); };
    rec.current = r;
    setErr("");
    setOn(true);
    try { r.start(); } catch { setOn(false); }
  };
  return (
    <span className={`voice-btn ${className ?? ""}`}>
      <button type="button" className={on ? "btn on" : "btn btn-ghost"} aria-pressed={on} onClick={() => (on ? rec.current?.stop() : start())}>
        {on ? (bn ? "⏹ থামুন" : "⏹ Stop") : bn ? "🎤 বলে লিখুন" : "🎤 Speak to type"}
      </button>
      {on && <small className="voice-live">{bn ? "বলুন… আমি লিখছি" : "Speak… I'm writing"}</small>}
      {err && <small className="voice-err">{err}</small>}
    </span>
  );
}
