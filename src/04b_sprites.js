/* ===== sprites (proef): klanten, personeel en schappen als SVG-afbeeldingen =====
   Elke sprite is een losse SVG-tekening die één keer wordt omgezet naar een plaatje en daarna
   alleen nog gestempeld wordt. Staat de optie uit, of is een plaatje nog niet klaar, dan valt
   het spel terug op de oude getekende vormen. */
const SPR = { cache: new Map(), max: 900, tick: 0, pending: 0 };
function sprOn() { return !S || !S.settings || S.settings.sprites !== false; }
// Alle sprites staan samen op een paar grote bladen (atlas) in plaats van elk op een eigen canvasje.
// Dat scheelt de videokaart van een telefoon honderden losse plaatjes per beeld; te veel losse plaatjes gaf daar geflikker.
const ATLAS = { size: 1024, stat: [], dyn: [], maxDyn: 6 };
function atlasPage() { const cv = document.createElement('canvas'); cv.width = cv.height = ATLAS.size; return { cv, ctx: cv.getContext('2d'), x: 0, y: 0, rh: 0, used: 0 }; }
function atlasPut(img, w, h, dyn) {
  const list = dyn ? ATLAS.dyn : ATLAS.stat, A = ATLAS.size;
  const fit = p => { if (p.x + w > A) { p.x = 0; p.y += p.rh + 2; p.rh = 0; } return p.y + h <= A; };
  let pg = list[list.length - 1];
  if (!pg || !fit(pg)) {
    if (dyn && list.length >= ATLAS.maxDyn) {        // poppetjes: het blad dat het langst niet gebruikt is opnieuw vullen
      let old = list[0]; for (const q of list) if (q.used < old.used) old = q;
      if (SPR.tick - old.used > 6000) {
        for (const [k, v] of SPR.cache) if (v.cv && v.cv.pg === old) SPR.cache.delete(k);
        old.ctx.clearRect(0, 0, A, A); old.x = old.y = old.rh = 0; list.splice(list.indexOf(old), 1); list.push(old); pg = old;
      }
    }
    if (!pg || !fit(pg)) { pg = atlasPage(); list.push(pg); }
  }
  pg.ctx.drawImage(img, pg.x, pg.y, w, h);
  const r = { pg, x: pg.x, y: pg.y, w, h };
  pg.x += w + 2; pg.rh = Math.max(pg.rh, h); pg.used = SPR.tick;
  return r;
}
function sprBlit(c, s, dx, dy, dw, dh) {
  if (s.pg) { s.pg.used = SPR.tick; c['drawImage'](s.pg.cv, s.x, s.y, s.w, s.h, dx, dy, dw, dh); }
  else c['drawImage'](s, dx, dy, dw, dh);
}
function sprGet(key, w, h, make, dyn) {
  let e = SPR.cache.get(key);
  if (!e) {
    e = { cv: null, t: 0 };
    SPR.cache.set(key, e); SPR.pending++;
    const img = new Image();
    img.onload = () => { if (SPR.cache.get(key) === e) e.cv = atlasPut(img, w, h, dyn); SPR.pending--; SPR.fresh = true; };
    img.onerror = () => { e.bad = true; SPR.pending--; };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(make());
  }
  e.t = ++SPR.tick;
  return e.cv;
}
function sprShade(col, f) {
  let r, g, b;
  if (col[0] === '#') { const n = parseInt(col.slice(1), 16); r = n >> 16; g = (n >> 8) & 255; b = n & 255; }
  else { const m = col.match(/[\d.]+/g) || [128, 128, 128]; r = +m[0]; g = +m[1]; b = +m[2]; }
  if (f < 0) { r *= 1 + f; g *= 1 + f; b *= 1 + f; } else { r += (255 - r) * f; g += (255 - g) * f; b += (255 - b) * f; }
  return 'rgb(' + (r | 0) + ',' + (g | 0) + ',' + (b | 0) + ')';
}
const SPR_O = ' stroke="#241f38" stroke-opacity=".5" stroke-width="1.3" stroke-linejoin="round"';
const svgWrap = (w, h, vb, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${vb}">${body}</svg>`;

/* ---------- poppetjes: 3 kijkrichtingen × 3 loopstanden ---------- */
function hairSVG(st, dir, hr, hrD) {
  const O = SPR_O;
  if (dir === 0) {
    const cap = `<path d="M15.5 25.5A16.6 16.6 0 0 1 48.5 25.5Q44.5 17 37 18.2Q30 21.5 23 18.2Q18 19.5 15.5 25.5Z" fill="${hr}"${O}/>`;
    if (st === 1) return `<path d="M15.2 24q-3.4 14 .6 25q4.6 2 5.4-2.4q-3-10-.8-20z" fill="${hrD}"${O}/><path d="M48.8 24q3.4 14-.6 25q-4.6 2-5.4-2.4q3-10 .8-20z" fill="${hrD}"${O}/>` + cap;
    if (st === 2) return `<circle cx="32" cy="8.6" r="6.2" fill="${hrD}"${O}/>` + cap;
    if (st === 3) return `<path d="M16.4 22.5a16.3 16.3 0 0 1 31.2 0q-15.6-6.5-31.2 0z" fill="${hr}" opacity=".9"/>`;
    if (st === 4) return [[19.5, 17.5, 6.4], [26.5, 12, 7], [35.5, 11, 7.2], [43.8, 15.5, 6.6], [16.6, 24, 4.8], [47.4, 23.6, 4.8]].map(q => `<circle cx="${q[0]}" cy="${q[1]}" r="${q[2]}" fill="${hr}"${O}/>`).join('') + `<path d="M17 22q15-14 30 0q-6-4-15-3q-9-1-15 3z" fill="${hr}"/>`;
    if (st === 5) return `<path d="M45.5 13.5q9.5 2.5 8.5 15q-1 5-4.4 3.6q1.4-9-6-13.4z" fill="${hrD}"${O}/>` + cap;
    return cap;
  }
  if (dir === 1) {
    const full = `<circle cx="32" cy="26" r="16.5" fill="${hr}"${O}/><path d="M22 16q10-6 20 0" fill="none" stroke="${hrD}" stroke-width="1.6" stroke-linecap="round" opacity=".7"/>`;
    if (st === 1) return `<path d="M15.6 26v17q16.4 7 32.8 0v-17z" fill="${hrD}"${O}/>` + full;
    if (st === 2) return full + `<circle cx="32" cy="9.4" r="6.2" fill="${hrD}"${O}/>`;
    if (st === 3) return `<path d="M15.8 29a16.3 16.3 0 1 1 32.4 0q-16.2 7-32.4 0z" fill="${hr}" opacity=".9"/>`;
    if (st === 4) return [[20, 17, 6.6], [28, 12, 7], [37, 12, 7], [44.5, 17.5, 6.6], [17, 26, 5.6], [47, 26, 5.6], [22, 34, 6], [32, 37, 6.4], [42, 34, 6], [32, 24, 10]].map(q => `<circle cx="${q[0]}" cy="${q[1]}" r="${q[2]}" fill="${hr}"${O}/>`).join('') + `<circle cx="32" cy="25" r="11.5" fill="${hr}"/>`;
    if (st === 5) return full + `<path d="M27.6 32q4.4 4 8.8 0l-1.6 16q-2.8 3.4-5.6 0z" fill="${hrD}"${O}/><rect x="28.4" y="31" width="7.2" height="2.6" rx="1.3" fill="#e85d75"/>`;
    return full;
  }
  const side = `<path d="M48.6 21A16.7 16.7 0 0 0 15.6 29.5Q19.5 37 25.5 30.5Q27.5 22.5 38 20.4Q44 19.4 48.6 21Z" fill="${hr}"${O}/>`;
  if (st === 1) return `<path d="M15.8 27q-2.6 13 1.6 22q5.6 2 7.4-3.4q-4.4-8-2-17z" fill="${hrD}"${O}/>` + side;
  if (st === 2) return `<circle cx="19.5" cy="11.5" r="6.2" fill="${hrD}"${O}/>` + side;
  if (st === 3) return `<path d="M47.6 19.6A16.3 16.3 0 0 0 16 27q14-11 31.6-7.4z" fill="${hr}" opacity=".9"/>`;
  if (st === 4) return [[41, 13.5, 6.4], [32, 10.5, 7.2], [23, 13.5, 7], [17.5, 21, 6.4], [17, 30, 6], [21.5, 37, 5.4]].map(q => `<circle cx="${q[0]}" cy="${q[1]}" r="${q[2]}" fill="${hr}"${O}/>`).join('') + `<path d="M46 18q-14-9-27 4q0 8 3 12q3-12 24-16z" fill="${hr}"/>`;
  if (st === 5) return `<path d="M17.4 21q-9.6 4.4-6.4 17q2.2 4 5.2 1.6q-1.2-8.4 4.4-12.6z" fill="${hrD}"${O}/>` + side;
  return side;
}
function personSVG(o, dir, fr) {
  const O = SPR_O, sk = o.skin, skD = sprShade(sk, -0.13), sh = o.shirt, shD = sprShade(sh, -0.2), hr = o.hair, hrD = sprShade(hr, -0.25);
  const lg = o.legs || '#39415c', lgD = sprShade(lg, -0.25), shoe = '#262a38', st = o.style | 0, a1 = fr === 1 ? 1 : fr === 2 ? -1 : 0, L = [];
  const eye = (x, y) => `<ellipse cx="${x}" cy="${y}" rx="1.9" ry="2.6" fill="#2a2433"/><circle cx="${x + 0.6}" cy="${y - 0.9}" r=".8" fill="#fff"/>`;
  if (dir < 2) {
    const ll = a1 > 0 ? 4.5 : 0, lr = a1 < 0 ? 4.5 : 0, al = -a1 * 2.2, ar = a1 * 2.2, front = dir === 0;
    L.push(`<rect x="22" y="64" width="9" height="${21 - ll}" rx="4" fill="${lg}"${O}/><ellipse cx="26.5" cy="${86.2 - ll}" rx="6" ry="3.8" fill="${shoe}"/>`);
    L.push(`<rect x="33" y="64" width="9" height="${21 - lr}" rx="4" fill="${lg}"${O}/><ellipse cx="37.5" cy="${86.2 - lr}" rx="6" ry="3.8" fill="${shoe}"/>`);
    const armH = o.box && front ? 13 : 20;
    L.push(`<rect x="11.5" y="${45 + al}" width="8.5" height="${armH}" rx="4.2" fill="${shD}"${O}/><rect x="44" y="${45 + ar}" width="8.5" height="${armH}" rx="4.2" fill="${shD}"${O}/>`);
    if (!(o.box && front)) L.push(`<circle cx="15.8" cy="${66 + al}" r="4.3" fill="${sk}"${O}/><circle cx="48.2" cy="${66 + ar}" r="4.3" fill="${sk}"${O}/>`);
    L.push(`<rect x="18" y="42" width="28" height="29" rx="10" fill="${sh}"${O}/><path d="M18.7 60h26.6v1.6a9.4 9.4 0 0 1-9.4 8.7h-7.8a9.4 9.4 0 0 1-9.4-8.7z" fill="${shD}" opacity=".5"/>`);
    if (front) {
      if (o.hood) L.push(`<path d="M28.5 45v7M35.5 45v7" stroke="#fff" stroke-width="1.3" stroke-linecap="round" opacity=".8"/><path d="M23 62h18v5q-9 2-18 0z" fill="${shD}" opacity=".6"/>`);
      else L.push(`<path d="M26.6 42.3q5.4 6.4 10.8 0z" fill="${sk}"/>`);
      if (o.apron) L.push(`<path d="M25.4 50L27.4 43M38.6 50L36.6 43" stroke="${o.apron}" stroke-width="2.2" stroke-linecap="round"/><rect x="23" y="49.5" width="18" height="21" rx="3" fill="${o.apron}" stroke="#241f38" stroke-opacity=".25" stroke-width="1"/><path d="M27.5 60h9v5h-9z" fill="none" stroke="#241f38" stroke-opacity=".22" stroke-width="1"/>`);
      if (o.box) L.push(`<rect x="18.5" y="50" width="27" height="18.5" rx="2" fill="#c1905a"${O}/><rect x="29" y="50.6" width="6" height="17.3" fill="${o.boxCol || '#e9d3a6'}"/><circle cx="18.6" cy="60" r="4.3" fill="${sk}"${O}/><circle cx="45.4" cy="60" r="4.3" fill="${sk}"${O}/>`);
    } else if (o.apron) L.push(`<path d="M18.6 56h26.8" stroke="${o.apron}" stroke-width="2.2"/><path d="M32 56l-4.4 4.4M32 56l4.4 4.4" stroke="${o.apron}" stroke-width="2" stroke-linecap="round"/>`);
    L.push(`<circle cx="16.4" cy="28.5" r="3.2" fill="${skD}"${O}/><circle cx="47.6" cy="28.5" r="3.2" fill="${skD}"${O}/><circle cx="32" cy="26" r="16" fill="${sk}"${O}/>`);
    if (front) {
      L.push(`<circle cx="22.6" cy="33.4" r="2.8" fill="#ff7b72" opacity=".3"/><circle cx="41.4" cy="33.4" r="2.8" fill="#ff7b72" opacity=".3"/>`);
      if (o.shades) L.push(`<path d="M18 26.5h28" stroke="#0f1118" stroke-width="1.6"/><rect x="20.6" y="24" width="10" height="7" rx="2.4" fill="#0f1118"/><rect x="33.4" y="24" width="10" height="7" rx="2.4" fill="#0f1118"/><path d="M22.6 26l3.4-.6M35.4 26l3.4-.6" stroke="#fff" stroke-width="1" stroke-linecap="round" opacity=".5"/><path d="M29 36h6" stroke="#2a2433" stroke-width="1.4" stroke-linecap="round" opacity=".7"/>`);
      else L.push(eye(26, 28) + eye(38, 28) + `<path d="M29 34.4q3 2.6 6 0" fill="none" stroke="#2a2433" stroke-width="1.3" stroke-linecap="round" opacity=".65"/>`);
      if (o.hood) L.push(`<path fill-rule="evenodd" d="M13.2 25.5a18.8 18.8 0 1 0 37.6 0a18.8 18.8 0 1 0-37.6 0zM19.6 28.4a12.4 12.8 0 1 0 24.8 0a12.4 12.8 0 1 0-24.8 0z" fill="${sh}"${O}/><path d="M20.4 24.6q11.6-9.6 23.2 0" fill="none" stroke="#000" stroke-width="2.4" opacity=".16"/>`);
      else L.push(hairSVG(st, 0, hr, hrD));
      if (o.cap) L.push(`<path d="M15.5 21.4a16.5 16.5 0 0 1 33 0z" fill="${o.cap}"${O}/><path d="M16.6 20.6h30.8q3.6.5 3.6 3.8h-38q0-3.3 3.6-3.8z" fill="${o.cap}"${O}/><path d="M16.6 20.6h30.8q3.6.5 3.6 3.8h-38q0-3.3 3.6-3.8z" fill="#000" opacity=".16"/>`);
    } else {
      if (o.hood) L.push(`<circle cx="32" cy="25.5" r="18.6" fill="${sh}"${O}/><path d="M32 8v34" stroke="#000" stroke-width="1.4" opacity=".16"/>`);
      else L.push(hairSVG(st, 1, hr, hrD));
      if (o.cap) L.push(`<path d="M15.5 22.4a16.5 16.5 0 0 1 33 0q-16.5 5-33 0z" fill="${o.cap}"${O}/><rect x="27" y="21.6" width="10" height="3" rx="1.5" fill="#000" opacity=".2"/>`);
    }
  } else {            // zijaanzicht, kijkt naar rechts (links = gespiegeld)
    L.push(`<g transform="rotate(${a1 * 23} 32 66)"><rect x="27.5" y="64" width="9" height="21" rx="4" fill="${lgD}"${O}/><path d="M27.6 82.6h9.4q4.6.6 4.6 4.2q0 2.6-3 2.6h-11z" fill="${shoe}"/></g>`);
    L.push(`<g transform="rotate(${-a1 * 23} 32 66)"><rect x="27.5" y="64" width="9" height="21" rx="4" fill="${lg}"${O}/><path d="M27.6 82.6h9.4q4.6.6 4.6 4.2q0 2.6-3 2.6h-11z" fill="${shoe}"/></g>`);
    L.push(`<rect x="21.5" y="42" width="21" height="29" rx="9" fill="${sh}"${O}/><path d="M22.2 60h19.6v2a8.6 8.6 0 0 1-8.6 8.3h-2.4a8.6 8.6 0 0 1-8.6-8.3z" fill="${shD}" opacity=".5"/>`);
    if (o.apron) L.push(`<rect x="36.6" y="49.5" width="6.6" height="21" rx="2.4" fill="${o.apron}" stroke="#241f38" stroke-opacity=".25" stroke-width="1"/>`);
    if (o.box) L.push(`<rect x="39.5" y="49" width="18" height="17" rx="2" fill="#c1905a"${O}/><rect x="46.5" y="49.6" width="4.4" height="15.8" fill="${o.boxCol || '#e9d3a6'}"/>`);
    L.push(`<g transform="rotate(${o.box ? -62 : -a1 * 26} 32 48)"><rect x="27.8" y="45" width="8.4" height="${o.box ? 15 : 20}" rx="4.2" fill="${shD}"${O}/><circle cx="32" cy="${o.box ? 61 : 66}" r="4.3" fill="${sk}"${O}/></g>`);
    if (o.hood) {
      L.push(`<circle cx="30.4" cy="25.8" r="18.4" fill="${sh}"${O}/><ellipse cx="41.4" cy="28" rx="8.4" ry="11.6" fill="${sk}"/><path d="M38.6 16.6q-7.6 11.4-.4 23" fill="none" stroke="#000" stroke-width="2.2" opacity=".18"/>`);
    } else {
      L.push(`<circle cx="32" cy="26" r="16" fill="${sk}"${O}/><circle cx="48.3" cy="29.6" r="2.2" fill="${sk}"/><circle cx="28.6" cy="28.6" r="3.2" fill="${skD}"/>`);
      L.push(`<circle cx="39" cy="33.6" r="2.8" fill="#ff7b72" opacity=".3"/>`);
    }
    if (o.shades) L.push(`<path d="M27 26.6h12" stroke="#0f1118" stroke-width="1.6"/><rect x="37.4" y="24" width="10.6" height="7" rx="2.4" fill="#0f1118"/><path d="M39.4 26l3.4-.6" stroke="#fff" stroke-width="1" stroke-linecap="round" opacity=".5"/>`);
    else L.push(eye(42, 27.6) + `<path d="M41.6 34.6q2.6 1.6 4.8-.2" fill="none" stroke="#2a2433" stroke-width="1.3" stroke-linecap="round" opacity=".65"/>`);
    if (!o.hood) L.push(hairSVG(st, 2, hr, hrD));
    if (o.cap) L.push(`<path d="M15.5 21.4a16.5 16.5 0 0 1 33 0z" fill="${o.cap}"${O}/><path d="M43 18.6h12.6q3 .8 2.2 3.8h-15.6z" fill="${o.cap}"${O}/><path d="M43 18.6h12.6q3 .8 2.2 3.8h-15.6z" fill="#000" opacity=".16"/>`);
  }
  return svgWrap(96, 144, '0 0 64 96', L.join(''));
}
function personKey(o) { return [o.shirt, o.skin, o.hair, o.legs || '', o.style | 0, o.apron ? 'a' + o.apron : '', o.cap || '', o.hood ? 'h' : '', o.shades ? 's' : '', o.box ? 'b' + (o.boxCol || '') : ''].join('|'); }
function drawPersonSprite(c, px, py, s, a, o) {
  const dx = a.dx || 0, dy = a.dy || 0;
  const dir = dy < -0.4 ? 1 : Math.abs(dx) > 0.45 && Math.abs(dx) >= Math.abs(dy) ? 2 : 0;
  const sn = a.moving ? Math.sin(a.ph || 0) : 0, fr = sn > 0.3 ? 1 : sn < -0.3 ? 2 : 0;
  o.style = o.hood ? 0 : ((o.sid | 0) * 7 + 3) % 6;
  const key = personKey(o);
  let cv = sprGet(key + '|' + dir + fr, 96, 144, () => personSVG(o, dir, fr), true);
  if (!cv && fr) cv = sprGet(key + '|' + dir + '0', 96, 144, () => personSVG(o, dir, 0), true);
  if (!cv) return false;
  const k = s * 0.0096, w = 64 * k, h = 96 * k, bob = a.moving ? Math.abs(sn) * s * 0.03 : 0;
  c.fillStyle = 'rgba(20,20,50,.22)'; c.beginPath(); c.ellipse(px, py + s * 0.05, s * 0.21, s * 0.085, 0, 0, 6.3); c.fill();
  const top = py + s * 0.075 - 90 * k - bob;
  if (dir === 2 && dx < 0) { c.save(); c.translate(px, 0); c.scale(-1, 1); sprBlit(c, cv, -w / 2, top, w, h); c.restore(); }
  else sprBlit(c, cv, px - w / 2, top, w, h);
  return true;
}

/* ---------- schappen: romp als sprite, voorraad als losse productplaatjes ---------- */
function shelfSlots(tx, ty, tw, th, n, pad) {
  const out = [], horiz = tw >= th;
  for (let i = 0; i < n; i++) {
    let sx, sy, sw, sh;
    if (n === 4 && Math.abs(tw - th) < 1) { sw = (tw - pad * 3) / 2; sh = (th - pad * 3) / 2; sx = tx + pad + (i % 2) * (sw + pad); sy = ty + pad + (i >> 1) * (sh + pad); }
    else if (horiz) { sw = (tw - pad * (n + 1)) / n; sh = th - 2 * pad; sx = tx + pad + i * (sw + pad); sy = ty + pad; }
    else { sh = (th - pad * (n + 1)) / n; sw = tw - 2 * pad; sx = tx + pad; sy = ty + pad + i * (sh + pad); }
    out.push([sx, sy, sw, sh]);
  }
  return out;
}
const SPR_TOP = 14, SPR_BOT = 4;        // ruimte boven en onder de tegel, in 1/64 tegel
function shelfSVG(disp, W, H, n) {
  const m = 4.48, lift = 16.64, tx = m, ty = m - lift, tw = W - 2 * m, th = H - 2 * m, fy = H - m - lift - 3.2, fh = lift + 3.2, fw = W - 2 * m;
  const sl = shelfSlots(tx, ty, tw, th, n, 4.48), L = [], r2 = v => Math.round(v * 100) / 100;
  const defs = [], grad = (id, a, b) => defs.push(`<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`);
  L.push(`<rect x="${m * 0.3}" y="${H - lift * 0.6}" width="${W - m * 0.6}" height="${lift * 0.8}" rx="5" fill="rgba(30,30,60,.2)"/>`);
  const front = (fill, edge) => L.push(`<rect x="${m}" y="${r2(fy)}" width="${fw}" height="${fh}" rx="3.6" fill="url(#f)" stroke="${edge}" stroke-width="1.3"/>`);
  const top = (edge) => L.push(`<rect x="${tx}" y="${r2(ty)}" width="${tw}" height="${th}" rx="5" fill="url(#t)" stroke="${edge}" stroke-width="1.8"/><rect x="${tx + 1.6}" y="${r2(ty + 1.6)}" width="${tw - 3.2}" height="${th - 3.2}" rx="3.8" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="1"/>`);
  const slots = f => sl.forEach((q, i) => L.push(f(r2(q[0]), r2(q[1]), r2(q[2]), r2(q[3]), i)));
  if (disp === 'schap' || disp === 'drank') {
    const dr = disp === 'drank';
    grad('f', dr ? '#5f8fd0' : '#a3acc0', dr ? '#3a5f9a' : '#727b92'); grad('t', dr ? '#f4f8fd' : '#fdfbf6', dr ? '#d9e4f3' : '#e9e2d4'); grad('s', dr ? '#b9cbe6' : '#cfc6b4', dr ? '#d6e2f3' : '#e3dccd');
    front('', dr ? '#2f4f85' : '#5f687e');
    L.push(`<rect x="${m}" y="${H - m - 4.4}" width="${fw}" height="4.4" rx="2" fill="#4d556a"/><rect x="${m + 2}" y="${r2(H - m - lift * 0.72)}" width="${fw - 4}" height="5.2" rx="1.2" fill="#fff"/>`);
    for (let x = m + 5; x < W - m - 9; x += 13) L.push(`<rect x="${r2(x)}" y="${r2(H - m - lift * 0.72 + 1)}" width="6" height="3.2" rx=".6" fill="${dr ? ((x | 0) % 2 ? '#3d9bf0' : '#7fe9ff') : ((x | 0) % 2 ? '#e8573f' : '#ffd84d')}"/>`);
    top(dr ? '#3d5f96' : '#737c92');
    slots((x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="url(#s)" stroke="#b9b09e" stroke-width="1"/><rect x="${x + 0.8}" y="${y + 0.8}" width="${w - 1.6}" height="3" rx="1.5" fill="#000" opacity=".1"/>`);
  } else if (disp === 'kraam' || disp === 'brood') {
    const br = disp === 'brood';
    grad('f', br ? '#bd8a4e' : '#a9743d', br ? '#8f6030' : '#774d24'); grad('t', br ? '#e6bb7c' : '#d29a59', br ? '#cf9c5a' : '#b9803f'); grad('s', br ? '#e3c48c' : '#5d3f22', br ? '#f3deb2' : '#77522d');
    front('', '#5e3c1c');
    for (let i = 1; i < 3; i++) L.push(`<path d="M${m + 1} ${r2(fy + fh * i / 3)}h${fw - 2}" stroke="#4a2f16" stroke-width="1.2" opacity=".55"/>`);
    L.push(`<rect x="${m}" y="${r2(fy)}" width="5.4" height="${fh}" rx="1.8" fill="#000" opacity=".2"/><rect x="${W - m - 5.4}" y="${r2(fy)}" width="5.4" height="${fh}" rx="1.8" fill="#000" opacity=".2"/>`);
    for (const x of [m + 2.7, W - m - 2.7]) for (let i = 0; i < 3; i++) L.push(`<circle cx="${x}" cy="${r2(fy + fh * (i + 0.5) / 3)}" r=".9" fill="#f1dcb4" opacity=".8"/>`);
    if (br && W >= 60) L.push(`<rect x="${W / 2 - 9}" y="${r2(fy + 4.4)}" width="18" height="10.4" rx="1.6" fill="#2f3a36" stroke="#e9d3a6" stroke-width="1.1"/><path d="M${W / 2 - 5.6} ${r2(fy + 10)}q2.8-4 5.6 0t5.6 0" fill="none" stroke="#fff" stroke-width="1.1" stroke-linecap="round" opacity=".85"/>`);
    top('#6f4720');
    if (br) defs.push(`<pattern id="w" width="5" height="5" patternUnits="userSpaceOnUse"><path d="M0 0L5 5M5 0L0 5" stroke="#c69f5e" stroke-width="1" opacity=".7"/></pattern>`);
    slots((x, y, w, h) => br ? `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="url(#s)" stroke="#a87c3f" stroke-width="1.2"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="url(#w)"/>`
      : `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2.6" fill="url(#s)" stroke="#4a2f16" stroke-width="1.2"/><rect x="${x + 1.8}" y="${y + 1.8}" width="${w - 3.6}" height="${h - 3.6}" rx="2" fill="#ecd7ae"/><path d="M${x + 3} ${y + h * 0.36}h${w - 6}M${x + 3} ${y + h * 0.7}h${w - 6}" stroke="#d9bd86" stroke-width="1" opacity=".8"/>`);
  } else {
    const vr = disp === 'vries';
    grad('f', vr ? '#eef4fa' : '#fbfdfe', vr ? '#c5d5e6' : '#d9e4ec'); grad('t', vr ? '#e4f1fb' : '#f6fbfd', vr ? '#c3def1' : '#dcedf4'); grad('s', vr ? '#9fcbe8' : '#bfe3f2', vr ? '#c3e2f5' : '#e3f5fb');
    front('', vr ? '#6f9ac0' : '#86b6cf');
    L.push(`<rect x="${m}" y="${r2(H - m - lift * 0.58)}" width="${fw}" height="3.4" fill="${vr ? '#3a8ed6' : '#4fb3e8'}"/>`);
    for (let i = 0; i < 3; i++) L.push(`<path d="M${m + 6} ${r2(H - m - 6.4 + i * 2)}h${Math.min(22, fw - 12)}" stroke="#5c6f85" stroke-width="1" stroke-linecap="round" opacity=".6"/>`);
    L.push(`<circle cx="${W - m - 6}" cy="${r2(H - m - 4.6)}" r="1.5" fill="${vr ? '#7ad3ff' : '#6fe0a0'}"/>`);
    top(vr ? '#6fa6cf' : '#86b6cf');
    slots((x, y, w, h, i) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="url(#s)" stroke="${vr ? '#7fb2d6' : '#9ccbe0'}" stroke-width="1"/>` + (vr ? [[0.2, 0.25], [0.7, 0.2], [0.45, 0.6], [0.85, 0.7], [0.15, 0.8]].map(d => `<circle cx="${r2(x + w * d[0])}" cy="${r2(y + h * d[1])}" r="1.1" fill="#fff" opacity=".7"/>`).join('') : ''));
  }
  const s2 = 2;
  return svgWrap(W * s2, (H + SPR_TOP + SPR_BOT) * s2, `0 ${-SPR_TOP} ${W} ${H + SPR_TOP + SPR_BOT}`, `<defs>${defs.join('')}</defs>` + L.join(''));
}
function shelfSprite(disp, wt, ht, n) {
  const W = Math.round(wt * 64), H = Math.round(ht * 64);
  return sprGet('shelf|' + disp + W + 'x' + H + 'n' + n, W * 2, (H + SPR_TOP + SPR_BOT) * 2, () => shelfSVG(disp, W, H, n));
}
const ITEM_SPEC = { appel: 'fruit', banaan: 'banana', tomaat: 'tomato', sla: 'lettuce', aardappel: 'potato', wortel: 'carrot', witbrood: 'bread', volkoren: 'loaf', croissant: 'croissant', taart: 'pie',
  water: 'bottle', cola: 'bottle', sap: 'carton', koffie: 'box', thee: 'tea', bier: 'bottle', melk: ['carton', '#4aa3df'], kaas: 'wedge', boter: 'butter', yoghurt: ['cup', '#b79be8'], ei: 'egg', vla: 'carton',
  chips: 'bag', choco: 'bar', koek: 'cookie', drop: 'bag', wcpapier: 'roll', afwas: 'pump', wasmiddel: 'box', vuilzak: 'box', kip: 'tray', gehakt: 'tray', worst: 'sausage', beleg: 'tray',
  pizza: 'pizza', ijs: 'cone', friet: 'frost', vriesgroente: 'frost', vissticks: 'frost', shampoo: 'pump', tandpasta: 'tube', zeep: 'soap', deo: 'spray',
  paasei: 'egg2', tulp: 'flower', bbq: 'bag', zonnebrand: 'pump', pompoen: 'pumpkin', pepernoot: 'bag', kerststol: ['loaf', '#d9a45a'], gluhwein: 'bottle' };
function itemSVG(shape, col, px) {
  const dk = sprShade(col, -0.3), lt = sprShade(col, 0.4), O = ` stroke="${dk}" stroke-width=".9" stroke-linejoin="round"`, G = ' stroke="#8d97a8" stroke-width=".9" stroke-linejoin="round"'; let b;
  const dots = a => a.map(q => `<circle cx="${q[0]}" cy="${q[1]}" r="${q[2]}" fill="${q[3] || dk}"/>`).join('');
  if (shape === 'fruit') b = `<circle cx="10" cy="11.2" r="7" fill="${col}"${O}/><path d="M4.4 13.6a7 7 0 0 0 11.2 0a8 8 0 0 1-11.2 0z" fill="${dk}" opacity=".35"/><ellipse cx="7.5" cy="8.6" rx="2.3" ry="1.4" fill="#fff" opacity=".55" transform="rotate(-32 7.5 8.6)"/><path d="M10 4.8q.4-1.8 2-2.4" stroke="#5b3b1e" stroke-width="1.1" fill="none" stroke-linecap="round"/><path d="M10.8 3.8q2.6-1.8 4.4.2q-2.4 1.8-4.4-.2z" fill="#58b05a"/>`;
  else if (shape === 'banana') b = `<path d="M3.2 5.6q.2 9.4 9 10.6q4 .4 5.6-1.8q-6.4.4-9.8-3.6q-1.8-2.2-2.4-5.6z" fill="${col}"${O}/><path d="M4.6 8.4q1.6 5.6 8.4 6.6" fill="none" stroke="${lt}" stroke-width="1.1" stroke-linecap="round"/><path d="M3 5.9l2.7-.6l-.3-1.9l-2 .4z" fill="#7a5a22"/><circle cx="17.5" cy="14.5" r=".9" fill="#5b431c"/>`;
  else if (shape === 'tomato') b = `<ellipse cx="10" cy="11.6" rx="7.5" ry="6.5" fill="${col}"${O}/><ellipse cx="7.2" cy="9.6" rx="2.2" ry="1.3" fill="#fff" opacity=".5" transform="rotate(-28 7.2 9.6)"/><path d="M10 4.6l1.2 2.2l2.6-.8l-1.6 2l1 1.6l-3.2-.8l-3.2.8l1-1.6l-1.6-2l2.6.8z" fill="#3f9a4a"/>`;
  else if (shape === 'lettuce') b = `<path d="M10 3q3-1 4.6 1.4q3 .6 2.8 3.8q1.6 2.6-.6 4.8q-.4 3-3.6 3.2q-2.6 2-5.4.4q-3.2.2-4-2.8q-2.2-2-.8-4.8q-.4-3 2.6-4q1.4-2.6 4.4-2z" fill="${col}"${O}/><circle cx="10" cy="10.4" r="4" fill="${lt}" opacity=".5"/><path d="M10 16v-8.6M10 12l-3.2-2.8M10 10.4l3-2.4" fill="none" stroke="${lt}" stroke-width=".9" stroke-linecap="round"/>`;
  else if (shape === 'potato') b = `<ellipse cx="10" cy="11" rx="7.7" ry="5.5" transform="rotate(-14 10 11)" fill="${col}"${O}/><ellipse cx="7.4" cy="8.8" rx="2.4" ry="1.2" fill="#fff" opacity=".35" transform="rotate(-24 7.4 8.8)"/>` + dots([[7, 11.4, .6], [11.8, 12.8, .6], [12.8, 9, .6]]);
  else if (shape === 'carrot') b = `<path d="M6.8 6.8q-2.8-3.4-.6-4.8q1.2 1.6 1.4 3.4q.8-2.6 2.8-2.6q.4 2.2-1.6 4z" fill="#4fae55"/><path d="M4.8 7q4.4-2.2 6.6.8l5.6 8.6q.4 1.6-1.2 1.2l-8.8-4.8q-3.4-1.8-2.2-5.8z" fill="${col}"${O}/><path d="M8.2 9.6l1.6-1.2M10.8 12l1.4-1.2M13 14.2l1-.9" stroke="${dk}" stroke-width=".7" opacity=".6" stroke-linecap="round"/>`;
  else if (shape === 'loaf') b = `<ellipse cx="10" cy="11" rx="8.4" ry="5.6" fill="${col}"${O}/><path d="M2.4 12.4a8.4 5.6 0 0 0 15.2 0a10 5 0 0 1-15.2 0z" fill="${dk}" opacity=".35"/><path d="M6 8.8l1.8 3M9.4 8l1.8 3.2M12.8 8.6l1.6 2.8" stroke="${lt}" stroke-width="1.3" stroke-linecap="round"/>`;
  else if (shape === 'bread') b = `<path d="M3.4 8.6q-1.2-4.8 3.4-5h6.4q4.6.2 3.4 5q-.8 1.2-.8 2v5q0 1.4-1.4 1.4h-8.8q-1.4 0-1.4-1.4v-5q0-.8-.8-2z" fill="${sprShade(col, -0.25)}"${O}/><path d="M5.2 8.4q-.6-3 2-3.1h5.6q2.6.1 2 3.1q-.6 1-.6 1.8v4.2q0 .8-.8.8h-6.8q-.8 0-.8-.8v-4.2q0-.8-.6-1.8z" fill="${lt}"/>`;
  else if (shape === 'croissant') b = `<path d="M2.6 12.6q.6-7.2 7.4-7.8q6.8.6 7.4 7.8q-1.6 1.8-3.4 0q-.6-3.2-4-3.4q-3.4.2-4 3.4q-1.8 1.8-3.4 0z" fill="${col}"${O}/><path d="M6.4 6.2l1.1 3.3M10 4.9v3.9M13.6 6.2l-1.1 3.3M4 8.6l2 2.2M16 8.6l-2 2.2" stroke="${dk}" stroke-width=".8" opacity=".55" stroke-linecap="round"/>`;
  else if (shape === 'pie') b = `<circle cx="10" cy="10.6" r="7.6" fill="${col}"${O}/><circle cx="10" cy="10.6" r="5.4" fill="${lt}" opacity=".7"/><path d="M6.4 7l7.2 7.2M13.6 7l-7.2 7.2M10 5.2v10.8M4.6 10.6h10.8" stroke="${dk}" stroke-width=".9" opacity=".5"/>`;
  else if (shape === 'bottle') b = `<rect x="8.4" y="1.6" width="3.2" height="3" rx=".8" fill="#e6e9ef" stroke="#8a93a6" stroke-width=".7"/><path d="M8.2 4.4h3.6q.3 2.4 2.2 3.6v8.4q0 1.8-1.8 1.8h-4.4q-1.8 0-1.8-1.8v-8.4q1.9-1.2 2.2-3.6z" fill="${col}"${O}/><rect x="6.2" y="10" width="7.6" height="4.6" fill="#fff" opacity=".88"/><path d="M7.4 8.6v8" stroke="#fff" stroke-width=".9" opacity=".45" stroke-linecap="round"/>`;
  else if (shape === 'carton') b = `<path d="M5.4 7.2l4.6-4.4l4.6 4.4v10q0 1-1 1h-7.2q-1 0-1-1z" fill="#fcfcf8"${G}/><path d="M5.4 7.2h9.2l-4.6-4.4z" fill="#dfe4ea"/><rect x="5.4" y="9.6" width="9.2" height="5.6" fill="${col}"/><circle cx="10" cy="12.4" r="1.6" fill="#fff" opacity=".85"/>`;
  else if (shape === 'bag') b = `<path d="M4.8 3.8l1.3 1l1.3-1l1.3 1l1.3-1l1.3 1l1.3-1l1.3 1l1.3-1v13.4l-1.3-1l-1.3 1l-1.3-1l-1.3 1l-1.3-1l-1.3 1l-1.3-1l-1.3 1z" fill="${col}"${O}/><ellipse cx="10" cy="10.4" rx="3.6" ry="2.8" fill="#fff" opacity=".85"/><path d="M6.4 6.4v8.4" stroke="#fff" stroke-width=".9" opacity=".4" stroke-linecap="round"/>`;
  else if (shape === 'tray') b = `<rect x="2.6" y="5.6" width="14.8" height="10.6" rx="2.2" fill="#f6f6f2"${G}/><rect x="4.4" y="7.2" width="11.2" height="7.4" rx="2.6" fill="${col}"/><path d="M6.4 10q2.2-2 4 .4t4-.2" fill="none" stroke="#fff" stroke-width="1" opacity=".6" stroke-linecap="round"/>`;
  else if (shape === 'pump') b = `<path d="M9.2 5.4v-3.2h4.4" fill="none" stroke="#7d8798" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><rect x="5.6" y="5.4" width="8.8" height="13" rx="2.6" fill="${col}"${O}/><rect x="7" y="9" width="6" height="5.2" rx=".9" fill="#fff" opacity=".88"/>`;
  else if (shape === 'wedge') b = `<path d="M2.6 13.2l11.4-8q3.4 1.6 3.4 5.4v5.6q0 1-1 1h-12.8q-1 0-1-1z" fill="${col}"${O}/><path d="M2.6 13.2l11.4-8q3.4 1.6 3.4 5.4z" fill="${lt}" opacity=".75"/>` + dots([[7, 15.2, 1.1], [12, 14.6, 1.4], [15.2, 15.6, .8]]).replace(/fill="[^"]*"/g, `fill="${dk}" opacity=".4"`);
  else if (shape === 'cup') b = `<path d="M4.6 6.4h10.8l-1.2 10.2q-.2 1.4-1.6 1.4h-5.2q-1.4 0-1.6-1.4z" fill="#fcfcf8"${G}/><path d="M5 9.4h10l-.5 4.6h-9z" fill="${col}"/><rect x="3.8" y="4.4" width="12.4" height="2.6" rx="1" fill="${col}"${O}/>`;
  else if (shape === 'egg' || shape === 'egg2') b = `<path d="M10 3.2q4.8.6 5.6 8.2q.2 6-5.6 6.2q-5.8-.2-5.6-6.2q.8-7.6 5.6-8.2z" fill="${col}"${O}/><ellipse cx="7.8" cy="8" rx="1.6" ry="2.4" fill="#fff" opacity=".5" transform="rotate(18 7.8 8)"/>` + (shape === 'egg2' ? `<path d="M4.9 10.2l1.7 1.6l1.7-1.6l1.7 1.6l1.7-1.6l1.7 1.6l1.6-1.6" fill="none" stroke="#e85d75" stroke-width="1.1" stroke-linejoin="round"/><path d="M4.8 14h10.4" stroke="#4aa3df" stroke-width="1.2"/>` : '');
  else if (shape === 'bar') b = `<rect x="3.4" y="4.6" width="13.2" height="12.4" rx="1.4" fill="${col}"${O}/><path d="M7.8 4.6v8M12.2 4.6v8M3.4 8.6h13.2" stroke="${lt}" stroke-width=".8" opacity=".45"/><path d="M3.4 12.4h13.2v3.2q0 1.4-1.4 1.4h-10.4q-1.4 0-1.4-1.4z" fill="#e85d75"/><rect x="6.6" y="13.6" width="6.8" height="2" rx=".6" fill="#fff" opacity=".85"/>`;
  else if (shape === 'cookie') b = `<circle cx="10" cy="10.6" r="7.4" fill="${col}"${O}/>` + dots([[7.2, 8.2, 1.2, '#5a3418'], [12, 7.6, 1, '#5a3418'], [13.2, 11.8, 1.2, '#5a3418'], [8.2, 13.2, 1.1, '#5a3418'], [10.4, 10.6, .8, '#5a3418']]);
  else if (shape === 'roll') b = `<path d="M3.4 6.6v8.6a6.6 3 0 0 0 13.2 0v-8.6z" fill="${col}"${G}/><ellipse cx="10" cy="6.6" rx="6.6" ry="3" fill="#fff"${G}/><ellipse cx="10" cy="6.6" rx="2.3" ry="1" fill="#9aa3b5"/><path d="M5.6 11v5M14.4 11v5" stroke="#b9c1cf" stroke-width=".7"/>`;
  else if (shape === 'sausage') b = `<path d="M3 13.8q-.4-2.6 2.2-3.4q4.6-.4 8-3.6q2.2-1.6 3.6.4q1 2.2-.8 3.6q-4.4 3.8-10 4.8q-2.6.2-3-1.8z" fill="${col}"${O}/><path d="M5.4 12q5-1 8.8-4.2" fill="none" stroke="${lt}" stroke-width="1" opacity=".7" stroke-linecap="round"/>` + dots([[2.8, 14.6, .9], [17.1, 6.8, .9]]);
  else if (shape === 'pizza') b = `<circle cx="10" cy="10.6" r="7.7" fill="#e3b064" stroke="#a8732e" stroke-width=".9"/><circle cx="10" cy="10.6" r="6" fill="#d9462f"/><circle cx="10" cy="10.6" r="5.3" fill="#f6d77a"/>` + dots([[7.8, 8.8, 1.3, '#b8322a'], [12.4, 9.4, 1.3, '#b8322a'], [10, 13, 1.3, '#b8322a'], [10.4, 7.2, .6, '#3f9a4a'], [7.4, 12, .6, '#3f9a4a'], [13, 12.4, .6, '#3f9a4a']]);
  else if (shape === 'cone') b = `<path d="M6.2 10.2h7.6l-3.8 8.4z" fill="#d9a05b" stroke="#9a6a2e" stroke-width=".8" stroke-linejoin="round"/><path d="M7.6 11.6l3.4 4M12.4 11.6l-3.4 4" stroke="#9a6a2e" stroke-width=".6" opacity=".7"/><circle cx="10" cy="7.2" r="4.8" fill="${col}"${O}/><circle cx="8.2" cy="5.6" r="1.3" fill="#fff" opacity=".6"/><circle cx="10.6" cy="2.6" r="1.3" fill="#e5484d"/>`;
  else if (shape === 'tube') b = `<path d="M3.6 6.6l10.6-1.6q1.2 5 0 10l-10.6-1.6q-1-3.4 0-6.8z" fill="#fcfcf8"${G}/><path d="M5 8.4l8.2-1v5.2l-8.2-1z" fill="${col}"/><rect x="14.2" y="7.4" width="3.2" height="5.2" rx=".9" fill="${col}"${O}/>`;
  else if (shape === 'soap') b = `<rect x="3" y="7.4" width="14" height="9" rx="3.6" fill="${col}"${O}/><rect x="5.6" y="9.6" width="8.8" height="4.6" rx="2" fill="none" stroke="${lt}" stroke-width=".9"/><circle cx="15" cy="5" r="1.7" fill="#fff" fill-opacity=".6" stroke="${lt}" stroke-width=".7"/><circle cx="11.8" cy="3.8" r="1" fill="#fff" fill-opacity=".6" stroke="${lt}" stroke-width=".7"/>`;
  else if (shape === 'spray') b = `<rect x="8.6" y="1.8" width="2.8" height="2.6" rx=".6" fill="#8a93a6"/><path d="M6.8 6.6q.4-2.4 3.2-2.4t3.2 2.4z" fill="#d9dde6" stroke="#8a93a6" stroke-width=".7"/><rect x="6.4" y="6.4" width="7.2" height="12" rx="1.8" fill="${col}"${O}/><rect x="7.6" y="10" width="4.8" height="4.6" rx=".8" fill="#fff" opacity=".88"/>`;
  else if (shape === 'flower') b = `<path d="M10 9.6v8.8" stroke="#3f9a4a" stroke-width="1.4" stroke-linecap="round"/><path d="M10 16q-3.8-.4-4.6-4.2q3.6.2 4.6 4.2z" fill="#4fae55"/><path d="M10 14.6q3.4-.6 4-3.8q-3.2.4-4 3.8z" fill="#5cc063"/><path d="M6.4 3.2l1.8 1.8l1.8-2.4l1.8 2.4l1.8-1.8q1 5-1 6.6q-2.6 1.4-5.2 0q-2-1.6-1-6.6z" fill="${col}"${O}/><path d="M10 4.4v5" stroke="${dk}" stroke-width=".7" opacity=".5"/>`;
  else if (shape === 'pumpkin') b = `<path d="M9.2 6.2q-.2-2.6 2-3.4l.9 1.3q-1.3.6-1.1 2.1z" fill="#4f8a3a"/><ellipse cx="10" cy="11.8" rx="7.7" ry="6.1" fill="${col}"${O}/><ellipse cx="10" cy="11.8" rx="3.5" ry="6" fill="none" stroke="${dk}" stroke-width=".8" opacity=".5"/><path d="M10 5.8v12" stroke="${dk}" stroke-width=".8" opacity=".4"/><ellipse cx="6.4" cy="9.2" rx="1.6" ry="1" fill="#fff" opacity=".4" transform="rotate(-30 6.4 9.2)"/>`;
  else if (shape === 'tea') b = `<path d="M13.4 5.8v-2.4" stroke="#8a93a6" stroke-width=".7"/><rect x="12" y="1.2" width="2.8" height="2.6" rx=".4" fill="#e85d75"/><rect x="3.6" y="5.6" width="12.8" height="12" rx="1.5" fill="${col}"${O}/><rect x="4" y="6" width="12" height="2.6" fill="${lt}" opacity=".75"/><rect x="6" y="10" width="8" height="5.8" rx=".9" fill="#fff" opacity=".92"/><path d="M8 14.8q.2-3.4 4-3.6q.2 3.6-4 3.6z" fill="#4fae55"/><path d="M8.2 14.6l2.6-2.4" stroke="#2f7a3a" stroke-width=".5"/>`;
  else if (shape === 'butter') b = `<path d="M2.6 8.6l2.4-2.8h11l1.4 2.8v7.2q0 1-1 1h-12.8q-1 0-1-1z" fill="${col}"${O}/><path d="M2.6 8.6l2.4-2.8h11l1.4 2.8z" fill="${lt}" opacity=".85"/><rect x="5.2" y="10.2" width="9.6" height="4.6" rx=".8" fill="#fff" opacity=".92"/><rect x="6.6" y="11.7" width="6.8" height="1.6" rx=".8" fill="#4aa3df"/>`;
  else if (shape === 'cbox') b = `<rect x="2" y="3.4" width="16" height="14.2" rx="1.2" fill="${col}"${O}/><path d="M2 8h16" stroke="${dk}" stroke-width=".8" opacity=".6"/><rect x="8.6" y="3.4" width="2.8" height="14.2" fill="#ecd9b0"/>`;
  else b = `<rect x="4.2" y="4.6" width="11.6" height="13" rx="1.5" fill="${col}"${O}/><rect x="4.6" y="5" width="10.8" height="2.8" fill="${lt}" opacity=".75"/><rect x="6.4" y="10" width="7.2" height="4.8" rx=".9" fill="#fff" opacity=".88"/>` + (shape === 'frost' ? dots([[6, 8.8, .8, '#fff'], [14, 16, .8, '#fff'], [13.6, 8.4, .6, '#fff']]) + `<path d="M10 11v2.8M8.8 11.7l2.4 1.4M11.2 11.7l-2.4 1.4" stroke="#6fc3ea" stroke-width=".7" stroke-linecap="round"/>` : '');
  return svgWrap(px || 48, px || 48, '0 0 20 20', b);
}
function itemSpec(p) { const sp = ITEM_SPEC[p.id] || 'box'; return typeof sp === 'string' ? [sp, p.color] : sp; }
function itemSprite(p) { const sp = itemSpec(p); return sprGet('item|' + sp[0] + sp[1], 64, 64, () => itemSVG(sp[0], sp[1], 64)); }
const PIC = new Map();
function pic(p) {            // productplaatje voor in de menu's (of de emoji als sprites uit staan)
  if (!sprOn()) return p.icon;
  let h = PIC.get(p.id);
  if (!h) { const sp = itemSpec(p); h = `<img class='pico' alt='' src='data:image/svg+xml;charset=utf-8,${encodeURIComponent(itemSVG(sp[0], sp[1], 40)).replace(/'/g, '%27')}'>`; PIC.set(p.id, h); }
  return h;
}

/* ---------- kassa's, magazijn en decoratie ---------- */
function sprDraw(c, spr, x, y, w, h, ts, top) { sprBlit(c, spr, x, y - ts * top / 64, w, h + ts * (top + SPR_BOT) / 64); }
const sprBox = (W, H, top, body) => svgWrap(W * 2, (H + top + SPR_BOT) * 2, `0 ${-top} ${W} ${H + top + SPR_BOT}`, body);
const sprGrad = (id, a, b) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
function kassaSprite(wt, ht, bx, by, sx, sy, open) {
  const W = Math.round(wt * 64), H = Math.round(ht * 64);
  return sprGet(['kassa', W, H, bx, by, sx, sy, open ? 1 : 0].join('|'), W * 2, (H + SPR_TOP + SPR_BOT) * 2, () => {
    const m = 5.12, lift = 14.08, X = bx * 64, Y = by * 64 - lift, X2 = sx * 64, Y2 = sy * 64 - lift, rx = X2 + 32 + (bx - sx) * 21.8, ry = Y2 + 32 + (by - sy) * 21.8;
    return sprBox(W, H, SPR_TOP, `<defs>${sprGrad('f', '#5d6a88', '#3a4561')}${sprGrad('t', '#f8fafc', '#dce1eb')}</defs>
<rect x="${m}" y="${H - m - lift - 3.2}" width="${W - 2 * m}" height="${lift + 3.2}" rx="3.8" fill="url(#f)" stroke="#2c3550" stroke-width="1.3"/><rect x="${m}" y="${H - m - 4.2}" width="${W - 2 * m}" height="4.2" rx="2" fill="#2c3550"/><rect x="${m + 3}" y="${H - m - lift + 3.4}" width="${W - 2 * m - 6}" height="2.4" rx="1.2" fill="#e8573f"/>
<rect x="${m}" y="${m - lift}" width="${W - 2 * m}" height="${H - 2 * m}" rx="6.4" fill="url(#t)" stroke="#98a4bd" stroke-width="1.8"/><rect x="${m + 1.6}" y="${m - lift + 1.6}" width="${W - 2 * m - 3.2}" height="${H - 2 * m - 3.2}" rx="5" fill="none" stroke="#fff" stroke-opacity=".6"/>
<rect x="${X + 10.9}" y="${Y + 9.6}" width="42.2" height="44.8" rx="3.8" fill="#232836" stroke="#aab4c7" stroke-width="1.6"/>
<rect x="${X2 + 9}" y="${Y2 + 9}" width="46" height="46" rx="9" fill="#cfd5e2" stroke="#aab3c6"/>
<rect x="${rx - 10.5}" y="${ry - 9}" width="21" height="18" rx="2.6" fill="#2f3750" stroke="#1d2233"/><rect x="${rx - 7.4}" y="${ry - 6.6}" width="14.8" height="6.6" rx="1" fill="${open ? '#8ff0c0' : '#6b7386'}"/>${[-5.6, -1.4, 2.8].map(d => `<rect x="${rx + d}" y="${ry + 2.6}" width="2.8" height="2" rx=".5" fill="#aeb7c8"/><rect x="${rx + d}" y="${ry + 5.6}" width="2.8" height="2" rx=".5" fill="#8f99ad"/>`).join('')}`);
  });
}
function kassaSelfSprite(wt, ht, open) {
  const W = Math.round(wt * 64), H = Math.round(ht * 64);
  return sprGet(['self', W, H, open ? 1 : 0].join('|'), W * 2, (H + SPR_TOP + SPR_BOT) * 2, () => {
    const m = 5.12, lift = 14.08;
    return sprBox(W, H, SPR_TOP, `<defs>${sprGrad('f', '#46516e', '#2e3750')}${sprGrad('t', '#6a7896', '#4c5977')}</defs>
<rect x="${m}" y="${H - m - lift - 3.2}" width="${W - 2 * m}" height="${lift + 3.2}" rx="3.8" fill="url(#f)" stroke="#232a3f" stroke-width="1.3"/>
<rect x="${m}" y="${m - lift}" width="${W - 2 * m}" height="${H - 2 * m}" rx="7.6" fill="url(#t)" stroke="#2f3750" stroke-width="1.8"/>
<rect x="12.8" y="${10.2 - lift}" width="38.4" height="21.8" rx="3" fill="${open ? '#7fe9ff' : '#59657a'}" stroke="#232a3f" stroke-width="1.2"/>${open ? `<text x="32" y="${25 - lift}" font-family="sans-serif" font-weight="700" font-size="10.5" fill="#12506b" text-anchor="middle">SCAN</text>` : ''}
<rect x="12.8" y="${37.1 - lift}" width="38.4" height="15.4" rx="3" fill="#2b3246" stroke="#1d2233"/><rect x="16.6" y="${44.2 - lift}" width="30.8" height="1.9" fill="${open ? '#ff5a5a' : '#555'}"/><circle cx="${W - m - 6}" cy="${H - m - 6}" r="1.6" fill="${open ? '#6fe0a0' : '#e5484d'}"/>`);
  });
}
const STORE_TOP = 18;
function drawStoreSprite(c, o, f, x, y, w, h, ts, fill) {
  const W = Math.round(w / ts * 64), H = Math.round(h / ts * 64), amb = f.cls === 'amb', frz = f.cls === 'frz';
  const spr = sprGet(['store', f.cls, W, H].join('|'), W * 2, (H + STORE_TOP + SPR_BOT) * 2, () => {
    const m = 3.84, lift = 19.2, tx = m, ty = m - lift, tw = W - 2 * m, th = H - 2 * m, sh = `<rect x="${m * 0.3}" y="${H - lift * 0.6}" width="${W - m * 0.6}" height="${lift * 0.8}" rx="5" fill="rgba(30,30,60,.2)"/>`;
    if (amb) return sprBox(W, H, STORE_TOP, `<defs>${sprGrad('f', '#647089', '#465069')}<pattern id="g" width="6" height="6" patternUnits="userSpaceOnUse"><path d="M0 0h6M0 0v6" stroke="#6f7c98" stroke-width="1"/></pattern></defs>${sh}
<rect x="${tx}" y="${H - m - lift}" width="${tw}" height="${lift}" fill="url(#f)"/><rect x="${tx}" y="${H - m - lift * 0.62}" width="${tw}" height="${lift * 0.2}" fill="#f0983a" stroke="#b96a1c" stroke-width=".8"/>
<rect x="${tx}" y="${H - m - lift}" width="4.6" height="${lift}" fill="#f0983a" stroke="#b96a1c" stroke-width=".8"/><rect x="${W - m - 4.6}" y="${H - m - lift}" width="4.6" height="${lift}" fill="#f0983a" stroke="#b96a1c" stroke-width=".8"/>
<rect x="${tx}" y="${ty}" width="${tw}" height="${th}" rx="2.6" fill="#7d8aa6" stroke="#55617c" stroke-width="1.6"/><rect x="${tx + 3.2}" y="${ty + 3.2}" width="${tw - 6.4}" height="${th - 6.4}" rx="2" fill="#96a3bd"/><rect x="${tx + 3.2}" y="${ty + 3.2}" width="${tw - 6.4}" height="${th - 6.4}" rx="2" fill="url(#g)"/>
${[[tx, ty], [tx + tw - 5.2, ty], [tx, ty + th - 5.2], [tx + tw - 5.2, ty + th - 5.2]].map(q => `<rect x="${q[0]}" y="${q[1]}" width="5.2" height="5.2" rx="1" fill="#f0983a" stroke="#b96a1c" stroke-width=".8"/>`).join('')}`);
    const cx = tx + tw / 2, cy = ty + th / 2 - 2, r = Math.min(tw, th) * 0.25, col = frz ? '#3a8ed6' : '#6fc3ea'; let fl = '';
    for (let i = 0; i < 6; i++) fl += `<g transform="rotate(${i * 60} ${cx} ${cy})"><path d="M${cx} ${cy}v${-r}M${cx} ${cy - r * 0.62}l${-r * 0.24} ${-r * 0.22}M${cx} ${cy - r * 0.62}l${r * 0.24} ${-r * 0.22}" fill="none" stroke="${col}" stroke-width="2.6" stroke-linecap="round"/></g>`;
    return sprBox(W, H, STORE_TOP, `<defs>${sprGrad('f', frz ? '#d3e6f4' : '#e6edf3', frz ? '#a9c6de' : '#bfcdd9')}${sprGrad('t', frz ? '#e9f5ff' : '#fbfdfe', frz ? '#cbe3f6' : '#e3ecf2')}</defs>${sh}
<rect x="${tx}" y="${H - m - lift - 3.2}" width="${tw}" height="${lift + 3.2}" rx="3.2" fill="url(#f)" stroke="${frz ? '#6f9ac0' : '#93a8ba'}" stroke-width="1.2"/><rect x="${tx + tw * 0.3}" y="${H - m - lift * 0.94}" width="${tw * 0.4}" height="${lift * 0.94}" rx="2" fill="${frz ? '#8fb6d6' : '#a9bccb'}" stroke="${frz ? '#6f9ac0' : '#8ea3b5'}"/><rect x="${tx + tw * 0.62}" y="${H - m - lift * 0.62}" width="2.6" height="${lift * 0.34}" rx="1.3" fill="#4d5b70"/>
<rect x="${tx}" y="${ty}" width="${tw}" height="${th}" rx="6.4" fill="url(#t)" stroke="${frz ? '#7fb0da' : '#a9bccb'}" stroke-width="2.2"/><rect x="${tx + 2}" y="${ty + 2}" width="${tw - 4}" height="${th - 4}" rx="4.8" fill="none" stroke="#fff" stroke-opacity=".7"/>${fl}
<rect x="${tx + 7.7}" y="${ty + th - 15.4}" width="${tw - 15.4}" height="6.4" rx="3.2" fill="rgba(30,50,80,.2)"/>`);
  });
  if (!spr) return false;
  sprDraw(c, spr, x, y, w, h, ts, STORE_TOP);
  const m = ts * 0.06, lift = ts * 0.3, tx = x + m, ty = y + m - lift, tw = w - 2 * m, th = h - 2 * m;
  if (amb) {
    const cell = ts * 0.28, cols = Math.max(1, Math.floor((tw - ts * 0.1) / cell)), rows = Math.max(1, Math.floor((th - ts * 0.1) / cell)), n = Math.ceil(fill * cols * rows), cw = (tw - ts * 0.1) / cols, ch = (th - ts * 0.1) / rows;
    const b0 = sprGet('item|cbox#c99a61', 64, 64, () => itemSVG('cbox', '#c99a61', 64)), b1 = sprGet('item|cbox#b5854d', 64, 64, () => itemSVG('cbox', '#b5854d', 64));
    for (let i = 0; i < n; i++) {
      const bx = tx + ts * 0.05 + (i % cols) * cw, by = ty + ts * 0.05 + (i / cols | 0) * ch, im = (i * 7) % 3 ? b0 : b1;
      if (im) sprBlit(c, im, bx - cw * 0.06, by - ch * 0.1, cw * 1.12, ch * 1.12);
      else { c.fillStyle = '#c99a61'; c.fillRect(bx + cw * 0.08, by + ch * 0.08, cw * 0.84, ch * 0.84); }
    }
  } else { c.fillStyle = frz ? '#3a8ed6' : '#4fb3e8'; rr(c, tx + ts * 0.12, ty + th - ts * 0.24, (tw - ts * 0.24) * clamp(fill, 0, 1), ts * 0.1, ts * 0.05); c.fill(); }
  for (let i = 0; i < (o.lv | 0); i++) {        // gouden sterretjes per uitbreiding
    const gx = x + m + ts * (0.16 + i * 0.19), gy = y + h - m - lift * 0.3;
    c.fillStyle = '#ffd84d'; c.strokeStyle = '#a8791a'; c.lineWidth = Math.max(1, ts * 0.02); c.beginPath();
    for (let k = 0; k < 10; k++) { const r = ts * (k % 2 ? 0.04 : 0.085), an = -Math.PI / 2 + k * Math.PI / 5; c.lineTo(gx + Math.cos(an) * r, gy + Math.sin(an) * r); }
    c.closePath(); c.fill(); c.stroke();
  }
  return true;
}
function decoSprite(t, se) {
  return sprGet('deco|' + t + se, 128, (64 + SPR_TOP + SPR_BOT) * 2, () => {
    const O = SPR_O; let b;
    if (t === 'plant') b = `<ellipse cx="32" cy="52.5" rx="19" ry="7.4" fill="rgba(30,30,60,.2)"/><path d="M19.6 32h24.8l-3 19.4q-.4 2-2.4 2h-14q-2 0-2.4-2z" fill="#b5623a"${O}/><path d="M21 40h22l-.6 4h-20.8z" fill="#000" opacity=".1"/><rect x="17.4" y="28" width="29.2" height="6" rx="2.4" fill="#cf7a4c"${O}/>
${[[-34, 20, 24, 7.4, 15, '#3f9a4a'], [34, 44, 24, 7.4, 15, '#3f9a4a'], [-14, 25, 16, 7.6, 17, '#4fae55'], [16, 39, 16, 7.6, 17, '#4fae55'], [0, 32, 10, 8, 19, '#5cc063'], [-52, 17, 30, 5.6, 10, '#6ccc6f'], [52, 47, 30, 5.6, 10, '#6ccc6f']].map(l => `<g transform="rotate(${l[0]} 32 30)"><ellipse cx="32" cy="${30 - l[4]}" rx="${l[3]}" ry="${l[4]}" fill="${l[5]}"${O}/><path d="M32 30v${-l[4] * 1.6}" stroke="#2f7a3a" stroke-width="1" opacity=".5"/></g>`).join('')}`;
    else if (t === 'bak') b = `<ellipse cx="32" cy="51.5" rx="17" ry="6.4" fill="rgba(30,30,60,.2)"/><path d="M19 19h26l-2 30q-.3 3-3.2 3h-15.6q-2.9 0-3.2-3z" fill="#6b7689"${O}/><path d="M20.2 34h23.6l-.3 3.4h-23z" fill="#000" opacity=".16"/><path d="M26 24v22M32 24v22M38 24v22" stroke="#fff" stroke-width="1" opacity=".18"/><ellipse cx="32" cy="19" rx="15" ry="7" fill="#3fb46a"${O}/><ellipse cx="32" cy="19" rx="8" ry="3.4" fill="#1f2937"/>`;
    else if (t === 'bord') b = `<ellipse cx="32" cy="54" rx="19" ry="6.4" fill="rgba(30,30,60,.2)"/><path d="M17 12l-3 42M47 12l3 42" stroke="#7a5a3a" stroke-width="3.4" stroke-linecap="round"/><rect x="12.8" y="5" width="38.4" height="36" rx="4" fill="#e8573f"${O}/><rect x="16.6" y="8.8" width="30.8" height="28.4" rx="2.6" fill="#ffd84d"/><text x="32" y="31" font-family="sans-serif" font-weight="900" font-size="22" fill="#e8573f" text-anchor="middle">%</text>`;
    else if (t === 'promo') b = `<ellipse cx="32" cy="53" rx="21" ry="7.6" fill="rgba(30,30,60,.2)"/><path d="M13 40h38v9.4q-19 7.4-38 0z" fill="#e8573f"${O}/><ellipse cx="32" cy="40" rx="19" ry="6.8" fill="#ffd84d"${O}/><ellipse cx="32" cy="39.4" rx="14" ry="4.6" fill="#fff3b0"/><path d="M20 47.6l1.2 2.4l2.6.4l-1.9 1.8l.5 2.6l-2.4-1.3l-2.4 1.3l.5-2.6l-1.9-1.8l2.6-.4z" fill="#ffd84d"/><path d="M44 47.6l1.2 2.4l2.6.4l-1.9 1.8l.5 2.6l-2.4-1.3l-2.4 1.3l.5-2.6l-1.9-1.8l2.6-.4z" fill="#ffd84d"/>`;
    else if (t === 'seizoen') {
      const sh = `<ellipse cx="32" cy="53" rx="20" ry="7" fill="rgba(30,30,60,.2)"/>`;
      if (se === 0) b = sh + `<path d="M32 36V2M32 24L19 11M32 19L45 8M32 30L21 23M32 29L44 22" fill="none" stroke="#7a5a3a" stroke-width="2.2" stroke-linecap="round"/>${[[19, 13, '#f6d651'], [45, 10, '#f0668d'], [21, 26, '#7cc6ee'], [44, 25, '#8fd694'], [32, 3, '#b79be8']].map(q => `<ellipse cx="${q[0]}" cy="${q[1]}" rx="3.4" ry="4.4" fill="${q[2]}"${O}/>`).join('')}<path d="M23 34h18l-2.2 18q-.3 2-2.4 2h-8.8q-2.1 0-2.4-2z" fill="#7fb0da"${O}/><path d="M24 40h16l-.5 4h-15z" fill="#fff" opacity=".45"/>`;
      else if (se === 1) b = sh + `<path d="M32 53V8" stroke="#8a6a44" stroke-width="2.6" stroke-linecap="round"/><path d="M6 18Q32-12 58 18Z" fill="#e8573f"${O}/><path d="M19 18Q22 2 32-1.6Q27 8 27.6 18ZM36.4 18Q37 8 32-1.6Q42 2 45 18Z" fill="#fff"/><circle cx="45" cy="46" r="7.4" fill="#fff"${O}/><path d="M45 38.6a7.4 7.4 0 0 1 6.4 11.2q-4.4-5.2-6.4-11.2z" fill="#3d9bf0"/><path d="M45 38.6a7.4 7.4 0 0 0-6.4 11.2q4.4-5.2 6.4-11.2z" fill="#ffd84d"/>`;
      else if (se === 2) b = sh + `<rect x="13" y="36" width="38" height="17" rx="3" fill="#e0b85a"${O}/><path d="M13 42h38M13 47.5h38M24 36v17M40 36v17" stroke="#b98f35" stroke-width="1" opacity=".7"/><path d="M25 19q-.4-4 3-5l1.2 2q-2 .8-1.6 3z" fill="#4f8a3a"/><ellipse cx="26" cy="29" rx="12" ry="9.6" fill="#ee7d22"${O}/><ellipse cx="26" cy="29" rx="5.4" ry="9.4" fill="none" stroke="#b55a12" stroke-width="1" opacity=".6"/><ellipse cx="43" cy="33" rx="8" ry="6.6" fill="#f2a03a"${O}/><path d="M43 26.6v12.8" stroke="#b55a12" stroke-width="1" opacity=".5"/><path d="M36 22q5-5 9-1q-4 4-9 1z" fill="#c9562a"/>`;
      else b = sh + `<rect x="28.6" y="44" width="6.8" height="9" fill="#7a5a3a"${O}/><path d="M32 14L52 46H12Z" fill="#23824a"${O}/><path d="M32 2L47 28H17Z" fill="#2f9d58"${O}/><path d="M32-9L42 10H22Z" fill="#3fb46a"${O}/>${[[26, 22, '#e5484d'], [39, 24, '#ffd84d'], [22, 38, '#ffd84d'], [33, 36, '#e5484d'], [43, 40, '#7cc6ee'], [32, 6, '#7cc6ee']].map(q => `<circle cx="${q[0]}" cy="${q[1]}" r="2.4" fill="${q[2]}" stroke="#241f38" stroke-opacity=".4" stroke-width=".8"/>`).join('')}<path d="M32-13.6l1.5 3l3.3.5l-2.4 2.3l.6 3.3l-3-1.6l-3 1.6l.6-3.3l-2.4-2.3l3.3-.5z" fill="#ffd84d" stroke="#a8791a" stroke-width=".8"/>`;
    }
    else b = `<path d="M32 -12v14" stroke="#3c4155" stroke-width="2"/><circle cx="32" cy="16" r="13.4" fill="#3a3f52"${O}/><circle cx="32" cy="16" r="8.8" fill="#ffe9a3"/><circle cx="29" cy="13" r="2.6" fill="#fff" opacity=".7"/>`;
    return sprBox(64, 64, SPR_TOP, b);
  });
}
function drawDecoSprite(c, o, f, x, y, w, h, ts) {
  const t = o.type; if (!DECO_SPR[t]) return false;
  const spr = decoSprite(t, t === 'seizoen' ? season() : 0);
  if (!spr) return false;
  if (t === 'lamp') { const cx = x + w / 2, cy = y + h / 2, g = c.createRadialGradient(cx, cy, ts * 0.05, cx, cy, ts * 1.5); g.addColorStop(0, 'rgba(255,236,170,.42)'); g.addColorStop(1, 'rgba(255,236,170,0)'); c.fillStyle = g; c.beginPath(); c.arc(cx, cy, ts * 1.5, 0, 6.3); c.fill(); }
  sprDraw(c, spr, x, y, w, h, ts, SPR_TOP);
  if (t === 'promo') {        // het reuzenproduct zelf, zachtjes dansend op het podium
    const p = PROD[o.pid] || PROD.banaan, im = itemSprite(p), d = ts * 0.98, bob = Math.sin(animT * 2 + (o.id || 0)) * ts * 0.025;
    if (im) { c.globalAlpha = o.pid || !(o.id > 0) ? 1 : 0.45; sprBlit(c, im, x + w / 2 - d / 2, y + h * 0.56 - d + bob, d, d); c.globalAlpha = 1; }
    if (!o.pid && o.id > 0) { c.fillStyle = '#1f2a44'; c.font = '900 ' + Math.round(ts * 0.4) + 'px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('?', x + w / 2, y + h * 0.12); }
  }
  return true;
}
const DECO_SPR = { plant: 1, bak: 1, bord: 1, lamp: 1, promo: 1, seizoen: 1 };
function sprPreload() {        // zodat de plaatjes klaarstaan voordat ze nodig zijn
  for (const k in FURN) { const f = FURN[k]; if (f.kind !== 'shelf') continue; const n = f.slots || 1; shelfSprite(f.disp, f.w, f.h, n); shelfSprite(f.disp, f.h, f.w, n); }
  for (const p of P) itemSprite(p);
  kassaSprite(1, 2, 0, 0, 0, 1, true); kassaSelfSprite(1, 1, true);
  for (const t in DECO_SPR) for (const se of (t === 'seizoen' ? [0, 1, 2, 3] : [0])) decoSprite(t, se);
  for (let se = 0; se < 4; se++) for (let k = 0; k < 3; k++) treeSprite(k, se);
  for (let k = 0; k < 2; k++) for (let i = 0; i < CAR_COLS.length; i++) carSprite(k, i);
}

/* ---------- auto's van bovenaf, neus naar rechts: personenauto (0) en bestelbus (1) ---------- */
function carSVG(kind, col) {
  const O = SPR_O;
  let b = [[17, 2.5], [17, 47.5], [70, 2.5], [70, 47.5]].map(q => `<rect x="${q[0]}" y="${q[1]}" width="15" height="6" rx="2.5" fill="#23252d"/>`).join('');
  b += `<rect x="${kind ? 78 : 65}" y="3.2" width="5" height="4" rx="1.3" fill="${col}"${O}/><rect x="${kind ? 78 : 65}" y="48.8" width="5" height="4" rx="1.3" fill="${col}"${O}/>`;
  b += `<rect x="4" y="6" width="96" height="44" rx="${kind ? 7 : 13}" fill="${col}"${O}/>`;
  if (kind) {
    b += `<rect x="9" y="10" width="64" height="36" rx="4" fill="#fff" opacity=".17"/><path d="M25 10v36M41 10v36M57 10v36" stroke="#000" stroke-width="1" opacity=".1"/>`;
    b += `<rect x="76" y="10.5" width="13" height="35" rx="4.5" fill="#2c3b57"/><path d="M79 13l7 1.5v7l-7-1z" fill="#fff" opacity=".22"/>`;
  } else {
    b += `<rect x="20" y="10.5" width="55" height="35" rx="9.5" fill="#2c3b57"/><rect x="31" y="12.6" width="31" height="30.8" rx="5" fill="${col}"/><rect x="31" y="12.6" width="31" height="30.8" rx="5" fill="#fff" opacity=".17"/>`;
    b += `<path d="M65 14.5l7 2.5v6l-7-1.5z" fill="#fff" opacity=".24"/><path d="M80 13Q86 28 80 43" fill="none" stroke="#000" stroke-width="1.2" opacity=".13"/>`;
  }
  b += `<rect x="95" y="11" width="4.6" height="8" rx="2" fill="#fff3b0"/><rect x="95" y="37" width="4.6" height="8" rx="2" fill="#fff3b0"/><rect x="4.4" y="11" width="3.6" height="8" rx="1.6" fill="#e23b3b"/><rect x="4.4" y="37" width="3.6" height="8" rx="1.6" fill="#e23b3b"/>`;
  return svgWrap(208, 112, '0 0 104 56', b);
}
function carSprite(kind, col) { return sprGet('car|' + kind + col, 208, 112, () => carSVG(kind, CAR_COLS[col])); }

/* ---------- bomen buiten: 3 soorten (loofboom, berk, spar) × 4 seizoenen ---------- */
const TREE_BASE = 119.5 / 128;      // hoogte van de voet van de stam in het plaatje
function treeSVG(kind, se) {
  const O = SPR_O, rs = i => seeded(i * 3.7 + kind * 31 + se * 17 + 5);
  let b = `<ellipse cx="48" cy="119.5" rx="${kind === 0 ? 30 : 23}" ry="6.6" fill="rgba(25,35,55,.2)"/>`;
  // bladerdak: eerst één doorlopende omtrek om alle bollen, daarna de kleurvlakken (donker onder, licht boven)
  const crown = (L, col) => `<g opacity=".5">${L.map(q => `<circle cx="${q[0]}" cy="${q[1]}" r="${q[2] + 1.15}" fill="#241f38"/>`).join('')}</g>` + L.map((q, i) => `<circle cx="${q[0]}" cy="${q[1]}" r="${q[2]}" fill="${col(q[3], i)}"/>`).join('');
  const dots = (L, n, cols, r0, r1) => { let o = ''; for (let i = 0; i < n; i++) { const q = L[Math.floor(rs(i) * L.length)], a = rs(i + 40) * 6.283, d = Math.sqrt(rs(i + 80)) * q[2] * 0.78; o += `<circle cx="${(q[0] + Math.cos(a) * d).toFixed(1)}" cy="${(q[1] + Math.sin(a) * d).toFixed(1)}" r="${(r0 + rs(i + 120) * (r1 - r0)).toFixed(1)}" fill="${cols[i % cols.length]}"/>`; } return o; };
  const limbs = (L, col) => `<g fill="none" stroke-linecap="round"><g stroke="#241f38" opacity=".5">${L.map(q => `<path d="${q[0]}" stroke-width="${q[1] + 2.2}"/>`).join('')}</g><g stroke="${col}">${L.map(q => `<path d="${q[0]}" stroke-width="${q[1]}"/>`).join('')}</g><g stroke="#fff" transform="translate(0 -1.3)">${L.map((q, i) => `<path d="${q[0]}" stroke-width="${Math.max(1.1, q[1] * 0.5)}" stroke-dasharray="${5 + i % 3 * 2} ${3 + i % 2 * 2}"/>`).join('')}</g></g>`;
  const mound = `<ellipse cx="48" cy="119" rx="19" ry="5" fill="#fff"/><ellipse cx="48" cy="120.4" rx="15" ry="2.6" fill="#c7d6e8" opacity=".55"/>`;
  const AUT = [['#fbdc63', '#f6c247'], ['#ee9a33', '#e27d2d', '#f2b03c', '#d95f2c'], ['#d2622b', '#bd4a29', '#c9772c']];
  if (kind === 2) {        // spar: blijft het hele jaar groen
    const T = ['M48 6L68 46Q62 43 57 48Q52 44 48 49Q44 44 39 48Q34 43 28 46Z', 'M48 28L78 76Q71 73 65 78Q57 73 48 79Q39 73 31 78Q25 73 18 76Z', 'M48 50L87 103Q79 100 72 105Q64 100 56 106Q48 101 40 106Q32 100 24 105Q17 100 9 103Z'];
    const cols = se === 3 ? ['#3f9f68', '#2f8757', '#237148'] : se === 2 ? ['#44a769', '#338f58', '#277749'] : se === 0 ? ['#63cc83', '#48b26c', '#35975a'] : ['#4dba72', '#38a05f', '#2a854d'];
    b += `<clipPath id="rh"><rect x="48" y="0" width="48" height="128"/></clipPath>`;
    b += `<rect x="44.4" y="103" width="7.2" height="16.5" rx="1.6" fill="#7a5a3a"${O}/>`;
    for (let i = 2; i >= 0; i--) {
      b += `<path d="${T[i]}" fill="${cols[i]}"${O}/><path d="${T[i]}" fill="#000" opacity=".11" clip-path="url(#rh)"/>`;
      if (se === 3 && i > 0) b += `<path d="${T[i - 1]}" fill="#fff" transform="translate(${48 * 0.07} 6.5) scale(.93 1)"/>`;      // sneeuw die onder de tak erboven uitkomt
    }
    if (se === 3) b += `<path d="M48 6L59 28Q54 25 51 29Q48 25.5 45 29Q42 25 37 28Z" fill="#fff"/>` + [13, 26, 40, 56, 70, 83].map(x => `<ellipse cx="${x}" cy="102" rx="4.4" ry="2.2" fill="#fff"/>`).join('') + mound.replace('rx="19"', 'rx="15"');
    return svgWrap(240, 320, '0 0 96 128', b);
  }
  const oak = kind === 0;
  const L = oak ? [[48, 72, 23, 2], [26, 63, 18, 2], [70, 63, 18, 2], [48, 49, 27, 1], [30, 43, 18, 1], [66, 42, 18, 1], [50, 29, 17, 1], [41, 33, 15, 0], [27, 52, 9, 0], [58, 50, 8, 0]]
    : [[48, 70, 15, 2], [36, 60, 11.5, 2], [60, 60, 11.5, 2], [48, 51, 17, 1], [39, 41, 12.5, 1], [58, 40, 12.5, 1], [48, 27, 12, 1], [44, 34, 9.5, 0], [40, 55, 6, 0]];
  const trunk = oak ? `<path d="M42.3 119.5q2.8-13 1.6-34h8.2q-1.2 21 1.6 34q-5.7 2.2-11.4 0z" fill="#8a6240"${O}/><path d="M49.2 86h2.9q-1.2 21 1.6 33.5l-3.2.9q-2.2-16-1.3-34.4z" fill="#000" opacity=".15"/>`
    : `<path d="M45 119.5q1.5-${se === 3 ? 52 : 38} ${se === 3 ? '2.2-104h1.6q.7 52 2.2 104' : '1-79h4q-.5 41 1 79'}q-3 1.6-6 0z" fill="#f4f2ec"${O}/><path d="M45.7 108h2.7M48.7 97h2.3M45.9 86h2.3M48.8 75h1.9M46.2 64h2${se === 3 ? 'M48.4 52h1.6M46.8 41h1.6M48.2 30h1.2' : ''}" stroke="#4a4038" stroke-width="1.5" stroke-linecap="round"/>`;
  if (se === 3) {        // kaal, met sneeuw op de takken
    const B = oak ? [['M48 92Q46 70 31 50', 5], ['M48 92Q51 68 66 47', 5], ['M48 88Q48.6 58 48 24', 4.4], ['M39 66Q30 63 19 64', 2.8], ['M35 57Q33 46 26 36', 2.8], ['M58 62Q67 59 78 61', 2.8], ['M62 53Q65 42 72 33', 2.8], ['M48 52Q41 43 39 30', 2.6], ['M48.4 44Q55 36 57 22', 2.6], ['M31 50Q24 47 15 49', 2.2], ['M66 47Q73 43 82 44', 2.2], ['M48 24L46 11', 2], ['M39 30L35 19', 1.8], ['M57 22L61 12', 1.8], ['M26 36L20 29', 1.6], ['M72 33L78 26', 1.6]]
      : [['M47 84Q40 76 33 62', 2.4], ['M49 72Q57 64 63 50', 2.4], ['M47 60Q41 52 36 40', 2.2], ['M49 48Q55 41 59 29', 2.2], ['M48 36Q44 30 41 21', 1.9], ['M48.5 29Q52 23 54 15', 1.8], ['M38 70Q33 68 27 69', 1.5], ['M59 58Q64 56 70 57', 1.5], ['M40 49Q35 46 30 46', 1.4], ['M56 37Q61 34 66 35', 1.4]];
    b += (oak ? limbs(B, '#7a5a3c') + trunk : trunk + limbs(B, '#5d4d42')) + mound;
    return svgWrap(240, 320, '0 0 96 128', b);
  }
  const P3 = oak ? [['#bfeb97', '#9bd974', '#7cc25c'], ['#84d374', '#57b45a', '#3f9849']][se] : [['#def39e', '#c2e67a', '#a0d05e'], ['#abde78', '#84c85e', '#66af4f']][se];
  const col = se === 2 ? (t, i) => (oak ? AUT[t] : [['#fdea7a', '#fbe062'], ['#f7d245', '#f1c233', '#f9da58'], ['#e4ab2c', '#d99a26']][t])[(i * 2 + t) % (oak ? AUT[t].length : [2, 3, 2][t])] : t => P3[t];
  b += trunk + crown(L, col);
  if (se === 0) b += dots(L, oak ? 26 : 12, oak ? ['#ffd3e7', '#fff', '#ffb7d6', '#fff0f6'] : ['#f6ffcf', '#fff'], 1.6, 2.5);
  else if (se === 1) b += `<g fill="none" stroke="#2c7a3a" stroke-width="1.3" stroke-linecap="round" opacity=".3">${L.slice(0, 7).map((q, i) => `<path d="M${q[0] - q[2] * 0.5} ${q[1] + q[2] * 0.35}q${q[2] * 0.5} ${q[2] * 0.3} ${q[2]} 0"/>`).join('')}</g>`;
  else {        // herfst: gevallen blad rond de stam
    const lc = oak ? ['#ee9a33', '#d95f2c', '#f6c247', '#bd4a29'] : ['#f7d245', '#e4ab2c', '#fbe062'];
    for (let i = 0; i < (oak ? 11 : 7); i++) b += `<ellipse cx="${(20 + rs(i + 200) * 56).toFixed(1)}" cy="${(114 + rs(i + 230) * 10).toFixed(1)}" rx="3.1" ry="1.6" transform="rotate(${Math.round(rs(i + 260) * 180)} ${(20 + rs(i + 200) * 56).toFixed(1)} ${(114 + rs(i + 230) * 10).toFixed(1)})" fill="${lc[i % lc.length]}"/>`;
  }
  return svgWrap(240, 320, '0 0 96 128', b);
}
function treeSprite(kind, se) { return sprGet('tree|' + kind + se, 240, 320, () => treeSVG(kind, se)); }
function drawTree(c, t, se, ts) {
  const w = ts * 2.25 * t.s, h = ts * 3 * t.s, px = X(t.x), py = Y(t.y);
  if (px + w < 0 || px - w > VW || py + ts < 0 || py - h > VH) return;
  const spr = sprOn() && treeSprite(t.k, se);
  if (spr) {
    if (t.f) { c.save(); c.translate(px, 0); c.scale(-1, 1); sprBlit(c, spr, -w / 2, py - h * TREE_BASE, w, h); c.restore(); }
    else sprBlit(c, spr, px - w / 2, py - h * TREE_BASE, w, h);
    return;
  }
  // zonder sprites (of zolang het plaatje nog niet klaar is): een eenvoudige boom
  const lf = [['#9bd974', '#c2e67a', '#38a05f'], ['#57b45a', '#84c85e', '#38a05f'], ['#e58a2b', '#f1c233', '#338f58'], [null, null, '#2f8757']][se][t.k];
  c.fillStyle = 'rgba(25,35,55,.18)'; c.beginPath(); c.ellipse(px, py, w * 0.3, h * 0.05, 0, 0, 6.3); c.fill();
  c.fillStyle = t.k === 1 ? '#f4f2ec' : '#8a6240'; c.fillRect(px - w * 0.04, py - h * (lf ? 0.3 : 0.7), w * 0.08, h * (lf ? 0.3 : 0.7));
  if (!lf) { c.strokeStyle = '#7a5a3c'; c.lineWidth = Math.max(1, w * 0.03); c.beginPath(); for (const a of [-0.9, -0.4, 0.4, 0.9]) { c.moveTo(px, py - h * 0.4); c.lineTo(px + Math.sin(a) * w * 0.34, py - h * 0.4 - Math.cos(a) * h * 0.36); } c.stroke(); return; }
  c.fillStyle = lf;
  if (t.k === 2) { c.beginPath(); c.moveTo(px, py - h * 0.9); c.lineTo(px + w * 0.38, py - h * 0.14); c.lineTo(px - w * 0.38, py - h * 0.14); c.closePath(); c.fill(); if (se === 3) { c.fillStyle = '#fff'; c.beginPath(); c.moveTo(px, py - h * 0.9); c.lineTo(px + w * 0.12, py - h * 0.66); c.lineTo(px - w * 0.12, py - h * 0.66); c.closePath(); c.fill(); } }
  else { c.beginPath(); c.ellipse(px, py - h * 0.58, w * (t.k ? 0.26 : 0.4), h * (t.k ? 0.32 : 0.3), 0, 0, 6.3); c.fill(); }
}

/* ---------- mandjes, rolmanden of winkelwagens buiten naast de ingang ---------- */
function drawBasketStation(c, ts, h) {
  if (!sprOn()) {        // zonder sprites: een eenvoudig rekje
    const x = X(ENT_X - 1.7), y = Y(h + 1.0), col = ['#e8573f', '#3d9bf0', '#cfd5e0'][basketTier()];
    c.fillStyle = 'rgba(30,30,60,.18)'; c.fillRect(x, y + ts * 0.5, ts * 1.5, ts * 0.12);
    for (let i = 0; i < 3; i++) { c.fillStyle = col; rr(c, x + ts * (0.08 + i * 0.48), y + ts * 0.1, ts * 0.4, ts * 0.42, ts * 0.05); c.fill(); }
    return;
  }
  const t = basketTier(), O = SPR_O;
  const spr = sprGet('station' + t, 208, 128, () => {
    let b = `<ellipse cx="52" cy="58" rx="46" ry="5.4" fill="rgba(30,30,60,.2)"/>`;
    if (t === 0) for (const x of [28, 74]) {
      for (let k = 0; k < 4; k++) { const y = 43 - k * 7; b += `<path d="M${x - 18} ${y}h36l-3.4 13h-29.2z" fill="#e8573f"${O}/><rect x="${x - 19.5}" y="${y - 2.4}" width="39" height="4.6" rx="2.3" fill="#f27a63"${O}/>`; }
      b += `<path d="M${x - 13} 20q13-19 26 0" fill="none" stroke="#ad3a26" stroke-width="2.6" stroke-linecap="round"/>`;
    } else if (t === 1) for (let k = 0; k < 4; k++) {
      const x = 17 + k * 22;
      b += `<path d="M${x - 9} 31V11h9" fill="none" stroke="#2a6fb5" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M${x - 11} 30h22l-2.4 23h-17.2z" fill="#3d9bf0"${O}/><rect x="${x - 12.5}" y="27.6" width="25" height="4.6" rx="2.3" fill="#6fb8f6"${O}/><path d="M${x - 5} 36v12M${x} 36v12M${x + 5} 36v12" stroke="#2a6fb5" stroke-width="1.1" opacity=".6"/><circle cx="${x - 7}" cy="56" r="2.6" fill="#2f3545"/><circle cx="${x + 7}" cy="56" r="2.6" fill="#2f3545"/>`;
    } else {
      b += `<path d="M5 59V9h94v50" fill="none" stroke="#5c6675" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><rect x="40" y="3" width="24" height="12" rx="3" fill="#3d9bf0"${O}/><path d="M46 7h3l2 5h8l1.6-3.4h-10" fill="none" stroke="#fff" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>`;
      for (let k = 0; k < 4; k++) {
        const x = 13 + k * 15;
        b += `<path d="M${x + 5} 43l-1.6 9h23" fill="none" stroke="#7d8798" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M${x + 1} 25l-5-8" stroke="#e8573f" stroke-width="3.2" stroke-linecap="round"/><path d="M${x} 24h31l-4.4 19h-22.2z" fill="#dfe4ec" stroke="#7d8798" stroke-width="1.4" stroke-linejoin="round"/><path d="M${x + 2} 30h27M${x + 3.6} 36h24M${x + 8} 24.6l2.4 18M${x + 15.5} 24.6v18M${x + 23} 24.6l-2.4 18" stroke="#9aa3b2" stroke-width="1"/><circle cx="${x + 5}" cy="55" r="2.8" fill="#2f3545"/><circle cx="${x + 25}" cy="55" r="2.8" fill="#2f3545"/>`;
      }
    }
    return svgWrap(208, 128, '0 0 104 64', b);
  });
  if (spr) sprBlit(c, spr, X(ENT_X - 1.8), Y(h + 0.72), ts * 1.66, ts * 1.02);
}
