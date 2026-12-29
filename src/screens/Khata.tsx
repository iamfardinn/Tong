// ধার-বাকি খাতা (/khata): the tea stall's IOU notebook, between friends. Fun things only, no money.
// "They owe me" waits for their yes. Only the person who is owed crosses it out ("got it") or lets it go.
import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useBi, useLang } from "../i18n";
import { useStore } from "../data/store";
import { ITEMS, thing, type KhataEntry, type KhataItem } from "../data/khata";
import { mamaPlace } from "../data/mamaGroup";
import { Sheet } from "../components/Sheet";

export default function Khata() {
  const { lang, num } = useLang();

  const bn = lang === "bn";
  const { me, userById, khata, khataAnswer, khataSettle, khataRemove } = useStore();
  const [params, setParams] = useSearchParams();
  // opened from a chat's 📒 button: the form opens once with that friend picked; "?with=" is then dropped,
  // so going back or reloading doesn't pop it open again
  const [first] = useState(() => params.get("with") ?? "");
  const [adding, setAdding] = useState(!!first);
  useEffect(() => { if (params.get("with")) setParams({}, { replace: true }); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const [justSettled, setJustSettled] = useState<string | null>(null);
  if (!me) return null;
  const name = (id: string) => userById(id)?.name ?? (bn ? "কেউ একজন" : "Someone");

  const askedMe = khata.filter((k) => k.status === "asked" && k.owes === me.id && k.madeBy !== me.id);
  const myAsks = khata.filter((k) => k.status === "asked" && k.madeBy === me.id);
  const open = khata.filter((k) => k.status === "open");
  const theyOwe = open.filter((k) => k.owedTo === me.id);
  const iOwe = open.filter((k) => k.owes === me.id);
  const settled = khata.filter((k) => k.status === "settled").sort((a, b) => (b.settledAt ?? 0) - (a.settledAt ?? 0)).slice(0, 15);
  const settle = (k: KhataEntry) => { setJustSettled(k.id); void khataSettle(k.id); };

  return (
    <main className="khata">
      <header className="chat-bar">
        <Link to="/" className="back" aria-label={bn ? "ফিরে যাও" : "Back"}>‹</Link>
        <span className="chat-who"><span className="khata-ico" aria-hidden="true">📒</span>
          <span><h1>{bn ? "ধার-বাকি খাতা" : "The udhar book"}</h1><small>{bn ? "শুধু তুমি আর ঐ বন্ধু দেখো · টাকা না, শুধু মজার জিনিস" : "Only you and that friend see it · fun things, never money"}</small></span>
        </span>
      </header>

      <div className="khata-page">
        {askedMe.map((k) => (
          <div key={k.id} className="khata-ask" role="group">
            <p>{bn ? <><b>{name(k.owedTo)}</b> লিখছে: তুমি তারে <b>{thing(k, "bn")}</b> দিবা। ঠিক?</> : <><b>{name(k.owedTo)}</b> says you owe them <b>{thing(k, "en")}</b>. Right?</>}</p>
            <div className="mama-acts">
              <button className="btn mama-go" onClick={() => void khataAnswer(k.id, true)}>{bn ? "হ্যাঁ, ঠিক" : "Yes, true"}</button>
              <button className="linkish" onClick={() => void khataAnswer(k.id, false)}>{bn ? "না, ভুল" : "Not true"}</button>
            </div>
          </div>
        ))}

        <section className="khata-sheet" aria-label={bn ? "খাতা" : "The book"}>
          <h2>{bn ? "তোমারে দিবে" : "Owed to you"}</h2>
          {theyOwe.length === 0 && <p className="khata-none">{bn ? "কেউ কিছু দিবে না... এখনো!" : "Nobody owes you anything... yet!"}</p>}
          {theyOwe.map((k) => (
            <div key={k.id} className="khata-row">
              <span className="khata-line"><b>{name(k.owes)}</b> → {thing(k, lang)}</span>
              <span className="khata-btns">
                <button onClick={() => settle(k)}>{bn ? "✓ পাইছি" : "✓ Got it"}</button>
                <button className="soft" onClick={() => void khataRemove(k.id)}>{bn ? "মাফ কইরা দিলাম" : "Let it go"}</button>
              </span>
            </div>
          ))}

          <h2>{bn ? "তুমি দিবা" : "You owe"}</h2>
          {iOwe.length === 0 && <p className="khata-none">{bn ? "তোমার কোনো বাকি নাই। শাবাশ!" : "You owe nothing. Well done!"}</p>}
          {iOwe.map((k) => (
            <div key={k.id} className="khata-row">
              <span className="khata-line">{bn ? <><b>{name(k.owedTo)}</b>-রে {thing(k, "bn")}</> : <>{thing(k, "en")} to <b>{name(k.owedTo)}</b></>}</span>
              <small className="khata-hint">{bn ? `${name(k.owedTo)} পাইলে কাইটা দিবে` : `${name(k.owedTo)} crosses it out when they get it`}</small>
            </div>
          ))}

          {myAsks.length > 0 && <h2>{bn ? "হ্যাঁ বলার অপেক্ষায়" : "Waiting for a yes"}</h2>}
          {myAsks.map((k) => (
            <div key={k.id} className="khata-row waiting">
              <span className="khata-line"><b>{name(k.owes)}</b> → {thing(k, lang)}</span>
              <span className="khata-btns"><button className="soft" onClick={() => void khataRemove(k.id)}>{bn ? "বাদ দাও" : "Cancel"}</button></span>
            </div>
          ))}

          {settled.length > 0 && <h2>{bn ? "শোধ হইছে" : "Paid back"}</h2>}
          {settled.map((k) => (
            <div key={k.id} className={`khata-row settled${justSettled === k.id ? " just" : ""}`}>
              <span className="khata-line"><s>{k.owedTo === me.id ? <><b>{name(k.owes)}</b> → {thing(k, lang)}</> : bn ? <><b>{name(k.owedTo)}</b>-রে {thing(k, "bn")}</> : <>{thing(k, "en")} to <b>{name(k.owedTo)}</b></>}</s></span>
              <small className="khata-hint">{new Date(k.settledAt ?? k.at).toLocaleDateString(bn ? "bn-BD" : "en-GB", { day: "numeric", month: "short" })}</small>
            </div>
          ))}
        </section>
        <p className="hint" style={{ textAlign: "center" }}>{bn ? `মোট ${num(open.length)}টা বাকি` : `${open.length} still to settle`}</p>
      </div>

      <button className="fab" onClick={() => setAdding(true)} aria-label={bn ? "খাতায় লেখো" : "Write in the book"}>✍️</button>
      {adding && <AddEntry first={first} onClose={() => setAdding(false)} />}
    </main>
  );
}

/** The "write in the book" sheet: its own component, so typing isn't reset when the page updates. */
function AddEntry({ first, onClose }: { first: string; onClose: () => void }) {
    const { lang, num } = useLang();
    const tx = useBi();
    const bn = lang === "bn";
    const { me, myChats, userById, khataAdd } = useStore();
    // friends: one-to-one chats, and friends/study groups (the database checks this too)
    const friends = useMemo(() => {
      const ids = new Set<string>();
      for (const c of myChats) {
        if (c.kind === "direct") ids.add(c.memberIds[0]);
        else if (mamaPlace(c, c.memberIds.some((id) => userById(id)?.role === "teacher")) === "friends") c.memberIds.forEach((id) => ids.add(id));
      }
      ids.delete(me!.id); ids.delete("ai");
      return [...ids].map((id) => userById(id)).filter((u) => u && u.role === "student").map((u) => u!);
    }, []);
    const [who, setWho] = useState(friends.some((f) => f.id === first) ? first : friends[0]?.id ?? "");
    const [owe, setOwe] = useState(true); // true: they owe me
    const [item, setItem] = useState<KhataItem>("cha");
    const [qty, setQty] = useState(1);
    const [err, setErr] = useState("");
    const [busy, setBusy] = useState(false);
    const save = () => {
      if (!who) return;
      setBusy(true);
      khataAdd(who, item, qty, owe).then(onClose, (e: unknown) => {
        setBusy(false);
        const m = String((e as { message?: string })?.message ?? e);
        setErr(/friends/.test(m) ? (bn ? "শুধু বন্ধুদের সাথে লেখা যায়।" : "Only between friends.") : /enough|settle some/.test(m) ? (bn ? "আজকের জন্য অনেক লেখা হইছে, আগে কিছু শোধ করো।" : "That's plenty for now; settle some first.") : bn ? "লেখা গেল না। ইন্টারনেট দেখো।" : "Couldn't save. Check your internet.");
      });
    };
    return (
      <Sheet onClose={onClose} title={bn ? "খাতায় লেখো" : "Write in the book"}>
        {friends.length === 0 ? <p className="hint">{bn ? "আগে কোনো বন্ধুর সাথে চ্যাট শুরু করো, তারপর তার নামে লেখা যাবে।" : "Start a chat with a friend first, then you can write them in."}</p> : (
          <div className="form">
            <label>{bn ? "কার সাথে?" : "With whom?"}
              <select className="field" value={who} onChange={(e) => setWho(e.target.value)}>
                {friends.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
              </select>
            </label>
            <div className="seg" role="group">
              <button type="button" aria-pressed={owe} onClick={() => setOwe(true)}>{bn ? "সে আমারে দিবে" : "They owe me"}</button>
              <button type="button" aria-pressed={!owe} onClick={() => setOwe(false)}>{bn ? "আমি তারে দিমু" : "I owe them"}</button>
            </div>
            <div className="chips-row khata-items" role="group" aria-label={bn ? "কী" : "What"}>
              {ITEMS.map((it) => <button type="button" key={it.id} aria-pressed={item === it.id} onClick={() => setItem(it.id)}>{it.icon} {tx(it.label)}</button>)}
            </div>
            <div className="khata-qty">
              <button type="button" onClick={() => setQty(Math.max(1, qty - 1))} aria-label={bn ? "কমাও" : "Less"}>−</button>
              <b>{num(qty)}</b>
              <button type="button" onClick={() => setQty(Math.min(20, qty + 1))} aria-label={bn ? "বাড়াও" : "More"}>+</button>
            </div>
            <p className="khata-preview">{owe ? (bn ? `${userById(who)?.name ?? ""} আমারে ${thing({ item, qty }, "bn")} দিবে` : `${userById(who)?.name ?? ""} owes me ${thing({ item, qty }, "en")}`) : bn ? `আমি ${userById(who)?.name ?? ""}-রে ${thing({ item, qty }, "bn")} দিমু` : `I owe ${userById(who)?.name ?? ""} ${thing({ item, qty }, "en")}`}</p>
            {owe && <p className="hint" style={{ margin: 0 }}>{bn ? "সে 'হ্যাঁ' বললে খাতায় উঠবে।" : "It goes in the book once they say yes."}</p>}
            {err && <p className="error" role="alert">{err}</p>}
            <button className="btn btn-block" disabled={busy || !who} onClick={save}>{bn ? "✍️ লিখা ফালাও" : "✍️ Write it down"}</button>
          </div>
        )}
      </Sheet>
    );
}
