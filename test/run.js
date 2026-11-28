'use strict';
// Run with: node test/run.js
const assert = require('assert');
const P = require('../src/parser');
const E = require('../src/engine');

let passed = 0;
function test(name, fn) {
  try { fn(); passed++; console.log(`ok   ${name}`); } catch (e) { console.log(`FAIL ${name}\n     ${e.message}`); process.exitCode = 1; }
}
const amount = (s, o) => P.extract(P.norm(s), o).amount;

// Spoken numbers
test('Telugu నూట యాభై = 150', () => assert.strictEqual(amount('నూట యాభై'), 150));
test('Telugu రెండు వందల యాభై = 250', () => assert.strictEqual(amount('రెండు వందల యాభై'), 250));
test('Telugu ఎనభై రూపాయలు = 80', () => assert.strictEqual(amount('ఎనభై రూపాయలు'), 80));
test('Telugu suffix యాభైకి = 50', () => assert.strictEqual(amount('యాభైకి'), 50));
test('Telugu వెయ్యి రెండు వందలు = 1200', () => assert.strictEqual(amount('వెయ్యి రెండు వందలు'), 1200));
test('Hindi डेढ़ सौ = 150', () => assert.strictEqual(amount('डेढ़ सौ'), 150));
test('Hindi ढाई सौ = 250', () => assert.strictEqual(amount('ढाई सौ'), 250));
test('Hindi सवा सौ = 125', () => assert.strictEqual(amount('सवा सौ'), 125));
test('Roman dedh sau = 150', () => assert.strictEqual(amount('dedh sau'), 150));
test('Roman do sau = 200', () => assert.strictEqual(amount('do sau rupaye'), 200));
test('English two hundred fifty = 250', () => assert.strictEqual(amount('two hundred fifty'), 250));
test('Digits with comma 1,200', () => assert.strictEqual(amount('1,200 rupees'), 1200));
test('Hindi digits ८०', () => assert.strictEqual(amount('८० रुपये'), 80));

// Quantity vs amount vs old balance
test('English demo sentence: qty 2, hint 150, no amount', () => {
  const x = P.extract(P.norm('Ramesh took two oil packets on credit, he already owes 150'), { allowItems: true });
  assert.strictEqual(x.amount, null); assert.strictEqual(x.hint, 150); assert.strictEqual(x.items, '2 oil packets');
});
test('Telugu demo sentence: qty 2, hint 150', () => {
  const x = P.extract(P.norm('రమేష్ రెండు నూనె పాకెట్లు ఉద్దెర తీసుకున్నాడు, ఇప్పటికే నూట యాభై బాకీ ఉంది'), { allowItems: true });
  assert.strictEqual(x.amount, null); assert.strictEqual(x.hint, 150); assert.strictEqual(x.items, '2 నూనె పాకెట్లు');
});
test('Hindi demo sentence: qty 2, hint 150', () => {
  const x = P.extract(P.norm('रमेश ने दो तेल के पैकेट उधार लिए, पहले से डेढ़ सौ बाकी है'), { allowItems: true });
  assert.strictEqual(x.amount, null); assert.strictEqual(x.hint, 150);
});
test('Amount with currency next to quantity', () => {
  const x = P.extract(P.norm('Suresh took 2 oil packets for 180 rupees'), { allowItems: true });
  assert.strictEqual(x.amount, 180); assert.strictEqual(x.items, '2 oil packets');
});

// Intents
const db0 = E.createDb();
const intent = (s) => E.detect(db0, P.norm(s));
test('intent payment (te)', () => assert.strictEqual(intent('లక్ష్మి వంద రూపాయలు ఇచ్చింది'), 'payment'));
test('intent payment (hi)', () => assert.strictEqual(intent('लक्ष्मी ने सौ रुपये दिए'), 'payment'));
test('intent credit (hi, उधार)', () => assert.strictEqual(intent('रमेश ने दो तेल के पैकेट उधार लिए'), 'credit'));
test('intent top (te)', () => assert.strictEqual(intent('ఎవరికి ఎక్కువ బాకీ ఉంది'), 'top'));
test('intent top (hi)', () => assert.strictEqual(intent('सबसे ज़्यादा बाकी किसका है'), 'top'));
test('intent top (en)', () => assert.strictEqual(intent("who hasn't paid"), 'top'));
test('intent summary (te)', () => assert.strictEqual(intent('ఈ రోజు సారాంశం'), 'summary'));
test('intent summary (hi)', () => assert.strictEqual(intent('आज का सारांश'), 'summary'));
test('intent balance (te)', () => assert.strictEqual(intent('లక్ష్మి బాకీ ఎంత'), 'balance'));
test('intent balance (en)', () => assert.strictEqual(intent('how much does Fatima owe me'), 'balance'));
test('intent undo (te)', () => assert.strictEqual(intent('రద్దు చేయి'), 'undo'));
test('intent replace (en)', () => assert.strictEqual(intent('no it was 250'), 'replace'));
test('intent add customer', () => assert.strictEqual(intent('add customer Kiran'), 'addcustomer'));

