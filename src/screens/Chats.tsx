import { useLang } from "../i18n";
import { useStore } from "../data/store";
import { OfflineBanner, TopBar } from "../components/TopBar";
import { ChatRows } from "../components/ChatRows";
import { Empty } from "../components/Empty";

export default function Chats() {
  const { t, lang } = useLang();
  const { me } = useStore();
  return (
    <main className="page-pad">
      <TopBar />
      <OfflineBanner />
      <h1 className="display">{t("navChats")}</h1>
      {me?.schoolId ? (
        <ChatRows />
      ) : (
        <Empty>
          {lang === "bn"
            ? "স্কুল ছাড়া যোগ দিলে ব্যক্তিগত চ্যাট বন্ধ থাকে। তোমার স্কুল যোগ দিলে এখানে ক্লাসের চ্যাট দেখবে।"
            : "Chats are off for accounts without a school. When your school joins, your class chats appear here."}
        </Empty>
      )}
    </main>
  );
}
