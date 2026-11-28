'use strict';
// Galla Vani screen: speak, see what was understood, confirm, and see the ledger.

const LANGS = {
  te: { stt: 'te-IN', tts: 'te-IN' },
  hi: { stt: 'hi-IN', tts: 'hi-IN' },
  en: { stt: 'en-IN', tts: 'en-IN' },
};

const UI = {
  te: {
    tagline: 'మాట్లాడితే చాలు, ఖాతా రాసేస్తుంది', tap: 'నొక్కి మాట్లాడండి', listening: 'వింటున్నాను... చెప్పండి',
    typeHere: 'లేదా ఇక్కడ టైప్ చేయండి', send: 'పంపు', examples: 'ఇలా చెప్పి చూడండి', customers: 'కస్టమర్లు',
    history: 'ఈ మధ్య రాసినవి', top: 'ఎక్కువ బాకీ', summary: 'ఈ రోజు లెక్క', reset: 'డెమో డేటా రీసెట్',
    confirm: 'అవును, సేవ్ చెయ్', cancel: 'వద్దు', overdue: 'లేట్', daysAgo: (d) => (d === 0 ? 'ఈ రోజే కట్టారు' : `${d} రోజుల ముందు కట్టారు`),
    noPay: (d) => `ఇంకా ఏమీ కట్టలేదు${d ? `, ${d} రోజులైంది` : ''}`,
    welcome: 'మైక్ నొక్కి అప్పు గానీ, కట్టిన డబ్బు గానీ చెప్పండి. సేవ్ చేసే ముందు ఒకసారి చదివి వినిపిస్తా.', remind: 'రిమైండర్',
    copy: 'కాపీ', copied: 'కాపీ అయింది', credit: 'ఈ రోజు అప్పు', collected: 'ఈ రోజు వచ్చింది', outstanding: 'మొత్తం బాకీ',
    kCredit: 'అప్పు', kPayment: 'కట్టిన డబ్బు', kVoid: 'ఎంట్రీ తీసేయడం', kReplace: 'ఎంట్రీ మార్చడం',
    newBal: 'కొత్త బాకీ', nowBal: 'ఇప్పుడున్న బాకీ', items: 'సామాను', whichOne: 'ఏ కస్టమర్?', askAmt: 'ఎంత అయిందో చెప్పండి',
    noSR: 'ఈ బ్రౌజర్‌లో మైక్ పని చేయదు. Chrome వాడండి, లేదా టైప్ చేయండి.', srError: 'వినబడలేదు. మళ్ళీ నొక్కండి, లేదా టైప్ చేయండి.',
    reminderFor: 'రిమైండర్', historyFor: 'లెక్క', empty: 'ఏమీ లేవు',
    aiOn: (p) => `AI సహాయం ఆన్ (${p})`, aiOff: 'AI సహాయం ఆఫ్ (key not set). మామూలు మాటలు అర్థమవుతాయి.', aiSaw: 'AI అర్థం చేసుకుంది', aiFail: 'AI పని చేయలేదు', notSaved: 'ఇంకా సేవ్ కాలేదు', kNew: 'కొత్త కస్టమర్', addYes: 'అవును, యాడ్ చెయ్', notInList: 'లిస్ట్‌లో లేరు', price: 'ధర',
    countLine: (n, od) => `${n} మంది బాకీ ఉన్నారు` + (od ? `, ${od} మంది లేట్` : ''),
    noVoice: 'ఈ కంప్యూటర్‌లో తెలుగు వాయిస్ లేదు, అందుకే జవాబు స్క్రీన్ మీద మాత్రమే చూపిస్తున్నా. Android ఫోన్‌లో Chrome లో ట్రై చేయండి.',
  },
  hi: {
    tagline: 'बोलकर उधार का हिसाब लिखिए', tap: 'बोलने के लिए दबाइए', listening: 'सुन रहा हूँ... बोलिए',
    typeHere: 'या यहाँ टाइप करें', send: 'भेजें', examples: 'ऐसे बोलकर देखिए', customers: 'ग्राहक',
    history: 'हाल की एंट्री', top: 'सबसे ज़्यादा बाकी', summary: 'आज का हिसाब', reset: 'डेमो डेटा रीसेट',
    confirm: 'हाँ, सेव करें', cancel: 'नहीं', overdue: 'देर', daysAgo: (d) => (d === 0 ? 'आज पैसे दिए' : `${d} दिन पहले पैसे दिए`),
    noPay: (d) => `अभी तक कुछ नहीं दिया${d ? `, ${d} दिन हो गए` : ''}`,
    welcome: 'माइक दबाकर उधार या जमा बोलिए। सेव करने से पहले एक बार पढ़कर सुनाऊँगा।', remind: 'याद दिलाएँ',
    copy: 'कॉपी', copied: 'कॉपी हो गया', credit: 'आज उधार', collected: 'आज जमा', outstanding: 'कुल बाकी',
    kCredit: 'उधार', kPayment: 'जमा', kVoid: 'एंट्री हटाना', kReplace: 'एंट्री बदलना',
    newBal: 'नया बाकी', nowBal: 'अभी का बाकी', items: 'सामान', whichOne: 'कौन सा ग्राहक?', askAmt: 'दाम बोलिए',
    noSR: 'इस ब्राउज़र में आवाज़ नहीं चलती। Chrome इस्तेमाल करें, या टाइप करें।', srError: 'सुनाई नहीं दिया। फिर से दबाइए या टाइप कीजिए।',
    reminderFor: 'रिमाइंडर', historyFor: 'हिसाब', empty: 'कुछ नहीं',
    aiOn: (p) => `AI मदद चालू (${p})`, aiOff: 'AI मदद बंद (key not set). आम बातें समझ आती हैं।', aiSaw: 'AI ने समझा', aiFail: 'AI नहीं चला', notSaved: 'अभी सेव नहीं हुआ', kNew: 'नया ग्राहक', addYes: 'हाँ, जोड़ें', notInList: 'लिस्ट में नहीं हैं', price: 'दाम',
    countLine: (n, od) => `${n} लोगों का बाकी है` + (od ? `, ${od} देर से` : ''),
    noVoice: 'इस डिवाइस में हिंदी आवाज़ नहीं है, इसलिए जवाब सिर्फ़ स्क्रीन पर दिख रहा है।',
  },
  en: {
    tagline: 'Galla = cash box, Vani = voice. Speak your credit book.', tap: 'Tap and speak', listening: 'Listening... speak now',
    typeHere: 'Or type here', send: 'Send', examples: 'Try saying', customers: 'Customers',
    history: 'Recent entries', top: 'Who owes most', summary: "Today's summary", reset: 'Reset demo data',
    confirm: 'Yes, save', cancel: 'No', overdue: 'Overdue', daysAgo: (d) => (d === 0 ? 'Paid today' : `Last paid ${d} day${d === 1 ? '' : 's'} ago`),
    noPay: (d) => `No payment yet${d ? ` (${d} day${d === 1 ? '' : 's'})` : ''}`,
    welcome: 'Tap the mic and say a credit or a payment. I will read it back before saving.', remind: 'Remind',
    copy: 'Copy', copied: 'Copied', credit: 'Credit today', collected: 'Collected today', outstanding: 'Total pending',
    kCredit: 'Credit', kPayment: 'Payment', kVoid: 'Remove entry', kReplace: 'Change entry',
    newBal: 'New balance', nowBal: 'Balance now', items: 'Items', whichOne: 'Which customer?', askAmt: 'Say the price',
    noSR: 'Voice does not work in this browser. Use Chrome, or type instead.', srError: 'I did not hear anything. Tap again or type.',
    reminderFor: 'Reminder', historyFor: 'History', empty: 'Nothing yet',
    aiOn: (p) => `AI helper on (${p})`, aiOff: 'AI helper off (key not set). Common phrases still work.', aiSaw: 'AI understood', aiFail: 'AI helper failed', notSaved: 'Not saved yet', kNew: 'New customer', addYes: 'Yes, add', notInList: 'Not in your list', price: 'Price',
    countLine: (n, od) => `${n} people owe you` + (od ? `, ${od} overdue` : ''),
    noVoice: 'This device has no voice for this language, so the reply is shown on screen only.',
  },
};

