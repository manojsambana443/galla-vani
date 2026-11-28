'use strict';
// The ledger and the conversation. All money math happens here, in plain code.
// Nothing is saved until the shopkeeper says yes.

const P = require('./parser');
const { M, reminderText } = require('./i18n');

const DAY = 24 * 60 * 60 * 1000;
const OVERDUE_DAYS = 30;
const L = (lang) => M[lang] || M.en;

// ---------- data ----------

function customer(id, name, label, aliases, hints, lang, labels) {
  return { id, name, label, labels: labels || {}, aliases: aliases.map(P.N), hints: hints.map(P.N), lang, balance: 0, lastPayment: null };
}

// The customer's name as it should be spoken in the reply language.
const lbl = (c, lang) => (c.labels && c.labels[lang]) || c.label;
const itemText = (items, lang) => (items && typeof items === 'object' ? (items[lang] || items.en) : items || '');

function createDb() {
  const db = {
    customers: [
      customer('c1', 'Ramesh', 'Ramesh tailor', ['ramesh', 'రమేష్', 'రమేశ్', 'रमेश'], ['tailor', 'టైలర్', 'దర్జీ', 'दर्जी', 'टेलर'], 'te', { te: 'రమేష్ టైలర్', hi: 'रमेश टेलर' }),
      customer('c2', 'Ramesh', 'Ramesh Temple Street', ['ramesh', 'రమేష్', 'రమేశ్', 'रमेश'], ['temple', 'టెంపుల్', 'గుడి', 'मंदिर', 'टेंपल'], 'te', { te: 'రమేష్ టెంపుల్ స్ట్రీట్', hi: 'रमेश टेंपल स्ट्रीट' }),
      customer('c3', 'Lakshmi', 'Lakshmi', ['lakshmi', 'laxmi', 'లక్ష్మి', 'लक्ष्मी'], [], 'te', { te: 'లక్ష్మి', hi: 'लक्ष्मी' }),
      customer('c4', 'Suresh', 'Suresh', ['suresh', 'సురేష్', 'సురేశ్', 'सुरेश'], [], 'hi', { te: 'సురేష్', hi: 'सुरेश' }),
      customer('c5', 'Fatima', 'Fatima', ['fatima', 'ఫాతిమా', 'फातिमा'], [], 'hi', { te: 'ఫాతిమా', hi: 'फातिमा' }),
      customer('c6', 'Venkat', 'Venkat', ['venkat', 'వెంకట్', 'वेंकट'], [], 'te', { te: 'వెంకట్', hi: 'वेंकट' }),
    ],
    entries: [],
    nextId: 1,
    session: { awaiting: null, pending: null },
  };
  const now = Date.now();
  // Sample items in each language, so the Telugu screen doesn't show English words.
  const ITEMS = {
    groceries: { te: 'నెల సరుకులు', hi: 'महीने का राशन', en: 'monthly groceries' },
    rice: { te: 'బియ్యం', hi: 'चावल', en: 'rice' },
    dalsugar: { te: 'పప్పు, చక్కెర', hi: 'दाल, चीनी', en: 'dal, sugar' },
    ricedal: { te: 'బియ్యం, పప్పు', hi: 'चावल, दाल', en: 'rice, dal' },
    sugar: { te: 'చక్కెర', hi: 'चीनी', en: 'sugar' },
    oil: { te: 'నూనె', hi: 'तेल', en: 'oil' },
    tea: { te: 'టీ పొడి', hi: 'चाय पत्ती', en: 'tea powder' },
  };
  const seed = [
    ['c5', 'credit', 1500, ITEMS.groceries, 70],
    ['c1', 'credit', 1700, ITEMS.groceries, 60],
    ['c1', 'payment', 500, '', 45],
    ['c5', 'payment', 550, '', 40],
    ['c4', 'credit', 300, ITEMS.rice, 20],
    ['c2', 'credit', 250, ITEMS.dalsugar, 12],
    ['c3', 'credit', 360, ITEMS.ricedal, 8],
    ['c2', 'payment', 100, '', 5],
    ['c4', 'credit', 200, ITEMS.oil, 3],
    ['c6', 'credit', 75, ITEMS.tea, 1],
    ['c3', 'credit', 120, ITEMS.sugar, 0],
    ['c4', 'payment', 200, '', 0],
  ];
  for (const [cid, type, amount, items, ago] of seed) {
    addEntry(db, cid, type, amount, items, now - ago * DAY - (ago === 0 ? 0 : 3600000));
  }
  return db;
}

