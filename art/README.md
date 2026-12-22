# Artwork

- `ink.js` draws the wandering scholar, the crumpled paper and the brush marks from scratch.
  `node art/render.cjs [ronin|paper|enso|slash]` writes them to `src/assets/`.
- `sensei.webp` (tutor portrait) and the app icons are crops of the scholar.
- Fonts, all SIL Open Font License or Apache 2.0: Reggae One (titles and the PoraShona name), Atma (Bangla titles).
- `src/assets/kanji.woff2` is Reggae One cut down to the characters used in the app:
  共に学ぶ 対話 帳面 質問 先生 教室 び舎 練習 集中 暗記 試験 計画 理数友師筆道勝合格.
  To add one, subset the full font again with `pyftsubset --text=… --flavor=woff2`.
