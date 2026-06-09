/*! Potolo tracker — potolo.app — MIT license (see https://potolo.app/how-it-works).
 * Served unminified on purpose: what you read is what runs. No cookies, no
 * fingerprinting, no identifiers — pageviews, SPA navigations and Core Web
 * Vitals only. */
(function () {
  var s = document.currentScript;
  if (!s) return;
  var domain = s.getAttribute("data-domain") || location.hostname;
  var endpoint = s.getAttribute("data-api") || new URL(s.src).origin + "/api/event";

  // A plain string body defaults to text/plain → CORS-safelisted, no preflight.
  function post(body) {
    try {
      if (navigator.sendBeacon) navigator.sendBeacon(endpoint, body);
      else fetch(endpoint, { method: "POST", body: body, keepalive: true, mode: "no-cors" });
    } catch (e) {
      /* never break the host page */
    }
  }

  function send() {
    post(JSON.stringify({ domain: domain, url: location.href, referrer: document.referrer }));
  }

  send();

  // SPA navigations (history API + back/forward).
  var push = history.pushState;
  if (push) {
    history.pushState = function () {
      push.apply(this, arguments);
      send();
    };
    addEventListener("popstate", send);
  }

  // ── Core Web Vitals (cookieless RUM) ───────────────────────────────────────
  // Approximate the three CWV: LCP (last largest-contentful-paint), CLS (sum of
  // layout shifts without recent input), INP (worst qualifying interaction).
  // Reported once, when the page is first hidden, via sendBeacon. Best-effort —
  // any unsupported API is silently skipped and never breaks the host page.
  var lcp = 0,
    cls = 0,
    inp = 0,
    sent = false;

  function observe(opts, cb) {
    try {
      var po = new PerformanceObserver(function (list) {
        list.getEntries().forEach(cb);
      });
      po.observe(opts);
      return po;
    } catch (e) {
      return null;
    }
  }

  observe({ type: "largest-contentful-paint", buffered: true }, function (e) {
    lcp = e.startTime;
  });
  var clsPO = observe({ type: "layout-shift", buffered: true }, function (e) {
    if (!e.hadRecentInput) cls += e.value;
  });
  observe({ type: "event", buffered: true, durationThreshold: 40 }, function (e) {
    if (e.duration > inp) inp = e.duration;
  });

  function flush() {
    if (sent) return;
    sent = true;
    var u = location.href;
    function metric(name, val) {
      post(JSON.stringify({ domain: domain, url: u, e: name, v: val }));
    }
    if (lcp > 0) metric("lcp", Math.round(lcp));
    if (clsPO) metric("cls", Math.round(cls * 1000) / 1000); // 0 is a valid (good) CLS
    if (inp > 0) metric("inp", Math.round(inp));
  }

  addEventListener("visibilitychange", function () {
    if (document.visibilityState === "hidden") flush();
  });
  addEventListener("pagehide", flush);
})();