// Full conversations
test('Main demo: ask which Ramesh, ask price, confirm, save (te)', () => {
  const db = E.createDb();
  let r = E.say(db, 'రమేష్ రెండు నూనె పాకెట్లు ఉద్దెర తీసుకున్నాడు, ఇప్పటికే నూట యాభై బాకీ ఉంది', 'te');
  let s = E.snapshot(db);
  assert.strictEqual(s.awaiting, 'customer');
  assert.strictEqual(s.pending.suggestedId, 'c2');
  r = E.say(db, 'అవును', 'te');
  assert.strictEqual(E.snapshot(db).awaiting, 'amount', r.reply);
  r = E.say(db, 'ఎనభై రూపాయలు', 'te');
  s = E.snapshot(db);
  assert.strictEqual(s.awaiting, 'confirm');
  assert.strictEqual(s.pending.newBalance, 230);
  assert.strictEqual(s.customers.find((c) => c.id === 'c2').balance, 150, 'nothing saved before yes');
  r = E.say(db, 'అవును', 'te');
  s = E.snapshot(db);
  assert.strictEqual(s.customers.find((c) => c.id === 'c2').balance, 230);
  assert.strictEqual(s.entries[0].items, '2 నూనె పాకెట్లు');
  assert.ok(r.reply.includes('230'));
});
test('Pick the other Ramesh by saying "tailor"', () => {
  const db = E.createDb();
  E.say(db, 'Ramesh took 100 rupees on credit', 'en');
  E.say(db, 'the tailor', 'en');
  assert.strictEqual(E.snapshot(db).awaiting, 'confirm');
  E.say(db, 'yes', 'en');
  assert.strictEqual(E.snapshot(db).customers.find((c) => c.id === 'c1').balance, 1300);
});
test('Fix amount before saving: "no, it was 250"', () => {
  const db = E.createDb();
  E.say(db, 'Lakshmi took 150 on credit', 'en');
  E.say(db, 'no, it was 250', 'en');
  assert.strictEqual(E.snapshot(db).pending.amount, 250);
  E.say(db, 'yes', 'en');
  assert.strictEqual(E.snapshot(db).customers.find((c) => c.id === 'c3').balance, 730);
});
test('Undo last saved entry by voice', () => {
  const db = E.createDb();
  E.say(db, 'Fatima paid 200', 'en'); E.say(db, 'yes', 'en');
  assert.strictEqual(E.snapshot(db).customers.find((c) => c.id === 'c5').balance, 750);
  E.say(db, 'cancel that', 'en'); E.say(db, 'yes', 'en');
  const s = E.snapshot(db);
  assert.strictEqual(s.customers.find((c) => c.id === 'c5').balance, 950);
  assert.ok(s.entries[0].voided);
});
test('Correct saved entry: "no, it was 250"', () => {
  const db = E.createDb();
  E.say(db, 'Venkat took 50 on credit', 'en'); E.say(db, 'yes', 'en');
  E.say(db, 'no it was 250', 'en'); E.say(db, 'yes', 'en');
  assert.strictEqual(E.snapshot(db).customers.find((c) => c.id === 'c6').balance, 325);
});
test('Payment in Hindi with डेढ़ सौ', () => {
  const db = E.createDb();
  E.say(db, 'सुरेश ने डेढ़ सौ रुपये जमा किए', 'hi');
  assert.strictEqual(E.snapshot(db).pending.amount, 150);
  E.say(db, 'हाँ', 'hi');
  assert.strictEqual(E.snapshot(db).customers.find((c) => c.id === 'c4').balance, 150);
});
test('Cancel says no and saves nothing', () => {
  const db = E.createDb();
  E.say(db, 'Lakshmi took 100 on credit', 'en'); E.say(db, 'no', 'en');
  assert.strictEqual(E.snapshot(db).customers.find((c) => c.id === 'c3').balance, 480);
  assert.strictEqual(E.snapshot(db).awaiting, null);
});
test('Unknown name on credit offers to add, then continues the same entry', () => {
  const db = E.createDb();
  const r = E.say(db, 'Kiran took 100 on credit', 'en');
  assert.ok(r.reply.includes('Add Kiran'), r.reply);
  E.say(db, 'yes', 'en');
  assert.strictEqual(E.snapshot(db).awaiting, 'confirm');
  E.say(db, 'yes', 'en');
  assert.strictEqual(E.snapshot(db).customers.find((c) => c.label === 'Kiran').balance, 100);
});
test('Telugu: unknown name, she-form verb, plain-Telugu add', () => {
  const db = E.createDb();
  E.say(db, 'ఉష ఒక ఆయిల్ పాకెట్ తీసుకుంది.', 'te');
  assert.strictEqual(E.snapshot(db).awaiting, 'newcustomer');
  E.say(db, 'అవును', 'te');
  assert.strictEqual(E.snapshot(db).pending.items, '1 ఆయిల్ పాకెట్');
  E.say(db, 'అరవై', 'te'); E.say(db, 'అవును', 'te');
  const r = E.say(db, 'ఉషా బాకీ ఎంత', 'te');
  assert.ok(r.reply.includes('60'), 'ఉష and ఉషా are the same person');
});
test('Telugu: "ఇంకో కస్టమర్ ని యాడ్ చేయి" asks for the name', () => {
  const db = E.createDb();
  assert.ok(E.say(db, 'ఇంకో కస్టమర్ ని యాడ్ చేయి.', 'te').reply.includes('పేరు'));
  E.say(db, 'రవి', 'te');
  assert.ok(E.snapshot(db).customers.some((c) => c.label === 'రవి'));
});
test('Overdue flags: Ramesh tailor and Fatima', () => {
  const s = E.snapshot(E.createDb());
  const od = s.customers.filter((c) => c.overdue).map((c) => c.id).sort();
  assert.deepStrictEqual(od, ['c1', 'c5']);
});
test('Daily summary uses today only', () => {
  const s = E.snapshot(E.createDb());
  assert.deepStrictEqual(s.summary, { credit: 120, payments: 200, outstanding: 3155 });
});
test('Warns when spoken balance does not match the record', () => {
  const db = E.createDb();
  const r = E.say(db, 'Lakshmi took 100 on credit, she already owes 300', 'en');
  assert.ok(r.reply.includes('my record says 480'), r.reply);
});
test('Add customer then use them', () => {
  const db = E.createDb();
  E.say(db, 'add customer Kiran', 'en');
  E.say(db, 'Kiran took 60 on credit', 'en'); E.say(db, 'yes', 'en');
  assert.strictEqual(E.snapshot(db).customers.find((c) => c.label === 'Kiran').balance, 60);
});