const byId = (db, id) => db.customers.find((c) => c.id === id);

function addEntry(db, cid, type, amount, items, ts) {
  const c = byId(db, cid);
  const when = ts || Date.now();
  const prevLastPayment = c.lastPayment;
  c.balance += type === 'credit' ? amount : -amount;
  if (type === 'payment') c.lastPayment = when;
  const entry = { id: `e${db.nextId++}`, cid, type, amount, items: items || '', ts: when, voided: false, balanceAfter: c.balance, prevLastPayment };
  db.entries.push(entry);
  return entry;
}

function voidEntry(db, entry) {
  const c = byId(db, entry.cid);
  c.balance += entry.type === 'credit' ? -entry.amount : entry.amount;
  if (entry.type === 'payment') c.lastPayment = entry.prevLastPayment;
  entry.voided = true;
  entry.voidedAt = Date.now();
}

const lastLiveEntry = (db) => [...db.entries].reverse().find((e) => !e.voided);

function daysSince(ts) {
  return ts == null ? null : Math.floor((Date.now() - ts) / DAY);
}

// Days since the customer last paid. If they never paid, count from their first credit.
function customerAge(db, c) {
  if (c.lastPayment != null) return { days: daysSince(c.lastPayment), paid: true };
  const first = db.entries.find((e) => e.cid === c.id && e.type === 'credit' && !e.voided);
  return { days: first ? daysSince(first.ts) : null, paid: false };
}

function todaySummary(db) {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  let credit = 0, payments = 0;
  for (const e of db.entries) {
    if (e.voided || e.ts < start.getTime()) continue;
    if (e.type === 'credit') credit += e.amount; else payments += e.amount;
  }
  const outstanding = db.customers.reduce((sum, c) => sum + Math.max(0, c.balance), 0);
  return { credit, payments, outstanding };
}

const topDebtors = (db, n = 3) => db.customers.filter((c) => c.balance > 0).sort((a, b) => b.balance - a.balance).slice(0, n);

// ---------- understanding ----------

