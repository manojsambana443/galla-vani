'use strict';
// Turns what the shopkeeper said into numbers and cue words.
// Works for Telugu, Hindi and English, including spoken number words
// like "నూట యాభై" (150), "dedh sau" (150) or "two hundred fifty".
// No AI model is used here, so the same sentence always gives the same result.

const N = (w) => String(w).normalize('NFC').toLowerCase();
const list = (s) => s.split(' ').filter(Boolean).map(N);

// Devanagari and Telugu digits become plain digits.
const DIGITS = {};
'०१२३४५६७८९'.split('').forEach((d, i) => { DIGITS[d] = String(i); });
'౦౧౨౩౪౫౬౭౮౯'.split('').forEach((d, i) => { DIGITS[d] = String(i); });

function norm(text) {
  let t = N(text || '');
  t = t.replace(/[०-९౦-౯]/g, (d) => DIGITS[d]);
  t = t.replace(/[‌‍]/g, '');
  t = t.replace(/₹/g, ' ₹ ');
  t = t.replace(/(\d),(\d)/g, '$1$2'); // 1,200 -> 1200
  t = t.replace(/\/-/g, ' '); // 150/- -> 150
  t = t.replace(/\brs\.?(?=\s*\d)/g, 'rs '); // Rs.150 -> rs 150
  t = t.replace(/(\d)(?=[^\d\s.])/g, '$1 ').replace(/([^\d\s.₹])(?=\d)/g, '$1 '); // 100రూపాయలు -> 100 రూపాయలు
  t = t.replace(/['’]/g, ''); // hasn't -> hasnt
  t = t.replace(/[,;:!?।|'"()\[\]]/g, ' ').replace(/\.(?!\d)/g, ' ');
  return t.replace(/\s+/g, ' ').trim();
}

// Number words. k: s = small number, a = fixed value that adds (Telugu "నూట"),
// h = hundred, t = thousand, f = fraction used before hundred (dedh, dhai, sawa).
const TABLE = {};
function add(k, words, v) {
  words.split(' ').filter(Boolean).forEach((w) => { TABLE[N(w)] = { k, v }; });
}
add('s', 'zero shunya सुन्य', 0);
add('s', 'one ek एक ఒకటి ఒక', 1);
add('s', 'two दो రెండు', 2);
add('s', 'three teen तीन మూడు', 3);
add('s', 'four char chaar चार నాలుగు', 4);
add('s', 'five paanch panch पाँच पांच ఐదు అయిదు', 5);
add('s', 'six chhe chhah छह छः ఆరు', 6);
add('s', 'seven saat सात ఏడు', 7);
add('s', 'eight aath आठ ఎనిమిది', 8);
add('s', 'nine nau नौ తొమ్మిది', 9);
add('s', 'ten das दस పది', 10);
add('s', 'eleven ग्यारह పదకొండు', 11);
add('s', 'twelve barah बारह పన్నెండు', 12);
add('s', 'thirteen', 13);
add('s', 'fourteen', 14);
add('s', 'fifteen pandrah पंद्रह पन्द्रह పదిహేను', 15);
add('s', 'sixteen', 16);
add('s', 'seventeen', 17);
add('s', 'eighteen', 18);
add('s', 'nineteen', 19);
add('s', 'twenty bees बीस ఇరవై', 20);
add('s', 'twenty-five pachees पच्चीस పాతిక', 25);
add('s', 'thirty tees तीस ముప్పై', 30);
add('s', 'forty chalis chalees चालीस నలభై', 40);
add('s', 'fifty pachas pachaas पचास యాభై', 50);
add('s', 'sixty साठ అరవై', 60);
add('s', 'seventy sattar सत्तर డెబ్బై డబ్బై', 70);
add('s', 'seventy-five pachhattar पचहत्तर', 75);
add('s', 'eighty assi अस्सी ఎనభై', 80);
add('s', 'ninety nabbe नब्बे తొంభై', 90);
add('a', 'నూట', 100);
add('a', 'రెండొందలు రెండొందల', 200);
add('a', 'మూడొందలు మూడొందల', 300);
add('a', 'నాలుగొందలు నాలుగొందల', 400);
add('a', 'ఐదొందలు ఐదొందల అయిదొందలు', 500);
add('a', 'ఆరొందలు', 600);
add('a', 'ఏడొందలు', 700);
add('a', 'ఎనిమిదొందలు', 800);
add('a', 'తొమ్మిదొందలు', 900);
add('h', 'hundred hundreds sau सौ వంద వందలు వందల నూరు', 100);
add('t', 'thousand hazaar hazar हज़ार हजार వెయ్యి వేయి వేల', 1000);
add('f', 'dedh डेढ़ डेढ', 1.5);
add('f', 'dhai dhaai ढाई अढ़ाई', 2.5);
add('f', 'sawa सवा', 1.25);
// "do" (2 in Hindi) is also an English word, so only trust it before sau/hazaar.
const WEAK = { do: 2 };

const TELUGU_SUFFIXES = ['కి', 'కు', 'ను', 'లు', 'ల'];
const isTelugu = (w) => /[ఀ-౿]/.test(w);

function lookup(word) {
  if (TABLE[word]) return TABLE[word];
  if (isTelugu(word)) {
    for (const suf of TELUGU_SUFFIXES) {
      if (word.length > suf.length + 1 && word.endsWith(suf)) {
        const hit = TABLE[word.slice(0, -suf.length)];
        if (hit) return hit;
      }
    }
  }
  return null;
}

function classify(tokens, i) {
  const tok = tokens[i];
  if (tok === undefined) return null;
  if (/^\d+(\.\d+)?$/.test(tok)) return { k: 'dig', v: Number(tok) };
  if (WEAK[tok] !== undefined) {
    const next = lookup(tokens[i + 1] || '');
    return next && (next.k === 'h' || next.k === 't') ? { k: 's', v: WEAK[tok] } : null;
  }
  return lookup(tok);
}

// Finds every number in the sentence, with its position.
function numberSpans(tokens) {
  const spans = [];
  let i = 0;
  while (i < tokens.length) {
    if (!classify(tokens, i)) { i++; continue; }
    const start = i;
    let total = 0, cur = 0, count = 0, digitStart = false, prevSmall = null;
    while (i < tokens.length) {
      const c = classify(tokens, i);
      if (!c) break;
      if (c.k === 'dig') {
        if (count) break;
        digitStart = true;
        cur = c.v;
      } else if (digitStart && c.k !== 'h' && c.k !== 't') {
        break;
      } else if (c.k === 'h') {
        cur = (cur || 1) * 100;
      } else if (c.k === 't') {
        total += (cur || 1) * 1000;
        cur = 0;
      } else {
        // "two three" is two separate numbers, not five
        if (c.k === 's' && prevSmall !== null && prevSmall < 10 && c.v < 10) break;
        cur += c.v;
      }
      prevSmall = c.k === 's' ? c.v : null;
      count++;
      i++;
    }
    spans.push({ value: Math.round(total + cur), start, end: i - 1 });
  }
  return spans;
}

// A Latin word must match exactly. A Telugu or Hindi word of 3+ letters may
// carry a suffix, so "రూపాయలకు" still matches "రూపాయ".
function tokMatch(tok, w) {
  if (tok === w) return true;
  return w.length >= 3 && !/^[a-z-]+$/.test(w) && tok.startsWith(w);
}
function hasWord(t, words) {
  const toks = t.split(' ');
  return words.some((w) => toks.some((k) => tokMatch(k, w)));
}
function hasPhrase(t, phrases) {
  const padded = ` ${t} `;
  return phrases.some((p) => padded.includes(` ${N(p)} `));
}

const CURRENCY = list('₹ rs rupees rupee rupaye rupaiye inr రూపాయ రూ रुपये रुपए रुपया रू');
const BALANCE_CUES = list('owes owe owed already pending balance remaining old previous earlier baaki baki బాకీ ఇప్పటికే పాత పెండింగ్ बाकी बकाया पहले पुराना');
const STOP = list('on for credit udhaar udhar khata appu write put add అప్పు to took taken he she they already owes and at in with today yesterday now from of the a ki ke ko ne se pe par hai ఉద్దెర ఉదార్ ఉద్దర ఖాతా రాసుకో రాసుకోండి రాయి రాయండి రాసెయ్ రాయ్ కట్ట కట్టా తీసుకున తీసుకుం తీసుకెళ్ తీసుకొన కొన్న కొనుక్కు ఇచ్చ కి ఈరోజు ఇవాళ బాకీ ఇప్పటికే उधार खाता में पर लिया लिए ले पहले से बाकी है ने को दिए दिया के आज लिखो लिख डालो जमा');
const CONNECTORS = list('के का की of');
// Ways people say yes / no, including how speech recognition tends to spell them
// (అవ్ను, avnu, ఓకే). "Save it" style answers count as yes.
const YES = list('yes yeah yep yup ok okay okk correct confirm right sure save done haan han haa ha ji theek sahi avunu avnu avnuu avuna avunandi sare sari okay ' +
  'అవును అవున్ అవ్ను అవను అవునండి అవున్నా సరే సరి సరేనండి హా హాఁ ఓకే ఓకె కరెక్ట్ కరెక్టే రైట్ ఎస్ యెస్ అలాగే పర్లేదు సేవ్ పెట్టు పెట్టేయ్ రాసెయ్ రాసేయ్ రాయి ' +
  'हाँ हां हा हाँजी ठीक सही जी ओके सेव डाल');
const NO = list('no nope nah dont cancel stop wrong vaddu vaddhu kadu kaadu ledu nahi nahin nako ' +
  'వద్దు వద్దండి కాదు కాదండి లేదు నో రద్దు ఆపు ఆగు చేయకు చెయ్యకు రాయకు పెట్టకు సేవ్‌చేయకు తప్పు క్యాన్సిల్ ' +
  'नहीं नही ना मत रद्द रुको गलत');

const near = (tokens, a, b, words) => {
  for (let i = Math.max(0, a); i <= Math.min(tokens.length - 1, b); i++) {
    if (words.some((w) => tokMatch(tokens[i], w))) return true;
  }
  return false;
};

// Pulls out: the amount for this entry, any old balance the shopkeeper
// mentioned ("he already owes 150"), and the items ("2 oil packets").
function extract(t, opts = {}) {
  const tokens = t ? t.split(' ') : [];
  const spans = numberSpans(tokens);
  for (const s of spans) {
    s.currency = near(tokens, s.end + 1, s.end + 1, CURRENCY) || near(tokens, s.start - 1, s.start - 1, CURRENCY);
    s.hint = near(tokens, s.start - 3, s.start - 1, BALANCE_CUES) || near(tokens, s.end + 1, s.end + 2, BALANCE_CUES);
    const next = tokens[s.end + 1];
    s.qty = Boolean(opts.allowItems) && !s.hint && !s.currency && s.value > 0 && s.value <= 50 &&
      next !== undefined && !near(tokens, s.end + 1, s.end + 1, STOP.concat(CURRENCY)) && !classify(tokens, s.end + 1);
  }
  const hintSpan = spans.find((s) => s.hint);
  const amounts = spans.filter((s) => !s.hint && !s.qty);
  const amountSpan = amounts.find((s) => s.currency) || amounts[amounts.length - 1];
  const qtySpan = spans.find((s) => s.qty);
  let items = '';
  if (qtySpan) {
    const words = [];
    for (let i = qtySpan.end + 1; i < tokens.length && words.length < 4; i++) {
      // keep "तेल के पैकेट" and "packets of oil" together
      const joiner = CONNECTORS.includes(tokens[i]) && words.length > 0 && tokens[i + 1] !== undefined &&
        !near(tokens, i + 1, i + 1, STOP.concat(CURRENCY));
      if (!joiner && (near(tokens, i, i, STOP.concat(CURRENCY)) || classify(tokens, i))) break;
      words.push(tokens[i]);
    }
    items = `${qtySpan.value} ${words.join(' ')}`.trim();
  }
  return {
    amount: amountSpan ? amountSpan.value : null,
    hint: hintSpan ? hintSpan.value : null,
    items,
    spans,
  };
}

// How a word sounds, so that spellings speech recognition mixes up still match:
// లక్ష్మి / లక్ష్మీ, రమేష్ / రమేశ్ / రామేష్, ఉష / ఉషా, लक्ष्मी / लक्ष्मि, Lakshmi / Laxmi.
const TE_MAP = { 'ీ': 'ి', 'ూ': 'ు', 'ే': 'ె', 'ో': 'ొ', 'ా': '', '్': '', 'ం': '', 'ః': '', 'ఁ': '',
  'ఆ': 'అ', 'ఈ': 'ఇ', 'ఊ': 'ఉ', 'ఏ': 'ఎ', 'ఓ': 'ఒ', 'శ': 'ష', 'ణ': 'న', 'ళ': 'ల', 'ఖ': 'క', 'ఘ': 'గ',
  'ఛ': 'చ', 'ఝ': 'జ', 'ఠ': 'ట', 'ఢ': 'డ', 'థ': 'త', 'ధ': 'ద', 'ఫ': 'ప', 'భ': 'బ' };
const HI_MAP = { 'ी': 'ि', 'ू': 'ु', 'ा': '', '्': '', 'ं': '', 'ँ': '', '़': '', 'ः': '',
  'आ': 'अ', 'ई': 'इ', 'ऊ': 'उ', 'ष': 'श', 'ण': 'न', 'ख': 'क', 'घ': 'ग', 'छ': 'च', 'झ': 'ज',
  'ठ': 'ट', 'ढ': 'ड', 'थ': 'त', 'ध': 'द', 'फ': 'प', 'भ': 'ब' };
function soundKey(word) {
  let w = N(word).replace(/[‌‍]/g, '');
  if (/[ఀ-౿]/.test(w)) return [...w].map((ch) => (ch in TE_MAP ? TE_MAP[ch] : ch)).join('');
  if (/[ऀ-ॿ]/.test(w)) return [...w].map((ch) => (ch in HI_MAP ? HI_MAP[ch] : ch)).join('');
  return w.replace(/ksh/g, 'x').replace(/ee|ii/g, 'i').replace(/oo|uu/g, 'u').replace(/aa/g, 'a')
    .replace(/([bcdgjkpt])h/g, '$1').replace(/sh/g, 's').replace(/w/g, 'v').replace(/(.)\1+/g, '$1').replace(/a$/, '');
}
// Endings that can stick to a name: రమేష్‌కి, లక్ష్మిని, రాజుగారు.
const NAME_ENDINGS = new Set(['కి', 'కు', 'ని', 'ను', 'తొ', 'గరు', 'గరికి', 'కె', 'ది', 'కెమొ', 's']);
// Does the sentence (already split into sound keys) contain this name?
function hasName(tokKeys, nameKeys) {
  for (let i = 0; i + nameKeys.length <= tokKeys.length; i++) {
    let ok = true;
    for (let j = 0; j < nameKeys.length && ok; j++) {
      const tk = tokKeys[i + j], nk = nameKeys[j];
      const last = j === nameKeys.length - 1;
      ok = tk === nk || (last && nk.length >= 2 && tk.startsWith(nk) && NAME_ENDINGS.has(tk.slice(nk.length)));
    }
    if (ok) return true;
  }
  return false;
}

const isYes = (t) => hasWord(t, YES);
const isNo = (t) => hasWord(t, NO);
const startsWithNo = (t) => NO.some((w) => tokMatch(t.split(' ')[0] || '', w));

module.exports = { norm, list, extract, numberSpans, hasWord, hasPhrase, isYes, isNo, startsWithNo, N, tokMatch, STOP, CURRENCY, YES, NO, soundKey, hasName };