const EXAMPLES = {
  te: ['రమేష్ రెండు నూనె పాకెట్లు అప్పు తీసుకున్నాడు, ఇప్పటికే నూట యాభై బాకీ ఉంది', 'లక్ష్మి వంద రూపాయలు ఇచ్చింది', 'ఫాతిమా బాకీ ఎంత', 'ఎవరికి ఎక్కువ బాకీ ఉంది', 'ఈ రోజు లెక్క', 'అది తీసేయ్'],
  hi: ['रमेश ने दो तेल के पैकेट उधार लिए, पहले से डेढ़ सौ बाकी है', 'लक्ष्मी ने सौ रुपये दिए', 'फातिमा का बाकी कितना है', 'सबसे ज़्यादा बाकी किसका है', 'आज का हिसाब', 'रद्द करो'],
  en: ['Ramesh took two oil packets on credit, he already owes 150', 'Lakshmi paid 100 rupees', 'How much does Fatima owe', "Who hasn't paid", 'Daily summary', 'Cancel that'],
};

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const rupees = (n) => `₹${Number(n).toLocaleString('en-IN')}`;

let lang = 'te';
try { lang = localStorage.getItem('gv-lang') || 'te'; } catch (e) { /* storage may be blocked */ }
if (!LANGS[lang]) lang = 'te';
let state = null;
let aiProvider = null;
let panel = null;
let lastWasVoice = false;
let listening = false;
let autoListen = false; // mic reopened by the app itself, not by a tap
let recognition = null;
const T = () => UI[lang];

