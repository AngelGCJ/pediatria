/* Shared helpers: dates (UTC day numbers), spreadsheet-style rounding, normal CDF. */
(function (g) {
  'use strict';
  var P = g.Pedi = g.Pedi || {};
  var U = P.util = {};

  /* ---- dates: a "day" is an integer count of days since 1970-01-01 (UTC) ---- */
  U.toDay = function (iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
    if (!m) return null;
    var t = Date.UTC(+m[1], +m[2] - 1, +m[3]);
    var d = new Date(t);
    if (d.getUTCMonth() !== +m[2] - 1) return null;           // e.g. 2021-02-31
    return Math.round(t / 86400000);
  };
  U.fromDay = function (n) {
    var d = new Date(n * 86400000);
    return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate() };
  };
  U.toISO = function (n) {
    var o = U.fromDay(n);
    return o.y + '-' + ('0' + o.m).slice(-2) + '-' + ('0' + o.d).slice(-2);
  };
  U.todayDay = function () {
    var n = new Date();
    return Math.round(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()) / 86400000);
  };
  function dim(y, m) { return new Date(Date.UTC(y, m, 0)).getUTCDate(); }   // m is 1-12
  /* DATEDIF(a, b, unit): units "Y", "M", "YM", "MD", "D" */
  U.datedif = function (a, b, unit) {
    var A = U.fromDay(a), B = U.fromDay(b);
    var months = (B.y - A.y) * 12 + (B.m - A.m) - (B.d < A.d ? 1 : 0);
    switch (unit) {
      case 'D': return b - a;
      case 'M': return months;
      case 'Y': return Math.floor(months / 12);
      case 'YM': return months % 12;
      case 'MD':
        if (B.d >= A.d) return B.d - A.d;
        var pm = B.m === 1 ? 12 : B.m - 1, py = B.m === 1 ? B.y - 1 : B.y;
        return Math.max(0, B.d + dim(py, pm) - A.d);
    }
    throw new Error('unit');
  };
  U.edate = function (day, n) {
    var o = U.fromDay(day), t = o.m - 1 + n;
    var y = o.y + Math.floor(t / 12), m = ((t % 12) + 12) % 12 + 1;
    return Math.round(Date.UTC(y, m - 1, Math.min(o.d, dim(y, m))) / 86400000);
  };

  /* ---- numbers ---- */
  U.round = function (x, n) {                                   // ROUND(): half away from zero
    n = n || 0; var f = Math.pow(10, n);
    return Math.sign(x) * Math.round(Math.abs(x) * f + 1e-9) / f;
  };
  U.ceil = function (x) { return Math.ceil(x - 1e-9); };        // ROUNDUP(x,0) for x >= 0
  U.isNum = function (x) { return typeof x === 'number' && isFinite(x); };
  U.num = function (v) {                                        // parse an input value ("" -> null)
    if (v === '' || v === null || v === undefined) return null;
    var n = parseFloat(String(v).replace(',', '.'));
    return isFinite(n) ? n : null;
  };
  U.fix = function (x, d) { return Number(x).toFixed(d); };
  /* Standard normal CDF (West 2005 / Hart 1968, double precision) */
  U.normCdf = function (x) {
    var xa = Math.abs(x), c;
    if (xa > 37) c = 0;
    else {
      var e = Math.exp(-xa * xa / 2), b;
      if (xa < 7.07106781186547) {
        b = 0.0352624965998911 * xa + 0.700383064443688;
        b = b * xa + 6.37396220353165; b = b * xa + 33.912866078383;
        b = b * xa + 112.079291497871; b = b * xa + 221.213596169931; b = b * xa + 220.206867912376;
        c = e * b;
        b = 0.0883883476483184 * xa + 1.75566716318264;
        b = b * xa + 16.064177579207; b = b * xa + 86.7807322029461;
        b = b * xa + 296.564248779674; b = b * xa + 637.333633378831;
        b = b * xa + 793.826512519948; b = b * xa + 440.413735824752;
        c = c / b;
      } else {
        b = xa + 0.65; b = xa + 4 / b; b = xa + 3 / b; b = xa + 2 / b; b = xa + 1 / b;
        c = e / b / 2.506628274631;
      }
    }
    return x > 0 ? 1 - c : c;
  };
  /* bilingual helper: pick a language from {es,en} */
  U.L = function (o, lang) { return o == null ? '' : (typeof o === 'string' ? o : (o[lang] != null ? o[lang] : o.es)); };

  if (typeof module !== 'undefined' && module.exports) module.exports = P;
})(typeof window !== 'undefined' ? window : globalThis);
