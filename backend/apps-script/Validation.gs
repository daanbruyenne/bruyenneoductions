function cleanText_(value, maxLength) {
  return String(value == null ? '' : value).replace(/\\u0000/g, '').trim().slice(0, maxLength || 4000);
}

function cleanEmail_(value) {
  const email = cleanText_(value, 254).toLowerCase();
  if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email)) {
    throw new Error('Vul een geldig e-mailadres in.');
  }
  return email;
}

function parsePayload_(e) {
  if (!e || !e.postData || !e.postData.contents) {
    throw new Error('Lege aanvraag.');
  }
  const raw = e.postData.contents;
  if (raw.length > 20000) throw new Error('Aanvraag is te groot.');
  const contentType = String(e.postData.type || '').toLowerCase();
  let data;
  if (contentType.indexOf('application/json') !== -1) {
    data = JSON.parse(raw);
  } else {
    // Supports ordinary HTML form posts and URL-encoded fetch requests,
    // avoiding the CORS preflight caused by application/json.
    data = e.parameter || {};
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new Error('Ongeldig aanvraagformaat.');
  }
  return data;
}