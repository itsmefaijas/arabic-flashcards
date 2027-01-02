# Gulf Arabic Flashcards

Learn the Arabic you hear every day in Oman and the UAE: greetings, polite words, shopping, the car workshop, time, directions, food, numbers, work, family, feelings and emergencies. 100 phrases with romanisation and meanings in English and Malayalam, scheduled with spaced repetition so you review each one just before you forget it.

**Live demo:** https://itsmefaijas.github.io/arabic-flashcards/

## Features

- 100 everyday phrases in 14 topics, Gulf words where they differ (شلونك، وايد، الحين، ماي)
- Spaced repetition (SM-2 style) with Again / Hard / Good / Easy and the next review time on each button
- Listen with your device's Arabic voice
- Arabic first, or the meaning first for speaking practice
- English and Malayalam meanings; progress saved in your browser, works offline
- Keyboard: Space, 1–4, L
- Three ways to study: flashcards, a four-choice quiz, and typing the phrase in English letters (small spelling slips are accepted as "almost")
- Phrasebook with search in Arabic, English or Malayalam, a listen button and stars; study starred cards only
- Daily streak, reviews done today and a 7-day chart of what is coming up
- Add your own cards, and download or restore your progress

## Use the scheduler

```js
const SRS = require('./srs.js');
let state = SRS.review(null, 2); // first "Good": due in 1 day
state = SRS.review(state, 2);    // then 3 days, and so on
```

## Run locally

Open `index.html`. Tests: `node --test`.

## License

MIT © Faijas · AutoTechServe