const W = {
  undo: P.list('undo cancel delete remove రద్దు తీసేయి తీసేయ్ తీసెయ్ తీసివేయి रद्द हटाओ हटा'),
  addVerb: P.list('add adding యాడ్ ఆడ్ ఏడ్ ఎడ్ చేర్చు చేర్చండి చేర్చి జోడించు జోడించండి కలుపు కలపండి जोड़ो जोड़ें जोड़िए जोड़ दो ऐड एड'),
  customerWord: P.list('customer కస్టమర్ ग्राहक कस्टमर'),
  addWord: P.list('add new another కొత్త చేర్చు చేర్చండి జోడించు యాడ్ ఇంకో ఇంకొక नया नए जोड़ो जोड़ें जोड़िए ऐड एड'),
  who: P.list('who whom kaun kiska ఎవరు ఎవరి ఎవరెవ ఎవ్వరు कौन किसका किसके किसने किन'),
  most: P.list('most highest maximum owes owe pending unpaid hasnt havent didnt not ఎక్కువ బాకీ పెండింగ్ కట్టలేద కట్టని ఇవ్వలేద ఇవ్వని ज़्यादा ज्यादा बाकी बकाया नहीं'),
  summary: P.list('summary report hisaab hisab సారాంశం సమ్మరీ లెక్క హిసాబ్ हिसाब सारांश समरी रिपोर्ट'),
  today: P.list('today daily ఈరోజు ఇవాళ ఇవ్వాళ आज'),
  collected: P.list('collected collect came వచ్చింది వచ్చాయి వసూలు आया आए मिला वसूली'),
  history: P.list('history entries statement లెక్క లెక్కలు చరిత్ర హిస్టరీ इतिहास हिस्ट्री'),
  remind: P.list('remind reminder రిమైండర్ గుర్తుచేయి याद रिमाइंडर'),
  ask: P.list('ఎంత कितना kitna balance बैलेंस బ్యాలెన్స్'),
  payStrong: P.list('paid pay payment returned settled చెల్లించ కట్టా కట్టి జమ चुका चुकाए जमा भुगतान cleared clear settled settle క్లియర్ తీర్చ తీర్చేసి తీర్చేశ साफ चुकता reduce minus deduct తగ్గించు తగ్గించండి తీసెయ్యి కम घटाओ'),
  payWeak: P.list('gave given ఇచ్చ दिए दिया दी received got వచ్చాయి వచ్చింది వచ్చాయ్ మిలా मिले मिला आए'),
  full: P.list('full fully whole all cleared clear settled పూర్తి పూర్తిగా మొత్తం క్లియర్ తీర్చ पूरा पूरे साफ चुकता'),
  creditStrong: P.list('credit udhaar udhar khata appu account write put అప్పు ఉద్దెర ఉదార్ ఉద్దర ఖాతా రాసుకో రాసుకోండి రాయి రాయండి రాసెయ్ उधार खाता लिखो लिख डालो'),
  creditWeak: P.list('took taken bought take తీసుకున తీసుకుం తీసుకెళ్ తీసుకొన కొన్న కొనుక్కు लिया लिए ले खरीदा'),
};

const keysOf = (phrase) => String(phrase).split(' ').filter(Boolean).map(P.soundKey);
const mentions = (c, tk) => c.aliases.some((a) => P.hasName(tk, keysOf(a)));
const hinted = (c, tk) => c.hints.some((h) => P.hasName(tk, keysOf(h)));

function findCustomers(db, t, hint) {
  const tk = keysOf(t);
  let list = db.customers.filter((c) => mentions(c, tk));
  if (list.length > 1) {
    const byHint = list.filter((c) => hinted(c, tk));
    if (byHint.length === 1) list = byHint;
  }
  let suggested = null;
  if (list.length > 1 && hint != null) {
    const same = list.filter((c) => c.balance === hint);
    if (same.length === 1) suggested = same[0].id;
  }
  return { list, suggested };
}

function detect(db, t) {
  const has = (k) => P.hasWord(t, W[k]);
  const ex = P.extract(t);
  if (P.startsWithNo(t) && ex.amount != null) return 'replace';
  if (has('undo')) return 'undo';
  const moneyWords = has('payStrong') || has('creditStrong') || has('creditWeak');
  if (P.hasPhrase(t, ['add customer', 'new customer']) || (has('customerWord') && (has('addWord') || has('addVerb')))) return 'addcustomer';
  // "దీపికా ని ఆడ్ చెయ్", "add Deepika", "दीपिका को जोड़ो"
  if (has('addVerb') && !moneyWords && ex.amount == null) return 'addcustomer';
  if (has('who') && has('most')) return 'top';
  const named = findCustomers(db, t, null).list.length > 0;
  const summaryAsk = has('summary') || (has('today') && (has('collected') || has('ask') || P.hasPhrase(t, ['how much', 'what did'])));
  if (summaryAsk && !named) return 'summary';
  if (has('history') && named) return 'history';
  if (has('remind') && named) return 'remind';
  if ((has('ask') || P.hasPhrase(t, ['how much'])) && named) return 'balance';
  if (has('payStrong')) return 'payment';
  if (has('payWeak') && !has('creditStrong')) return 'payment';
  if (has('creditStrong') || has('creditWeak')) return 'credit';
  if (named && ex.amount != null) return 'credit';
  if (named) return 'balance';
  return 'unknown';
}