// A private id for this browser, so each visitor gets their own demo ledger.
let sessionKey = '';
try { sessionKey = localStorage.getItem('gv-session') || ''; } catch (e) { /* storage may be blocked */ }
if (!/^[A-Za-z0-9_-]{8,64}$/.test(sessionKey)) {
  sessionKey = (window.crypto && crypto.randomUUID ? crypto.randomUUID() : `s${Date.now()}${Math.random().toString(36).slice(2)}`).replace(/[^A-Za-z0-9_-]/g, '');
  try { localStorage.setItem('gv-session', sessionKey); } catch (e) { /* keep it for this visit only */ }
}

async function api(path, body) {
  const headers = { 'X-Session': sessionKey };
  const res = await fetch(`/api/${path}`, body ? {
    method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  } : { headers });
  if (!res.ok) throw new Error(`Server error ${res.status}`);
  return res.json();
}

// ---------- talking ----------

function addMsg(who, text) {
  const div = document.createElement('div');
  div.className = `msg ${who}`;
  div.textContent = text;
  $('log').appendChild(div);
  while ($('log').children.length > 12) $('log').firstChild.remove();
  $('log').scrollTop = $('log').scrollHeight;
}

function note(text) {
  $('note').textContent = text || '';
  $('note').hidden = !text;
}

async function send(text, byVoice) {
  const clean = String(text || '').trim();
  if (!clean) return;
  lastWasVoice = Boolean(byVoice);
  addMsg('you', clean);
  note('');
  try {
    apply(await api('say', { text: clean, lang }));
  } catch (e) {
    note(e.message);
  }
}

function apply(res) {
  if (res.aiText) addMsg('ai', `${T().aiSaw}: ${res.aiText}`);
  if (res.aiError) note(`${T().aiFail}: ${res.aiError}`);
  if (res.state) state = res.state;
  if (res.panel !== undefined && res.panel !== null) panel = res.panel;
  if (res.reply) {
    addMsg('app', res.reply);
    speak(res.reply, true);
  }
  render();
}

