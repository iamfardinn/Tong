import { lazy, Suspense } from "react";
import { useParams } from "react-router-dom";
import { useLang } from "../i18n";
import { useMedia, WIDE } from "../components/useMedia";
import { Empty } from "../components/Empty";
import Chats from "./Chats";

const ChatView = lazy(() => import("./ChatView"));

// Phones: the list or one chat. Laptops: the list beside the open chat.
export default function ChatsSplit() {
  const { id } = useParams();
  const wide = useMedia(WIDE);
  const { lang } = useLang();

  if (!wide) return id ? <Suspense fallback={null}><ChatView /></Suspense> : <Chats />;

  return (
    <div className="split">
      <div className="split-list"><Chats /></div>
      <div className="split-pane">
        {id ? (
          <Suspense fallback={null}><ChatView key={id} /></Suspense>
        ) : (
          <Empty mood="happy">{lang === "bn" ? "বাম দিক থেকে একটা চ্যাট বেছে নাও।" : "Pick a chat on the left."}</Empty>
        )}
      </div>
    </div>
  );
}
