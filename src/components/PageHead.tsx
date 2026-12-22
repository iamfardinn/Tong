import type { ReactNode } from "react";

/** Vertical Japanese lettering, as on a book spine. Decoration only, so hidden from screen readers.
    The font holds just the glyphs used here: see art/README.md before adding a new word. */
export function Kanji({ children, className }: { children: string; className?: string }) {
  return <span className={`kanji ${className ?? ""}`} lang="ja" aria-hidden="true">{children}</span>;
}

/** Banner at the top of each page: the title in ink, the page's kanji over a red sun. */
export function PageHead({ kanji, title, children }: { kanji: string; title: string; children?: ReactNode }) {
  return (
    <header className="page-head">
      <div className="ph-copy">
        <h1 className="display">{title}</h1>
        {children}
      </div>
      <Kanji>{kanji}</Kanji>
    </header>
  );
}