// ---------- conversation ----------

function reply(db, text, panel) {
  return { reply: text, panel: panel || null };
}

// Marks a reply where the rules did not understand what was said.
// The server can then ask the optional AI helper, if a key is set.
const unsure = (out) => ({ ...out, understood: false });

function clear(db) {
  db.session.awaiting = null;
  db.session.pending = null;
}

function newBalanceFor(db, p) {
  const c = byId(db, p.customerId);
  if (p.kind === 'credit') return c.balance + p.amount;
  if (p.kind === 'payment') return c.balance - p.amount;
  if (p.kind === 'void') {
    const e = db.entries.find((x) => x.id === p.entryId);
    return c.balance + (e.type === 'credit' ? -e.amount : e.amount);
  }
  if (p.kind === 'replace') {
    const e = db.entries.find((x) => x.id === p.entryId);
    const afterVoid = c.balance + (e.type === 'credit' ? -e.amount : e.amount);
    return afterVoid + (e.type === 'credit' ? p.amount : -p.amount);
  }
  return c.balance;
}

function askConfirm(db, lang) {
  const s = db.session, p = s.pending, l = L(lang);
  const c = byId(db, p.customerId);
  const nb = newBalanceFor(db, p);
  s.awaiting = 'confirm';
  let text;
  if (p.kind === 'credit') text = l.confirmCredit(lbl(c, lang), p.amount, nb, p.items);
  else if (p.kind === 'payment') text = l.confirmPayment(lbl(c, lang), p.amount, nb);
  else if (p.kind === 'void') text = l.confirmVoid(lbl(c, lang), db.entries.find((e) => e.id === p.entryId).amount);
  else text = l.confirmReplace(lbl(c, lang), db.entries.find((e) => e.id === p.entryId).amount, p.amount, nb);
  p.warn = '';
  if (p.hint != null && p.hint !== c.balance) p.warn = l.warn(p.hint, c.balance);
  if (nb < 0) p.warn = (p.warn ? p.warn + ' ' : '') + l.overpay;
  return reply(db, p.warn ? `${p.warn} ${text}` : text);
}

function advance(db, lang) {
  const s = db.session, p = s.pending, l = L(lang);
  if (!p.customerId) {
    s.awaiting = 'customer';
    const opts = p.candidates.map((id) => byId(db, id));
    const sug = p.suggestedId ? byId(db, p.suggestedId) : null;
    const named = opts.map((o) => ({ label: lbl(o, lang), balance: o.balance }));
    const base = lang === 'en' ? opts[0].name : lbl(opts[0], lang).split(' ')[0];
    return reply(db, l.which(base, named, sug ? { label: lbl(sug, lang) } : null));
  }
  const c = byId(db, p.customerId);
  if (p.kind === 'view') {
    clear(db);
    if (p.action === 'history') return reply(db, l.historyShown(lbl(c, lang)), { type: 'history', cid: c.id });
    if (p.action === 'remind') {
      return reply(db, l.reminderReady(lbl(c, lang)), { type: 'reminder', cid: c.id, text: reminderText(c.lang, lbl(c, c.lang), c.balance) });
    }
    const age = customerAge(db, c);
    return reply(db, l.balance(lbl(c, lang), c.balance, age.paid ? age.days : null));
  }
  if (p.kind === 'payment' && p.fullPay && !(p.amount > 0) && c.balance > 0) p.amount = c.balance;
  if ((p.kind === 'credit' || p.kind === 'payment') && !(p.amount > 0)) {
    s.awaiting = 'amount';
    return reply(db, p.kind === 'payment' ? l.askPaid(lbl(c, lang)) : l.askAmount(lbl(c, lang), p.items));
  }
  return askConfirm(db, lang);
}

