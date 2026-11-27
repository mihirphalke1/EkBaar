# i18n rules

- One file per language: hi.ts (master, defines the keys), mr.ts, en.ts. TypeScript fails if a key is missing.
- Hindi: card titles and nav labels in Devanagari; buttons, hints, status words and spoken read-back in Roman Hinglish, because ASHAs type and read it that way and the hi-IN voice reads it naturally.
- Marathi: Devanagari throughout. The spoken read-back is built in Devanagari for mr-IN.
- ANC, BP, Hb, HBNC, TB, PHC, ANM, ASHA stay in English in every language.
- Safety text (Hb below 7) is never written here. It comes only from lib/safety.ts.
- Use `t(lang, key, {vars})`. Never put user-visible text in a component.