// Speaks the reply one sentence at a time. Chrome cuts off long utterances,
// and Telugu voices are slow, so one long utterance often stopped halfway.
// We never cancel speech from a timer; the mic opens only after speech ends.
let speakId = 0;
function speak(text, expectAnswer) {
  const id = ++speakId;
  const next = () => {
    if (id !== speakId) return; // a newer reply took over
    speakId++;
    if (!(expectAnswer && lastWasVoice)) return;
    autoListen = true;
    // Wait until the voice is really finished, so the mic doesn't hear the app itself.
    const mine = speakId;
    let waited = 0;
    const tryListen = () => {
      if (mine !== speakId) return;
      const busy = 'speechSynthesis' in window && (window.speechSynthesis.speaking || window.speechSynthesis.pending);
      const maxWait = Math.min(15000, 2500 + String(text).length * 90);
      if (busy && waited < maxWait) { waited += 150; setTimeout(tryListen, 150); return; }
      setTimeout(() => { if (mine === speakId) startListening(true); }, 250);
    };
    tryListen();
  };
  if (!('speechSynthesis' in window)) return next();
  window.speechSynthesis.cancel();
  // Only speak with a voice for the chosen language. An English voice reading
  // Telugu text sounds wrong, so if there is none we show a note instead.
  const voice = pickVoice(lang);
  if (!voice) {
    note(T().noVoice);
    return next();
  }
  // Chrome's own Google voices cut off long text, so for them we speak one
  // sentence at a time. Other voices (Edge's online Telugu voices) load each
  // piece over the internet, so splitting causes gaps: speak the reply in one go.
  const parts = /google/i.test(voice.name)
    ? String(text).split(/(?<=[.?!।])\s+/).map((x) => x.trim()).filter(Boolean)
    : [String(text)];
  let started = false;
  let i = 0;
  const sayNext = () => {
    if (id !== speakId) return;
    if (i >= parts.length) return next();
    const u = new SpeechSynthesisUtterance(parts[i++]);
    u.voice = voice;
    u.lang = voice.lang;
    u.rate = 1;
    let done = false;
    const finish = () => { if (done) return; done = true; sayNext(); };
    u.onstart = () => {
      started = true;
      // Backstop for voices that never report "end": move on only once the
      // browser itself says nothing is being spoken for a while.
      let quiet = 0;
      const t0 = Date.now();
      const watch = setInterval(() => {
        if (done || id !== speakId) return clearInterval(watch);
        quiet = window.speechSynthesis.speaking ? 0 : quiet + 1;
        if (quiet >= 3 && Date.now() - t0 > 1500) { clearInterval(watch); finish(); }
      }, 500);
    };
    u.onend = finish;
    u.onerror = (e) => { if (e.error === 'interrupted' || e.error === 'canceled') return; finish(); };
    window.speechSynthesis.speak(u);
  };
  // Give the browser a moment after cancel() before speaking again.
  setTimeout(() => { try { window.speechSynthesis.resume(); } catch (e) { /* not supported */ } sayNext(); }, 120);
  // Online voices can take a few seconds to start. If nothing starts at all, carry on.
  setTimeout(() => { if (!started && id === speakId) next(); }, 8000);
}

function pickVoice(l) {
  const want = LANGS[l].tts.toLowerCase();
  const prefix = want.split('-')[0];
  const score = (v) => {
    const lang = v.lang.toLowerCase().replace('_', '-');
    if (!lang.startsWith(prefix)) return -1;
    let n = lang === want ? 2 : 1;
    if (/natural|online|neural/i.test(v.name)) n += 3; // clearer, more human voices
    if (/google/i.test(v.name)) n += 1;
    return n;
  };
  const best = window.speechSynthesis.getVoices().map((v) => [score(v), v]).filter((x) => x[0] >= 0).sort((a, b) => b[0] - a[0]);
  return best.length ? best[0][1] : null;
}
// Voices load late in Chrome, so ask once early.
if ('speechSynthesis' in window) {
  window.speechSynthesis.getVoices();
  window.speechSynthesis.onvoiceschanged = () => window.speechSynthesis.getVoices();
}

// Stops the current listening session and uses what was heard so far.
let stopListening = null;