function commit(db, lang) {
  const p = db.session.pending, l = L(lang);
  const c = byId(db, p.customerId);
  if (p.kind === 'credit' || p.kind === 'payment') {
    addEntry(db, c.id, p.kind, p.amount, p.items);
    clear(db);
    return reply(db, l.saved(lbl(c, lang), c.balance));
  }
  const old = db.entries.find((e) => e.id === p.entryId);
  voidEntry(db, old);
  if (p.kind === 'replace') {
    addEntry(db, c.id, old.type, p.amount, old.items);
    clear(db);
    return reply(db, l.saved(lbl(c, lang), c.balance));
  }
  clear(db);
  return reply(db, l.voided(lbl(c, lang), c.balance));
}

function cancel(db, lang) {
  clear(db);
  return reply(db, L(lang).cancelled);
}

function pickCandidate(db, t) {
  const p = db.session.pending;
  const cands = p.candidates.map((id) => byId(db, id));
  if (P.isYes(t) && !P.isNo(t) && p.suggestedId) return byId(db, p.suggestedId);
  const byHint = cands.filter((c) => hinted(c, keysOf(t)));
  if (byHint.length === 1) return byHint[0];
  const ex = P.extract(t);
  if (ex.spans.length === 1) {
    const v = ex.spans[0].value;
    const byBal = cands.filter((c) => c.balance === v);
    if (byBal.length === 1) return byBal[0];
    if (/^\d$/.test(t) && cands[v - 1]) return cands[v - 1];
  }
  return null;
}

// Small words that are never a name.
const FILLER = P.list('a an the please plz is was his her name called naam my our today total how much ఈ ఆ ఈరోజు రోజు ఇవాళ మొత్తం ఎంత ఎంతో మన మా నా అక్క అన్న అమ్మ బాబు ఈయన ఆయన ఆమె వాడు ఆవిడ ఇంకో ఇంకా అమ్మాను అమ్మా కొత్తవాడు కొత్తవాడే కొత్తది చేసేయ్ చేసెయ్ ఆడ్ యాడ్ आज कुल कितना मेरा हमारा ని ను కి కు చేయి చేయండి చెయ్ చేయ్ చేసి చేయ్యి చెయ్యి చేయు కావాలి గారు పేరు పేరూ అనే అని దయచేసి ప్లీజ్ ने को का की के जी करो करें कीजिए नाम है');

// Guesses the customer's name from a sentence when it is not in the list yet.
// In Telugu, Hindi and English the person usually comes first: "ఉష ఒక ఆయిల్ ప్యాకెట్ తీసుకుంది".
function guessName(t) {
  const tokens = t.split(' ');
  const numeric = new Set();
  for (const sp of P.extract(t).spans) for (let i = sp.start; i <= sp.end; i++) numeric.add(i);
  const skip = [].concat(...Object.values(W), P.STOP, P.CURRENCY, P.YES, P.NO, FILLER);
  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];
    if (numeric.has(i) || tok.length < 2 || /\d/.test(tok)) continue;
    if (skip.some((w) => P.tokMatch(tok, w))) continue;
    const clean = cleanName(tok);
    return /^[a-z]/.test(clean) ? clean.charAt(0).toUpperCase() + clean.slice(1) : clean;
  }
  return null;
}

// Spoken names change a little: ఉష / ఉషా, उषा / उष. Keep both spellings.
function nameAliases(name) {
  const out = new Set([name]);
  if (/[ఀ-౿]/.test(name)) { out.add(name.replace(/ా$/, '')); if (!/[ాిీుూెేైొోౌ్]$/.test(name)) out.add(`${name}ా`); }
  if (/[ऀ-ॿ]/.test(name)) { out.add(name.replace(/ा$/, '')); if (!/[ािीुूेैोौ्]$/.test(name)) out.add(`${name}ा`); }
  return [...out].filter((x) => x.length > 1);
}

