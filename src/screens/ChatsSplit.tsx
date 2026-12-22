import { lazy, Suspense } from "react";
import { useParams } from "react-router-dom";
import { useLang } from "../i18n";
import { useMedia, WIDE } from "../components/useMedia";
import { Ronin } from "../components/Ink";
import { Kanji } from "../components/PageHead";
import Chats from "./Chats";

const ChatView = lazy(() => import("./ChatView"));
const Tutor = lazy(() => import("./Tutor"));

// Phones: the list or one chat. Laptops: the list beside the open chat.
export default function ChatsSplit() {
  const { id } = useParams();
  const wide = useMedia(WIDE);
  const { lang } = useLang();
  const open = id && <Suspense fallback={null}>{id === "ai" ? <Tutor /> : <ChatView key={id} />}</Suspense>;

  if (!wide) return open || <Chats />;
  return (
    <div className="split">
      <div className="split-list"><Chats /></div>
      <div className="split-pane">
        {open || (
          <section className="idle">
            <Kanji>共に学ぶ</Kanji>
            <Ronin />
            <p><b className="display">{lang === "bn" ? "চ্যাটেই পড়া" : "Chat. Study."}</b>{lang === "bn" ? "বাম দিক থেকে একটা চ্যাট বেছে নাও।" : "Pick a chat on the left."}</p>
          </section>
        )}
      </div>
    </div>
  );
}
