import type { ReactNode } from "react";
import { useEscape } from "./useEscape";

/** Slides up on phones, a centred dialog on laptops. */
export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  useEscape(onClose, true);
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <h2 className="section-title">{title}</h2>
        {children}
      </div>
    </div>
  );
}