// "45 each" / "ఒక్కోటి 45" / "एक का 45" for "2 oil packets" means 90.
const EACH = P.list('each per apiece ఒక్కోటి ఒక్కొక్కటి ఒక్కొక్కదానికి ఒకదానికి ఒక్కోదానికి ఒక్కో प्रति हर');
function perItem(t, amount, items) {
  const qty = Number(String(items || '').split(' ')[0]);
  const each = P.hasWord(t, EACH) || P.hasPhrase(t, ['एक का', 'ek ka']);
  return each && qty > 1 && qty <= 50 ? amount * qty : amount;
}

// Removes grammar endings from a spoken new name: దీపికను -> దీపిక, దీపికాని -> దీపికా,
// దీపికకు -> దీపిక. Careful with real names that end the same way (రజిని, జానకి, భాను).
const consonants = (w) => (w.match(/[క-హ]/g) || []).length;
function cleanName(name) {
  return String(name).trim().split(' ').map((w) => {
    if (/ాని$/.test(w)) return w.slice(0, -2);
    if (/ను$/.test(w) && consonants(w.slice(0, -2)) >= 2) return w.slice(0, -2);
    if (/ని$/.test(w) && consonants(w.slice(0, -2)) >= 3) return w.slice(0, -2);
    if (/(కు|కి)$/.test(w) && consonants(w.slice(0, -2)) >= 3) return w.slice(0, -2);
    return w;
  }).join(' ');
}

function makeCustomer(db, rawName, lang) {
  const name = cleanName(rawName);
  const pretty = /^[a-z]/.test(name) ? name.charAt(0).toUpperCase() + name.slice(1) : name;
  const same = db.customers.filter((c) => c.name.toLowerCase() === pretty.toLowerCase()).length;
  const c = customer(`c${db.customers.length + 1}_${Date.now() % 100000}`, pretty, same ? `${pretty} ${same + 1}` : pretty, nameAliases(P.N(name)), [], lang);
  db.customers.push(c);
  return c;
}

// Adds the person we just asked about, then carries on with the same entry.
function addPendingCustomer(db, lang) {
  const p = db.session.pending;
  const c = makeCustomer(db, p.newName, lang);
  p.customerId = c.id;
  p.candidates = [c.id];
  delete p.newName;
  const next = advance(db, lang);
  return reply(db, `${L(lang).addedNew(lbl(c, lang))} ${next.reply}`, next.panel);
}

function addCustomer(db, rawName, lang) {
  const nk = keysOf(P.N(cleanName(rawName))).join(' ');
  const existing = db.customers.find((c) => c.aliases.some((a) => keysOf(a).join(' ') === nk) || keysOf(P.N(c.label)).join(' ') === nk);
  if (existing) { clear(db); return reply(db, L(lang).exists(lbl(existing, lang))); }
  const c = makeCustomer(db, rawName, lang);
  clear(db);
  return reply(db, L(lang).added(lbl(c, lang)));
}

function startFresh(db, t, lang) {
  clear(db);
  const l = L(lang), s = db.session;
  const intent = detect(db, t);

  if (intent === 'top') return reply(db, l.top(topDebtors(db).map((c) => ({ label: lbl(c, lang), balance: c.balance }))), { type: 'top' });
  if (intent === 'summary') {
    const x = todaySummary(db);
    return reply(db, l.summary(x.credit, x.payments, x.outstanding), { type: 'summary' });
  }
  if (intent === 'undo' || intent === 'replace') {
    const last = lastLiveEntry(db);
    if (!last) return reply(db, l.nothingToUndo);
    const amount = intent === 'replace' ? P.extract(t).amount : null;
    s.pending = { kind: intent === 'replace' ? 'replace' : 'void', entryId: last.id, customerId: last.cid, amount, items: last.items };
    return askConfirm(db, lang);
  }
  if (intent === 'addcustomer') {
    const words = t.split(' ').filter((w) => !P.hasWord(w, W.customerWord.concat(W.addWord, W.addVerb, FILLER, P.list('ఒక एक one list లిస్ట్ లిస్టులో లిస్ట్‌లో लिस्ट में'))));
    if (!words.length) { s.awaiting = 'newname'; return reply(db, l.askNewName); }
    return addCustomer(db, words.join(' '), lang);
  }
  if (intent === 'unknown') return unsure(reply(db, l.notUnderstood));

  const ex = P.extract(t, { allowItems: intent === 'credit' });
  const found = findCustomers(db, t, ex.hint);
  const money = intent === 'credit' || intent === 'payment';
  if (!found.list.length) {
    const guess = money ? guessName(t) : null;
    if (!guess) return unsure(reply(db, l.notFound));
    // Unknown person on a credit or payment: offer to add them, then carry on.
    s.pending = { kind: intent, action: intent, amount: ex.amount, items: intent === 'credit' ? ex.items : '', hint: null, customerId: null, candidates: [], suggestedId: null, newName: guess };
    s.awaiting = 'newcustomer';
    return reply(db, l.askAddNew(guess));
  }
  s.pending = {
    kind: money ? intent : 'view',
    action: intent,
    amount: money ? ex.amount : null,
    items: intent === 'credit' ? ex.items : '',
    hint: ex.hint,
    fullPay: intent === 'payment' && ex.amount == null && P.hasWord(t, W.full),
    customerId: found.list.length === 1 ? found.list[0].id : null,
    candidates: found.list.map((c) => c.id),
    suggestedId: found.suggested,
  };
  return advance(db, lang);
}