function startListening(auto) {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) { note(T().noSR); $('typeBox').focus(); return; }
  // Tapping the mic while it is listening means "I'm done, use what you heard".
  if (listening) { if (stopListening) stopListening(); return; }
  if (!auto && 'speechSynthesis' in window) { speakId++; window.speechSynthesis.cancel(); }
  if (!auto) autoListen = false;
  const quietOk = auto;
  const rec = new SR();
  recognition = rec;
  rec.lang = LANGS[lang].stt;
  rec.interimResults = true;
  rec.maxAlternatives = 1;
  let finalText = '';
  let lastInterim = '';
  let failed = false;
  let done = false;
  let heardSomething = false;
  const timers = [];
  const later = (ms, fn) => { timers.push(setTimeout(fn, ms)); };

  // Ends the session once, whichever comes first: the browser, a timer or a tap.
  const finish = () => {
    if (done) return;
    done = true;
    timers.forEach(clearTimeout);
    if (stopListening === stopNow) stopListening = null;
    if (!finalText.trim() && lastInterim.trim()) finalText = lastInterim;
    listening = false;
    renderMic();
    $('live').textContent = '';
    if (finalText.trim()) send(finalText, true);
    else if (!failed && !quietOk) note(T().srError);
  };
  // Some browsers (Edge especially) keep listening long after you stop talking,
  // or take a long time to hand back the words. Ask nicely, then don't wait.
  let stopping = false;
  const stopNow = () => {
    if (done || stopping) return;
    stopping = true;
    try { rec.stop(); } catch (err) { /* already stopped */ }
    later(1500, () => { if (!done) { try { rec.abort(); } catch (err) { /* ignore */ } finish(); } });
  };
  stopListening = stopNow;

  rec.onstart = () => { listening = true; renderMic(); };
  rec.onresult = (e) => {
    let interim = '';
    for (let i = e.resultIndex; i < e.results.length; i++) {
      if (e.results[i].isFinal) finalText += e.results[i][0].transcript;
      else interim += e.results[i][0].transcript;
    }
    lastInterim = interim;
    $('live').textContent = finalText || interim;
    if (!heardSomething) {
      heardSomething = true;
      later(8000, stopNow); // nobody says one entry for longer than this
    }
    // Once the words stop changing for a moment, stop and use them.
    if (silenceTimer) clearTimeout(silenceTimer);
    silenceTimer = setTimeout(stopNow, 1200);
    timers.push(silenceTimer);
  };
  let silenceTimer = null;
  rec.onspeechend = () => later(300, stopNow);
  rec.onerror = (e) => {
    failed = true;
    if (quietOk && (e.error === 'no-speech' || e.error === 'aborted')) return; // silence after a reply is fine
    if (e.error === 'aborted') return;
    note(e.error === 'not-allowed' ? T().noSR : T().srError);
  };
  rec.onend = finish;
  later(10000, () => { if (!heardSomething) stopNow(); }); // heard nothing at all
  try { rec.start(); } catch (e) { failed = true; note(T().srError); finish(); }
}

// ---------- drawing ----------

function renderMic() {
  $('mic').classList.toggle('on', listening);
  document.querySelector('.micwrap').classList.toggle('listening', listening);
  $('micLabel').textContent = listening ? T().listening : T().tap;
}

function renderStatic() {
  const t = T();
  document.documentElement.lang = lang;
  document.querySelectorAll('.langs button').forEach((b) => b.classList.toggle('on', b.dataset.lang === lang));
  $('tagline').textContent = t.tagline;
  $('typeBox').placeholder = t.typeHere;
  $('sendBtn').textContent = t.send;
  $('examplesTitle').textContent = t.examples;
  $('customersTitle').textContent = t.customers;
  $('historyTitle').textContent = t.history;
  $('topBtn').textContent = t.top;
  $('summaryBtn').textContent = t.summary;
  $('resetBtn').textContent = t.reset;
  $('sCreditL').textContent = t.credit;
  $('sPaidL').textContent = t.collected;
  $('sOutL').textContent = t.outstanding;
  $('chips').innerHTML = EXAMPLES[lang].map((x) => `<button type="button">${esc(x)}</button>`).join('');
  $('chips').querySelectorAll('button').forEach((b, i) => { b.onclick = () => send(EXAMPLES[lang][i], false); });
  renderMic();
  $('aiStatus').textContent = aiProvider ? t.aiOn(aiProvider) : t.aiOff;
  $('aiStatus').classList.toggle('on', Boolean(aiProvider));
}

