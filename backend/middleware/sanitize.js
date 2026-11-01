/**
 * Removes MongoDB operator keys ("$ne", "$gt", ...) and dotted keys from the
 * request body, query string and route parameters, so that user input can
 * never be interpreted as a query operator (NoSQL injection).
 */
const clean = (value) => {
  if (Array.isArray(value)) return value.map(clean);
  if (value && typeof value === 'object') {
    const out = {};
    for (const [key, inner] of Object.entries(value)) {
      if (key.startsWith('$') || key.includes('.')) continue;
      out[key] = clean(inner);
    }
    return out;
  }
  return value;
};

const sanitize = (req, res, next) => {
  if (req.body && typeof req.body === 'object') req.body = clean(req.body);
  if (req.query && typeof req.query === 'object') {
    const cleaned = clean(req.query);
    for (const key of Object.keys(req.query)) delete req.query[key];
    Object.assign(req.query, cleaned);
  }
  if (req.params && typeof req.params === 'object') req.params = clean(req.params);
  next();
};

module.exports = { sanitize, clean };
