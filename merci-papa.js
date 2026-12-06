// merci-papa.js — module « MERCI PAPA ❤ » pour la PWA voyageurs (vanilla JS, aucune dépendance).
// v2 (appli v1.15) : 6 modèles de carte tirés au hasard (jamais un des deux derniers),
// couleurs, petites phrases, titres et messages WhatsApp variés (sans répéter les derniers).
// Polices : Caveat 700 et Nunito 600/800/900 (Google Fonts) chargées par la page.
//
// Usage :
//   const photos = MerciPapa.photosFrom(S);                              // souvenirs avec photo, du plus récent au plus ancien
//   const canvas = await MerciPapa.makeCard(chosen, S.trip, { again });  // 1 à 4 photos ; again = « une autre carte » (pas d'événement)
//   const text   = MerciPapa.defaultMessage(chosen, S.trip);             // un message différent à chaque fois
//   const r      = await MerciPapa.send(blob, text, S.trip);             // À APPELER DANS UN CLIC
//   MerciPapa.onEvent = ev => …                                           // 1 événement par carte créée (pas pour « une autre »)
//   r = 'shared' | 'cancelled' | 'fallback'
(function (g) {
  const fmtD = d => d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
  const city = p => (p || 'Pologne').split(/ · |, /)[0];
  const isIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  // Photos de la base (liens sécurisés Supabase) : crossOrigin pour que la carte puisse être exportée en image
  const load = src => new Promise((ok, ko) => { const i = new Image(); if (!/^(data|blob):/.test(src)) i.crossOrigin = 'anonymous'; i.onload = () => ok(i); i.onerror = ko; i.src = src; });
  const R = Math.random, pick = a => a[Math.floor(R() * a.length)], rr = (a, b) => a + R() * (b - a);
  const ls = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
  // Tirage au hasard sans reprendre un des `keep` derniers
  function fresh(key, n, keep) {
    const recent = (ls.get(key) || []).filter(i => i < n), avoid = recent.slice(-Math.min(keep, n - 1));
    const i = pick([...Array(n).keys()].filter(j => !avoid.includes(j)));
    ls.set(key, [...recent, i].slice(-20)); return i;
  }

  function photosFrom(S) {
    return (S.exp || []).filter(e => e.photo).sort((a, b) => b.ts - a.ts)
      .map(e => ({ id: e.id, src: e.photo, city: city(e.place), place: e.place || '', date: new Date(e.ts) }));
  }
  const places = l => { const p = [...new Set(l.map(i => i.city))]; return p.length > 1 ? p.filter(c => c !== 'Pologne') : p; };
  function dateRange(l) {
    const d = l.map(i => i.date).sort((a, b) => a - b), a = d[0], b = d[d.length - 1];
    if (a.toDateString() === b.toDateString()) return fmtD(a);
    if (a.getMonth() === b.getMonth() && a.getFullYear() === b.getFullYear()) return `${a.getDate()} – ${fmtD(b)}`;
    return `${fmtD(a)} – ${fmtD(b)}`;
  }

  /* ---------- Couleurs : « Soleil de Cracovie » + deux tons de vacances ---------- */
  const C = { or: '#F28C38', sun: '#F6C453', cor: '#E25D5D', cream: '#FFF6E9', brown: '#3A2E2A', soft: '#7A655C', teal: '#2E8C83', sky: '#8EC5E8' };
  const THEMES = [{ a: C.cor, b: C.sun, c: C.or }, { a: C.or, b: C.sun, c: C.cor }, { a: C.teal, b: C.sun, c: C.cor }, { a: C.cor, b: C.sky, c: C.sun }, { a: C.or, b: C.teal, c: C.sun }];
  const warm = th => th.a === C.teal ? C.cor : th.a;   // couleur de titre toujours chaleureuse
  const TAGS = [
    'Sponsor officiel de nos vacances', 'Le meilleur papa de toute la Pologne', 'On pense fort à toi', 'Tu nous manques (un peu, on est en vacances !)',
    'Ici tout va bien, grâce à toi', 'Ta bourse est entre de bonnes mains… promis !', 'Avec tout notre amour', 'Mission vacances : réussie grâce à toi',
    'Un petit bout de Pologne rien que pour toi', 'Des bisous en zlotys et en euros', 'Le soleil brille, et ton cœur aussi', 'Tu es dans chaque souvenir',
    'Sans toi, pas de pierogis !', 'Une carte, mille mercis', 'Le plus généreux des papas', 'Souvenir garanti 100 % bonheur'
  ];
  const POL = ['Dziękujemy, Tato!', 'Pozdrowienia z Polski', 'Na zdrowie!', 'Kochamy Cię, Tato', 'Dziękuję!', 'Buziaki z Polski'];
  const TITLES = [p => `Merci ${p} ❤`, p => `Merci ${p} !`, p => `Merci mille fois, ${p}`, p => `Merci ${p} ❤`, p => `Un grand merci, ${p} !`];

  /* ---------- Petits outils de dessin ---------- */
  function cover(x, img, l, t, w, h) {
    const r = Math.max(w / img.width, h / img.height), sw = w / r, sh = h / r;
    x.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, l, t, w, h);
  }
  function rrect(x, l, t, w, h, r) { x.beginPath(); x.moveTo(l + r, t); x.arcTo(l + w, t, l + w, t + h, r); x.arcTo(l + w, t + h, l, t + h, r); x.arcTo(l, t + h, l, t, r); x.arcTo(l, t, l + w, t, r); x.closePath(); }
  function grid(n, l, t, w, h, G) {
    const b = n === 1 ? [[0, 0, 1, 1]] : n === 2 ? [[0, 0, .5, 1], [.5, 0, .5, 1]]
      : n === 3 ? [[0, 0, .6, 1], [.6, 0, .4, .5], [.6, .5, .4, .5]] : [[0, 0, .5, .5], [.5, 0, .5, .5], [0, .5, .5, .5], [.5, .5, .5, .5]];
    return b.map(([a, c, d, e]) => [l + a * w + (a ? G / 2 : 0), t + c * h + (c ? G / 2 : 0), d * w - (a ? G / 2 : 0) - (a + d < 1 ? G / 2 : 0), e * h - (c ? G / 2 : 0) - (c + e < 1 ? G / 2 : 0)]);
  }
  function heart(x, cx, cy, s, col) {
    x.save(); x.fillStyle = col; x.beginPath(); x.moveTo(cx, cy + s * .35);
    x.bezierCurveTo(cx - s * .9, cy - s * .25, cx - s * .4, cy - s * .85, cx, cy - s * .35);
    x.bezierCurveTo(cx + s * .4, cy - s * .85, cx + s * .9, cy - s * .25, cx, cy + s * .35); x.fill(); x.restore();
  }
  function fit(x, txt, font, max) { // réduit la police jusqu'à ce que le texte tienne
    let s = +font.match(/(\d+)px/)[1]; x.font = font;
    while (x.measureText(txt).width > max && s > 14) { s -= 2; x.font = font.replace(/\d+px/, s + 'px'); }
    return s;
  }
  function clip(x, txt, font, max) { x.font = font; let t = txt; while (x.measureText(t).width > max && t.length > 4) t = t.slice(0, -2); return t === txt ? t : t + '…'; }
  function sunburst(x, cx, cy, r, col, n) {
    x.save(); x.fillStyle = col; x.translate(cx, cy);
    for (let i = 0; i < n; i++) { x.rotate(Math.PI * 2 / n); x.beginPath(); x.moveTo(r * .55, -r * .12); x.lineTo(r * 1.25, 0); x.lineTo(r * .55, r * .12); x.fill(); }
    x.beginPath(); x.arc(0, 0, r * .5, 0, 7); x.fill(); x.restore();
  }
  function stamp(x, cx, cy, rot, th, label, bg) {
    const sw = 200, sh = 240; x.save(); x.translate(cx, cy); x.rotate(rot); x.translate(-sw / 2, -sh / 2);
    x.fillStyle = '#fff'; x.shadowColor = '#0004'; x.shadowBlur = 12; x.fillRect(0, 0, sw, sh); x.shadowBlur = 0; x.shadowColor = 'transparent';
    x.fillStyle = bg; // dentelure
    for (let i = 0; i <= sw; i += 20) { x.beginPath(); x.arc(i, 0, 6, 0, 7); x.arc(i, sh, 6, 0, 7); x.fill(); }
    for (let i = 0; i <= sh; i += 20) { x.beginPath(); x.arc(0, i, 6, 0, 7); x.arc(sw, i, 6, 0, 7); x.fill(); }
    x.fillStyle = th.b; x.fillRect(16, 16, sw - 32, (sh - 32) / 2); x.fillStyle = th.c; x.fillRect(16, 16 + (sh - 32) / 2, sw - 32, (sh - 32) / 2);
    sunburst(x, sw / 2, 84, 40, '#ffffff99', 12); heart(x, sw / 2, 88, 56, warm(th) === th.c ? C.brown : warm(th));
    x.fillStyle = C.brown; x.textAlign = 'center'; x.textBaseline = 'alphabetic';
    x.font = '800 20px Nunito'; x.fillText('1 MERCI', sw / 2, sh - 72); x.font = '900 32px Nunito'; x.fillText(label, sw / 2, sh - 38); x.restore();
  }
  function postmark(x, cx, cy, rot, cityName, date, col, waves = true) {
    x.save(); x.translate(cx, cy); x.rotate(rot); x.strokeStyle = x.fillStyle = col; x.lineWidth = 5;
    x.beginPath(); x.arc(0, 0, 92, 0, 7); x.stroke(); x.beginPath(); x.arc(0, 0, 70, 0, 7); x.stroke();
    const name = cityName.toUpperCase(); x.textAlign = 'center'; x.textBaseline = 'middle'; fit(x, name, '900 24px Nunito', 120); x.fillText(name, 0, -18);
    x.font = '800 22px Nunito'; x.fillText(date.toLocaleDateString('fr-FR'), 0, 18);
    if (waves) for (let k = 0; k < 4; k++) { x.beginPath(); for (let i = 0; i <= 200; i += 10) x.lineTo(100 + i, -36 + k * 24 + Math.sin(i / 16) * 8); x.stroke(); }
    x.restore();
  }
  // Rosace façon wycinanki (papier découpé polonais)
  function rosette(x, cx, cy, r, cols, petals = 8) {
    x.save(); x.translate(cx, cy);
    [[1, cols[0]], [.72, cols[1]], [.46, cols[2]]].forEach(([k, col], j) => {
      x.fillStyle = col; x.save(); if (j === 1) x.rotate(Math.PI / petals);
      for (let i = 0; i < petals; i++) { x.rotate(Math.PI * 2 / petals); x.beginPath(); x.ellipse(0, -r * k * .55, r * k * .2, r * k * .5, 0, 0, 7); x.fill(); }
      x.restore();
    });
    x.fillStyle = cols[3] || cols[0]; x.beginPath(); x.arc(0, 0, r * .2, 0, 7); x.fill();
    x.fillStyle = cols[1]; x.beginPath(); x.arc(0, 0, r * .09, 0, 7); x.fill(); x.restore();
  }
  function leaf(x, cx, cy, len, rot, col) { x.save(); x.translate(cx, cy); x.rotate(rot); x.fillStyle = col; x.beginPath(); x.ellipse(0, -len / 2, len * .2, len / 2, 0, 0, 7); x.fill(); x.restore(); }
  function tape(x, cx, cy, w, rot, col) {
    x.save(); x.translate(cx, cy); x.rotate(rot); x.globalAlpha = .85; x.fillStyle = col; x.beginPath();
    x.moveTo(-w / 2, -22); for (let i = 0; i <= 6; i++) x.lineTo(w / 2 + (i % 2 ? 6 : 0), -22 + i * 44 / 6);
    for (let i = 6; i >= 0; i--) x.lineTo(-w / 2 - (i % 2 ? 6 : 0), -22 + i * 44 / 6); x.fill();
    x.globalAlpha = .25; x.fillStyle = '#fff'; for (let i = -w / 2 + 10; i < w / 2 - 10; i += 26) x.fillRect(i, -22, 10, 44); x.restore();
  }
  function polaroid(x, img, cx, cy, w, rot, caption) {
    const h = w * 1.18, pad = w * .06; x.save(); x.translate(cx, cy); x.rotate(rot);
    x.shadowColor = '#0005'; x.shadowBlur = 24; x.shadowOffsetY = 8; x.fillStyle = '#fffdf8'; x.fillRect(-w / 2, -h / 2, w, h); x.shadowColor = 'transparent';
    cover(x, img, -w / 2 + pad, -h / 2 + pad, w - 2 * pad, w - 2 * pad);
    if (caption) { x.fillStyle = C.brown; x.textAlign = 'center'; x.textBaseline = 'middle'; fit(x, caption, `700 ${Math.round(w * .11)}px Caveat`, w - 2 * pad); x.fillText(caption, 0, h / 2 - (h - w + pad) / 2); }
    x.restore();
  }

  /* ---------- Les 6 modèles ---------- */
  const TPL = [
    // 1. Classique : photos en mosaïque, rubans, timbre et tampon
    function classique(x, k) {
      const { W, th } = k; x.fillStyle = C.cream; x.fillRect(0, 0, W, k.H);
      const P = 48, AH = 985; grid(k.n, P, P, W - 2 * P, AH, 14).forEach((b, i) => cover(x, k.imgs[i], ...b));
      x.fillStyle = th.b; x.fillRect(0, P + AH + 18, W, 14); x.fillStyle = th.c; x.fillRect(0, P + AH + 32, W, 14);
      const by = P + AH + 64; x.textBaseline = 'top'; x.textAlign = 'left';
      x.fillStyle = warm(th); fit(x, k.title, '700 112px Caveat', 800); x.fillText(k.title, P, by);
      x.fillStyle = C.brown; x.fillText(clip(x, k.pl, '800 40px Nunito', 760), P, by + 140);
      x.fillStyle = C.soft; x.font = '600 32px Nunito'; x.fillText(k.dates, P, by + 194);
      x.fillStyle = C.brown; fit(x, k.tag, '700 54px Caveat', 740); x.fillText(k.tag, P, by + 244);
      x.fillStyle = warm(th); fit(x, `Gros bisous, ${k.who}`, '700 48px Caveat', 700); x.fillText(`Gros bisous, ${k.who}`, P, by + 306);
      stamp(x, 1040, by + 140, rr(.02, .08), th, 'POLSKA', C.cream);
      postmark(x, 880, by + 310, rr(-.25, -.1), k.last.city, k.last.date, '#3A2E2Aaa');
    },
    // 2. Polaroïds sur un grand soleil
    function polaroids(x, k) {
      const { W, H, th } = k, gr = x.createRadialGradient(W * .5, H * .25, 50, W * .5, H * .35, H);
      gr.addColorStop(0, C.sun); gr.addColorStop(.55, th.a === C.teal ? C.sun : C.or); gr.addColorStop(1, th.a); x.fillStyle = gr; x.fillRect(0, 0, W, H);
      x.save(); x.globalAlpha = .16; x.translate(W / 2, 380); x.fillStyle = '#fff';
      for (let i = 0; i < 24; i++) { x.rotate(Math.PI / 12); x.beginPath(); x.moveTo(0, 0); x.lineTo(-60, -1400); x.lineTo(60, -1400); x.fill(); } x.restore();
      rosette(x, 70, 70, 120, ['#ffffff55', '#ffffff33', '#ffffff66']); rosette(x, W - 70, 70, 120, ['#ffffff55', '#ffffff33', '#ffffff66']);
      const n = k.n, spots = n === 1 ? [[600, 480, 740, rr(-.05, .05)]] : n === 2 ? [[390, 480, 540, rr(-.12, -.05)], [820, 510, 540, rr(.04, .11)]]
        : n === 3 ? [[330, 285, 420, -.08], [870, 300, 420, .07], [600, 790, 420, rr(-.04, .04)]] : [[330, 290, 400, -.07], [870, 300, 400, .06], [340, 790, 400, .05], [860, 800, 400, -.06]];
      spots.forEach(([cx, cy, w, r], i) => { polaroid(x, k.imgs[i], cx, cy, w, r, k.list[i].city); tape(x, cx + Math.sin(r) * w * .6, cy - w * .6, w * .4, r + rr(-.15, .15), i % 2 ? th.b : C.cream); });
      const by = 1090; x.save(); x.shadowColor = '#0004'; x.shadowBlur = 20; x.fillStyle = C.cream; rrect(x, 40, by, W - 80, H - by - 40, 36); x.fill(); x.restore();
      x.textAlign = 'center'; x.textBaseline = 'top';
      x.fillStyle = warm(th); fit(x, k.title, '700 124px Caveat', W - 330); x.fillText(k.title, W / 2, by + 20);
      x.fillStyle = C.brown; fit(x, k.pol.toUpperCase(), '900 32px Nunito', W - 200); x.fillText(k.pol.toUpperCase(), W / 2, by + 164);
      x.fillStyle = C.soft; fit(x, `${k.pl} · ${k.dates}`, '600 30px Nunito', W - 200); x.fillText(`${k.pl} · ${k.dates}`, W / 2, by + 212);
      x.fillStyle = C.brown; fit(x, `${k.tag} — ${k.who}`, '700 52px Caveat', W - 180); x.fillText(`${k.tag} — ${k.who}`, W / 2, by + 262);
      heart(x, 125, by + 86, 64, th.c); heart(x, W - 125, by + 86, 64, th.c);
    },
    // 3. « Pozdrowienia z POLSKA » : les photos dans de grandes lettres rétro
    function lettres(x, k) {
      const { W, H, th } = k; x.fillStyle = C.cream; x.fillRect(0, 0, W, H);
      x.fillStyle = th.b + '30'; for (let i = 0; i < H; i += 90) x.fillRect(0, i, W, 45);
      x.textAlign = 'center'; x.textBaseline = 'alphabetic';
      x.fillStyle = warm(th); x.font = '700 104px Caveat'; x.fillText('Pozdrowienia z', W / 2, 180);
      const word = 'POLSKA', size = fit(x, word, '900 330px Nunito', W - 100), font = `900 ${size}px Nunito`, base = 560;
      const asc = x.measureText(word).actualBoundingBoxAscent || size * .72;
      x.lineJoin = 'round'; x.lineWidth = 10; x.strokeStyle = C.brown;
      x.fillStyle = th.c; x.fillText(word, W / 2 + 16, base + 16); x.strokeText(word, W / 2 + 16, base + 16);   // ombre rétro
      const o = document.createElement('canvas'); o.width = W; o.height = base + 40; const y = o.getContext('2d');
      grid(k.n, 40, base - asc - 10, W - 80, asc + 30, 0).forEach((b, i) => cover(y, k.imgs[i], ...b));
      y.globalCompositeOperation = 'destination-in'; y.font = font; y.textAlign = 'center'; y.fillText(word, W / 2, base);
      x.drawImage(o, 0, 0); x.strokeText(word, W / 2, base); o.width = o.height = 0;
      // bande de pellicule
      const fy = 640, fh = 300; x.fillStyle = C.brown; x.fillRect(0, fy, W, fh); x.fillStyle = C.cream;
      for (let i = 14; i < W; i += 46) { rrect(x, i, fy + 12, 24, 18, 4); x.fill(); rrect(x, i, fy + fh - 30, 24, 18, 4); x.fill(); }
      const fw = (W - 60 - (k.n - 1) * 16) / k.n; k.imgs.forEach((im, i) => cover(x, im, 30 + i * (fw + 16), fy + 46, fw, fh - 92));
      x.textBaseline = 'top';
      x.fillStyle = warm(th); fit(x, k.title, '700 136px Caveat', W - 140); x.fillText(k.title, W / 2, 985);
      x.fillStyle = C.brown; fit(x, k.tag, '700 58px Caveat', W - 180); x.fillText(k.tag, W / 2, 1140);
      x.fillStyle = C.soft; fit(x, `${k.pl} · ${k.dates}`, '600 30px Nunito', W - 400); x.fillText(`${k.pl} · ${k.dates}`, W / 2, 1222);
      x.fillStyle = th.a === C.teal ? C.teal : C.brown; fit(x, `Gros bisous, ${k.who}`, '700 56px Caveat', W - 400); x.fillText(`Gros bisous, ${k.who}`, W / 2, 1284);
      heart(x, 150, 1390, 74, th.b === C.sky ? C.sun : th.b); heart(x, W - 150, 1390, 74, th.c); heart(x, W / 2, 1420, 44, warm(th));
    },
    // 4. Plein cadre : une grande photo, les autres en médaillons
    function pleinCadre(x, k) {
      const { W, H, th } = k; cover(x, k.imgs[0], 0, 0, W, H);
      const gr = x.createLinearGradient(0, H * .45, 0, H); gr.addColorStop(0, '#3A2E2A00'); gr.addColorStop(.45, '#3A2E2Acc'); gr.addColorStop(1, '#3A2E2Af2'); x.fillStyle = gr; x.fillRect(0, 0, W, H);
      const tg = x.createLinearGradient(0, 0, 0, 300); tg.addColorStop(0, '#0008'); tg.addColorStop(1, '#0000'); x.fillStyle = tg; x.fillRect(0, 0, W, 300);
      k.imgs.slice(1).forEach((im, i) => { const r = 118, cx = W - 160, cy = 180 + i * 268;
        x.save(); x.shadowColor = '#0006'; x.shadowBlur = 20; x.fillStyle = '#fff'; x.beginPath(); x.arc(cx, cy, r + 12, 0, 7); x.fill(); x.restore();
        x.save(); x.beginPath(); x.arc(cx, cy, r, 0, 7); x.clip(); cover(x, im, cx - r, cy - r, 2 * r, 2 * r); x.restore(); });
      postmark(x, 180, 180, rr(-.3, -.1), k.last.city, k.last.date, '#ffffffd0', false);
      x.textAlign = 'left'; x.textBaseline = 'alphabetic'; const L = 70;
      x.fillStyle = th.b === C.sky || th.b === C.teal ? C.sun : th.b; fit(x, k.pol.toUpperCase(), '900 38px Nunito', W - 300); x.fillText(k.pol.toUpperCase(), L, 1080);
      x.fillStyle = '#fff'; fit(x, k.title, '700 168px Caveat', W - 300); x.fillText(k.title, L, 1240);
      x.fillStyle = C.sun; fit(x, k.tag, '700 60px Caveat', W - 140); x.fillText(k.tag, L, 1320);
      x.fillStyle = C.cream; fit(x, `${k.pl} · ${k.dates} · ${k.who}`, '600 30px Nunito', W - 140); x.fillText(`${k.pl} · ${k.dates} · ${k.who}`, L, 1400);
      if (!/❤/.test(k.title)) heart(x, W - 120, 1200, 100, warm(th));
    },
    // 5. Folklore polonais : rosaces, fenêtre en arche, ruban
    function folklore(x, k) {
      const { W, H, th } = k, bg = th.a === C.teal ? C.teal : C.cor; x.fillStyle = bg; x.fillRect(0, 0, W, H);
      x.save(); x.strokeStyle = C.cream; x.lineWidth = 6; x.setLineDash([2, 16]); x.lineCap = 'round'; rrect(x, 26, 26, W - 52, H - 52, 30); x.stroke(); x.restore();
      const cols = [C.sun, C.cream, bg === C.teal ? C.cor : C.or, C.brown];
      [[110, 110], [W - 110, 110], [110, H - 110], [W - 110, H - 110]].forEach(([a, b]) => rosette(x, a, b, 118, cols, 8));
      for (let i = 0; i < 7; i++) { const yy = 290 + i * 118;
        leaf(x, 62, yy, 60, .5, C.sun); leaf(x, 62, yy, 60, Math.PI - .5, C.cream); leaf(x, W - 62, yy, 60, -.5, C.sun); leaf(x, W - 62, yy, 60, Math.PI + .5, C.cream);
        x.fillStyle = C.cream; x.beginPath(); x.arc(62, yy + 58, 9, 0, 7); x.arc(W - 62, yy + 58, 9, 0, 7); x.fill(); }
      const aw = 820, ah = 880, al = (W - aw) / 2, at = 110;
      const arch = (p = 0) => { x.beginPath(); x.moveTo(al - p, at + ah + p); x.lineTo(al - p, at + aw / 2); x.arc(W / 2, at + aw / 2, aw / 2 + p, Math.PI, 0); x.lineTo(al + aw + p, at + ah + p); x.closePath(); };
      x.fillStyle = C.cream; arch(18); x.fill(); x.fillStyle = C.sun; arch(8); x.fill();
      x.save(); arch(); x.clip(); grid(k.n, al, at, aw, ah, 10).forEach((b, i) => cover(x, k.imgs[i], ...b)); x.restore();
      // ruban
      const ry = 1050, rw = 880, rl = (W - rw) / 2; x.fillStyle = '#0000002a';
      x.beginPath(); x.moveTo(rl - 70, ry + 24); x.lineTo(rl + 20, ry + 24); x.lineTo(rl + 20, ry + 124); x.lineTo(rl - 70, ry + 124); x.lineTo(rl - 40, ry + 74); x.fill();
      x.beginPath(); x.moveTo(rl + rw + 70, ry + 24); x.lineTo(rl + rw - 20, ry + 24); x.lineTo(rl + rw - 20, ry + 124); x.lineTo(rl + rw + 70, ry + 124); x.lineTo(rl + rw + 40, ry + 74); x.fill();
      x.fillStyle = C.sun; x.fillRect(rl, ry, rw, 110); x.fillStyle = C.brown; x.textAlign = 'center'; x.textBaseline = 'middle';
      fit(x, k.pol.toUpperCase(), '900 52px Nunito', rw - 80); x.fillText(k.pol.toUpperCase(), W / 2, ry + 58);
      x.textBaseline = 'top'; x.fillStyle = C.cream; fit(x, k.title, '700 124px Caveat', W - 480); x.fillText(k.title, W / 2, ry + 128);
      x.fillStyle = C.sun; fit(x, k.tag, '700 50px Caveat', W - 500); x.fillText(k.tag, W / 2, ry + 264);
      x.fillStyle = C.cream; fit(x, `${k.pl} · ${k.dates} · ${k.who}`, '600 28px Nunito', W - 500); x.fillText(`${k.pl} · ${k.dates} · ${k.who}`, W / 2, ry + 334);
    },
    // 6. Carnet de voyage : photos scotchées, notes à la main, petit avion
    function carnet(x, k) {
      const { W, H, th } = k, paper = '#FBEFD9'; x.fillStyle = paper; x.fillRect(0, 0, W, H);
      x.fillStyle = '#3A2E2A22'; for (let i = 30; i < W; i += 40) for (let j = 30; j < H; j += 40) { x.beginPath(); x.arc(i, j, 2.4, 0, 7); x.fill(); }
      x.fillStyle = warm(th) + '55'; x.fillRect(90, 0, 6, H);
      const n = k.n, sz = n === 1 ? 760 : n === 2 ? 540 : 460;
      const spots = n === 1 ? [[620, 520]] : n === 2 ? [[400, 420], [800, 760]] : n === 3 ? [[380, 350], [850, 460], [470, 820]] : [[360, 330], [840, 370], [380, 800], [850, 840]];
      spots.forEach(([cx, cy], i) => { const r = rr(-.08, .08), w = sz, h = sz * .8; x.save(); x.translate(cx, cy); x.rotate(r);
        x.shadowColor = '#0004'; x.shadowBlur = 16; x.shadowOffsetY = 6; x.fillStyle = '#fff'; x.fillRect(-w / 2 - 12, -h / 2 - 12, w + 24, h + 24); x.shadowColor = 'transparent';
        cover(x, k.imgs[i], -w / 2, -h / 2, w, h); x.restore();
        tape(x, cx - w / 2 + 40, cy - h / 2 + 10, 150, r - .7, i % 2 ? th.b : th.c); tape(x, cx + w / 2 - 40, cy + h / 2 - 10, 150, r - .7, i % 2 ? th.c : th.b);
        const note = `${k.list[i].city}, ${k.list[i].date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}`;
        x.save(); x.fillStyle = C.brown; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.translate(cx, cy + h / 2 + 56); x.rotate(r / 2); fit(x, note, '700 46px Caveat', w); x.fillText(note, 0, 0); x.restore(); });
      // avion + pointillés jusqu'au cœur
      x.save(); x.strokeStyle = warm(th); x.lineWidth = 5; x.setLineDash([14, 14]); x.beginPath(); x.moveTo(190, 1140); x.bezierCurveTo(420, 1020, 620, 1290, 850, 1150); x.stroke(); x.restore();
      x.save(); x.translate(160, 1155); x.rotate(-.45); x.fillStyle = C.brown; x.beginPath(); x.moveTo(42, 0); x.lineTo(-30, -10); x.lineTo(-42, 0); x.lineTo(-30, 10); x.fill();
      x.beginPath(); x.moveTo(6, 0); x.lineTo(-14, -38); x.lineTo(-24, -38); x.lineTo(-12, 0); x.lineTo(-24, 38); x.lineTo(-14, 38); x.fill();
      x.beginPath(); x.moveTo(-30, 0); x.lineTo(-40, -16); x.lineTo(-46, -16); x.lineTo(-40, 0); x.lineTo(-46, 16); x.lineTo(-40, 16); x.fill(); x.restore();
      heart(x, 900, 1145, 84, warm(th));
      x.textAlign = 'left'; x.textBaseline = 'alphabetic';
      x.fillStyle = C.brown; fit(x, k.title, '700 146px Caveat', 740); x.fillText(k.title, 130, 1330);
      const tw = Math.min(740, x.measureText(k.title).width); x.strokeStyle = th.b === C.sky || th.b === C.teal ? C.sun : th.b; x.lineWidth = 12; x.lineCap = 'round';
      x.beginPath(); x.moveTo(130, 1356); x.quadraticCurveTo(130 + tw / 2, 1336, 130 + tw, 1358); x.stroke();
      x.fillStyle = C.soft; fit(x, k.tag, '700 52px Caveat', 740); x.fillText(k.tag, 130, 1424);
      fit(x, `— ${k.who}, ${k.dates}`, '600 28px Nunito', 720); x.fillText(`— ${k.who}, ${k.dates}`, 130, 1470);
      stamp(x, 1040, 1300, rr(-.08, .02), th, 'POLSKA', paper);
    }
  ];

  async function makeCard(list, trip, opts) {
    list = list.slice(0, 4);
    try { await Promise.all(['700 100px Caveat', '600 40px Nunito', '800 40px Nunito', '900 40px Nunito'].map(f => document.fonts.load(f))); } catch (e) {}
    const imgs = await Promise.all(list.map(i => typeof i.src === 'string' ? load(i.src) : i.src));
    const papa = trip.papa || 'Papa', W = 1200, H = 1500, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
    const k = { W, H, imgs, list, n: list.length, papa, who: trip.greet || 'nous', pl: places(list).join(' · '), dates: dateRange(list),
      last: list.slice().sort((a, b) => b.date - a.date)[0], th: THEMES[fresh('mp-theme', THEMES.length, 1)],
      tag: TAGS[fresh('mp-tag', TAGS.length, 6)], pol: POL[fresh('mp-pol', POL.length, 2)], title: pick(TITLES)(papa) };
    const t = (opts && opts.template != null) ? opts.template % TPL.length : fresh('mp-tpl', TPL.length, 2); // jamais un des 2 derniers modèles
    x.save(); TPL[t](x, k); x.restore();
    if (!(opts && opts.again)) try { if (typeof g.MerciPapa.onEvent === 'function') g.MerciPapa.onEvent({ id: (crypto.randomUUID ? crypto.randomUUID() : ([1e7]+-1e3+-4e3+-8e3+-1e11).replace(/[018]/g, c => (c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> c / 4).toString(16))), kind: 'merci', occurred_at: new Date().toISOString() }); } catch (e) {}
    c.dataset.template = TPL[t].name; return c;
  }

  /* ---------- Les messages pour Papa (au hasard, jamais un des 10 derniers) ---------- */
  const MSG = [
    'Coucou {papa} ❤️\nGrâce à toi, on vit des moments magiques {aLieu}. Chaque sourire de cette carte, c\'est un peu le tien.\nGros bisous,\n{who}',
    '{papa}, tu es le sponsor officiel de nos plus beaux souvenirs 🏆\nIci {aLieuCourt}, tout est parfait… sauf que tu n\'es pas là !\nOn t\'embrasse très fort,\n{who}',
    'Merci {papa} ! 🙏\nOn a trinqué à ta santé {aLieu} : Na zdrowie ! 🥂\nTu nous offres un voyage inoubliable.\nBisous,\n{who}',
    'Petit message de Pologne 🇵🇱\nLe soleil, les balades, les bons plats… et derrière tout ça, il y a toi, {papa}.\nMerci du fond du cœur ❤️\n{who}',
    'Dziękujemy, Tato ! (ça veut dire « merci Papa » en polonais, on révise 😄)\nOn pense fort à toi {aLieu}.\nGros câlins,\n{who}',
    '{papa}, ta générosité voyage avec nous partout 🧳\nAujourd\'hui {aLieuCourt}, et chaque instant a un goût de bonheur.\nMerci pour tout ❤️\n{who}',
    'Rapport de mission 📋\nLieu : {lieu}. Moral : au top. Fous rires : nombreux. Bourse : bien gérée (promis 😇).\nMerci {papa} !\n{who}',
    'On voulait te dire merci, {papa}, avec une vraie carte postale… version smartphone 📮\nC\'est grâce à toi qu\'on profite autant {aLieu}.\nOn t\'aime,\n{who}',
    'Coucou {papa} !\nIci il y a des pierogis, de belles places, de la bonne humeur… et beaucoup de reconnaissance pour toi 🥟❤️\nBisous,\n{who}',
    '{papa}, tu n\'es pas dans la valise, mais tu es dans chaque souvenir 💛\nMerci pour ce voyage {aLieu}.\nGros bisous,\n{who}',
    'Bulletin météo du voyage ☀️\n{Lieu} : grand soleil dans nos cœurs, grâce à toi.\nMerci {papa} ❤️\n{who}',
    'Merci {papa} pour ce cadeau merveilleux 🎁\nOn ramène plein d\'histoires à te raconter (et peut-être un petit souvenir 😉).\nTendrement,\n{who}',
    'Un merci grand comme la Pologne, {papa} ! 🗺️\nOn se régale {aLieu} et on pense à toi à chaque étape.\nBisous,\n{who}',
    '{papa} chéri,\nCe voyage, c\'est toi qui l\'as rendu possible. Alors voilà une carte pleine de soleil et d\'amour ❤️\nÀ très vite,\n{who}',
    'Dernière minute 📰\nUn papa formidable offre des vacances de rêve à sa famille. Les voyageurs sont ravis !\nMerci {papa} ❤️\n{who}',
    'Coucou {papa} 👋\nOn s\'est arrêtés une minute {aLieu} juste pour te dire : merci, on t\'aime, et tu nous manques.\nBisous,\n{who}',
    'Kochamy Cię, Tato ! ❤️ (« on t\'aime, Papa » : on progresse en polonais 😄)\nMerci pour ces vacances {aLieu}.\n{who}',
    '{papa}, si les mercis étaient des zlotys, ta bourse déborderait 💰😄\nMerci pour ce voyage magnifique.\nGros bisous,\n{who}',
    'Ce soir, on lève notre verre à toi, {papa} 🥂\nMerci pour ces moments partagés {aLieu} : ils resteront gravés.\n{who}',
    'Hello {papa} !\nVoici une petite fenêtre sur notre voyage ☀️ On en profite à fond, et c\'est grâce à toi.\nMerci mille fois,\n{who}',
    'Pozdrowienia z Polski ! 📮 (« bons baisers de Pologne » 😄)\nMerci {papa} pour ce voyage, on est tellement heureux {aLieu}.\nBisous,\n{who}',
    '{papa}, une carte rien que pour toi 💌\nUn peu de {lieu}, beaucoup d\'amour, et un immense merci.\n{who}',
    'Nouvelles des vacances 🏖️\nTout va bien, on mange bien, on rit beaucoup. Le sponsor est chaleureusement remercié 😄\nMerci {papa} ❤️\n{who}',
    'Merci {papa} ❤️\nTu nous offres bien plus qu\'un voyage : des souvenirs pour la vie.\nOn t\'embrasse fort,\n{who}',
    'Coucou {papa}, petite pause carte postale 📸\nRegarde comme c\'est beau {aLieu} ! On aurait adoré que tu sois là.\nGros bisous,\n{who}',
    '{papa}, tu es la meilleure agence de voyage du monde ✈️ (et la plus gentille !)\nMerci du fond du cœur.\n{who}',
    'Chaque photo de cette carte te dit merci, {papa} 💛\nOn profite de chaque minute {aLieu}.\nTendres bisous,\n{who}',
    'Merci {papa} !\nOn a mis notre plus beau sourire pour cette carte 😁\nIci {aLieuCourt}, c\'est le bonheur. Grâce à toi.\n{who}'
  ];
  function defaultMessage(list, trip) {
    const p = places(list), pol = p.length === 1 && p[0] === 'Pologne';
    const lieu = pol ? 'la Pologne' : p.length > 1 ? p.slice(0, -1).join(', ') + ' et ' + p[p.length - 1] : p[0];
    const aLieu = pol ? 'en Pologne' : 'à ' + lieu, aLieuCourt = pol ? 'en Pologne' : 'à ' + p[0];
    return MSG[fresh('mp-msg', MSG.length, 10)].replace(/\{papa\}/g, trip.papa || 'Papa').replace(/\{who\}/g, trip.greet || 'Tes voyageurs')
      .replace(/\{aLieuCourt\}/g, aLieuCourt).replace(/\{aLieu\}/g, aLieu).replace(/\{Lieu\}/g, lieu.charAt(0).toUpperCase() + lieu.slice(1)).replace(/\{lieu\}/g, lieu);
  }

  const waLink = (text, trip) => `https://wa.me/${String(trip.papaPhone || '').replace(/\D/g, '')}?text=${encodeURIComponent(text)}`;

  // Doit être appelé directement depuis un clic. Préparer le blob AVANT (toBlob) pour ne pas perdre le geste.
  async function send(canvasOrBlob, text, trip) {
    const blob = canvasOrBlob instanceof Blob ? canvasOrBlob : await new Promise(r => canvasOrBlob.toBlob(r, 'image/jpeg', .9));
    const file = new File([blob], 'merci-papa.jpg', { type: 'image/jpeg' });
    try {
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        if (isIOS()) { try { navigator.clipboard.writeText(text).catch(() => {}); } catch (e) {} }
        // iOS (WebKit bug 251500) : fichier + texte => le fichier est perdu. On n'envoie que l'image ; le mot est copié.
        await navigator.share(isIOS() ? { files: [file] } : { files: [file], text });
        return 'shared';
      }
    } catch (e) { if (e && e.name === 'AbortError') return 'cancelled'; }
    return 'fallback';
  }

  g.MerciPapa = { photosFrom, makeCard, defaultMessage, waLink, send, templates: TPL.length };
})(window);
