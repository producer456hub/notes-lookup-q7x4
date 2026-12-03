/* BIOL 40C Station Lookup: offline keyword search over the study binder and the practice-site data.
   Plain search: tokenize, stem, synonyms, prefix and typo matching. No AI, no network after the first load. */
(function () {
  'use strict';

  // ---------- labs ----------
  var LAB_SHORT = ['Endocrine', 'Lymphatic', 'Fluids & lactase', 'Urinalysis', 'Mech. digestion',
    'Digestive phys.', 'Urinary disease', 'Reproductive', 'Development'];
  var LAB_SECTIONS = ['endocrine', 'lymphatic', 'fluids', 'urinalysis', 'mechanical', 'digestive', 'urinary', 'reproductive', 'development'];
  var CHEAT_LABS = { gen: [], endo: [0], lymph: [1], fluid: [2], ua: [3], mech: [4], dig: [5], uri: [6], repro: [7, 8] };
  var GLOSS_LABS = { endo: 0, lymph: 1, fluids: 2, ua: 3, mech: 4, dig: 5, urinary: 6, repro: 7, dev: 8 };
  var LAB_COLORS = ['#8a3b8f', '#1f7a5a', '#1d6fa5', '#a8780b', '#b4532a', '#6b7a1f', '#9b2c3c', '#2e5aa8', '#6a4c9c'];

  var KIND = {
    gloss: 'Glossary', cheat: 'Cheat sheet', ans: 'Your worksheet', sheet: 'Worksheet page',
    pic: 'Picture', station: 'Practice station', mcq: 'Multiple choice', quick: 'Quick-find', packet: 'Exam packet'
  };
  var PRIOR = { gloss: 1.25, cheat: 1.2, packet: 1.2, ans: 1.1, sheet: 0.55, pic: 0.9, station: 0.85, mcq: 0.75, quick: 1 };
  var KIND_FILTERS = [
    ['all', 'Everything', null],
    ['ans', 'My answers', ['ans', 'sheet']],
    ['cheat', 'Cheat sheets', ['cheat', 'packet']],
    ['gloss', 'Glossary', ['gloss']],
    ['pic', 'Pictures', ['pic']],
    ['practice', 'Practice', ['station', 'mcq']]
  ];

  // "What's at the station?" buttons: preset searches that match any of the words.
  var WHAT = [
    ['Microscope slide', 'slide histology microscope micrograph cell layer tissue', 'pic'],
    ['Numbered / lettered model', 'model numbered lettered label structure', null],
    ['Crystals or sediment', 'crystal sediment cast microscopy', null],
    ['Urine test strip', 'strip dipstick reagent patient glucose ketone protein leukocyte nitrite', null],
    ['Data table or graph', 'graph data table axis axes legend scale', null],
    ['Drug or pill bottle', 'drug pharmaceutical levothyroxine buserelin blocker pill', null],
    ['Test tubes', 'tube benedict lugol iodine biuret enzyme color', null],
    ['Patient case', 'patient case diagnosis disease symptom', null],
    ['Trace a pathway', 'trace pathway flow route', null]
  ];

  // Curated searches for each row of the binder's quick-find table (same order as the table).
  var QUICK_Q = {
    'Data to graph': 'graph axes legend scale title',
    'Thyroid, adrenal': 'thyroid adrenal pituitary pancreas islet testis ovary slide',
    'Torso model': 'torso model location gland',
    'Heart rate / blood': 'heart rate blood pressure stress stressor',
    'Drug bottle': 'levothyroxine buserelin beta blocker drug',
    'Lymph node lettered': 'lymph node afferent efferent cortex medulla germinal',
    'Trace lymph': 'trace lymph duct trunk thoracic',
    'Spleen, tonsils': 'spleen tonsil thymus vaccine antigen antibody',
    'Egg mass': 'egg mass hypotonic hypertonic isotonic osmosis',
    'Buffer pH': 'buffer ph phenol red co2 breathing',
    'Blood glucose or breath': 'glucose hydrogen breath lactose milk lactase',
    'Strip results': 'strip patient diagnose glucose ketone protein',
    'Crystals, casts': 'crystal cast sediment',
    'Urine volume': 'specific gravity urinometer volume',
    'Tooth model': 'tooth enamel dentin pulp crown root',
    'Mouth, esophagus': 'mouth esophagus stomach colon gerd ulcer',
    'Six enzyme tubes': 'enzyme tube benedict temperature amylase',
    'Villi, liver lobule': 'villi liver lobule pancreas acinar',
    'Trace bile': 'bile jaundice gallstone pancreatitis trace',
    'Numbered kidney': 'kidney nephron cortex medulla pyramid calyx',
    'Trace blood or urine': 'trace blood urine blockage arteriole',
    'Kidney disease case': 'disease bladder urethra kidney',
    'Numbered male': 'male female model',
    'Testis, ovary': 'testis ovary uterus gametogenesis follicle',
    'Contraception case': 'contraception mitosis meiosis sperm egg path',
    'Blastocyst': 'blastocyst implantation cleavage morula',
    'Fertilization, cortical': 'fertilization cortical reaction spermicide acrosome',
    'Sperm-count graph': 'sperm count homologue germ layer pregnancy'
  };

  var SYN = [
    ['adh', 'vasopressin', 'antidiuretic'],
    ['epinephrine', 'adrenaline'], ['norepinephrine', 'noradrenaline'],
    ['urine', 'pee'], ['kidney', 'renal', 'nephro'],
    ['t3', 't4', 'thyroxine', 'triiodothyronine'], ['tsh', 'thyrotropin'], ['acth', 'corticotropin'],
    ['pth', 'parathyroid hormone'], ['gnrh', 'gonadotropin releasing'],
    ['rbc', 'erythrocyte', 'red blood cell'], ['wbc', 'leukocyte', 'white blood cell'],
    ['spit', 'saliva', 'salivary'], ['poop', 'feces', 'stool', 'fecal'],
    ['stomach', 'gastric'], ['liver', 'hepatic', 'hepatocyte'], ['uterus', 'womb', 'uterine'],
    ['egg', 'ovum', 'oocyte'], ['sperm', 'spermatozoa', 'spermatozoon'],
    ['hcg', 'chorionic gonadotropin'],
    ['blood pressure', 'bp', 'systolic', 'diastolic'], ['heart rate', 'hr', 'pulse'],
    ['co2', 'carbon dioxide'], ['h2', 'hydrogen'], ['o2', 'oxygen'],
    ['benedict', 'reducing sugar'], ['lugol', 'iodine'],
    ['gerd', 'reflux', 'heartburn'], ['ulcer', 'peptic'],
    ['kidney stone', 'calculi', 'calculus', 'nephrolithiasis'],
    ['glucose', 'sugar'], ['ketone', 'ketonuria'],
    ['slide', 'histology', 'micrograph'], ['tooth', 'teeth', 'dental'],
    ['villi', 'villus'], ['mouth', 'oral', 'buccal'], ['esophagus', 'oesophagus'],
    ['intestine', 'bowel', 'gut'], ['colon', 'large intestine'],
    ['contraception', 'birth control', 'contraceptive'],
    ['vas deferens', 'ductus deferens'], ['fallopian', 'uterine tube', 'oviduct'],
    ['zygote', 'fertilized egg'], ['blastocyst', 'blastula'],
    ['antibody', 'immunoglobulin'], ['specific gravity', 'sg', 'urinometer'],
    ['tonicity', 'hypertonic', 'hypotonic', 'isotonic'], ['lactose', 'milk'],
    ['glomerulus', 'glomeruli', 'glomerular'], ['pituitary', 'hypophysis'], ['adrenal', 'suprarenal'],
    ['jaundice', 'bilirubin'], ['gallstone', 'cholelithiasis'], ['pancreatitis', 'pancreas inflammation'],
    ['ph', 'acidity'], ['acidosis', 'acidic blood'], ['alkalosis', 'alkaline blood'],
    ['ans', 'autonomic'], ['sns', 'sympathetic'], ['pns', 'parasympathetic'],
    ['diabetes insipidus', 'di'], ['diabetes mellitus', 'dm'],
    ['uti', 'urinary tract infection'], ['pkd', 'polycystic kidney'],
    ['ivf', 'in vitro fertilization'], ['std', 'sti']
  ];

  var STOP = {};
  ('a an the of and or in on to is are be what which how why does do did for with from by at this that it its as into ' +
    'there their they them these those was were can will would should could your you my me i we our if then than when where who whom').split(' ')
    .forEach(function (w) { STOP[w] = 1; });

  // ---------- text helpers ----------
  function fold(s) {
    return String(s).normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase();
  }
  function stem(w) {
    if (w.length > 4 && /ies$/.test(w)) return w.slice(0, -3) + 'y';
    if (w.length > 4 && /(ses|xes|ches|shes)$/.test(w)) return w.slice(0, -2);
    if (w.length > 3 && /s$/.test(w) && !/(ss|us|is)$/.test(w)) return w.slice(0, -1);
    return w;
  }
  function words(s) {
    return fold(s).split(/[^a-z0-9]+/).filter(Boolean);
  }
  function tokens(s, keepStop) {
    return words(s).filter(function (w) { return keepStop || !STOP[w]; }).map(stem);
  }
  var BLOCK = /^(P|DIV|LI|TR|TD|TH|H1|H2|H3|H4|H5|H6|UL|OL|DL|DT|DD|TABLE|FIGURE|FIGCAPTION|SECTION|ARTICLE|BR|HEADER|NAV|THEAD|TBODY)$/;
  function textOf(el, skip) {
    var out = [];
    (function walk(n) {
      if (n.nodeType === 3) { out.push(n.data); return; }
      if (n.nodeType !== 1) return;
      if (skip && n.matches && n.matches(skip)) return;
      if (n.tagName === 'IMG') { out.push(' ' + (n.getAttribute('alt') || '') + ' '); return; }
      var b = BLOCK.test(n.tagName) || n.tagName === 'text' || n.tagName === 'tspan';
      if (b) out.push(' ');
      for (var c = n.firstChild; c; c = c.nextSibling) walk(c);
      if (b) out.push(' ');
    })(el);
    return out.join('').replace(/\s+/g, ' ').trim();
  }
  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; });
  }
  function trunc(s, n) { return s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, '') + '…' : s; }
  function $(id) { return document.getElementById(id); }

  // ---------- data ----------
  var cards = [], byId = {}, binderDoc = null, binderIdToCard = {};
  var practiceOn = localStorage.getItem('lookup.practice') !== '0';

  function add(c) {
    c.idx = cards.length;
    c.labs = c.labs || [];
    c.ftitle = fold(c.title);
    c.fbody = fold(c.body);
    cards.push(c);
    byId[c.id] = c;
    return c;
  }

  function buildFromBinder(doc) {
    binderDoc = doc;
    // number the anchors we want to come back to
    var u = 0;
    doc.querySelectorAll('figure').forEach(function (f, i) { f.setAttribute('data-fig', i); });

    // lab colors from the binder's table of contents
    LAB_SECTIONS.forEach(function (sid, i) {
      var sw = doc.querySelector('#toc a[href="#' + sid + '"] .sw2');
      if (sw && sw.style.background) LAB_COLORS[i] = sw.style.background;
    });

    // cheat sheet blocks
    doc.querySelectorAll('#cheat > section').forEach(function (sec) {
      var sid = sec.id, h2 = sec.querySelector('h2'), secName = h2 ? textOf(h2) : sid;
      sec.querySelectorAll('.b').forEach(function (b, i) {
        var h3 = b.querySelector('h3');
        var c = add({
          id: 'cheat:' + sid + '-' + i, kind: 'cheat', title: h3 ? textOf(h3) : secName,
          sub: secName, labs: (CHEAT_LABS[sid] || []).slice(), body: textOf(b), el: b
        });
        b.setAttribute('data-card', c.id);
        if (i === 0) binderIdToCard[sid] = c.id;
      });
    });
    binderIdToCard.cheat = 'cheat:gen-0';

    // worksheets: one card per answered question, plus one per page
    doc.querySelectorAll('section.lab').forEach(function (sec) {
      var lab = LAB_SECTIONS.indexOf(sec.id), labs = lab >= 0 ? [lab] : [];
      var labName = textOf(sec.querySelector('h2') || sec);
      sec.querySelectorAll('article.sheet').forEach(function (art) {
        var h3 = art.querySelector('h3'), atitle = h3 ? textOf(h3) : art.id;
        var units = [];
        art.querySelectorAll('.ans, .chk').forEach(function (a) {
          var unit = a.closest('li') || a.closest('tr');
          if (!unit || !art.contains(unit)) {
            unit = a.parentElement === art ? a : a.parentElement;
          }
          if (units.indexOf(unit) < 0) units.push(unit);
        });
        units.forEach(function (unit) {
          var n = u++;
          unit.setAttribute('data-u', n);
          var own = textOf(unit, '.ans, .chk, ol, ul');
          var ctx = '';
          if (unit.tagName === 'TR') {
            var table = unit.closest('table'), head = table && table.querySelector('tr');
            if (head && head !== unit) ctx = textOf(head);
            own = atitle + ': ' + (unit.cells[0] ? textOf(unit.cells[0]) : own);
          } else if (unit === unit.parentElement.querySelector('.ans, .chk') || /ans|chk/.test(unit.className)) {
            var prev = unit.previousElementSibling;
            if (prev) { ctx = textOf(prev); if (!own || own.length < 4) own = trunc(ctx, 140); }
          }
          var parentLi = unit.parentElement && unit.parentElement.closest('li');
          if (parentLi && art.contains(parentLi)) ctx = textOf(parentLi, '.ans, .chk, ol, ul') + ' ' + ctx;
          if (!own) own = atitle;
          add({
            id: 'ans:' + n, kind: 'ans', title: trunc(own, 160), sub: labName + ' · ' + atitle, labs: labs,
            body: (ctx ? ctx + ' — ' : '') + textOf(unit), el: art, focus: '[data-u="' + n + '"]',
            hasChk: !!unit.querySelector('.chk') || unit.classList.contains('chk')
          });
        });
        var sc = add({
          id: 'sheet:' + art.id, kind: 'sheet', title: atitle, sub: labName, labs: labs,
          body: textOf(art), el: art
        });
        binderIdToCard[art.id] = sc.id;
        if (!binderIdToCard[sec.id]) binderIdToCard[sec.id] = sc.id;
      });
    });

    // pictures (one card per image file; remember every place it appears)
    var picBySrc = {};
    doc.querySelectorAll('figure img').forEach(function (img) {
      var src = img.getAttribute('src'), fig = img.closest('figure');
      var cap = fig.querySelector('figcaption');
      var alt = img.getAttribute('alt') || '';
      var home = fig.closest('.b') || fig.closest('article');
      var homeCard = home && (home.getAttribute('data-card') || binderIdToCard[home.id]);
      var labs = [];
      if (homeCard && byId[homeCard]) labs = byId[homeCard].labs;
      var p = picBySrc[src];
      if (!p) {
        p = picBySrc[src] = add({
          id: 'pic:' + src, kind: 'pic', title: cap ? textOf(cap) : alt, sub: '', labs: labs.slice(),
          body: alt + ' ' + (cap ? textOf(cap) : ''), src: src, homes: []
        });
      } else {
        p.body += ' ' + alt + ' ' + (cap ? textOf(cap) : '');
        p.fbody = fold(p.body);
        labs.forEach(function (l) { if (p.labs.indexOf(l) < 0) p.labs.push(l); });
      }
      if (homeCard) p.homes.push({ card: homeCard, fig: fig.getAttribute('data-fig') });
    });
    Object.keys(picBySrc).forEach(function (s) {
      var p = picBySrc[s], h = p.homes[0] && byId[p.homes[0].card];
      p.sub = h ? (h.kind === 'cheat' ? 'Cheat sheet · ' + h.title : h.sub + ' · ' + h.title) : '';
    });

    // glossary
    doc.querySelectorAll('dl.gl dt').forEach(function (dt) {
      var dd = dt.nextElementSibling, tag = dt.querySelector('i');
      var tagTxt = tag ? textOf(tag) : '';
      var term = textOf(dt, 'i');
      var li = GLOSS_LABS[fold(tagTxt).trim()];
      add({
        id: 'gloss:' + fold(term).replace(/[^a-z0-9]+/g, '-'), kind: 'gloss', title: term,
        sub: 'Glossary' + (tagTxt ? ' · ' + tagTxt : ''), labs: li == null ? [] : [li],
        body: dd ? textOf(dd) : '', ddHtml: dd ? dd.innerHTML : ''
      });
    });
    binderIdToCard.glossary = null;

    // quick-find plan
    var plan = doc.querySelector('#quick .plan');
    if (plan) add({ id: 'quick:plan', kind: 'quick', title: '15 minutes per station', sub: 'Quick-find', labs: [], body: textOf(plan), el: plan, noIndex: true });
  }

  // Exam packet: one card per topic heading (h2 and everything after it up to the next h2), plus its key terms.
  function buildFromPacket(doc) {
    var n = 0;
    doc.querySelectorAll('section.page').forEach(function (page) {
      var h1 = page.querySelector('.band h1'), pageTitle = h1 ? textOf(h1) : 'Exam packet';
      var m = /\bc(\d)\b/.exec(page.className), num = m ? +m[1] : 0;
      var pageLabs = num >= 1 && num <= 9 ? [num - 1] : [];
      if (page.classList.contains('tz')) {
        page.querySelectorAll('.glos p').forEach(function (p) {
          var b = p.querySelector('b');
          if (!b) return;
          var term = textOf(b);
          var def = textOf(p).slice(term.length).replace(/^\s*:\s*/, '').replace(/[\s\d,]+$/, '');
          var slug = fold(term).replace(/[^a-z0-9]+/g, '-');
          var twin = byId['gloss:' + slug];
          add({
            id: 'pgloss:' + slug, kind: 'gloss', title: term, sub: 'Exam packet terms',
            labs: twin ? twin.labs.slice() : [], body: def, ddHtml: esc(def)
          });
        });
        return;
      }
      page.querySelectorAll('h2').forEach(function (h2) {
        if (h2.closest('.band')) return;
        var box = doc.createElement('div');
        box.className = 'pk';
        var node = h2;
        while (node) {
          if (node !== h2 && node.nodeType === 1 && (node.tagName === 'H2' || node.tagName === 'H1')) break;
          box.appendChild(node.cloneNode(true));
          node = node.nextSibling;
        }
        var title = textOf(h2), labs = pageLabs.slice();
        var lm = /\(Lab (\d)\)/.exec(title);
        if (lm) labs = [+lm[1] - 1];
        add({
          id: 'pk:' + (n++), kind: 'packet', title: title, sub: 'Exam packet · ' + pageTitle, labs: labs,
          body: textOf(box), el: box, hasFix: !!box.querySelector('.fix')
        });
      });
    });
  }

  function buildFromPractice() {
    var labIdx = function (name) {
      for (var i = 0; i < (window.LABS || []).length; i++) if (LABS[i].name === name) return i;
      return -1;
    };
    (window.STATIONS || []).forEach(function (s) {
      var li = labIdx(s.lab);
      (s.tasks || []).forEach(function (t, j) {
        add({
          id: 'st:' + s.id + ':' + j, kind: 'station', practice: true, title: t.q,
          sub: 'Practice station ' + s.id.toUpperCase() + ' · ' + s.title, labs: li >= 0 ? [li] : [],
          body: [t.q, t.a, (t.pts || []).join(' '), s.title, s.setup, t.cap || ''].join(' '),
          station: s, task: j, src: t.img ? 'img/' + t.img : null
        });
      });
    });
    (window.QUESTIONS || []).forEach(function (q) {
      var li = -1;
      (window.LABS || []).forEach(function (l, i) { if (l.topics.indexOf(q.topic) >= 0) li = i; });
      add({
        id: 'mc:' + q.id, kind: 'mcq', practice: true, title: q.q, sub: 'Multiple choice · ' + q.topic,
        labs: li >= 0 ? [li] : [], body: q.q + ' ' + q.a + ' ' + (q.why || ''), q: q
      });
    });
  }

  // ---------- index ----------
  var post = {}, vocab = [], byFirst = {}, df = {}, N = 0;
  function buildIndex() {
    cards.forEach(function (c) {
      if (c.noIndex) return;
      var seen = {};
      tokens(c.title).forEach(function (t) { seen[t] = 3; });
      tokens(c.body).forEach(function (t) { if (!seen[t]) seen[t] = 1; });
      Object.keys(seen).forEach(function (t) {
        (post[t] || (post[t] = [])).push(c.idx, seen[t]);
      });
    });
    vocab = Object.keys(post).sort();
    vocab.forEach(function (t) {
      df[t] = post[t].length / 2;
      (byFirst[t[0]] || (byFirst[t[0]] = [])).push(t);
    });
    N = cards.length;
  }
  function idf(t) { return Math.log(1 + N / (df[t] || 1)); }

  function lowerBound(arr, x) {
    var lo = 0, hi = arr.length;
    while (lo < hi) { var m = (lo + hi) >> 1; if (arr[m] < x) lo = m + 1; else hi = m; }
    return lo;
  }
  function editDist(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    var prev2 = null, prev = [], cur, i, j;
    for (j = 0; j <= b.length; j++) prev[j] = j;
    for (i = 1; i <= a.length; i++) {
      cur = [i];
      var rowMin = i;
      for (j = 1; j <= b.length; j++) {
        var cost = a[i - 1] === b[j - 1] ? 0 : 1;
        var v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
        if (prev2 && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, prev2[j - 2] + 1);
        cur[j] = v;
        if (v < rowMin) rowMin = v;
      }
      if (rowMin > max) return max + 1;
      prev2 = prev; prev = cur;
    }
    return prev[b.length];
  }
  var expCache = {};
  function expand(w) {
    if (expCache[w]) return expCache[w];
    var out = [];
    if (post[w]) out.push([w, 1]);
    if (w.length >= 3 || /\d/.test(w)) {
      for (var i = lowerBound(vocab, w); i < vocab.length && vocab[i].indexOf(w) === 0; i++) {
        if (vocab[i] !== w) out.push([vocab[i], w.length >= 4 ? 0.8 : 0.6]);
      }
    }
    if (w.length >= 5 || (w.length === 4 && !out.length)) {
      var max = w.length >= 8 ? 2 : 1;
      (byFirst[w[0]] || []).forEach(function (t) {
        if (t === w || t.indexOf(w) === 0) return;
        if (editDist(w, t, max) <= max) out.push([t, 0.5]);
      });
    }
    return (expCache[w] = out);
  }

  // query → terms; each term has alternatives (synonyms), each alternative is a list of words
  var synSingle = {}, synPhrase = [];
  SYN.forEach(function (g, gi) {
    var toks = g.map(function (s) { return tokens(s, true); });
    toks.forEach(function (t) {
      if (t.length === 1) synSingle[t[0]] = gi;
      else synPhrase.push({ words: t, g: gi });
    });
    SYN[gi] = toks;
  });
  synPhrase.sort(function (a, b) { return b.words.length - a.words.length; });

  function parse(q) {
    var toks = words(q).map(stem);
    var content = toks.filter(function (t) { return !STOP[t]; });
    if (!content.length) content = toks;
    var terms = [], i = 0;
    while (i < content.length) {
      var hit = null;
      for (var p = 0; p < synPhrase.length; p++) {
        var ph = synPhrase[p].words, ok = true;
        for (var k = 0; k < ph.length; k++) if (content[i + k] !== ph[k]) { ok = false; break; }
        if (ok) { hit = synPhrase[p]; break; }
      }
      if (hit) {
        terms.push(mkTerm(hit.words, hit.g));
        i += hit.words.length;
      } else {
        terms.push(mkTerm([content[i]], synSingle[content[i]]));
        i++;
      }
    }
    return terms;
  }
  function mkTerm(ws, g) {
    var alts = [{ words: ws, w: 1 }];
    if (g != null) SYN[g].forEach(function (o) {
      if (o.join(' ') !== ws.join(' ')) alts.push({ words: o, w: 0.85 });
    });
    return { alts: alts };
  }

  function wordScores(w, hits) {
    var m = {};
    expand(w).forEach(function (e) {
      var t = e[0], p = post[t], base = e[1] * idf(t);
      for (var i = 0; i < p.length; i += 2) {
        var s = base * p[i + 1];
        if (!(m[p[i]] >= s)) m[p[i]] = s;
      }
      hits[t] = 1;
    });
    return m;
  }
  function termScores(term, hits) {
    var best = {};
    term.alts.forEach(function (alt) {
      var maps = alt.words.map(function (w) { return wordScores(w, hits); });
      Object.keys(maps[0]).forEach(function (ci) {
        var s = 0;
        for (var k = 0; k < maps.length; k++) { if (maps[k][ci] == null) return; s += maps[k][ci]; }
        s *= alt.w;
        if (!(best[ci] >= s)) best[ci] = s;
      });
    });
    return best;
  }

  function search(q, any, filter) {
    var terms = parse(q), hits = {};
    if (!terms.length) return { list: [], hits: hits, partial: false };
    var maps = terms.map(function (t) { return termScores(t, hits); });
    var total = {}, count = {};
    maps.forEach(function (m) {
      Object.keys(m).forEach(function (ci) { total[ci] = (total[ci] || 0) + m[ci]; count[ci] = (count[ci] || 0) + 1; });
    });
    var need = any ? 1 : terms.length, partial = false;
    var ids = Object.keys(total).filter(function (ci) { return count[ci] >= need && filter(cards[ci]); });
    if (!ids.length && !any && terms.length > 1) {
      partial = true;
      ids = Object.keys(total).filter(function (ci) { return filter(cards[ci]); });
    }
    var fq = fold(q).replace(/[^a-z0-9]+/g, ' ').trim();
    var list = ids.map(function (ci) {
      var c = cards[ci], s = total[ci];
      if (partial || any) s *= count[ci] / terms.length;
      if (!any && fq.length > 2) {
        if (c.ftitle.indexOf(fq) >= 0) s += 4;
        else if (c.fbody.indexOf(fq) >= 0) s += 1.5;
        if (c.kind === 'gloss' && fold(c.title).indexOf(fq) === 0) s += 6;
      }
      return { c: c, s: s * (PRIOR[c.kind] || 1) };
    });
    list.sort(function (a, b) { return b.s - a.s; });
    // hide a worksheet page when one of its answered questions is already above it
    var seenArt = {};
    list = list.filter(function (r) {
      if (r.c.kind === 'ans') { seenArt[r.c.el.id] = 1; return true; }
      if (r.c.kind === 'sheet') return !seenArt[r.c.el.id];
      return true;
    });
    return { list: list.map(function (r) { return r.c; }), hits: hits, partial: partial };
  }

  // ---------- highlighting ----------
  var WORD_RE = /[A-Za-z0-9À-ɏ⁰-₟]+/g;
  function isHit(word, hits) { return !!hits[stem(fold(word).replace(/[^a-z0-9]/g, ''))]; }
  function markText(s, hits) {
    var out = '', last = 0, m;
    WORD_RE.lastIndex = 0;
    while ((m = WORD_RE.exec(s))) {
      if (isHit(m[0], hits)) {
        out += esc(s.slice(last, m.index)) + '<mark>' + esc(m[0]) + '</mark>';
        last = m.index + m[0].length;
      }
    }
    return out + esc(s.slice(last));
  }
  function snippet(body, hits, len) {
    len = len || 180;
    var m, at = -1;
    WORD_RE.lastIndex = 0;
    while ((m = WORD_RE.exec(body))) { if (isHit(m[0], hits)) { at = m.index; break; } }
    var start = at < 0 ? 0 : Math.max(0, at - 60);
    if (start > 0) { var sp = body.indexOf(' ', start); if (sp > 0 && sp < at) start = sp + 1; }
    var s = body.slice(start, start + len);
    if (start + len < body.length) s = s.replace(/\s+\S*$/, '') + '…';
    return (start > 0 ? '…' : '') + markText(s, hits);
  }
  function markDom(root, hits) {
    if (!Object.keys(hits).length) return;
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), nodes = [], n;
    while ((n = walker.nextNode())) if (n.parentNode.tagName !== 'MARK' && !n.parentNode.closest('svg')) nodes.push(n);
    nodes.forEach(function (t) {
      var s = t.data, html = markText(s, hits);
      if (html.indexOf('<mark>') < 0) return;
      var span = document.createElement('span');
      span.innerHTML = html;
      var frag = document.createDocumentFragment();
      while (span.firstChild) frag.appendChild(span.firstChild);
      t.parentNode.replaceChild(frag, t);
    });
  }

  // ---------- state & UI ----------
  var st = { q: '', lab: -1, kind: 'all', preset: null, shown: 40 };
  var lastHits = {};

  function filterFn() {
    var kinds = null;
    KIND_FILTERS.forEach(function (k) { if (k[0] === st.kind) kinds = k[2]; });
    return function (c) {
      if (c.kind === 'quick') return false;
      if (c.practice && !practiceOn) return false;
      if (kinds && kinds.indexOf(c.kind) < 0) return false;
      if (st.lab >= 0 && c.labs.length && c.labs.indexOf(st.lab) < 0) return false;
      if (st.lab >= 0 && !c.labs.length && c.kind !== 'cheat' && c.kind !== 'packet') return false;
      return true;
    };
  }

  function labDot(c) {
    return c.labs.slice(0, 2).map(function (l) {
      return '<span class="dot" style="background:' + LAB_COLORS[l] + '" title="' + esc(LAB_SHORT[l]) + '"></span>';
    }).join('');
  }

  function renderChips() {
    var labs = $('labs');
    labs.innerHTML = '<button data-lab="-1" class="' + (st.lab < 0 ? 'on' : '') + '">All labs</button>' +
      LAB_SHORT.map(function (n, i) {
        return '<button data-lab="' + i + '" class="' + (st.lab === i ? 'on' : '') + '"><span class="dot" style="background:' +
          LAB_COLORS[i] + '"></span>' + esc(n) + '</button>';
      }).join('');
    $('kinds').innerHTML = KIND_FILTERS.filter(function (k) { return practiceOn || k[0] !== 'practice'; }).map(function (k) {
      return '<button data-kind="' + k[0] + '" class="' + (st.kind === k[0] ? 'on' : '') + '">' + esc(k[1]) + '</button>';
    }).join('');
  }

  function renderStart() {
    $('what').innerHTML = WHAT.map(function (w, i) { return '<button data-what="' + i + '">' + esc(w[0]) + '</button>'; }).join('');
    var rows = binderDoc ? binderDoc.querySelectorAll('#quick table.qt tbody tr') : [];
    var html = '', lab = -1, open = false;
    Array.prototype.forEach.call(rows, function (tr) {
      if (tr.classList.contains('ql')) {
        var name = textOf(tr);
        if (/don.t know a word/i.test(name)) return;
        if (open) html += '</div>';
        lab = LAB_SHORT.length; // updated below by order
        html += '<div class="qgroup"><div class="label">' + esc(name) + '</div>';
        open = true;
        return;
      }
      var label = textOf(tr.cells[0]);
      if (/^Glossary/.test(label)) return;
      if (!open) { html += '<div class="qgroup"><div class="label">Any lab</div>'; open = true; }
      html += '<button class="qrow" data-qrow="' + esc(label) + '">' + esc(label) + '<span>›</span></button>';
    });
    if (open) html += '</div>';
    $('quick').innerHTML = html;
    // assign labs to groups by their order in the table (Any lab first, then the 9 labs)
    var groups = $('quick').querySelectorAll('.qgroup');
    groups.forEach(function (g, gi) {
      var li = gi - 1;
      g.querySelectorAll('.qrow').forEach(function (b) { b.setAttribute('data-lab', li); });
      if (li >= 0 && li < LAB_COLORS.length) g.style.setProperty('--lab', LAB_COLORS[li]);
    });
    $('practice').checked = practiceOn;
  }

  function cardRow(c, hits) {
    var thumb = c.src ? '<img class="thumb" loading="lazy" src="' + esc(c.src) + '" alt="">' : '';
    var title = markText(c.title, hits);
    var snip = c.kind === 'pic' ? '' : snippet(c.body, hits);
    return '<button class="res k-' + c.kind + '" data-open="' + esc(c.id) + '">' + thumb +
      '<div class="rt"><div class="rk">' + labDot(c) + '<span>' + esc(KIND[c.kind]) + '</span>' +
      (c.hasChk ? '<span class="warn">⚠ has a correction</span>' : '') +
      (c.hasFix ? '<span class="fixed">✓ corrected answers</span>' : '') + '</div>' +
      '<div class="rh">' + title + '</div>' +
      (snip ? '<div class="rs">' + snip + '</div>' : '') +
      '<div class="rsub">' + esc(trunc(c.sub || '', 90)) + '</div></div></button>';
  }
  function picTile(c, hits) {
    return '<button class="tile" data-open="' + esc(c.id) + '"><img loading="lazy" src="' + esc(c.src) + '" alt="' + esc(c.title) + '">' +
      '<span>' + markText(trunc(c.title, 70), hits || {}) + '</span></button>';
  }

  function render() {
    renderChips();
    var q = st.preset ? st.preset.q : st.q.trim();
    var res = $('results'), start = $('start'), status = $('status');
    $('clear').hidden = !st.q;
    var filter = filterFn();
    if (!q && st.lab < 0 && st.kind === 'all') {
      start.hidden = false; res.hidden = true; status.innerHTML = ''; lastHits = {};
      return;
    }
    start.hidden = true; res.hidden = false;
    var list, hits = {}, partial = false;
    if (q) {
      var r = search(q, !!st.preset, filter);
      list = r.list; hits = r.hits; partial = r.partial;
    } else {
      list = cards.filter(filter).filter(function (c) {
        return st.kind !== 'all' || c.kind === 'cheat' || c.kind === 'packet' || c.kind === 'pic';
      });
      if (st.kind === 'gloss') list.sort(function (a, b) { return a.ftitle < b.ftitle ? -1 : 1; });
    }
    lastHits = hits;
    var s = '';
    if (st.preset) s += '<span class="preset">Station: <b>' + esc(st.preset.label) + '</b> <button class="x small" id="unpreset" aria-label="Clear">×</button></span> ';
    s += list.length + ' result' + (list.length === 1 ? '' : 's');
    if (st.lab >= 0) s += ' in ' + esc(LAB_SHORT[st.lab]);
    if (partial) s += ' · <span class="warn">no page has every word; showing closest matches</span>';
    status.innerHTML = s;

    var html = '';
    if (!list.length) {
      html = '<p class="empty">Nothing found. Try one key word, check the spelling, or set the lab filter back to All labs.</p>';
    } else if (st.kind === 'pic') {
      html = '<div class="grid">' + list.map(function (c) { return picTile(c, hits); }).join('') + '</div>';
    } else {
      var pics = st.kind === 'all' ? list.filter(function (c) { return c.kind === 'pic'; }).slice(0, 10) : [];
      var rest = st.kind === 'all' ? list.filter(function (c) { return c.kind !== 'pic'; }) : list;
      if (pics.length) html += '<div class="label">Pictures</div><div class="strip">' + pics.map(function (c) { return picTile(c, hits); }).join('') + '</div>';
      html += rest.slice(0, st.shown).map(function (c) { return cardRow(c, hits); }).join('');
      if (rest.length > st.shown) html += '<button class="ghost more" id="more">Show more (' + (rest.length - st.shown) + ')</button>';
    }
    res.innerHTML = html;
  }

  // ---------- detail ----------
  function cloneEl(el) {
    var c = document.importNode(el, true);
    c.removeAttribute('id');
    c.querySelectorAll('[id]').forEach(function (n) { n.removeAttribute('id'); });
    c.querySelectorAll('a[href^="#"]').forEach(function (a) {
      a.setAttribute('data-bid', a.getAttribute('href').slice(1));
      a.setAttribute('href', 'javascript:void 0');
    });
    c.querySelectorAll('img').forEach(function (i) { i.setAttribute('loading', 'lazy'); i.classList.add('zoomable'); });
    return c;
  }
  var LEGEND = '<div class="legend"><span class="ans">Your handwritten answer</span><span class="chk">⚠ Check: likely correction</span></div>';

  function renderDetail(c) {
    var d = $('dbody'), html = '', focusSel = null, elToClone = null;
    $('dcrumb').innerHTML = labDot(c) + esc(KIND[c.kind]) + (c.labs.length ? ' · ' + esc(c.labs.map(function (l) { return LAB_SHORT[l]; }).join(', ')) : '');
    if (c.kind === 'gloss') {
      html = '<h1>' + esc(c.title) + '</h1><p class="sub">' + esc(c.sub) + '</p><div class="gdef">' + c.ddHtml + '</div>';
    } else if (c.kind === 'cheat') {
      html = '<p class="sub">Cheat sheet · ' + esc(c.sub) + '</p>';
      elToClone = c.el;
    } else if (c.kind === 'packet') {
      html = '<p class="sub">' + esc(c.sub) + '</p>' +
        (c.hasFix ? '<div class="legend"><span class="fixnote">FIXED = corrected version of a worksheet answer</span></div>' : '');
      elToClone = c.el;
    } else if (c.kind === 'quick') {
      elToClone = c.el;
    } else if (c.kind === 'ans' || c.kind === 'sheet') {
      html = '<p class="sub">' + esc(c.sub) + '</p>' + LEGEND;
      elToClone = c.el; focusSel = c.focus || null;
    } else if (c.kind === 'pic') {
      html = '<figure class="big"><img class="zoomable" src="' + esc(c.src) + '" alt=""><figcaption>' + esc(c.title) + '</figcaption></figure>';
      var homes = c.homes || [];
      if (homes.length) {
        html += '<div class="label">Where this picture is</div>';
        homes.forEach(function (h) {
          var hc = byId[h.card];
          if (hc) html += '<button class="res" data-open="' + esc(hc.id) + '" data-fig="' + esc(h.fig) + '"><div class="rt"><div class="rk">' + labDot(hc) +
            '<span>' + esc(KIND[hc.kind]) + '</span></div><div class="rh">' + esc(hc.title) + '</div><div class="rsub">' + esc(hc.sub || '') + '</div></div></button>';
        });
      }
      var st2 = cards.filter(function (x) { return x.kind === 'station' && x.src === c.src && practiceOn; });
      if (st2.length) {
        html += '<div class="label">Practice tasks using this picture</div>' + st2.map(function (x) { return cardRow(x, {}); }).join('');
      }
    } else if (c.kind === 'station') {
      html = renderStation(c);
      focusSel = '.task.focus';
    } else if (c.kind === 'mcq') {
      var q = c.q;
      html = '<p class="sub">' + esc(c.sub) + '</p><h2 class="dq">' + esc(q.q) + '</h2><div class="mc-a">✓ ' + esc(q.a) + '</div>' +
        (q.why ? '<p class="why">' + esc(q.why) + '</p>' : '') +
        '<details><summary>Wrong choices</summary><ul>' + q.d.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></details>';
    }
    d.innerHTML = html;
    if (elToClone) {
      var cl = cloneEl(elToClone);
      cl.classList.add('bind');
      d.appendChild(cl);
      if (focusSel) { var f = cl.querySelector(focusSel); if (f) f.classList.add('focus'); }
    }
    // related
    if (c.kind === 'gloss' || c.kind === 'cheat' || c.kind === 'packet' || c.kind === 'ans' || c.kind === 'mcq' || c.kind === 'station') {
      var rel = search(c.kind === 'gloss' ? c.title : c.title.split(/[?:.(]/)[0], false, function (x) {
        return x !== c && x.kind !== 'quick' && x.kind !== 'pic' && (practiceOn || !x.practice) && !(x.kind === 'sheet');
      });
      var items = rel.list.slice(0, 6);
      if (items.length) {
        d.insertAdjacentHTML('beforeend', '<div class="label rel">Related</div>' + items.map(function (x) { return cardRow(x, rel.hits); }).join(''));
      }
    }
    markDom(d.querySelector('.bind') || d, lastHits);
    if (c.kind === 'gloss') markDom(d.querySelector('.gdef'), lastHits);
    window.scrollTo(0, 0);
    var target = (focusSel && d.querySelector('.focus')) || (c.openFig != null && d.querySelector('[data-fig="' + c.openFig + '"]'));
    if (target) {
      target.classList.add('focus');
      setTimeout(function () { target.scrollIntoView({ block: 'center' }); }, 30);
    } else {
      var m = d.querySelector('.bind mark');
      if (m && c.kind !== 'cheat' && c.kind !== 'packet') setTimeout(function () { m.scrollIntoView({ block: 'center' }); }, 30);
    }
  }

  function renderStation(c) {
    var s = c.station, h = '<p class="sub">Practice station ' + esc(s.id.toUpperCase()) + ' · predicted, not the real exam</p>' +
      '<h1>' + esc(s.title) + '</h1><p class="hint">' + esc(s.setup || '') + '</p>';
    s.tasks.forEach(function (t, j) {
      h += '<div class="task' + (j === c.task ? ' focus' : '') + '"><div class="tq"><span class="tk">' + esc(t.k || '') + '</span>' + esc(t.q) + '</div>';
      if (t.img) h += '<figure><img class="zoomable" loading="lazy" src="img/' + esc(t.img) + '" alt="">' + (t.cap ? '<figcaption>' + esc(t.cap) + '</figcaption>' : '') + '</figure>';
      if (t.table) {
        h += '<div class="scroll"><table><tr>' + t.table.head.map(function (x) { return '<th>' + esc(x) + '</th>'; }).join('') + '</tr>' +
          t.table.rows.map(function (r) { return '<tr>' + r.map(function (x) { return '<td>' + esc(x) + '</td>'; }).join('') + '</tr>'; }).join('') + '</table></div>';
      }
      if (t.graph) {
        var g = t.graph;
        h += '<p class="hint">Graph: ' + esc(g.type || '') + ' · title "' + esc(g.title || '') + '" · x: ' + esc(g.xl || '') + ' · y: ' + esc(g.yl || '') +
          (g.ymin != null ? ' (' + g.ymin + ' to ' + g.ymax + ', step ' + g.ystep + ')' : '') + '</p>';
      }
      h += '<div class="ma"><div class="label">Model answer</div>' + esc(t.a) + '</div>';
      if (t.pts && t.pts.length) h += '<ul class="pts">' + t.pts.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') + '</ul>';
      h += '</div>';
    });
    return h;
  }

  var homeScroll = 0;
  function openCard(id, push, fig) {
    var c = byId[id];
    if (!c) return;
    c.openFig = fig != null ? fig : null;
    if (push !== false) {
      if ($('detail').hidden) homeScroll = window.scrollY;
      history.pushState({ card: id, fig: c.openFig }, '', '#' + encodeURIComponent(id));
    }
    $('home').hidden = true;
    $('detail').hidden = false;
    renderDetail(c);
  }
  function closeDetail() {
    $('detail').hidden = true;
    $('home').hidden = false;
    window.scrollTo(0, homeScroll);
  }
  window.addEventListener('popstate', function (e) {
    if (e.state && e.state.card) openCard(e.state.card, false, e.state.fig);
    else closeDetail();
  });

  // ---------- events ----------
  var timer = null;
  function onInput() {
    st.q = $('q').value;
    st.preset = null;
    st.shown = 40;
    clearTimeout(timer);
    timer = setTimeout(render, 110);
  }
  function wire() {
    $('q').addEventListener('input', onInput);
    $('q').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { $('q').blur(); }
      if (e.key === 'Escape') { $('q').value = ''; onInput(); }
    });
    $('clear').addEventListener('click', function () { $('q').value = ''; onInput(); $('q').focus(); });
    document.addEventListener('keydown', function (e) {
      if (e.key === '/' && document.activeElement !== $('q') && !$('home').hidden) { e.preventDefault(); $('q').focus(); }
      if (e.key === 'Escape' && !$('detail').hidden) history.back();
    });
    $('back').addEventListener('click', function () {
      if (history.state && history.state.card) history.back(); else closeDetail();
    });
    $('practice').addEventListener('change', function () {
      practiceOn = this.checked;
      localStorage.setItem('lookup.practice', practiceOn ? '1' : '0');
      if (!practiceOn && st.kind === 'practice') st.kind = 'all';
      render();
    });
    document.addEventListener('click', function (e) {
      var t = e.target.closest('button, a, img');
      if (!t) return;
      if (t.id === 'more') { st.shown += 60; render(); return; }
      if (t.id === 'unpreset') { st.preset = null; st.lab = -1; st.kind = 'all'; render(); return; }
      if (t.matches('img.zoomable')) { t.classList.toggle('zoomed'); return; }
      var v;
      if ((v = t.getAttribute('data-open'))) { openCard(v, true, t.getAttribute('data-fig')); return; }
      if ((v = t.getAttribute('data-bid'))) {
        var cid = binderIdToCard[v];
        if (cid) openCard(cid);
        return;
      }
      if ((v = t.getAttribute('data-lab')) != null && t.closest('#labs')) {
        st.lab = +v; st.shown = 40; render(); return;
      }
      if ((v = t.getAttribute('data-kind'))) { st.kind = v; st.shown = 40; render(); return; }
      if ((v = t.getAttribute('data-what')) != null) {
        var w = WHAT[+v];
        st.preset = { label: w[0], q: w[1] }; st.kind = w[2] || 'all'; st.q = ''; $('q').value = ''; st.shown = 40;
        render(); window.scrollTo(0, 0); return;
      }
      if ((v = t.getAttribute('data-qrow'))) {
        var key = Object.keys(QUICK_Q).filter(function (k) { return v.indexOf(k) === 0; })[0];
        st.preset = { label: v, q: key ? QUICK_Q[key] : v };
        st.lab = +t.getAttribute('data-lab'); st.kind = 'all'; st.q = ''; $('q').value = ''; st.shown = 40;
        render(); window.scrollTo(0, 0);
      }
    });
  }

  // ---------- offline ----------
  function netStatus() {
    var el = $('net');
    if (location.protocol === 'app:') { el.textContent = 'BUILT-IN NOTES ✓'; return; }
    var saved = localStorage.getItem('lookup.saved') === '1';
    el.textContent = navigator.onLine ? (saved ? 'SAVED OFFLINE ✓' : 'ONLINE') : (saved ? 'OFFLINE · SAVED COPY' : 'OFFLINE');
  }
  function registerSW() {
    if (!('serviceWorker' in navigator) || location.protocol === 'file:' || location.protocol === 'app:') return;
    // When an updated version finishes downloading, reload once so the new notes and code show right away.
    var hadController = !!navigator.serviceWorker.controller, reloaded = false;
    navigator.serviceWorker.addEventListener('controllerchange', function () {
      if (hadController && !reloaded) { reloaded = true; location.reload(); }
    });
    navigator.serviceWorker.register('sw.js').then(function () {
      return navigator.serviceWorker.ready;
    }).then(function () {
      navigator.serviceWorker.addEventListener('message', function (e) {
        if (e.data === 'cached') { localStorage.setItem('lookup.saved', '1'); netStatus(); }
      });
      if (navigator.serviceWorker.controller) navigator.serviceWorker.controller.postMessage('status');
      else setTimeout(function () { if (navigator.serviceWorker.controller) navigator.serviceWorker.controller.postMessage('status'); }, 1500);
    }).catch(function () {});
  }
  window.addEventListener('online', netStatus);
  window.addEventListener('offline', netStatus);

  // ---------- boot ----------
  function boot() {
    netStatus();
    wire();
    $('status').textContent = 'Loading notes…';
    var get = function (url) {
      return fetch(url).then(function (r) {
        if (!r.ok) throw new Error(url + ' HTTP ' + r.status);
        return r.text();
      });
    };
    var packetHtml = get('packet.html').catch(function () { return null; });
    get('binder.html').then(function (html) {
      return packetHtml.then(function (ph) { return [html, ph]; });
    }).then(function (pair) {
      var html = pair[0], t0 = performance.now();
      var parser = new DOMParser();
      buildFromBinder(parser.parseFromString(html, 'text/html'));
      if (pair[1]) buildFromPacket(parser.parseFromString(pair[1], 'text/html'));
      buildFromPractice();
      buildIndex();
      window.LOOKUP = { cards: cards, search: search, ms: Math.round(performance.now() - t0) };
      renderStart();
      $('status').textContent = '';
      var pq = new URLSearchParams(location.search).get('q');
      if (pq) { $('q').value = pq; st.q = pq; }
      render();
      var h = decodeURIComponent(location.hash.slice(1));
      if (h && byId[h]) { history.replaceState(null, '', location.pathname); openCard(h); }
      if (matchMedia('(pointer:fine)').matches) $('q').focus();
    }).catch(function (e) {
      $('status').innerHTML = '<span class="warn">Could not load the notes (' + esc(e.message) + '). Connect to the internet once and reload.</span>';
    });
    registerSW();
  }
  boot();
})();