// Many real ways of saying things. Each line: language, sentence, expected state, customer id, amount.
const PHRASES = [
  ['te', 'లక్ష్మి 200 రూపాయలు అప్పు తీసుకుంది', 'confirm', 'credit', 200],
  ['te', 'లక్ష్మి రెండు వందలు అప్పు', 'confirm', 'credit', 200],
  ['te', 'లక్ష్మి ఖాతాలో వంద రాయి', 'confirm', 'credit', 100],
  ['te', 'లక్ష్మి ఖాతాలో 50 రాసుకో', 'confirm', 'credit', 50],
  ['te', 'సురేష్ కి 120 రూపాయలు అప్పు ఇచ్చాను', 'confirm', 'credit', 120],
  ['te', 'సురేష్ 100 కట్టాడు', 'confirm', 'payment', 100],
  ['te', 'సురేష్ వంద రూపాయలు ఇచ్చాడు', 'confirm', 'payment', 100],
  ['te', 'ఫాతిమా 500 కట్టింది', 'confirm', 'payment', 500],
  ['te', 'ఫాతిమా డబ్బులు ఇచ్చింది 300', 'confirm', 'payment', 300],
  ['te', 'గుడి దగ్గర రమేష్ 50 అప్పు', 'confirm', 'credit', 50],
  ['te', 'వెంకట్ రెండు కేజీల బియ్యం తీసుకున్నాడు 120 రూపాయలు', 'confirm', 'credit', 120],
  ['te', 'వెంకట్ 150/- అప్పు', 'confirm', 'credit', 150],
  ['te', 'వెంకట్ 100రూపాయలు అప్పు', 'confirm', 'credit', 100],
  ['te', 'మంజుల ఒక పాల ప్యాకెట్ తీసుకుంది', 'newcustomer', 'credit', null],
  ['hi', 'लक्ष्मी ने 200 रुपये उधार लिए', 'confirm', 'credit', 200],
  ['hi', 'लक्ष्मी के खाते में सौ लिखो', 'confirm', 'credit', 100],
  ['hi', 'सुरेश ने सौ रुपये दिए', 'confirm', 'payment', 100],
  ['hi', 'फातिमा ने 500 जमा किए', 'confirm', 'payment', 500],
  ['hi', 'राजू ने दो साबुन लिए', 'newcustomer', 'credit', null],
  ['en', 'Put 150 on Suresh account', 'confirm', 'credit', 150],
  ['en', 'Write 50 in Venkat khata', 'confirm', 'credit', 50],
  ['en', 'Fatima gave 300 rupees', 'confirm', 'payment', 300],
  ['en', 'Venkat took sugar for Rs.80', 'confirm', 'credit', 80],
  ['en', 'Raju bought two soaps', 'newcustomer', 'credit', null],
];
for (const [lang, text, awaiting, kind, amount] of PHRASES) {
  test(`phrase (${lang}): ${text}`, () => {
    const db = E.createDb();
    E.say(db, text, lang);
    const s = E.snapshot(db, lang);
    assert.strictEqual(s.awaiting, awaiting);
    assert.strictEqual(s.pending.kind, kind);
    assert.strictEqual(s.pending.amount, amount);
  });
}
const QUESTIONS = [
  ['te', 'వెంకట్ బాకీ ఎంత', '75'], ['te', 'వెంకట్ ఎంత ఇవ్వాలి', '75'],
  ['te', 'ఎవరు ఎక్కువ బాకీ ఉన్నారు', '1200'], ['te', 'ఎవరెవరు ఇంకా కట్టలేదు', '1200'],
  ['te', 'ఈ రోజు లెక్క చెప్పు', '3155'], ['te', 'ఇవాళ ఎంత వచ్చింది', '200'],
  ['hi', 'वेंकट का कितना बाकी है', '75'], ['hi', 'किसका सबसे ज़्यादा बाकी है', '1200'],
  ['hi', 'किसने पैसे नहीं दिए', '1200'], ['hi', 'आज का हिसाब बताओ', '3155'],
  ['en', 'How much does Venkat owe', '75'], ['en', 'Who owes me the most', '1200'],
  ['en', 'What did I collect today', '200'],
];
for (const [lang, text, expect] of QUESTIONS) {
  test(`question (${lang}): ${text}`, () => {
    const r = E.say(E.createDb(), text, lang);
    assert.ok(r.reply.includes(expect), r.reply);
  });
}