// Main entry point: one thing the shopkeeper said.
function say(db, text, lang) {
  const l = L(lang), s = db.session;
  const t = P.norm(text);
  if (!t) return unsure(reply(db, l.notUnderstood));
  const fresh = () => startFresh(db, t, lang);
  const isCommand = () => detect(db, t) !== 'unknown';

  if (s.awaiting === 'confirm') {
    if (P.isYes(t) && !P.isNo(t)) return commit(db, lang);
    if (P.isNo(t)) {
      const ex = P.extract(t);
      if (ex.amount != null && s.pending.kind !== 'void') {
        s.pending.amount = ex.amount;
        return askConfirm(db, lang);
      }
      return cancel(db, lang);
    }
    return isCommand() ? fresh() : unsure(reply(db, l.sayYesNo));
  }

  if (s.awaiting === 'customer') {
    const c = pickCandidate(db, t);
    if (c) { s.pending.customerId = c.id; return advance(db, lang); }
    if (P.isNo(t) && s.pending.suggestedId) { s.pending.suggestedId = null; return advance(db, lang); }
    if (P.isNo(t)) return cancel(db, lang);
    return isCommand() && findCustomers(db, t, null).list.length ? fresh() : unsure(advance(db, lang));
  }

  if (s.awaiting === 'amount') {
    if (P.isNo(t)) return cancel(db, lang);
    const ex = P.extract(t);
    if (ex.amount != null) { s.pending.amount = perItem(t, ex.amount, s.pending.items); return advance(db, lang); }
    return isCommand() ? fresh() : unsure(advance(db, lang));
  }

  if (s.awaiting === 'newcustomer') {
    // "లక్ష్మి ఆల్రెడీ లిస్టులో ఉంది కదా": they meant someone we already have.
    const known = findCustomers(db, t, null).list;
    if (known.length) {
      delete s.pending.newName;
      s.pending.candidates = known.map((c) => c.id);
      s.pending.customerId = known.length === 1 ? known[0].id : null;
      const ex = P.extract(t);
      if (ex.amount != null && !(s.pending.amount > 0)) s.pending.amount = ex.amount;
      return advance(db, lang);
    }
    if ((P.isYes(t) || P.hasWord(t, W.addVerb)) && !P.isNo(t)) {
      const ex = P.extract(t); // "yes, 60 rupees" also gives the price
      if (ex.amount != null && !(s.pending.amount > 0)) s.pending.amount = ex.amount;
      return addPendingCustomer(db, lang);
    }
    if (P.isNo(t)) return cancel(db, lang);
    return isCommand() ? fresh() : unsure(reply(db, l.sayYesNoAdd));
  }

  if (s.awaiting === 'newname') {
    if (P.isNo(t)) return cancel(db, lang);
    const words = t.split(' ').filter((w) => !P.hasWord(w, FILLER.concat(W.customerWord, W.addWord, W.addVerb)));
    if (!words.length) return reply(db, l.askNewName);
    return addCustomer(db, words.join(' '), lang);
  }

  return fresh();
}

