// Скрипт для Google Ads: раз в час отправляет боту расход и клики за последние три дня.
// Ключ подставляет бот и присылает готовый текст только владельцу (команда /google).
export const googleAdsScript = (url, key) => `function main() {
  var days = {};
  var day = function (date) { return days[date] = days[date] || { date: date, cost: 0, clicks: 0, calls: 0 }; };
  var zone = AdsApp.currentAccount().getTimeZone();
  var ago = function (n) { return Utilities.formatDate(new Date(Date.now() - n * 86400000), zone, 'yyyy-MM-dd'); };
  var period = " WHERE segments.date BETWEEN '" + ago(2) + "' AND '" + ago(0) + "'";
  for (var n = 0; n < 3; n++) day(ago(n));
  var rows = AdsApp.search('SELECT segments.date, metrics.cost_micros, metrics.clicks FROM campaign' + period);
  while (rows.hasNext()) {
    var row = rows.next(), total = day(row.segments.date);
    total.cost += Number(row.metrics.costMicros || 0) / 1e6;
    total.clicks += Number(row.metrics.clicks || 0);
  }
  var calls = AdsApp.search('SELECT segments.date, segments.click_type, metrics.clicks FROM campaign' + period + " AND segments.click_type = 'CALLS'");
  while (calls.hasNext()) {
    var call = calls.next();
    day(call.segments.date).calls += Number(call.metrics.clicks || 0);
  }
  var answer = UrlFetchApp.fetch('${url}', {
    method: 'post', contentType: 'application/json', headers: { 'X-Spend-Key': '${key}' },
    payload: JSON.stringify({ currency: AdsApp.currentAccount().getCurrencyCode(), days: Object.keys(days).map(day) })
  });
  Logger.log('PRIME IT: ' + answer.getResponseCode());
}`;