// Every step of a conversation, the way a shopkeeper would really go through it.
test('New customer: add, price asked, confirm, saved (te)', () => {
  const db = E.createDb();
  let r = E.say(db, 'శేఖర్ ఒక ఆయిల్ పాకెట్ తీసుకున్నాడు.', 'te');
  assert.ok(r.reply.includes('యాడ్ చేయనా'));
  r = E.say(db, 'అవును', 'te');
  assert.ok(r.reply.includes('సున్నా') && r.reply.includes('ధర'), r.reply);
  assert.strictEqual(E.snapshot(db, 'te').awaiting, 'amount');
  E.say(db, 'అరవై రూపాయలు', 'te');
  assert.strictEqual(E.snapshot(db, 'te').pending.newBalance, 60);
  E.say(db, 'అవును', 'te');
  assert.strictEqual(E.snapshot(db, 'te').customers.find((c) => c.label === 'శేఖర్').balance, 60);
});
test('New customer: yes and price in one answer', () => {
  const db = E.createDb();
  E.say(db, 'రాజు రెండు సబ్బులు తీసుకున్నాడు', 'te');
  E.say(db, 'అవును, ఎనభై రూపాయలు', 'te');
  assert.strictEqual(E.snapshot(db, 'te').awaiting, 'confirm');
  assert.strictEqual(E.snapshot(db, 'te').pending.amount, 80);
});
test('New customer: buttons work too', () => {
  const db = E.createDb();
  E.say(db, 'Kiran took 100 on credit', 'en');
  E.confirm(db, true, 'en');
  assert.strictEqual(E.snapshot(db, 'en').awaiting, 'confirm');
  E.confirm(db, true, 'en');
  assert.strictEqual(E.snapshot(db, 'en').customers.find((c) => c.label === 'Kiran').balance, 100);
});
test('New customer: saying no adds nothing', () => {
  const db = E.createDb();
  E.say(db, 'కిరణ్ 40 రూపాయలు అప్పు', 'te');
  E.say(db, 'వద్దు', 'te');
  assert.strictEqual(E.snapshot(db, 'te').customers.length, 6);
});
test('"పేరు" is not part of the name', () => {
  const db = E.createDb();
  E.say(db, 'కొత్త కస్టమర్ పేరు ఉష', 'te');
  assert.ok(E.snapshot(db, 'te').customers.some((c) => c.label === 'ఉష'));
  E.say(db, 'కొత్త కస్టమర్ ని యాడ్ చేయి', 'te');
  E.say(db, 'పేరు ఉష', 'te');
  assert.strictEqual(E.snapshot(db, 'te').customers.filter((c) => c.label.startsWith('ఉష')).length, 1, 'no duplicate');
});
test('Unclear answer while confirming does not save', () => {
  const db = E.createDb();
  E.say(db, 'Lakshmi took 100 on credit', 'en');
  E.say(db, 'hello', 'en');
  assert.strictEqual(E.snapshot(db, 'en').awaiting, 'confirm');
  assert.strictEqual(E.snapshot(db, 'en').customers.find((c) => c.id === 'c3').balance, 480);
});
test('Paying more than owed warns', () => {
  const r = E.say(E.createDb(), 'Venkat paid 500', 'en');
  assert.ok(r.reply.includes('more than'), r.reply);
});
test('Cancel while asking the price', () => {
  const db = E.createDb();
  E.say(db, 'Ramesh took two oil packets on credit, he already owes 150', 'en');
  E.say(db, 'yes', 'en');
  E.say(db, 'no', 'en');
  assert.strictEqual(E.snapshot(db, 'en').awaiting, null);
});