function renderPending() {
  const card = $('pendingCard');
  const p = state && state.pending;
  const t = T();
  if (!p || !state.awaiting || state.awaiting === 'newname') { card.hidden = true; return; }
  const kindName = { credit: t.kCredit, payment: t.kPayment, void: t.kVoid, replace: t.kReplace }[p.kind] || '';
  let html = '';
  if (state.awaiting === 'newcustomer') {
    html += `<div class="sliphead"><span class="kind">${esc(t.kNew)}</span><span class="unsaved">${esc(t.notSaved)}</span></div>`;
    html += `<div class="who newwho">${avatar('new', p.customer)}${esc(p.customer || '')}</div><div class="row"><span>${esc(t.notInList)}</span><b>${rupees(0)}</b></div>`;
    if (p.items) html += `<div class="row"><span>${esc(t.items)}</span><b>${esc(p.items)}</b></div>`;
    if (p.amount != null) html += `<div class="row"><span>${esc(p.kind === 'payment' ? t.kPayment : t.price)}</span><b>${rupees(p.amount)}</b></div>`;
    html += `<div class="actions"><button class="yes" data-act="yes">${esc(t.addYes)}</button><button class="no" data-act="no">${esc(t.cancel)}</button></div>`;
  } else if (state.awaiting === 'customer') {
    html += `<div class="sliphead"><span class="kind">${esc(kindName)}</span><span class="unsaved">${esc(t.notSaved)}</span></div><div class="who">${esc(t.whichOne)}</div><div class="options">`;
    html += p.options.map((o) => `<button data-id="${esc(o.id)}" class="${o.id === p.suggestedId ? 'sug' : ''}"><span class="opt">${avatar(o.id, o.label)}${esc(o.label)}</span><b>${rupees(o.balance)}</b></button>`).join('');
    html += `</div><div class="actions"><button class="no" data-act="no">${esc(t.cancel)}</button></div>`;
  } else {
    html += `<div class="sliphead"><span class="kind">${esc(kindName)}</span><span class="unsaved">${esc(t.notSaved)}</span></div><div class="who">${esc(p.customer || '')}</div>`;
    if (state.awaiting === 'amount') {
      html += `<div class="amt">₹ ?</div><div class="row"><span>${esc(t.askAmt)}</span><b></b></div>`;
    } else {
      html += `<div class="amt ${p.kind === 'payment' ? 'pay' : ''}">${p.kind === 'payment' ? '−' : '+'} ${rupees(p.amount)}</div>`;
    }
    if (p.items) html += `<div class="row"><span>${esc(t.items)}</span><b>${esc(p.items)}</b></div>`;
    if (p.oldBalance != null) html += `<div class="row"><span>${esc(t.nowBal)}</span><b>${rupees(p.oldBalance)}</b></div>`;
    if (p.newBalance != null) html += `<div class="row"><span>${esc(t.newBal)}</span><b>${rupees(p.newBalance)}</b></div>`;
    if (p.warn) html += `<div class="warn">${esc(p.warn)}</div>`;
    html += '<div class="actions">';
    if (state.awaiting === 'confirm') html += `<button class="yes" data-act="yes">${esc(t.confirm)}</button>`;
    html += `<button class="no" data-act="no">${esc(t.cancel)}</button></div>`;
  }
  const wasHidden = card.hidden;
  card.innerHTML = html;
  card.hidden = false;
  if (wasHidden) card.scrollIntoView({ behavior: 'smooth', block: 'start' });
  card.querySelectorAll('[data-id]').forEach((b) => { b.onclick = () => api('choose', { customerId: b.dataset.id, lang }).then(apply); });
  card.querySelectorAll('[data-act]').forEach((b) => {
    b.onclick = () => api('confirm', { yes: b.dataset.act === 'yes', lang }).then(apply);
  });
}

