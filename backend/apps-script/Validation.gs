function cleanText_(value, maxLength) {
  return String(value == null ? '' : value).trim().slice(0, maxLength || 4000);
}

function cleanEmail_(value) {
  const email = cleanText_(value, 254).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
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
  const data = JSON.parse(raw);
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new Error('Ongeldig aanvraagformaat.');
  }
  return data;
}

function requireFields_(data, fields) {
  fields.forEach(function (field) {
    if (!cleanText_(data[field], 4000)) throw new Error('Een verplicht veld ontbreekt: ' + field);
  });
}