// Name spellings from speech recognition
for (const [text, id] of [['లక్ష్మీ 100 రూపాయలు ఇచ్చింది', 'c3'], ['లక్ష్మీకి 50 అప్పు', 'c3'], ['రమేశ్ టైలర్ 10 కట్టాడు', 'c1'],
  ['రామేష్ టెంపుల్ 10 కట్టాడు', 'c2'], ['Lakshmee paid 50', 'c3'], ['सुरेश ने 10 दिए', 'c4'], ['ఫాతిమాకు 20 అప్పు', 'c5']]) {
  test(`name spelling: ${text}`, () => {
    const db = E.createDb();
    E.say(db, text, 'te');
    const s = E.snapshot(db, 'te');
    assert.strictEqual(s.awaiting, 'confirm');
    assert.strictEqual(s.pending.customer, s.customers.find((c) => c.id === id).label);
  });
}
for (const [text, name] of [['దీపికా ని ఆడ్ చెయ్', 'దీపికా'], ['దీపికను యాడ్ చేయి', 'దీపిక'], ['జానకిని యాడ్ చెయ్', 'జానకి'],
  ['రజిని ని యాడ్ చేయి', 'రజిని'], ['add Deepika', 'Deepika'], ['दीपिका को जोड़ो', 'दीपिका']]) {
  test(`add customer: ${text}`, () => {
    const db = E.createDb();
    E.say(db, text, 'te');
    assert.ok(E.snapshot(db, 'te').customers.some((c) => c.label === name), E.snapshot(db, 'te').customers.map((c) => c.label).join(','));
  });
}
test('"she is already in the list" switches to the real customer', () => {
  const db = E.createDb();
  E.say(db, 'లక్ష్మ 100 రూపాయలు ఇచ్చింది', 'te');
  assert.strictEqual(E.snapshot(db, 'te').awaiting, 'newcustomer');
  E.say(db, 'లక్ష్మి ఆల్రెడీ లిస్టులో ఉంది కదా', 'te');
  E.say(db, 'అవును', 'te');
  const s = E.snapshot(db, 'te');
  assert.strictEqual(s.customers.length, 6);
  assert.strictEqual(s.customers.find((c) => c.id === 'c3').balance, 380);
});

