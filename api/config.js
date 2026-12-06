const store = require('./_lib/store');
const { META, metaOn, WA, discordOn, send } = require('./_lib/util');

module.exports = async (req, res) => {
  if (req.method !== 'GET') return send(res, 405, { ok: false });
  return send(res, 200, { storage: store.enabled(), whatsapp: Boolean(WA.key), discord: discordOn(), pixel: META.pixel || null, capi: metaOn() });
};
