// Sends the hourly visits report for the last full hour, once. Called by the scheduled ping;
// visits on the site trigger it too, so a repeated call only answers that it was already sent.
const { maybe } = require('./_lib/report');
const { send } = require('./_lib/util');

module.exports = async (req, res) => {
  try { const r = await maybe(true); return send(res, 200, { ok: true, ...r }); }
  catch (e) { console.error('report', e.message); return send(res, 500, { ok: false }); }
};