const TINTS = ['#c96f3b', '#2f7a64', '#7a5ca8', '#b8862f', '#3f6fa3', '#a8485c'];
function avatar(id, label) {
  let h = 0;
  for (const ch of String(id)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const first = Array.from(String(label || '?').trim())[0] || '?';
  return `<span class="av" style="background:${TINTS[h % TINTS.length]}">${esc(first.toUpperCase())}</span>`;
}

function entryRow(e) {
  const when = new Date(e.ts).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  const sign = e.type === 'credit' ? '+' : '−';
  return `<li class="${e.voided ? 'void' : ''}"><span class="dot ${e.type}"></span><div class="what"><div>${esc(e.customer)}${e.items ? ` · ${esc(e.items)}` : ''}</div>` +
    `<div class="when">${when}${e.voided ? ' · ✕' : ''}</div></div><span class="${e.type}">${sign}${rupees(e.amount)}</span></li>`;
}

function renderPanel() {
  const card = $('panelCard');
  const t = T();
  if (!panel || !state || panel.type === 'summary' || panel.type === 'top') { card.hidden = true; return; }
  const c = state.customers.find((x) => x.id === panel.cid);
  let html = '<button class="close" aria-label="Close">×</button>';
  if (panel.type === 'reminder') {
    html += `<h2>${esc(t.reminderFor)}: ${esc(c ? c.label : '')}</h2><textarea id="remText">${esc(panel.text)}</textarea><button class="copy" id="copyBtn">${esc(t.copy)}</button>`;
  } else if (panel.type === 'history') {
    const rows = state.entries.filter((e) => e.cid === panel.cid);
    html += `<h2>${esc(t.historyFor)}: ${esc(c ? c.label : '')} · ${rupees(c ? c.balance : 0)}</h2>`;
    html += rows.length ? `<ul class="entries">${rows.map(entryRow).join('')}</ul>` : `<div class="empty">${esc(t.empty)}</div>`;
  }
  card.innerHTML = html;
  card.hidden = false;
  card.querySelector('.close').onclick = () => { panel = null; renderPanel(); };
  const copyBtn = $('copyBtn');
  if (copyBtn) {
    copyBtn.onclick = async () => {
      const text = $('remText').value;
      try { await navigator.clipboard.writeText(text); } catch (e) { $('remText').select(); document.execCommand('copy'); }
      copyBtn.textContent = t.copied;
    };
  }
}

function renderLedger() {
  const t = T();
  $('sCredit').textContent = rupees(state.summary.credit);
  $('sPaid').textContent = rupees(state.summary.payments);
  $('sOut').textContent = rupees(state.summary.outstanding);
  const owing = state.customers.filter((c) => c.balance > 0).length;
  $('sCount').textContent = t.countLine(owing, state.customers.filter((c) => c.overdue).length);
  const highlightTop = panel && panel.type === 'top';
  const topIds = new Set(state.top.map((x) => x.id));
  $('customers').innerHTML = state.customers.map((c) => {
    const sub = c.paidBefore ? t.daysAgo(c.days) : t.noPay(c.days);
    const mark = highlightTop && topIds.has(c.id) ? ' data-top="1"' : '';
    return `<li class="${c.overdue ? 'late' : ''}"${mark}>${avatar(c.id, c.label)}<div class="info" data-hist="${esc(c.id)}"><div class="name">${esc(c.label)}${c.overdue ? `<span class="badge">${esc(t.overdue)}</span>` : ''}</div>` +
      `<div class="sub">${esc(sub)}</div></div><div class="bal">${rupees(c.balance)}</div>` +
      (c.balance > 0 ? `<button class="remind" data-rem="${esc(c.id)}">${esc(t.remind)}</button>` : '') + '</li>';
  }).join('');
  $('customers').querySelectorAll('[data-hist]').forEach((el) => {
    el.onclick = () => { panel = { type: 'history', cid: el.dataset.hist }; renderPanel(); $('panelCard').scrollIntoView({ behavior: 'smooth', block: 'nearest' }); };
  });
  $('customers').querySelectorAll('[data-rem]').forEach((el) => {
    el.onclick = async () => {
      const r = await api('reminder', { customerId: el.dataset.rem });
      panel = { type: 'reminder', cid: el.dataset.rem, text: r.text };
      renderPanel();
      $('panelCard').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    };
  });
  $('entries').innerHTML = state.entries.length ? state.entries.slice(0, 15).map(entryRow).join('') : `<li class="empty">${esc(t.empty)}</li>`;
}

function render() {
  if (!state) return;
  if (!$('log').children.length) addMsg('app', T().welcome);
  renderPending();
  renderPanel();
  renderLedger();
}

// ---------- wiring ----------

document.querySelectorAll('.langs button').forEach((b) => {
  b.onclick = () => {
    lang = b.dataset.lang;
    try { localStorage.setItem('gv-lang', lang); } catch (e) { /* ignore */ }
    if ($('log').children.length === 1) $('log').innerHTML = '';
    renderStatic();
    api(`state?lang=${lang}`).then((r) => { state = r.state; render(); });
  };
});
$('mic').onclick = () => startListening(false);
$('typeForm').onsubmit = (e) => {
  e.preventDefault();
  const v = $('typeBox').value;
  $('typeBox').value = '';
  send(v, false);
};
$('topBtn').onclick = () => send({ te: 'ఎవరికి ఎక్కువ బాకీ ఉంది', hi: 'सबसे ज़्यादा बाकी किसका है', en: 'Who owes me the most' }[lang], false);
$('summaryBtn').onclick = () => send({ te: 'ఈ రోజు లెక్క', hi: 'आज का हिसाब', en: 'Daily summary' }[lang], false);
$('resetBtn').onclick = async () => {
  panel = null;
  $('log').innerHTML = '';
  apply(await api('reset', { lang }));
};

fetch('/api/health').then((r) => r.json()).then((h) => { aiProvider = h.ai || null; renderStatic(); }).catch(() => {});
renderStatic();
api(`state?lang=${lang}`).then((r) => { state = r.state; render(); }).catch((e) => note(e.message));
if (!(window.SpeechRecognition || window.webkitSpeechRecognition)) note(UI[lang].noSR);
