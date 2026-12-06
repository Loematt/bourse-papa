// merci-papa.js — module « MERCI PAPA ❤ » pour la PWA voyageurs (vanilla JS, aucune dépendance).
// Modèle attendu (localStorage 'bourse-papa-v4') :
//   S.trip = { greet:'Maman', papa:'Papa', papaPhone:'33612345678' }   // papaPhone : NOUVEAU champ, saisi par l'admin
//   S.exp[] = { id, ts, kind (card|atm), place, lat, lon, photo (data URL JPEG ; jamais pour atm) }
// Polices : charger Caveat 700 et Nunito 600/800/900 (Google Fonts) dans la page.
//
// Usage :
//   const photos = MerciPapa.photosFrom(S);                   // souvenirs avec photo, du plus récent au plus ancien
//   const canvas = await MerciPapa.makeCard(chosen, S.trip);  // 1 à 4 éléments de photos
//   const text   = MerciPapa.defaultMessage(chosen, S.trip);
//   const r      = await MerciPapa.send(canvas, text, S.trip);  // À APPELER DANS UN CLIC (geste utilisateur)
//   MerciPapa.onEvent = ev => queue.push(ev)                 // optionnel : 1 événement par carte préparée
//     ev = { id: uuid, kind: 'merci', occurred_at: ISO (heure du téléphone) } ; trip_id / user_id ajoutés par l'appli (file hors connexion -> app_events)
//   r = 'shared' | 'cancelled' | 'fallback'  -> si 'fallback', afficher la carte + MerciPapa.waLink(text, S.trip)
(function (g) {
  const fmtD = d => d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
  const city = p => (p || 'Pologne').split(/ · |, /)[0];
  const isIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  // Photos de la base (liens sécurisés Supabase) : crossOrigin pour que la carte puisse être exportée en image
  const load = src => new Promise((ok, ko) => { const i = new Image(); if (!/^(data|blob):/.test(src)) i.crossOrigin = 'anonymous'; i.onload = () => ok(i); i.onerror = ko; i.src = src; });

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
  function cover(x, img, l, t, w, h) {
    const r = Math.max(w / img.width, h / img.height), sw = w / r, sh = h / r;
    x.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, l, t, w, h);
  }

  async function makeCard(list, trip) {
    list = list.slice(0, 4);
    try { await Promise.all([document.fonts.load('700 100px Caveat'), document.fonts.load('800 40px Nunito')]); } catch (e) {}
    const imgs = await Promise.all(list.map(i => typeof i.src === 'string' ? load(i.src) : i.src));
    const papa = trip.papa || 'Papa', who = trip.greet || 'nous';
    const W = 1200, H = 1500, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
    x.fillStyle = '#FFF6E9'; x.fillRect(0, 0, W, H);
    const P = 48, T = 48, AW = W - 2 * P, AH = 985, G = 14, n = list.length;
    const boxes = n === 1 ? [[0, 0, 1, 1]] : n === 2 ? [[0, 0, .5, 1], [.5, 0, .5, 1]]
      : n === 3 ? [[0, 0, .6, 1], [.6, 0, .4, .5], [.6, .5, .4, .5]] : [[0, 0, .5, .5], [.5, 0, .5, .5], [0, .5, .5, .5], [.5, .5, .5, .5]];
    boxes.forEach(([l, t, w, h], i) => cover(x, imgs[i], P + l * AW + (l ? G / 2 : 0), T + t * AH + (t ? G / 2 : 0),
      w * AW - (l ? G / 2 : 0) - (l + w < 1 ? G / 2 : 0), h * AH - (t ? G / 2 : 0) - (t + h < 1 ? G / 2 : 0)));
    x.fillStyle = '#F6C453'; x.fillRect(0, T + AH + 18, W, 14); x.fillStyle = '#F28C38'; x.fillRect(0, T + AH + 32, W, 14);
    const by = T + AH + 60;
    x.textBaseline = 'top'; x.fillStyle = '#E25D5D'; x.font = '700 118px Caveat'; x.fillText(`Merci ${papa} ❤`, P, by);
    const full = places(list).join(' · '); let pl = full; x.font = '800 42px Nunito';
    while (x.measureText(pl).width > 780 && pl.length > 4) pl = pl.slice(0, -2); if (pl !== full) pl += '…';
    x.fillStyle = '#3A2E2A'; x.fillText(pl, P, by + 150);
    x.fillStyle = '#7A655C'; x.font = '600 36px Nunito'; x.fillText(dateRange(list), P, by + 208);
    x.fillStyle = '#3A2E2A'; x.font = '700 64px Caveat'; x.fillText(`Gros bisous, ${who}`, P, by + 268);
    // timbre
    const sw = 210, sh = 250; x.save(); x.translate(930 + sw / 2, by + 20 + sh / 2); x.rotate(.05); x.translate(-sw / 2, -sh / 2);
    x.fillStyle = '#fff'; x.shadowColor = '#0003'; x.shadowBlur = 10; x.fillRect(0, 0, sw, sh); x.shadowBlur = 0;
    x.fillStyle = '#FFF6E9';
    for (let i = 0; i <= sw; i += 21) { x.beginPath(); x.arc(i, 0, 6, 0, 7); x.arc(i, sh, 6, 0, 7); x.fill(); }
    for (let i = 0; i <= sh; i += 21) { x.beginPath(); x.arc(0, i, 6, 0, 7); x.arc(sw, i, 6, 0, 7); x.fill(); }
    x.fillStyle = '#F6C453'; x.fillRect(16, 16, sw - 32, (sh - 32) / 2); x.fillStyle = '#F28C38'; x.fillRect(16, 16 + (sh - 32) / 2, sw - 32, (sh - 32) / 2);
    x.fillStyle = '#E25D5D'; const hx = sw / 2, hy = 78; x.beginPath(); x.moveTo(hx, hy + 34); x.bezierCurveTo(hx - 60, hy - 6, hx - 28, hy - 46, hx, hy - 14);
    x.bezierCurveTo(hx + 28, hy - 46, hx + 60, hy - 6, hx, hy + 34); x.fill();
    x.fillStyle = '#3A2E2A'; x.font = '900 34px Nunito'; x.textAlign = 'center'; x.fillText('POLSKA', sw / 2, sh - 84); x.restore();
    // tampon
    const last = list.slice().sort((a, b) => b.date - a.date)[0];
    x.save(); x.translate(850, by + 300); x.rotate(-.18); x.strokeStyle = x.fillStyle = '#3A2E2Abb'; x.lineWidth = 5;
    x.beginPath(); x.arc(0, 0, 92, 0, 7); x.stroke(); x.beginPath(); x.arc(0, 0, 70, 0, 7); x.stroke();
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '900 24px Nunito'; x.fillText(last.city.toUpperCase().slice(0, 12), 0, -20);
    x.font = '800 22px Nunito'; x.fillText(last.date.toLocaleDateString('fr-FR'), 0, 18);
    for (let k = 0; k < 4; k++) { x.beginPath(); for (let i = 0; i <= 200; i += 10) x.lineTo(100 + i, -36 + k * 24 + Math.sin(i / 16) * 8); x.stroke(); }
    x.restore();
    try { if (typeof g.MerciPapa.onEvent === 'function') g.MerciPapa.onEvent({ id: (crypto.randomUUID ? crypto.randomUUID() : ([1e7]+-1e3+-4e3+-8e3+-1e11).replace(/[018]/g, c => (c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> c / 4).toString(16))), kind: 'merci', occurred_at: new Date().toISOString() }); } catch (e) {}
    return c;
  }

  function defaultMessage(list, trip) {
    const p = places(list), pl = p.length > 1 ? p.slice(0, -1).join(', ') + ' et ' + p[p.length - 1] : p[0];
    return `Merci ${trip.papa || 'Papa'} ❤️\nGrâce à toi, on vit de très beaux moments${p[0] === 'Pologne' ? ' en Pologne' : ' à ' + pl} ! Voici notre petite carte postale.\nGros bisous,\n${trip.greet || 'Tes voyageurs'}`;
  }

  const waLink = (text, trip) => `https://wa.me/${String(trip.papaPhone || '').replace(/\D/g, '')}?text=${encodeURIComponent(text)}`;

  // Doit être appelé directement depuis un clic. Préparer le blob AVANT (toBlob) si possible pour ne pas perdre le geste.
  async function send(canvasOrBlob, text, trip) {
    const blob = canvasOrBlob instanceof Blob ? canvasOrBlob : await new Promise(r => canvasOrBlob.toBlob(r, 'image/jpeg', .9));
    const file = new File([blob], 'merci-papa.jpg', { type: 'image/jpeg' });
    try {
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        if (isIOS()) { try { navigator.clipboard.writeText(text).catch(() => {}); } catch (e) {} }
        // iOS (WebKit bug 251500) : fichier + texte => le fichier est perdu. On n'envoie que l'image ; le mot est déjà sur la carte.
        await navigator.share(isIOS() ? { files: [file] } : { files: [file], text });
        return 'shared';
      }
    } catch (e) { if (e && e.name === 'AbortError') return 'cancelled'; }
    return 'fallback';
  }

  g.MerciPapa = { photosFrom, makeCard, defaultMessage, waLink, send };
})(window);
