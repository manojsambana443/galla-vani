# Galla Vani

A credit book for kirana shops that you talk to instead of type into.

**The name:** *galla* (గల్లా) is the cash box at a shop's counter, and *vani* (వాణి) means voice. Galla Vani is the voice of the shop counter.

Built for the Scaler x Wispr "India Runs on Voice" hackathon (theme: livelihoods and small business).

**Demo video:** https://youtu.be/YaGQrVLPS2I

**Try it live:** https://galla-vani.onrender.com (best in Microsoft Edge. The optional AI helper is switched on there. It runs on a free server that sleeps when idle, so the first load can take up to a minute.)

## Why

A lot of kirana shops still run credit (అప్పు / udhaar) out of a notebook. The problem isn't that shopkeepers can't use a phone. It's timing. A customer says "write it in my account" while three other people are waiting, the shopkeeper nods, and the entry happens later, or not at all. At the end of the month the numbers don't match and someone gets upset.

Apps like Khatabook and OkCredit exist, but you still have to stop, open the customer, and type the amount. OkCredit has voice notes, but a voice note is just a recording. Nothing reads it.

So the idea is simple: say the entry out loud at the counter, the way you'd say it to a person, and let the app work out who, what and how much.

## What it does

Tap the mic once and talk. In Telugu, Hindi, English, or a mix.

> రమేష్ రెండు నూనె పాకెట్లు అప్పు తీసుకున్నాడు, ఇప్పటికే నూట యాభై బాకీ ఉంది

- There are two Rameshes in the book. Only one of them owes 150, so it suggests that one and asks.
- No price was said, so it asks for the price instead of guessing.
- It reads the entry back ("+₹90, new balance ₹240, save?") and saves only after you say yes.
- Then it listens again for the next thing. Stay quiet and the mic turns off.

Other things you can say:

- Payments: "లక్ష్మి వంద రూపాయలు ఇచ్చింది", "Suresh paid 100", "फातिमा ने 500 जमा किए"
- Questions: "ఫాతిమా బాకీ ఎంత", "ఎవరెవరు ఇంకా కట్టలేదు", "ఈ రోజు లెక్క"
- New customers: "దీపికా ని ఆడ్ చెయ్", "add Deepika". If you mention someone who isn't in the book, it asks whether to add them and then carries on with the same entry.
- Fixing mistakes: "no, it was 250" (before or after saving), "అది తీసేయ్" to remove the last entry. Removed entries stay in the history, crossed out.
- A polite reminder message in the customer's own language that you can copy and send. The app never sends anything by itself.

## How it works

The main thing I cared about is that money never depends on a guess.

1. **Speech to text** is the browser's Web Speech API (te-IN, hi-IN, en-IN). No key needed.
2. **Understanding** is plain code in `src/parser.js` and `src/engine.js`. It pulls out the customer, the amount, any old balance the shopkeeper mentioned, and the items. Same sentence, same result, every time.
   - Spoken numbers: నూట యాభై, రెండు వందల యాభై, डेढ़ सौ, ढाई सौ, सवा सौ, "two hundred fifty", ₹150/-, Rs.80.
   - Names are matched by how they sound, not exact spelling. Speech recognition will give you లక్ష్మి one time and లక్ష్మీ the next, or రమేష్ / రమేశ్ / రామేష్. Those all match the same person.
   - A quantity ("2 oil packets") is kept apart from the price and from "he already owes 150".
3. **Money** is added and subtracted in `engine.js`, in code. Nothing is saved until the shopkeeper says yes (or taps the button).
4. **Replies** are spoken back with the browser's own voices, in the language picked at the top.

### Optional AI helper

Rules will never cover every way people talk. So there's an optional helper in `src/ai.js`. It only runs when the rules didn't understand a sentence and a key is set. It turns the sentence into one simple command, like "Lakshmi paid 100 rupees", and that command goes through the exact same read-back and confirm step. The AI never touches the math, and the screen shows what it understood.

With no key, the screen says "AI helper off (key not set)" and everything else works the same. To turn it on, copy `.env.example` to `.env` and set either `GEMINI_API_KEY` or `OPENAI_API_KEY` (any OpenAI-compatible endpoint works through `OPENAI_BASE_URL`).

## Running it

```bash
docker compose up --build
```

Open http://localhost:3001. No `.env` and no keys needed.

If 3001 is taken on your machine:

```bash
HOST_PORT=3005 docker compose up --build          # macOS / Linux
$env:HOST_PORT=3005; docker compose up --build    # Windows PowerShell
```

Without Docker (Node 18+), it runs on port 3000:

```bash
npm start
npm test
```

## Environment variables

All optional. The app starts and works with none of them set and no `.env` file. They're listed with placeholders in `.env.example`.

| Variable | What it does | Default |
|---|---|---|
| `HOST_PORT` | Port on your machine that Docker maps to the app | `3001` |
| `PORT` | Port the server listens on inside the container (hosts like Render set this) | `3000` |
| `GEMINI_API_KEY` | Turns on the optional AI helper using Google Gemini | not set (AI helper off) |
| `GEMINI_MODEL` | Gemini model to use | `gemini-3.8-flash` |
| `OPENAI_API_KEY` | Turns on the AI helper using OpenAI or any OpenAI-compatible service | not set |
| `OPENAI_BASE_URL` | Endpoint for an OpenAI-compatible service | `https://api.openai.com/v1` |
| `OPENAI_MODEL` | Model to use with that service | `gpt-4o-mini` |

Never commit real keys. Put them in a local `.env` (ignored by git) or in your host's settings.

## Browser notes

- **Edge on Windows** is the best experience. It can both hear and speak Telugu.
- **Chrome on Windows** hears Telugu fine but has no Telugu voice to speak with, because Windows doesn't ship one. Replies still show on screen and the conversation keeps going by voice.
- **Chrome on Android** usually has Telugu voices.
- The mic needs `localhost` or an https address. Opening the app from your phone over your Wi-Fi IP will load the page but the mic won't work.

## Tests

`npm test` runs 132 checks: number words in three languages, name spellings, dozens of real ways of saying entries, questions, yes and no, full conversations step by step, and the AI helper with a stand-in model (so no key is needed to run them).

## Known limits

- Data is kept in memory and resets when the server restarts. A real version needs a database and a login per shop.
- Speech recognition quality depends on the browser and the mic. That's the reason every entry is read back before saving.
- New customer names are taken from what was heard. Unusual names may need a second try.
- I haven't put this in front of real shopkeepers yet. That's the next step.

## Layout

```
server.js           web server and API (no outside packages)
src/parser.js       number words, amounts, old balance, items, name sounds
src/engine.js       the ledger and the conversation (confirm before save)
src/i18n.js         replies in Telugu, Hindi and English
src/ai.js           optional AI helper, only with a key
public/             the screen: index.html, app.js, styles.css
test/run.js         tests
```
