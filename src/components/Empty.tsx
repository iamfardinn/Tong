import type { ReactNode } from "react";
import { Sensei } from "./Ink";

/** Empty screens: the scholar plus one line of direction and, optionally, the action to take. */
export function Empty({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="empty">
      <Sensei size={112} />
      <p>{children}</p>
      {action}
    </div>
  );
}
