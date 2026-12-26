import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { useStore } from "../data/store";
import { DEFAULT_SOUND, isQuietHour, play, unlockAudio } from "../sound";

/**
 * Plays the chosen soft sound when a new message arrives from someone else.
 * Never for my own messages, old messages, muted chats or hidden ones, never in quiet
 * hours (if on), at most once every 4 seconds, and softer in the chat already open.
 */
export function SoundWatcher() {
  const { me, messages, muted, hidden, sound } = useStore();
  const { pathname } = useLocation();
  const seen = useRef<Set<string> | null>(null);
  const last = useRef(0);
  useEffect(() => unlockAudio(), []);
  useEffect(() => {
    if (!me) { seen.current = null; return; }
    if (!seen.current) { seen.current = new Set(messages.map((m) => m.id)); return; } // history makes no sound
    const fresh = messages.filter((m) => !seen.current!.has(m.id));
    for (const m of messages) seen.current.add(m.id);
    const prefs = sound ?? DEFAULT_SOUND;
    if (!prefs.on || (prefs.quiet && isQuietHour())) return;
    const h = new Date().getHours();
    if (me.quietHours && (h >= 22 || h < 7)) return; // a teacher's office hours
    const incoming = fresh.filter((m) => m.authorId !== me.id && !m.deleted && !muted.includes(m.chatId) && !hidden(m) && Date.now() - m.at < 2 * 60_000);
    if (!incoming.length || Date.now() - last.current < 4000) return;
    last.current = Date.now();
    const open = incoming.every((m) => pathname.endsWith(`/${m.chatId}`)) && document.visibilityState === "visible";
    play(prefs.tone, open ? prefs.volume * 0.5 : prefs.volume);
  }, [messages]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}
