/* Offline cache for the whole site. Serves the saved copy first, then refreshes it in the background.
   Bump VERSION whenever files change, are added or renamed. */
var VERSION = 'lookup-v3';
var FILES = [
  "./",
  "CREDITS.md",
  "binder.html",
  "index.html",
  "labs.js",
  "manifest.webmanifest",
  "packet.html",
  "questions.js",
  "search.css",
  "search.js",
  "stations.js",
  "styles.css",
  "figs/p03-adrenal-sketch.jpg",
  "figs/p07-pill-bottles.jpg",
  "figs/p08-pushup-graph.jpg",
  "figs/p11-diagram-strip.jpg",
  "figs/p11-lymph-node.jpg",
  "figs/p12-capillary-bed.jpg",
  "figs/p12-lymph-drainage.jpg",
  "figs/p13-lymph-flow-trace.jpg",
  "figs/p15-circ-vs-lymph.jpg",
  "figs/p20-lactase-reaction.jpg",
  "figs/p21-glucose-graph.jpg",
  "figs/p22-lactase-intestine.jpg",
  "figs/p24-hydrogen-graph.jpg",
  "figs/p27-urine-sediments.jpg",
  "figs/p30-student-sediment-sketch.jpg",
  "figs/p33-digestive-system.jpg",
  "figs/p35-mouth-sagittal.jpg",
  "figs/p35-tooth-slide.jpg",
  "figs/p35-tooth.jpg",
  "figs/p36-esophagus-histology.jpg",
  "figs/p36-esophagus.jpg",
  "figs/p36-gerd-diagrams.jpg",
  "figs/p36-stomach-histology.jpg",
  "figs/p36-stomach.jpg",
  "figs/p37-large-intestine.jpg",
  "figs/p43-small-intestine-sketch.jpg",
  "figs/p43-villi-slide-sketch.jpg",
  "figs/p44-liver-gallbladder-sketch.jpg",
  "figs/p44-liver-lobule-sketch.jpg",
  "figs/p45-pancreas-sketch.jpg",
  "figs/p45-pancreas-slide-sketch.jpg",
  "figs/p46-pancreatitis-jaundice-sketch.jpg",
  "figs/p48-kidney-labeled.jpg",
  "figs/p49-kidney-arteries.jpg",
  "figs/p50-blockages.jpg",
  "figs/p61-homologue-cards.jpg",
  "figs/p63-cortical-sketch.jpg",
  "figs/p67-blastocyst-sketch.jpg",
  "figs/p69-male-frontal.jpg",
  "figs/p69-male-lateral.jpg",
  "figs/p70-female-lateral.jpg",
  "figs/p70-testis.jpg",
  "figs/p71-ovary-frontal.jpg",
  "figs/p71-uterus-posterior.jpg",
  "figs/p73-gametogenesis.jpg",
  "figs/p73-ovary-drawing.jpg",
  "figs/p73-testis-drawing.jpg",
  "figs/p74-sperm-journey.jpg",
  "figs/p75-egg-journey.jpg",
  "figs/p79-sperm-count-graph.jpg",
  "figs/p84-uterus-sketch.jpg",
  "figs/p85-blastocyst-sketch.jpg",
  "figs/p86-cortical-sketch.jpg",
  "figs/p86-spermicide-box.jpg",
  "icons/icon-180.png",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "img/adrenal.jpg",
  "img/blastocyst.jpg",
  "img/crystals.jpg",
  "img/female.jpg",
  "img/glomerulus.jpg",
  "img/jejunum.jpg",
  "img/kidney.jpg",
  "img/lymphnode.jpg",
  "img/male.jpg",
  "img/ovary.jpg",
  "img/oxalate.jpg",
  "img/testis.jpg",
  "img/thyroid.jpg",
  "img/tooth.jpg",
];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== VERSION; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(caches.open(VERSION).then(function (cache) {
    return cache.match(req, { ignoreSearch: true }).then(function (hit) {
      var net = fetch(req).then(function (res) {
        if (res && res.ok) cache.put(req, res.clone());
        return res;
      }).catch(function () { return hit; });
      if (hit) { e.waitUntil(net.catch(function () {})); return hit; }
      return net.then(function (res) {
        return res || (req.mode === 'navigate' ? cache.match('index.html') : Response.error());
      });
    });
  }));
});
self.addEventListener('message', function (e) {
  if (e.data !== 'status') return;
  caches.open(VERSION).then(function (c) { return c.keys(); }).then(function (keys) {
    if (keys.length >= FILES.length && e.source) e.source.postMessage('cached');
  });
});