// Bugs found while preparing the AI tests
test('"ఈ రోజు ... ఖాతాలో" never makes a customer called రోజు', () => {
  const db = E.createDb();
  const r = E.say(db, 'ఈ రోజు మొత్తం ఎంత అమ్మాను ఖాతాలో', 'te');
  assert.ok(!r.reply.includes('రోజు లిస్ట్‌లో'), r.reply);
  assert.notStrictEqual(E.snapshot(db, 'te').awaiting, 'newcustomer');
});
test('"కొత్తవాడే, యాడ్ చేసేయ్" adds Sekhar, not a customer called చేసేయ్', () => {
  const db = E.createDb();
  E.say(db, 'శేఖర్ ఒక ఆయిల్ పాకెట్ తీసుకున్నాడు', 'te');
  E.say(db, 'కొత్తవాడే, యాడ్ చేసేయ్', 'te');
  const s = E.snapshot(db, 'te');
  assert.ok(s.customers.some((c) => c.label === 'శేఖర్'));
  assert.ok(!s.customers.some((c) => c.label.includes('చేసేయ్')));
  assert.strictEqual(s.awaiting, 'amount');
});
test('"ఒక్కోటి నలభై ఐదు" for 2 packets is 90', () => {
  const db = E.createDb();
  E.say(db, 'Ramesh took 2 oil packets on credit, he already owes 150', 'te');
  E.say(db, 'yes', 'te');
  E.say(db, 'ఒక్కోటి నలభై ఐదు', 'te');
  assert.strictEqual(E.snapshot(db, 'te').pending.amount, 90);
});
test('A payment with no amount asks how much was paid', () => {
  const r = E.say(E.createDb(), 'రమేష్ టైలర్ పాత బాకీ లో సగం కట్టాడు', 'te');
  assert.ok(r.reply.includes('ఎంత కట్టారు'), r.reply);
});

test('"ఫాతిమా ఖాతా క్లియర్ చేసింది" is a payment of her whole balance', () => {
  const db = E.createDb();
  E.say(db, 'ఫాతిమా ఖాతా క్లియర్ చేసింది', 'te');
  const s = E.snapshot(db, 'te');
  assert.strictEqual(s.pending.kind, 'payment');
  assert.strictEqual(s.pending.amount, 950);
  assert.strictEqual(s.pending.newBalance, 0);
});
test('"ఫాతిమా దగ్గర నుంచి 500 వచ్చాయి" is a payment', () => {
  const db = E.createDb();
  E.say(db, 'ఫాతిమా దగ్గర నుంచి 500 వచ్చాయి', 'te');
  assert.strictEqual(E.snapshot(db, 'te').pending.kind, 'payment');
});

test('"లక్ష్మి ఖాతాలో వంద తగ్గించు" reduces the balance', () => {
  const db = E.createDb();
  E.say(db, 'లక్ష్మి ఖాతాలో వంద తగ్గించు', 'te');
  assert.strictEqual(E.snapshot(db, 'te').pending.newBalance, 380);
});

// Many ways of saying yes / no
for (const [word, yes] of [['అవ్ను', true], ['అవునండి', true], ['ఓకే', true], ['సరేనండి', true], ['సేవ్ చెయ్', true], ['avnu', true], ['ok save it', true],
  ['హాఁ', true], ['ठीक है', true], ['వద్దండి', false], ['కాదండి', false], ['సేవ్ చేయకు', false], ['dont save', false], ['रुको', false]]) {
  test(`yes/no: ${word}`, () => {
    const db = E.createDb();
    E.say(db, 'Lakshmi took 100 on credit', 'te');
    E.say(db, word, 'te');
    const s = E.snapshot(db, 'te');
    assert.strictEqual(s.customers.find((c) => c.id === 'c3').balance, yes ? 580 : 480);
    assert.strictEqual(s.awaiting, null);
  });
}