// Buttons on screen do the same thing as speaking.
function confirm(db, yes, lang) {
  if (db.session.awaiting === 'newcustomer') return yes ? addPendingCustomer(db, lang) : cancel(db, lang);
  if (db.session.awaiting !== 'confirm') { clear(db); return reply(db, L(lang).cancelled); }
  return yes ? commit(db, lang) : cancel(db, lang);
}

function choose(db, customerId, lang) {
  const p = db.session.pending;
  if (db.session.awaiting !== 'customer' || !p || !p.candidates.includes(customerId)) return reply(db, L(lang).notUnderstood);
  p.customerId = customerId;
  return advance(db, lang);
}

function reminder(db, customerId) {
  const c = byId(db, customerId);
  return c ? { text: reminderText(c.lang, lbl(c, c.lang), c.balance) } : { text: '' };
}

// What the screen needs to draw.
function snapshot(db, lang) {
  const s = db.session, p = s.pending;
  let pending = null;
  if (p) {
    const c = p.customerId ? byId(db, p.customerId) : null;
    pending = {
      kind: p.kind,
      action: p.action || null,
      customer: c ? lbl(c, lang) : (p.newName || null),
      newName: p.newName || null,
      amount: p.amount != null ? p.amount : (p.entryId ? db.entries.find((e) => e.id === p.entryId).amount : null),
      items: itemText(p.items, lang),
      newBalance: c && s.awaiting === 'confirm' ? newBalanceFor(db, p) : null,
      oldBalance: c ? c.balance : null,
      warn: p.warn || '',
      options: !p.customerId && p.candidates ? p.candidates.map((id) => {
        const x = byId(db, id);
        return { id: x.id, label: lbl(x, lang), balance: x.balance };
      }) : [],
      suggestedId: p.suggestedId || null,
    };
  }
  return {
    awaiting: s.awaiting,
    pending,
    customers: db.customers.map((c) => {
      const age = customerAge(db, c);
      return {
        id: c.id, label: lbl(c, lang), balance: c.balance, lang: c.lang,
        days: age.days, paidBefore: age.paid,
        overdue: c.balance > 0 && age.days != null && age.days > OVERDUE_DAYS,
      };
    }).sort((a, b) => b.balance - a.balance),
    entries: [...db.entries].reverse().slice(0, 60).map((e) => ({
      id: e.id, cid: e.cid, customer: lbl(byId(db, e.cid), lang), type: e.type, amount: e.amount,
      items: itemText(e.items, lang), ts: e.ts, voided: e.voided, balanceAfter: e.balanceAfter,
    })),
    summary: todaySummary(db),
    top: topDebtors(db).map((c) => ({ id: c.id, label: lbl(c, lang), balance: c.balance })),
  };
}

// What the optional AI helper needs to know to rewrite a sentence.
function aiContext(db) {
  const s = db.session;
  const waiting = { confirm: 'a yes or no to save the entry', amount: 'the price / amount in rupees', customer: 'which customer it is',
    newcustomer: 'a yes or no to add a new customer', newname: 'the name of the new customer' }[s.awaiting] || 'a new request';
  const options = s.pending && s.pending.candidates && !s.pending.customerId ? s.pending.candidates.map((id) => byId(db, id).label) : [];
  return {
    waiting,
    options,
    customers: db.customers.map((c) => `${c.label}${c.labels && c.labels.te ? ` / ${c.labels.te}` : ''}${c.labels && c.labels.hi ? ` / ${c.labels.hi}` : ''}`),
  };
}

module.exports = { createDb, say, confirm, choose, reminder, snapshot, detect, findCustomers, aiContext };
