import type { Chat, User } from "../data/types";
import sensei from "../assets/sensei.webp";
import { ChaGuru } from "./ChaGuru";

// group pictures are one brushed character: science, number, friend
const pics: Record<string, string> = { fuji: "理", torii: "数", garden: "友" };
/** A steady colour per person, used for the avatar and the name in groups. */
export const hue = (id: string) => [...id].reduce((n, c) => n + c.charCodeAt(0), 0) % 5;

export function ChatPic({ chat }: { chat: Chat }) {
  if (chat.kind === "group" && chat.pic && pics[chat.pic]) return <span className={`pic pic-ink ${chat.pic}`} lang="ja" aria-hidden="true">{pics[chat.pic]}</span>;
  return <span className={`pic hue-${hue(chat.kind === "direct" ? chat.memberIds[0] : chat.id)}`} aria-hidden="true">{chat.name.replace(/^Mr\. |^Ms\. /, "").slice(0, 1)}</span>;
}
export function UserPic({ user }: { user?: User }) {
  if (user?.id === "ai") return <AiPic />;
  return <span className={`pic hue-${hue(user?.id ?? "?")}${user?.avatar ? " emoji" : ""}${user?.frame ? ` frame-${user.frame}` : ""}`} aria-hidden="true">{user?.avatar || user?.name.replace(/^Mr\. |^Ms\. /, "").slice(0, 1)}</span>;
}
export const AiPic = ({ think }: { think?: boolean }) => <span className={think ? "pic pic-ai thinking" : "pic pic-ai"} aria-hidden="true"><img src={sensei} alt="" width="52" height="52" /><ChaGuru mood={think ? "think" : "idle"} size={40} /></span>;