// Optional AI helper, with a stand-in AI (no real key needed for tests)
const AI = require('../src/ai');
const server = require('../server');
const asyncTests = [];
const atest = (name, fn) => asyncTests.push([name, fn]);
function fakeAI(map) {
  process.env.GEMINI_API_KEY = 'test';
  const calls = [];
  AI.setTransport(async (system, user) => {
    calls.push(user);
    const said = (user.match(/said: "(.*)"/) || [])[1];
    if (map === 'throw') throw new Error('quota exceeded');
    return map[said] || 'UNKNOWN';
  });
  return calls;
}
atest('AI is not called when the rules understand', async () => {
  const calls = fakeAI({});
  server.resetDb();
  const r = await server.sayWithHelp('Lakshmi paid 100', 'en');
  assert.strictEqual(calls.length, 0);
  assert.ok(!r.aiText);
});
atest('AI rewrites a sentence the rules miss; still needs yes to save', async () => {
  fakeAI({ 'లక్ష్మమ్మ నుంచి ఇవాళ వంద': 'Lakshmi paid 100 rupees' });
  const db = server.resetDb();
  const r = await server.sayWithHelp('లక్ష్మమ్మ నుంచి ఇవాళ వంద', 'te');
  assert.strictEqual(r.aiText, 'Lakshmi paid 100 rupees');
  assert.strictEqual(E.snapshot(db, 'te').awaiting, 'confirm');
  assert.strictEqual(E.snapshot(db, 'te').customers.find((c) => c.id === 'c3').balance, 480, 'not saved yet');
  await server.sayWithHelp('అవును', 'te');
  assert.strictEqual(E.snapshot(db, 'te').customers.find((c) => c.id === 'c3').balance, 380);
});
atest('AI answers a confirm question the rules miss', async () => {
  fakeAI({ 'పెట్టేయ్ పర్లేదు': 'yes' });
  const db = server.resetDb();
  await server.sayWithHelp('Venkat took 40 on credit', 'te');
  await server.sayWithHelp('పెట్టేయ్ పర్లేదు', 'te');
  assert.strictEqual(E.snapshot(db, 'te').customers.find((c) => c.id === 'c6').balance, 115);
});
atest('AI picks the customer when asked which Ramesh', async () => {
  fakeAI({ 'బట్టలు కుట్టేవాడు': 'Ramesh tailor' });
  const db = server.resetDb();
  await server.sayWithHelp('రమేష్ వంద అప్పు', 'te');
  await server.sayWithHelp('బట్టలు కుట్టేవాడు', 'te');
  const s = E.snapshot(db, 'te');
  assert.strictEqual(s.awaiting, 'confirm');
  assert.strictEqual(s.pending.newBalance, 1300);
});
atest('AI says UNKNOWN: app keeps the original reply and state', async () => {
  fakeAI({});
  const db = server.resetDb();
  await server.sayWithHelp('Venkat took 40 on credit', 'en');
  const r = await server.sayWithHelp('blah blah', 'en');
  assert.ok(r.reply.includes('yes'), r.reply);
  assert.strictEqual(E.snapshot(db, 'en').awaiting, 'confirm');
});
atest('AI fails (quota, network): app still answers, shows the error', async () => {
  fakeAI('throw');
  server.resetDb();
  const r = await server.sayWithHelp('something odd', 'en');
  assert.ok(r.aiError.includes('quota'));
  assert.ok(r.reply.length > 0);
});
atest('No key: AI is never called', async () => {
  const calls = fakeAI({ x: 'yes' });
  delete process.env.GEMINI_API_KEY;
  server.resetDb();
  const r = await server.sayWithHelp('something odd', 'en');
  assert.strictEqual(calls.length, 0);
  assert.ok(!r.aiText && !r.aiError);
});
atest('AI output is cleaned to one safe line', async () => {
  assert.strictEqual(AI.clean('"Lakshmi paid 100 rupees"\nBecause...'), 'Lakshmi paid 100 rupees');
  assert.strictEqual(AI.clean('UNKNOWN'), null);
  assert.strictEqual(AI.clean(''), null);
});

(async () => {
  for (const [name, fn] of asyncTests) {
    try { await fn(); passed++; console.log(`ok   ${name}`); } catch (e) { console.log(`FAIL ${name}\n     ${e.message}`); process.exitCode = 1; }
  }
  delete process.env.GEMINI_API_KEY;
  console.log(`\n${passed} tests passed`);
})();
