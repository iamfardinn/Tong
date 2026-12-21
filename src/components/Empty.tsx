import type { ReactNode } from "react";
import { Mascot, type Mood } from "./Mascot";

/** Empty screens: the study buddy plus one line of direction and, optionally, the action to take. */
export function Empty({ children, action, mood = "think" }: { children: ReactNode; action?: ReactNode; mood?: Mood }) {
  return (
    <div className="empty">
      <Mascot mood={mood} size={124} />
      <p>{children}</p>
      {action}
    </div>
  );
}
