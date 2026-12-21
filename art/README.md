# Artwork

- `paint.js` draws every background scene; `node render.cjs [scene…]` writes them to `src/assets/`.
- `src/assets/kanji.woff2` is Shippori Mincho (SIL Open Font License 1.1, © The Shippori Mincho Project
  Authors), cut down to the characters used in the app: 共に学ぶ 対話 帳面 質問 先生 教室 び舎 練習 集中 暗記 試験 計画.
  To add a word, subset the full font again with `pyftsubset --text=… --flavor=woff2`.
