import type { Chat, User } from "../data/types";
import { Mascot } from "./Mascot";
import fuji from "../assets/pic-fuji.webp";
import garden from "../assets/pic-garden.webp";
import torii from "../assets/pic-torii.webp";

const pics: Record<string, string> = { fuji, garden, torii };
/** A steady colour per person, used for the avatar and the name in groups. */
export const hue = (id: string) => [...id].reduce((n, c) => n + c.charCodeAt(0), 0) % 5;

export function ChatPic({ chat }: { chat: Chat }) {
  if (chat.kind === "group" && chat.pic && pics[chat.pic]) return <img className="pic" src={pics[chat.pic]} alt="" width="52" height="52" />;
  return <span className={`pic hue-${hue(chat.kind === "direct" ? chat.memberIds[0] : chat.id)}`} aria-hidden="true">{chat.name.replace(/^Mr\. |^Ms\. /, "").slice(0, 1)}</span>;
}
export function UserPic({ user }: { user?: User }) {
  if (user?.id === "ai") return <AiPic />;
  return <span className={`pic hue-${hue(user?.id ?? "?")}`} aria-hidden="true">{user?.name.replace(/^Mr\. |^Ms\. /, "").slice(0, 1)}</span>;
}
export const AiPic = ({ think }: { think?: boolean }) => <span className="pic pic-ai" aria-hidden="true"><Mascot face mood={think ? "think" : "happy"} size={52} /></span>;
