import type { ReactNode } from "react";
import { useLang } from "../i18n";

/** Vertical Japanese lettering, as on a book spine. Decoration only, so hidden from screen readers.
    The font holds just the glyphs used here: see art/README.md before adding a new word. */
export function Kanji({ children, className }: { children: string; className?: string }) {
  return <span className={`kanji ${className ?? ""}`} lang="ja" aria-hidden="true">{children}</span>;
}

/** Banner at the top of each page: number, title and one painted scene. */
export function PageHead({ no, kanji, title, scene, children }: { no: string; kanji: string; title: string; scene: string; children?: ReactNode }) {
  const { num } = useLang();
  return (
    <header className="page-head">
      <div className="ph-copy">
        <span className="ph-no" aria-hidden="true">{num(no)}</span>
        <h1 className="display">{title}</h1>
        {children}
      </div>
      <div className="ph-art"><img src={scene} alt="" width="1200" height="750" /></div>
      <Kanji>{kanji}</Kanji>
    </header>
  );
}
