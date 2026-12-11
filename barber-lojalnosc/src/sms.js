// Wysyłka SMS z kodem logowania.
// SMS_PROVIDER=console  -> kod tylko w logach serwera (do testów)
// SMS_PROVIDER=smsapi   -> SMSAPI.pl (wymaga SMSAPI_TOKEN, opcjonalnie SMSAPI_FROM)
'use strict';

let customSender = null;

// Pozwala podmienić wysyłkę (testy, inny operator).
function setSender(fn) {
  customSender = fn;
}

async function sendSms(phone, message) {
  if (customSender) return customSender(phone, message);

  const provider = process.env.SMS_PROVIDER || 'console';
  if (provider === 'console') {
    console.log(`[SMS do ${phone}] ${message}`);
    return;
  }

  if (provider === 'smsapi') {
    // Dokumentacja: https://www.smsapi.pl/docs  (sprawdź aktualne parametry przed wdrożeniem)
    const params = new URLSearchParams({
      to: phone.replace('+', ''),
      message,
      format: 'json',
      encoding: 'utf-8',
    });
    if (process.env.SMSAPI_FROM) params.set('from', process.env.SMSAPI_FROM);
    const res = await fetch('https://api.smsapi.pl/sms.do', {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.SMSAPI_TOKEN}` },
      body: params,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data.error) throw new Error(`SMSAPI: ${data.message || res.status}`);
    return;
  }

  throw new Error(`Nieznany SMS_PROVIDER: ${provider}`);
}

module.exports = { sendSms, setSender };
