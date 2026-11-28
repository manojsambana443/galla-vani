'use strict';
// Everything the app says back, in Telugu, Hindi and English.
// Amounts are always written as digits so the shopkeeper can see them clearly.

// Joins Telugu కి to a name cleanly, e.g. స్ట్రీట్‌కి instead of స్ట్రీట్కి.
const ki = (name) => `${name}${/్$/.test(name) ? '\u200c' : ''}కి`;
const ni = (name) => `${name}${/్$/.test(name) ? '\u200c' : ''}ని`;

const optsText = (opts, sep) => opts.map((o) => `${o.label} ${sep} ${o.balance}`).join(', ');

const M = {
  en: {
    notUnderstood: 'Sorry, I did not get that. Please say it again.',
    notFound: 'I could not find that customer. Say the name again, or add a new customer.',
    which: (base, opts, sug) => `Which ${base}? ${optsText(opts, 'owes')}.` + (sug ? ` I think it is ${sug.label}. Is that right?` : ''),
    askAmount: (name, items) => `${name}: what is the price${items ? ` of the ${items}` : ''}?`,
    askPaid: (name) => `How much did ${name} pay?`,
    confirmCredit: (name, amt, nb, items) => `${name}, ${items ? items + ', ' : ''}${amt} rupees on credit. New balance ${nb}. Shall I save it?`,
    confirmPayment: (name, amt, nb) => `${name} paid ${amt} rupees. New balance ${nb}. Shall I save it?`,
    confirmVoid: (name, amt) => `Remove the last entry, ${name} ${amt} rupees?`,
    confirmReplace: (name, oldAmt, amt, nb) => `Change ${name} from ${oldAmt} to ${amt} rupees. New balance ${nb}. Shall I save it?`,
    warn: (hint, bal) => `You said ${hint}, but my record says ${bal}.`,
    overpay: 'This is more than the customer owes.',
    saved: (name, nb) => `Saved. ${name} now owes ${nb} rupees.`,
    voided: (name, nb) => `Removed. ${name} now owes ${nb} rupees.`,
    cancelled: 'Cancelled. Nothing was saved.',
    nothingToUndo: 'There is nothing to undo.',
    sayYesNo: 'Please say yes to save, or no to cancel.',
    balance: (name, bal, days) => `${name} owes ${bal} rupees.` + (days != null ? ` Last payment ${days} days ago.` : ''),
    historyShown: (name) => `Here is the history for ${name}.`,
    reminderReady: (name) => `Reminder for ${name} is ready. You can copy it.`,
    summary: (c, p, o) => `Today you gave ${c} rupees on credit and collected ${p} rupees. Total pending is ${o} rupees.`,
    top: (rows) => rows.length ? `Highest pending: ${rows.map((r) => `${r.label} ${r.balance}`).join(', ')}.` : 'Nobody owes you anything right now.',
    askNewName: 'Say the new customer name.',
    askAddNew: (name) => `${name} is not in your list. Add ${name} as a new customer?`,
    addedNew: (name) => `Added ${name}. Balance is 0 now.`,
    exists: (name) => `${name} is already in your list. To add a different person with the same name, say something extra, like ${name} tailor.`,
    sayYesNoAdd: 'Say yes to add this customer, or no to cancel.',
    added: (name) => `Added ${name} as a new customer.`,
  },
  te: {
    notUnderstood: 'అర్థం కాలేదు. ఇంకోసారి చెప్పండి.',
    notFound: 'ఆ పేరు నా లిస్ట్‌లో లేదు. పేరు ఇంకోసారి చెప్పండి, లేదా కొత్త కస్టమర్‌ని యాడ్ చేయండి.',
    which: (base, opts, sug) => `ఏ ${base}? ${optsText(opts, 'బాకీ')}.` + (sug ? ` ${sug.label} అనుకుంటున్నా. కరెక్టేనా?` : ''),
    askAmount: (name, items) => `${name}, ${items || 'ఇది'} ఎంత? ధర చెప్పండి.`,
    askPaid: (name) => `${name} ఎంత కట్టారు?`,
    confirmCredit: (name, amt, nb, items) => `${ki(name)} ${items ? items + ', ' : ''}${amt} రూపాయలు అప్పు. కొత్త బాకీ ${nb}. సేవ్ చేయనా?`,
    confirmPayment: (name, amt, nb) => `${name} ${amt} రూపాయలు కట్టారు. కొత్త బాకీ ${nb}. సేవ్ చేయనా?`,
    confirmVoid: (name, amt) => `ఇందాక రాసింది, ${name} ${amt} రూపాయలు, తీసేయనా?`,
    confirmReplace: (name, oldAmt, amt, nb) => `${name} ఎంట్రీని ${oldAmt} నుంచి ${amt} రూపాయలకు మార్చనా? కొత్త బాకీ ${nb}.`,
    warn: (hint, bal) => `మీరు ${hint} అన్నారు, కానీ నా దగ్గర ${bal} ఉంది.`,
    overpay: 'ఇది బాకీ కంటే ఎక్కువ.',
    saved: (name, nb) => `సేవ్ అయింది. ${name} బాకీ ఇప్పుడు ${nb} రూపాయలు.`,
    voided: (name, nb) => `తీసేశా. ${name} బాకీ ఇప్పుడు ${nb} రూపాయలు.`,
    cancelled: 'సరే, ఏమీ సేవ్ చేయలేదు.',
    nothingToUndo: 'తీసేయడానికి ఏమీ లేదు.',
    sayYesNo: 'సేవ్ చేయాలంటే అవును అనండి, వద్దంటే వద్దు అనండి.',
    balance: (name, bal, days) => `${name} బాకీ ${bal} రూపాయలు.` + (days != null ? ` చివరిసారి ${days} రోజుల ముందు కట్టారు.` : ''),
    historyShown: (name) => `${name} లెక్క చూపిస్తున్నా.`,
    reminderReady: (name) => `${ki(name)} రిమైండర్ రెడీ. కాపీ చేసుకోండి.`,
    summary: (c, p, o) => `ఈ రోజు ${c} రూపాయలు అప్పు ఇచ్చారు, ${p} రూపాయలు వచ్చింది. మొత్తం బాకీ ${o} రూపాయలు.`,
    top: (rows) => rows.length ? `ఎక్కువ బాకీ ఉన్నవాళ్ళు: ${rows.map((r) => `${r.label} ${r.balance}`).join(', ')}.` : 'ఇప్పుడు ఎవరూ బాకీ లేరు.',
    askNewName: 'కొత్త కస్టమర్ పేరు చెప్పండి.',
    askAddNew: (name) => `${name} లిస్ట్‌లో లేరు. కొత్త కస్టమర్‌గా యాడ్ చేయనా?`,
    addedNew: (name) => `${ni(name)} యాడ్ చేశా, ఇప్పుడు బాకీ సున్నా.`,
    exists: (name) => `${name} ఇప్పటికే లిస్ట్‌లో ఉన్నారు. అదే పేరుతో ఇంకొకరు అయితే, ${name} టైలర్ లాగా ఇంకో మాట కలిపి చెప్పండి.`,
    sayYesNoAdd: 'యాడ్ చేయాలంటే అవును అనండి, వద్దంటే వద్దు అనండి.',
    added: (name) => `${ni(name)} కొత్త కస్టమర్‌గా యాడ్ చేశా.`,
  },
  hi: {
    notUnderstood: 'समझ नहीं आया। फिर से बोलिए।',
    notFound: 'यह नाम मेरे पास नहीं है। नाम फिर से बोलिए, या नया ग्राहक जोड़िए।',
    which: (base, opts, sug) => `कौन सा ${base}? ${optsText(opts, 'बाकी')}।` + (sug ? ` मुझे ${sug.label} लग रहा है। सही है?` : ''),
    askAmount: (name, items) => `${name}, ${items || 'सामान'} कितने का है? दाम बोलिए।`,
    askPaid: (name) => `${name} ने कितने पैसे दिए?`,
    confirmCredit: (name, amt, nb, items) => `${name} को ${items ? items + ', ' : ''}${amt} रुपये उधार। नया बाकी ${nb}। सेव करूँ?`,
    confirmPayment: (name, amt, nb) => `${name} ने ${amt} रुपये दिए। नया बाकी ${nb}। सेव करूँ?`,
    confirmVoid: (name, amt) => `आखिरी एंट्री, ${name} ${amt} रुपये, हटा दूँ?`,
    confirmReplace: (name, oldAmt, amt, nb) => `${name} की एंट्री ${oldAmt} से ${amt} रुपये कर दूँ? नया बाकी ${nb}।`,
    warn: (hint, bal) => `आपने ${hint} कहा, पर मेरे रिकॉर्ड में ${bal} है।`,
    overpay: 'यह बाकी से ज़्यादा है।',
    saved: (name, nb) => `सेव कर दिया। ${name} का बाकी अब ${nb} रुपये है।`,
    voided: (name, nb) => `हटा दिया। ${name} का बाकी अब ${nb} रुपये है।`,
    cancelled: 'रद्द कर दिया। कुछ सेव नहीं हुआ।',
    nothingToUndo: 'हटाने के लिए कोई एंट्री नहीं है।',
    sayYesNo: 'सेव करने के लिए हाँ बोलिए, नहीं तो ना बोलिए।',
    balance: (name, bal, days) => `${name} का बाकी ${bal} रुपये है।` + (days != null ? ` आखिरी बार ${days} दिन पहले पैसे दिए।` : ''),
    historyShown: (name) => `${name} का हिसाब दिखा रहा हूँ।`,
    reminderReady: (name) => `${name} के लिए रिमाइंडर तैयार है। कॉपी कर लीजिए।`,
    summary: (c, p, o) => `आज ${c} रुपये उधार दिए और ${p} रुपये जमा हुए। कुल बाकी ${o} रुपये है।`,
    top: (rows) => rows.length ? `सबसे ज़्यादा बाकी: ${rows.map((r) => `${r.label} ${r.balance}`).join(', ')}।` : 'अभी किसी का बाकी नहीं है।',
    askNewName: 'नए ग्राहक का नाम बोलिए।',
    askAddNew: (name) => `${name} लिस्ट में नहीं हैं। नया ग्राहक जोड़ दूँ?`,
    addedNew: (name) => `${name} को जोड़ दिया, अभी बाकी शून्य है।`,
    exists: (name) => `${name} पहले से लिस्ट में हैं। इसी नाम का कोई और है तो ${name} टेलर जैसा कुछ जोड़कर बोलिए।`,
    sayYesNoAdd: 'जोड़ना है तो हाँ बोलिए, नहीं तो ना।',
    added: (name) => `${name} को नया ग्राहक जोड़ दिया।`,
  },
};

// The reminder goes in the customer's language, not the shopkeeper's.
function reminderText(lang, name, balance) {
  if (lang === 'te') return `నమస్తే ${name} గారు, మా షాపులో మీ బాకీ ${balance} రూపాయలు ఉంది. వీలైనప్పుడు కట్టండి. థాంక్స్.`;
  if (lang === 'hi') return `नमस्ते ${name} जी, हमारी दुकान पर आपका ${balance} रुपये बाकी है। सुविधा हो तो चुका दीजिए। धन्यवाद।`;
  return `Hello ${name}, you have ${balance} rupees pending at our shop. Please pay when you can. Thank you.`;
}

module.exports = { M, reminderText };
