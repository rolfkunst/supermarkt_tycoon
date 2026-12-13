
/* ============================ 3. LOGICA ============================ */
function logMsg(icon, msg, type) {
  S.log.unshift({ d: S.day, t: Math.floor(S.time), icon, msg, type: type || 'info' });
  if (S.log.length > 60) S.log.length = 60;
  FX.toast(icon + ' ' + msg, type || 'info');
  FX.dirty('news');
}

/* ---------- vraag en bezoekers ---------- */
function popMult(p) {
  let m = 1;
  const se = season();
  if (p.season !== undefined) m *= (p.season === se ? 1.15 : 0.1);
  m *= seasonF(p, se);
  for (const e of S.events) {
    if (e.id === 'hype' && e.pid === p.id) m *= 3;
    if (e.id === 'hitte') { if (p.cat === 'drank') m *= 2; if (p.id === 'ijs') m *= 2.5; }
  }
  for (const c of S.campaigns) if (c.id === 'actie' && c.cat === p.cat) m *= 1.8;
  return m;
}
function visitorMult() {
  let m = WEEK[weekday()].f, b = 0;
  for (const e of S.events) if (e.vis) m *= e.vis;
  for (const c of S.campaigns) b += CAMP[c.id].boost;
  return m * (1 + b);
}
function priceImage() {     // gemiddelde prijsverhouding van het gevoerde assortiment
  let s = 0, n = 0;
  for (const pid of carriedSet()) { s += priceOf(pid) / PROD[pid].price; n++; }
  return n ? s / n : 1;
}
function hourCurve(t) {
  const h = t / 60;
  // vloeiend verloop met een kleine middagpiek en een iets grotere namiddagpiek (geen sprongen meer)
  const bump = (c, w, a) => a * Math.exp(-((h - c) * (h - c)) / (2 * w * w));
  return clamp(0.72 + bump(12.2, 1.3, 0.3) + bump(17.2, 1.5, 0.42) - (h > 19.5 ? (h - 19.5) * 0.12 : 0), 0.5, 1.25);
}
function arrivalRate() {      // klanten per speluur
  if (S.time < OPEN_TIME || S.time >= S.closeTime || S.phase !== 'open') return 0;
  // een breder assortiment trekt zelf ook meer klanten
  let n = 0, c = 0; const car = carriedSet();
  for (const p of P) if (unlocked(p) && (p.season === undefined || p.season === season())) { n++; if (car.has(p.id)) c++; }
  const assort = 0.8 + 0.2 * (n ? c / n : 0);
  const img = clamp(1.4 - 0.4 * priceImage(), 0.7, 1.15);
  return (4.5 + 0.8 * S.level + 0.25 * c) * stage().traffic * (0.45 + S.rep / 90) * hourCurve(S.time) * visitorMult() * assort * img * (1 + appeal() / 250) * (S.upgrades.neon ? (S.time >= 17 * 60 ? 1.2 : 1.08) : 1);
}
const maxCustomers = () => Math.round(9 + gw() * (gh() - WALL_ROW - 1) / 6);
/* Hoe drukker het bij de kassa's is, hoe meer voorbijgangers doorlopen in plaats van binnenkomen */
function crowdFactor() {
  let q = 0, n = 0;
  for (const k of S.objs) { if (FURN[k.type].kind !== 'kassa' || !kassaOpen(k)) continue; n++; q += kqOf(k).q.length; }
  if (!n) return S.time < OPEN_TIME + 20 ? 1 : 0.35;
  return clamp(1.45 - (q / n) / 6, 0.25, 1);
}

// handmandje → grote mand → winkelwagen: hoeveel verschillende producten een klant kan meenemen
const basketTier = () => S.upgrades.karren ? 2 : S.upgrades.manden ? 1 : 0;
const basketMax = () => [4, 8, 16][basketTier()];
function convertShelves(s) {        // opslag van vóór versie 3: elk schap bevat nog maar één product
  let id = 0; for (const o of s.objs) id = Math.max(id, o.id | 0);
  const out = [];
  for (const o of s.objs) {
    const f = FURN[o.type];
    if (f.kind !== 'shelf' || !Array.isArray(o.slots)) { out.push(o); continue; }
    const d = dims(o.type, o.rot | 0), tiles = [];
    for (let dy = 0; dy < d.h; dy++) for (let dx = 0; dx < d.w; dx++) tiles.push([o.x + dx, o.y + dy]);
    const filled = o.slots.filter(sl => sl && PROD[sl.pid]);
    tiles.forEach((t, i) => {
      const sl = filled[i];
      out.push({ id: i === 0 ? o.id : ++id, type: SHELF_BY_DISP[sl ? PROD[sl.pid].disp : f.disp] || 'schap_s', x: t[0], y: t[1], rot: 0, slots: [sl ? { pid: sl.pid, b: Array.isArray(sl.b) ? sl.b : [] } : { pid: null, b: [] }] });
    });
    // past er een product niet meer bij, dan gaat de voorraad terug naar het magazijn
    for (const sl of filled.slice(tiles.length)) if (Array.isArray(sl.b) && sl.b.length) { if (!Array.isArray(s.stock[sl.pid])) s.stock[sl.pid] = []; s.stock[sl.pid].push(...sl.b); }
  }
  s.objs = out;
}
// blikvangers, spots en seizoensdecoratie laten een product beter verkopen
function demandBoost() {
  const pr = {}, sp = {}, se = season(); let seas = false;
  for (const o of S.objs) { if (o.type === 'promo' && o.pid) pr[o.pid] = 1; else if (o.type === 'seizoen') seas = true; if (o.spot && o.slots && o.slots[0].pid) sp[o.slots[0].pid] = 1; }
  return p => (pr[p.id] ? 1.35 : 1) * (sp[p.id] ? 1.2 : 1) * (!seas ? 1 : p.season !== undefined ? 1.3 : seasonF(p, se) > 1 ? 1.15 : 1);
}
function makeList(n, pref) {
  const car = carriedSet(), pool = [], wishes = [], boost = demandBoost(); let tot = 0, wtot = 0, nUn = 0, nCar = 0;
  for (const p of P) {
    if (!unlocked(p)) continue;
    const inSeason = p.season === undefined || p.season === season();
    if (inSeason) nUn++;
    const r = priceOf(p.id) / p.price;
    let w = p.pop * popMult(p) * boost(p) * (r < 1 ? 1 + (1 - r) * 1.5 : 1 / (1 + (r - 1) * 2));
    if (p.cat === pref) w *= 2.4;
    if (car.has(p.id)) { pool.push([p.id, w]); tot += w; if (inSeason) nCar++; }
    else if (inSeason) { wishes.push([p.id, w]); wtot += w; }
  }
  // de lijst komt uit je eigen assortiment en is niet langer dan je aanbod aankan
  const out = []; n = Math.min(n, Math.max(1, Math.ceil(pool.length * 0.7)), pool.length);
  for (let i = 0; i < n; i++) {
    let x = Math.random() * tot, j = 0;
    for (; j < pool.length - 1; j++) { x -= pool[j][1]; if (x <= 0) break; }
    out.push(pool[j][0]); tot -= pool[j][1]; pool.splice(j, 1);
  }
  // af en toe zoekt iemand iets wat je niet voert; vaker als je assortiment kleiner is dan je formaat toelaat
  // niemand vraagt meer om iets anders zodra je assortiment zo breed is als je formaat toelaat
  const room = Math.min(maxProducts(), nUn), pWish = wishes.length ? 0.36 * clamp(1 - nCar / Math.max(1, room), 0, 1) : 0;
  if (Math.random() < pWish) {
    let x = Math.random() * wtot, j = 0;
    for (; j < wishes.length - 1; j++) { x -= wishes[j][1]; if (x <= 0) break; }
    out.splice(rndi(0, out.length), 0, wishes[j][0]);
  }
  if (!out.length && wishes.length) out.push(wishes[0][0]);
  return out;
}

/* ---------- klanten ---------- */
function spawnCustomer(car) {      // car: de klant stapt uit deze geparkeerde auto; zonder car komt hij lopend
  const h = gh(), side = car ? (bayX(car.bay) < ENT_X ? -1 : 1) : Math.random() < 0.5 ? -1 : 1;
  let n = clamp(rndi(2, 3 + Math.floor(S.level / 2)) + (Math.random() < 0.25 ? rndi(1, 3) : 0), 1, basketMax());
  if (car) n = Math.min(basketMax(), Math.ceil(n * 1.35));      // met de auto neem je meer mee
  const pref = pick(CAT_ORDER.filter(k => S.level >= CATS[k].lvl));       // voorkeurscategorie van deze klant
  const c = { id: R.nextC++, x: side < 0 ? -3 : gw() + 3, y: h + 1.75 + rnd(-0.2, 0.2), side,
    // eerst langs de mandjes links van de ingang, dan pas naar binnen
    way: [{ x: ENT_X - 0.95 + rnd(-0.3, 0.3), y: h + 1.8 + rnd(-0.05, 0.08) }, { x: ENT_X + 0.5 + rnd(-0.15, 0.15), y: h + 1.6 }, { x: ENT_X + 0.5, y: h - 0.5 }],
    bk: false, state: 'enter', pref, list: makeList(n, pref), idx: 0, cart: [], val: 0, items: 0, bonus: 0,
    budget: rnd(9, 26 + S.level * 4), patience: rnd(100, 170) + n * 7 + gw() * 1.5,
    qtol: rnd(15, 30) + (S.upgrades.reno2 ? 4 : 0) + (S.upgrades.muziek ? 5 : 0),
    tol: clamp(rnd(0.06, 0.42) + (S.upgrades.reno2 ? 0.08 : 0) + (S.rep - 50) / 600, 0, 0.6),
    sat: clamp(72 + Math.min(12, appeal() * 0.4) + (S.rep - 50) * 0.06 + rnd(-5, 5), 30, 95),
    t: 0, wait: 0, spT: rnd(0, 1), seen: 0, rebT: 3, speed: rnd(0.9, 1.2),
    shirt: pick(SHIRTS), skin: pick(SKINS), hair: pick(HAIRS), ph: rnd(0, 6.28), dx: 0, dy: -1,
    ox: rnd(-0.16, 0.16), oy: rnd(-0.1, 0.1), thief: S.day > 1 && Math.random() < (S.upgrades.camera ? 0.01 : 0.025), why: {}, res: [] };
  // zenuwachtigheid: dieven zijn onrustig, maar sommige eerlijke klanten ook
  c.nerv = c.thief ? rnd(58, 100) : Math.random() < 0.12 ? rnd(45, 78) : rnd(0, 38);
  if (c.thief) c.list = makeList(Math.min(12, n + 2), pref);      // dieven laden meer in dan hun budget toelaat
  // uiterlijk: een dief draagt altijd een donkere capuchon en een zonnebril; een enkele eerlijke klant heeft ook een capuchon op
  c.hood = c.thief || Math.random() < 0.04; c.shades = c.thief;
  if (c.hood) c.shirt = pick(['#3b3f4a', '#2f3542', '#454a57']);
  if (car) { c.car = car.id; c.x = bayX(car.bay) - 0.62; c.y = parkY() + 0.95; c.way.unshift({ x: c.x, y: h + 2.35 }); }
  R.customers.push(c); R.cmap.set(c.id, c);
  S.today.customers++;
  return c;
}
/* ---------- auto's ---------- */
function freeBay() { const used = {}; for (const a of R.cars) if (a.bay >= 0) used[a.bay] = 1; for (let k = 0, n = parkN(); k < n; k++) if (!used[k]) return k; return -1; }
function spawnCar(bay) {
  const dir = Math.random() < 0.5 ? 1 : -1;
  const car = { id: R.nextCar++, bay, dir, x: dir > 0 ? -CAR_EDGE : gw() + CAR_EDGE, y: laneY(dir), a: dir > 0 ? 0 : Math.PI, st: bay < 0 ? 'pass' : 'in', t: 0, u: 0, col: rndi(0, CAR_COLS.length - 1), kind: Math.random() < 0.28 ? 1 : 0, cid: 0 };
  R.cars.push(car); return car;
}
function arriveByCar() {
  const k = freeBay();
  if (k >= 0) { spawnCar(k); S.today.cars++; return; }
  S.today.parkFull++;
  if (Math.random() < 0.5) { spawnCustomer(); return; }        // parkeert ergens verderop en komt lopen
  spawnCar(-1); S.today.parkLost++;                             // rijdt door naar een andere winkel
}
const CAR_R = 1.7;        // zo ver vóór het vak begint de bocht
const carLen = car => 0.82 * (CAR_R + laneY(car.dir) - parkY() - 1.02);
function carPath(car, u) {        // vloeiende bocht van de rijstrook het vak in (en achteruit er weer uit)
  const bx = bayX(car.bay), ly = laneY(car.dir), py = parkY() + 1.02, x0 = bx - car.dir * CAR_R, v = 1 - u;
  return { x: v * v * x0 + (1 - v * v) * bx, y: (1 - u * u) * ly + u * u * py, a: Math.atan2(2 * u * (py - ly), 2 * v * (bx - x0)) };
}
function updCar(car, dt) {
  car.t += dt;
  const V = 3.2;
  switch (car.st) {
    case 'in': {
      if (S.phase !== 'open') { car.st = 'pass'; car.bay = -1; car.said = true; break; }        // de winkel sluit: doorrijden
      const x0 = bayX(car.bay) - car.dir * CAR_R, d = (x0 - car.x) * car.dir;
      car.x += car.dir * Math.min(V, 1.1 + d * 1.5) * dt;        // afremmen voor de bocht
      if ((x0 - car.x) * car.dir <= 0) { car.x = x0; car.st = 'turn'; car.u = 0; }
      break;
    }
    case 'turn':
      car.u = Math.min(1, car.u + 1.7 * dt / carLen(car)); Object.assign(car, carPath(car, car.u));
      if (car.u >= 1) { car.st = 'parked'; car.t = 0; }
      break;
    case 'parked':
      if (!car.cid) { if (car.t > 0.35) { if (S.phase === 'open') car.cid = spawnCustomer(car).id; else { car.st = 'load'; car.t = 0; } } }
      else if (!R.cmap.has(car.cid)) { car.st = 'load'; car.t = 0; }        // de klant is weer ingestapt
      break;
    case 'load': if (car.t > 0.45) car.st = 'back'; break;
    case 'back': {
      // even wachten als er net een auto langs het vak rijdt
      if (car.u >= 1 && R.cars.some(o => o !== car && (o.st === 'in' || o.st === 'out' || o.st === 'pass') && Math.abs(o.x - bayX(car.bay)) < 3.4)) break;
      car.u = Math.max(0, car.u - 1.4 * dt / carLen(car)); Object.assign(car, carPath(car, car.u));
      if (car.u <= 0) { car.st = 'out'; car.bay = -1; car.a = car.dir > 0 ? 0 : Math.PI; car.y = laneY(car.dir); }
      break;
    }
    default: {        // 'out' en 'pass': over de straat het beeld uit
      let v = V;
      if (car.st === 'pass' && !car.said) {        // parkeerplaats vol: afremmen, kijken, en toch maar doorrijden
        const d = (car.x - (ENT_X + 1)) * car.dir;
        if (d > -5) v = 1.4;
        if (d > -1) { car.said = true; FX.float(car.x, car.y - 0.5, '🅿️ Vol!', '#ffd24d'); }
      }
      car.x += car.dir * v * dt;
      if ((car.x - (car.dir > 0 ? gw() + CAR_EDGE : -CAR_EDGE)) * car.dir >= 0) car.gone = true;
    }
  }
}
/* Strafpunten voor ontbrekende of te dure producten, begrensd per klant */
function penal(c, v) { const room = 30 - (c.pen || 0); v = Math.min(v, Math.max(0, room)); c.pen = (c.pen || 0) + v; c.sat -= v; }
function reason(c, key) { c.why[key] = (c.why[key] || 0) + 1; S.today.reasons[key] = (S.today.reasons[key] || 0) + 1; }
function mood(c, icon) { if (!c.moodT || c.t - c.moodT > 3) { c.moodT = c.t; FX.float(c.x, c.y - 0.9, icon, '#fff', 1.3); } }
const tileIdxOf = a => clamp(Math.floor(a.y), 0, gh() - 1) * gw() + clamp(Math.floor(a.x), 0, gw() - 1);

function nextItem(c) {
  c.nx = null;
  if (S.phase === 'closing' || c.t > c.patience) c.idx = c.list.length;
  const ci = tileIdxOf(c);
  // slim winkelen: van wat nog op het lijstje staat eerst het dichtstbijzijnde product, koelwaren daarna en diepvries als laatste.
  // Wat nu niet te krijgen is, schuift naar achteren: misschien is het straks bijgevuld.
  if (c.idx < c.list.length - 1) {
    let bi = c.idx, bk = 1e12;
    for (let j = c.idx; j < c.list.length; j++) {
      const pid = c.list[j], cls = clsOf(pid); let d = 1e6;
      for (const o of S.objs) {
        if (!o.slots || o.broken || !R.reachObj[o.id]) continue;
        for (const s of o.slots) if (s.pid === pid && bq(s.b) > 0) { const q = objField(o, false)[ci]; d = Math.min(d, q < 0 ? 500 : q); }
      }
      const k = d >= 1e6 ? 9e6 + j : (cls === 'frz' ? 2e5 : cls === 'cool' ? 1e5 : 0) + d;
      if (k < bk) { bk = k; bi = j; }
    }
    if (bi !== c.idx) { const t = c.list[bi]; c.list[bi] = c.list[c.idx]; c.list[c.idx] = t; }
  }
  while (c.idx < c.list.length) {
    const pid = c.list[c.idx], p = PROD[pid], price = priceOf(pid);
    let best = null, bd = 1e9, assigned = false, blocked = false;
    for (const o of S.objs) {
      if (!o.slots) continue;
      for (let i = 0; i < o.slots.length; i++) {
        const s = o.slots[i];
        if (s.pid !== pid) continue;
        assigned = true;
        if (o.broken || bq(s.b) <= 0) continue;
        if (!R.reachObj[o.id]) { blocked = true; continue; }
        const d = objField(o, false)[ci], dd = d < 0 ? 500 : d;
        if (dd < bd) { bd = dd; best = { o: o.id, i }; }
      }
    }
    if (!best) {
      S.today.lost++;
      if (blocked) { penal(c, 7); reason(c, 'route'); mood(c, '🚧'); c.res[c.idx] = 'route'; }
      else if (assigned) { penal(c, c.why.uit ? 5 : 8); reason(c, 'uit'); mood(c, '❌'); S.today.miss[pid] = (S.today.miss[pid] || 0) + 1; c.res[c.idx] = 'uit'; }
      else { penal(c, 3); reason(c, 'assort'); c.res[c.idx] = 'assort'; }
      c.idx++; continue;
    }
    if (!c.thief && price > p.price * (1 + c.tol)) { penal(c, c.why.duur ? 4 : 6); reason(c, 'duur'); mood(c, '💸'); c.res[c.idx] = 'duur'; c.idx++; continue; }
    if (!c.thief && c.val + price > c.budget) { c.res[c.idx] = 'budget'; c.idx++; continue; }
    c.tObj = best.o; c.tSlot = best.i; c.state = 'walk';
    return;
  }
  if (!c.cart.length) { c.sat -= 14; reason(c, 'niets'); mood(c, '😠'); c.state = 'exit'; return; }
  if (c.thief) {            // loopt met een volle kar langs de kassa's naar buiten
    c.state = 'exit'; c.fleeing = true; c.speed *= 0.8;
    logMsg('🚨', 'Iemand met capuchon en zonnebril loopt met een volle kar langs de kassa naar de uitgang! Klik op hem en spreek hem aan.', 'bad'); FX.sfx('alarm');
    return;
  }
  chooseKassa(c);
}
function doPick(c) {
  const o = objById(c.tObj), pid = c.list[c.idx];
  const s = o && !o.broken && o.slots[c.tSlot];
  if (!s || s.pid !== pid || bq(s.b) <= 0) { nextItem(c); return; }
  const price = priceOf(pid), p = PROD[pid];
  let want = c.thief ? rndi(2, 4) : price < 1.5 ? rndi(1, 3) : price < 3 ? rndi(1, 2) : 1;
  want = Math.max(1, Math.min(want, bq(s.b), c.thief ? 99 : Math.floor((c.budget - c.val) / price)));
  const got = takeBatches(s.b, want), q = bq(got);
  c.cart.push({ pid, q, price, b: got }); c.val = r2(c.val + q * price); c.items += q;
  const gain = clamp(2.2 + (1 - price / p.price) * 12, -3, 6);
  if (gain < 0 || c.bonus < 13) { c.sat += gain; if (gain > 0) c.bonus += gain; }
  o.fl = 1;
  if (c.thief && S.upgrades.camera && !c.marked) c.marked = true;      // camera's volgen de dief vanaf het eerste artikel
  c.res[c.idx] = 'ok';
  c.idx++; nextItem(c);
}
function kqOf(k) { return R.kq[k.id] || (R.kq[k.id] = { q: [], serving: null, prog: 0, need: 1 }); }
function cashierAt(k) {
  for (const e of S.staff) if (e.rt && e.rt.at === k.id && e.rt.state === 'work' && !e.sick) return e;
  return null;
}
function kassaOpen(k) {
  const f = FURN[k.type];
  if (k.open === false || !R.reachObj[k.id]) return false;
  if (f.self) return !R.powerOut;
  return !!cashierAt(k);
}
function kassaSpeed(k) {
  const f = FURN[k.type], b = S.upgrades.snelkassa ? 1.25 : 1;
  if (f.self) return b;
  const e = cashierAt(k);
  return (e ? effSpeed(e) : 0) * b * (R.powerOut ? 0.5 : 1);
}
function chooseKassa(c) {
  let best = null, bs = 1e9, any = false; const ci = tileIdxOf(c);
  for (const k of S.objs) {
    const f = FURN[k.type];
    if (f.kind !== 'kassa') continue;
    any = true;
    if (!kassaOpen(k) || (f.self && c.items > 12)) continue;
    const d = objField(k, false)[ci];
    const s = kqOf(k).q.length * (f.self ? 3.6 : 3) + (d < 0 ? 99 : d * 0.15);
    if (s < bs) { bs = s; best = k; }
  }
  if (best) { kqOf(best).q.push(c.id); c.kassa = best.id; c.state = 'queue'; c.nx = null; c.atSlot = false; return true; }
  if (!any) { abandon(c, 'geenkassa'); return false; }
  c.state = 'nokassa'; c.timer = 1.5; c.kassa = null;
  return false;
}
function beltSeat(k) {
  const f = FURN[k.type];
  if (f.self) return { seat: { x: k.x, y: k.y }, belt: { x: k.x, y: k.y } };
  const r = k.rot % 4;
  if (r === 0) return { seat: { x: k.x, y: k.y }, belt: { x: k.x, y: k.y + 1 } };
  if (r === 1) return { seat: { x: k.x, y: k.y }, belt: { x: k.x + 1, y: k.y } };
  if (r === 2) return { seat: { x: k.x, y: k.y + 1 }, belt: { x: k.x, y: k.y } };
  return { seat: { x: k.x + 1, y: k.y }, belt: { x: k.x, y: k.y } };
}
/* Tegels waarop de rij voor een kassa zich vormt */
function queueTiles(k) {
  if (R.qt[k.id]) return R.qt[k.id];
  const w = gw(), bs = beltSeat(k), ok = t => pass(t.x, t.y, false) && R.reachC[t.y * w + t.x] >= 0;
  const acc = accessTiles(k, false).filter(ok);
  if (!acc.length) return (R.qt[k.id] = []);
  const adj = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y) === 1;
  const ax = bs.seat.x - bs.belt.x, ay = bs.seat.y - bs.belt.y;       // richting band -> stoel
  const inline = t => (t.x - bs.belt.x) * ay === (t.y - bs.belt.y) * ax && (ax || ay);
  const a = acc.find(t => adj(t, bs.belt) && !inline(t)) || acc.find(t => adj(t, bs.belt)) || acc[0];
  const dirs = [];
  if (ax || ay) dirs.push([ax, ay]);
  dirs.push([a.x - bs.belt.x, a.y - bs.belt.y], [0, -1], [1, 0], [-1, 0], [0, 1]);
  let bestRun = [], chosen = null;
  for (const [dx, dy] of dirs) {
    if (!dx && !dy) continue;
    const run = [];
    for (let i = 1; i <= 9; i++) { const t = { x: a.x + dx * i, y: a.y + dy * i }; if (!ok(t)) break; run.push(t); }
    if (run.length >= 4) { chosen = run; break; }
    if (run.length > bestRun.length) bestRun = run;
  }
  const tiles = [a].concat(chosen || bestRun);
  if (tiles.length < 7) {
    const f = bfs([tiles[tiles.length - 1]], false), extra = [];
    for (let i = 0; i < f.length; i++) if (f[i] > 0 && f[i] <= 6) { const t = { x: i % w, y: (i / w) | 0 }; if (!tiles.some(q => q.x === t.x && q.y === t.y)) extra.push([f[i], t]); }
    extra.sort((p, q) => p[0] - q[0]);
    for (const e of extra) { if (tiles.length >= 8) break; tiles.push(e[1]); }
  }
  return (R.qt[k.id] = tiles);
}
function serviceTime(k, c) { return FURN[k.type].self ? 1.4 + c.items * 0.4 : 1.0 + c.items * 0.24; }
function recordSale(c) {
  const t = S.today;
  S.cash = r2(S.cash + c.val); t.rev = r2(t.rev + c.val); S.stats.rev += c.val;
  for (const it of c.cart) {
    const cat = PROD[it.pid].cat;
    t.sold[it.pid] = (t.sold[it.pid] || 0) + it.q;
    t.soldCat[cat] = (t.soldCat[cat] || 0) + it.q;
    S.stats.soldCat[cat] = (S.stats.soldCat[cat] || 0) + it.q;
    t.cogs = r2(t.cogs + it.q * (S.avgCost[it.pid] || PROD[it.pid].cost));
  }
  t.served++; S.stats.customers++;
  addXp(c.val);
  c.paid = true; c.bought = c.cart; c.cart = [];
}
function checkout(c, k) {
  const val = c.val;
  recordSale(c);
  c.state = 'exit'; c.nx = null; c.kassa = null;
  const bs = beltSeat(k);
  FX.float(bs.belt.x + 0.5, bs.belt.y - 0.2, '+' + eur2(val), '#63e6a1', 1.1);
  FX.sfx('coin');
  const e = cashierAt(k); if (e) { gainExp(e, 0.03); tally(e, 'served'); }
}
function abandon(c, why) {
  for (const it of c.cart) addStock(it.pid, it.b);
  if (c.cart.length) S.today.lost += c.cart.length;
  c.cart = []; c.val = 0; c.items = 0;
  c.sat -= 28; reason(c, why || 'wachtrij'); mood(c, '😡');
  leaveQueue(c);
  c.state = 'exit'; c.nx = null;
}
/* Klant aanspreken op diefstal (door de speler of een beveiliger) */
function accuse(c, by) {
  if (!c || c.accused) return 'Deze klant is al aangesproken.';
  if (c.gone || c.done || c.state === 'leave') return 'Te laat: de klant is al buiten.';
  if (c.state === 'enter') return 'Deze klant is nog niet binnen.';
  if (c.paid) return 'Deze klant heeft netjes afgerekend.';
  c.accused = true;
  const guard = by && by !== 'player' ? by : null;
  if (c.thief && c.cart.length) {
    let v = 0, n = 0;
    for (const it of c.cart) { addStock(it.pid, it.b); v += it.q * it.price; n += it.q; }
    c.cart = []; c.val = 0; c.items = 0; c.caught = true; c.fleeing = false; c.marked = false;
    const fine = 50;
    S.cash = r2(S.cash + fine); S.today.extra = r2((S.today.extra || 0) + fine);
    S.today.caught = (S.today.caught || 0) + 1; S.stats.caught = (S.stats.caught || 0) + 1;
    S.rep = clamp(S.rep + 0.4, 0, 100); addXp(15);
    leaveQueue(c); c.state = 'exit'; c.nx = null;
    FX.float(c.x, c.y - 0.9, '🚔', '#fff', 1.5); FX.float(c.x, c.y - 0.4, '+' + eur(fine), '#63e6a1', 1.1);
    logMsg('🚔', (guard ? 'Beveiliger ' + guard.name + ' heeft' : 'Je hebt') + ' een winkeldief betrapt! ' + n + ' artikelen (' + eur2(v) + ') gaan terug het magazijn in en je int ' + eur(fine) + ' boete.', 'good');
    FX.sfx('level'); checkMissions();
    return '';
  }
  if (c.thief) {             // nog niets gepakt: geen bewijs
    c.scared = true; c.thief = false; leaveQueue(c); c.state = 'exit'; c.nx = null;
    logMsg('👀', 'Je vond niets bij deze klant, maar hij maakt zich wel erg snel uit de voeten…', 'info');
    return '';
  }
  abandon(c, 'beschuldigd'); c.sat -= 10;
  S.rep = clamp(S.rep - 1.2, 0, 100);
  logMsg('😳', 'Oeps: deze klant had niets gestolen. Hij loopt boos weg en vertelt het door (reputatie −1,2).', 'bad');
  FX.sfx('err');
  return '';
}
function tally(e, key, v) { if (!e || !e.rt) return; const n = e.rt.n || (e.rt.n = {}); n[key] = (n[key] || 0) + (v || 1); }
function leaveQueue(c) {
  if (c.kassa && R.kq[c.kassa]) { const q = R.kq[c.kassa]; q.q = q.q.filter(id => id !== c.id); if (q.serving === c.id) q.serving = null; }
  c.kassa = null;
}
function finishCustomer(c) {
  if (c.done) return; c.done = true;
  if (c.caught || c.scared) return;     // betrapt of weggejaagd: telt niet mee als klant
  if (c.cart.length && c.thief) {       // winkeldief ontsnapt
    let v = 0; for (const it of c.cart) v += it.q * (S.avgCost[it.pid] || PROD[it.pid].cost);
    S.today.waste = r2(S.today.waste + v); S.today.stolen = r2(S.today.stolen + v); S.today.escaped = (S.today.escaped || 0) + 1;
    logMsg('🚨', 'Een winkeldief is er met ' + eur2(v) + ' aan spullen vandoor.', 'bad');
    c.escaped = true; c.cart = [];
    return;
  }
  const sat = clamp(c.sat, 0, 100), t = S.today;
  t.satSum += sat; t.satN++;
  S.sat = S.sat * 0.96 + sat * 0.04;
  S.rep = clamp(S.rep + (sat - S.rep * 0.5 - 35) * 0.0025, 0, 100);
  if (sat >= 75) { t.happy++; addXp(2); }
  if (c.x > -2 && c.x < gw() + 2) FX.float(c.x, c.y - 0.9, sat >= 80 ? '😊' : sat >= 60 ? '🙂' : sat >= 40 ? '😕' : '😡', '#fff', 1.2);
}
function updCustomer(c, dt) {
  c.t += dt; c.moving = false;
  const step = c.speed * dt;
  switch (c.state) {
    case 'enter': {
      const eW = c.way ? c.way.length : 0, eDone = followWay(c, step);
      if (!c.bk && (eDone || c.way.length < eW)) c.bk = true;        // bij de mandjes aangekomen: er één meenemen
      if (eDone) {
        c.state = 'shop';
        // regendag: natte, modderige schoenen laten sporen achter bij de ingang
        if (isRain() && Math.random() < (S.upgrades.mat ? 0.08 : 0.25)) addSpill(clamp(Math.floor(c.x) + rndi(-1, 1), 0, gw() - 1), Math.floor(c.y) - rndi(0, 2), 3);
        nextItem(c);
      }
      break;
    }
    case 'walk': {
      const o = objById(c.tObj);
      if (!o || o.broken || !R.reachObj[o.id]) { nextItem(c); break; }
      const r = moveAgent(c, objField(o, false), step, false);
      if (r === 'arrived') { c.state = 'pick'; c.timer = rnd(0.8, 1.6); c.dx = (o.x + dims(o.type, o.rot).w / 2) - c.x; c.dy = (o.y + dims(o.type, o.rot).h / 2) - c.y; }
      else if (r === 'blocked') { c.idx++; reason(c, 'route'); c.sat -= 5; nextItem(c); }
      break;
    }
    case 'pick':
      c.timer -= dt; if (c.timer <= 0) doPick(c);
      break;
    case 'nokassa':
      c.wait += dt; c.timer -= dt;
      if (c.wait > c.qtol) { abandon(c, 'geenkassa'); break; }
      if (c.timer <= 0) chooseKassa(c);
      break;
    case 'queue': {
      const k = objById(c.kassa), q = k && R.kq[k.id];
      if (!k || !q || !kassaOpen(k)) { leaveQueue(c); chooseKassa(c); break; }
      const i = q.q.indexOf(c.id);
      if (i < 0) { leaveQueue(c); chooseKassa(c); break; }
      const tiles = queueTiles(k);
      if (!tiles.length) { leaveQueue(c); c.state = 'nokassa'; c.timer = 2; break; }
      const t = tiles[Math.min(i, tiles.length - 1)];
      const r = moveAgent(c, tileField(t.x, t.y, false), step, false);
      c.atSlot = r === 'arrived' || (r === 'blocked' && c.wait > 3);
      if (q.serving !== c.id) {
        c.wait += dt;
        if (c.wait > 5) c.sat -= dt * (S.upgrades.muziek ? 0.3 : 0.42);
        if (c.wait > c.qtol) { abandon(c, 'wachtrij'); break; }
        c.rebT -= dt;
        if (c.rebT <= 0 && i >= 2) {        // kortere rij elders?
          c.rebT = 3;
          for (const k2 of S.objs) {
            if (FURN[k2.type].kind !== 'kassa' || k2 === k || !kassaOpen(k2)) continue;
            if (FURN[k2.type].self && c.items > 12) continue;
            if (kqOf(k2).q.length <= i - 2) { leaveQueue(c); kqOf(k2).q.push(c.id); c.kassa = k2.id; c.nx = null; c.atSlot = false; break; }
          }
        }
      }
      break;
    }
    case 'exit': {
      const h = gh();
      const r = moveAgent(c, tileField(ENT_X + 1, h - 1, false), step, false);
      if (r === 'arrived' || r === 'blocked') {
        if (r === 'blocked') { c.x = ENT_X + 1.5; c.y = h - 0.5; }
        finishCustomer(c);
        c.state = 'leave';
        c.way = [{ x: ENT_X + 1.5, y: h + 1.5 + rnd(-0.15, 0.15) }, { x: (Math.random() < 0.5 ? -3.5 : gw() + 3.5), y: h + 1.75 + rnd(-0.2, 0.2) }];
        // wie heeft afgerekend, zet eerst het mandje terug bij de ingang
        if (c.paid && c.bk) c.way.splice(1, 0, { x: ENT_X - 0.95 + rnd(-0.3, 0.3), y: h + 1.8 + rnd(-0.05, 0.08), ret: true });
        const car = c.car && R.cars.find(a => a.id === c.car);
        if (car) {        // terug naar de auto in plaats van de straat uit lopen
          const bx = bayX(car.bay) - 0.62;
          c.way.splice(c.way.length - 1, 1, { x: bx, y: h + 2.35 }, { x: bx, y: parkY() + 0.95 });
          if (S.park.fee) { S.cash = r2(S.cash + S.park.fee); S.today.park = r2((S.today.park || 0) + S.park.fee); }
        }
      }
      break;
    }
    case 'leave': {
      const w0 = c.way && c.way[0];
      if (followWay(c, step)) c.gone = true;
      if (w0 && w0.ret && c.way[0] !== w0) c.bk = false;        // mandje teruggezet
      break;
    }
  }
  // rommel in de buurt opmerken + zelf rommel maken
  if (c.state !== 'enter' && c.state !== 'leave') {
    c.spT -= dt;
    if (c.spT <= 0) {
      c.spT = 1;
      if (c.seen < 3) for (const s of S.spills) {
        if (Math.abs(s.x + 0.5 - c.x) > 1.3 || Math.abs(s.y + 0.5 - c.y) > 1.3 || (c.sawIds && c.sawIds[s.id])) continue;
        (c.sawIds || (c.sawIds = {}))[s.id] = 1; c.seen++; c.sat -= 2.2;
        if (c.seen === 2) reason(c, 'vies');
        break;
      }
      let bins = 0; for (const o of S.objs) bins += FURN[o.type].clean || 0;
      if (Math.random() < 0.002 * (isRain() ? (S.upgrades.mat ? 1.2 : 1.8) : 1) * (1 - Math.min(0.6, bins * 0.12))) addSpill(Math.floor(c.x), Math.floor(c.y));
    }
  }
}
const isRain = () => !!S && S.events.some(e => e.id === 'regen' || e.id === 'sneeuw');      // nat weer: regen of sneeuw
const isSnow = () => !!S && S.events.some(e => e.id === 'sneeuw');
function addSpill(x, y, k) {
  if (tileKind(x, y) !== 'floor' || R.occ[y * gw() + x]) return;
  if (S.spills.length > 60 || S.spills.some(s => s.x === x && s.y === y)) return;
  S.spills.push({ id: S.nextSpill++, x, y, k: k === undefined ? rndi(0, 2) : k, ox: rnd(-0.2, 0.2), oy: rnd(-0.2, 0.2) });
}
function cleanSpill(sp, by) {
  S.spills = S.spills.filter(s => s !== sp);
  S.stats.cleaned++;
  FX.spark(sp.x + 0.5, sp.y + 0.5);
  FX.sfx('bubble');
}
function updKassas(dt) {
  for (const k of S.objs) {
    if (FURN[k.type].kind !== 'kassa') continue;
    const q = kqOf(k);
    q.q = q.q.filter(id => { const c = R.cmap.get(id); return c && c.state === 'queue' && c.kassa === k.id; });
    if (!kassaOpen(k)) { q.serving = null; continue; }
    if (q.serving) {
      const c = R.cmap.get(q.serving);
      if (!c || c.state !== 'queue' || q.q[0] !== c.id) { q.serving = null; continue; }
      q.prog += dt * kassaSpeed(k);
      if (q.prog >= q.need) { q.q.shift(); q.serving = null; checkout(c, k); }
    } else if (q.q.length) {
      const c = R.cmap.get(q.q[0]);
      if (c && c.atSlot) { q.serving = c.id; q.prog = 0; q.need = serviceTime(k, c); }
    }
  }
}

/* ---------- personeel ---------- */
function roleSalary(role, speed, exp) { return Math.round(ROLES[role].base * (0.7 + speed * 0.3) * (1 + exp / 250)); }
function makeStaff(o) {
  const e = Object.assign({ id: S.nextStaff++, name: pick(NAMES), role: 'vak', speed: r2(rnd(0.78, 1.25)), exp: rndi(0, 30), energy: 100, mood: 70, sick: false,
    skin: pick(SKINS), hair: pick(HAIRS) }, o || {});
  if (!e.salary) e.salary = roleSalary(e.role, e.speed, e.exp);
  return e;
}
function makeOwner() {
  return { id: S.nextStaff++, name: 'Jij', owner: true, role: 'kassa', speed: 1.0, exp: 15, energy: 100, mood: 100, sick: false, salary: 0, skin: SKINS[1], hair: HAIRS[1] };
}
function makeCandidates() {
  const out = [], used = new Set(S.staff.map(e => e.name));
  const basic = ['kassa', 'vak', 'mag', 'schoon'].concat(S.level >= ROLES.bewaker.lvl ? ['bewaker'] : []);
  const roles = ['kassa', 'vak', pick(['mag', 'schoon']), pick(basic), S.level >= ROLES.bewaker.lvl ? pick(['bewaker', 'kassa', 'vak']) : pick(basic), S.level >= 3 ? 'manager' : pick(['vak', 'schoon'])];
  for (const role of roles) {
    let name = pick(NAMES), g = 0; while (used.has(name) && g++ < 30) name = pick(NAMES);
    used.add(name);
    out.push(makeStaff({ name, role, exp: Math.random() < 0.2 ? rndi(35, 70) : rndi(0, 30) }));
  }
  return out;
}
function effSpeed(e) {
  return e.speed * (1 + e.exp / 160) * (0.55 + 0.45 * e.energy / 100) * (1 + trainBonus())
    * (e.role === 'manager' ? 1 : 1 + 0.12 * Math.min(3, R.mgr)) * (e.mood < 30 ? 0.85 : 1);
}
function gainExp(e, v) { e.exp = Math.min(100, e.exp + v * (1 + trainBonus() * 2)); }
function initStaffRt() {
  let i = 0;
  for (const e of S.staff) {
    e.rt = { x: doorX() + 1 + rnd(-2.5, 2.5), y: MAG_ROWS - 0.5 - (i % 2) * 0.9, state: 'idle', nx: null, timer: 0, wt: rnd(0, 3), ph: rnd(0, 6), dx: 0, dy: 1 };
    const tx = clamp(Math.floor(e.rt.x), 0, gw() - 1), ty = Math.floor(e.rt.y);
    if (!pass(tx, ty, true)) { e.rt.x = doorX() + 0.5 + (i % 2); e.rt.y = WALL_ROW + 0.5; }
    i++;
  }
  R.assign = {};
}
function dropTask(e) {
  const rt = e.rt; if (!rt) return;
  if (rt.task) {
    if (rt.carry && rt.carry.list) for (const c of rt.carry.list) if (c.b.length) addStock(c.pid, c.b);
    for (const it of rt.task.items) R.res[it.key] = Math.max(0, (R.res[it.key] || 0) - it.q);
  }
  if (rt.dk) for (const d of rt.dk) S.dock.unshift(d);
  if (rt.sp) { const s = S.spills.find(s => s.id === rt.sp); if (s) s.c = null; }
  rt.task = null; rt.carry = null; rt.dk = null; rt.sp = null; rt.at = null; rt.nx = null;
}
function startBreak(e) {
  dropTask(e);
  const rt = e.rt; rt.state = 'break'; rt.rest = false; rt.timer = rnd(28, 40);
  rt.bx = doorX(); rt.by = WALL_ROW;
  for (let i = 0; i < 12; i++) { const x = rndi(0, gw() - 2), y = rndi(0, MAG_ROWS - 1); if (pass(x, y, true) && R.reachS[y * gw() + x] >= 0) { rt.bx = x; rt.by = y; break; } }
}
function idleWander(e, dt, step, patrol) {
  const rt = e.rt; rt.state = 'idle';
  if (rt.wt > 0) { rt.wt -= dt; return; }
  if (!rt.wtile) {
    for (let i = 0; i < 8; i++) {
      const gate = patrol === 'gate';
      const x = gate ? clamp(ENT_X + rndi(-2, 8), 0, gw() - 1) : patrol ? rndi(0, gw() - 1) : clamp(doorX() + rndi(-4, 5), 0, gw() - 1);
      const y = gate ? rndi(gh() - 5, gh() - 1) : patrol ? rndi(WALL_ROW + 1, gh() - 1) : rndi(1, WALL_ROW + 2);
      if (pass(x, y, true) && R.reachS[y * gw() + x] >= 0) { rt.wtile = { x, y }; break; }
    }
    if (!rt.wtile) { rt.wt = 5; return; }
  }
  const r = moveAgent(rt, tileField(rt.wtile.x, rt.wtile.y, true), step * 0.7, true);
  if (r !== 'moving') { rt.wtile = null; rt.wt = patrol ? rnd(2, 6) : rnd(5, 14); }
}
function findRestock(e) {
  let best = null, bs = -1e9; const rt = e.rt, w = gw();
  for (const o of S.objs) {
    if (!o.slots || o.broken || !R.reachStaff[o.id]) continue;
    const cap = capOf(o); let sc = 0, any = false;
    for (let i = 0; i < o.slots.length; i++) {
      const s = o.slots[i]; if (!s.pid) continue;
      const have = bq(s.b) + (R.res[o.id + ':' + i] || 0);
      if (have / cap > 0.6 || stockQty(s.pid) <= 0) continue;
      any = true; sc += (1 - have / cap) * 100 + (bq(s.b) === 0 ? 60 : 0);
    }
    if (!any) continue;
    sc -= (Math.abs(o.x - rt.x) + Math.abs(o.y - rt.y)) * 0.6;
    if (sc > bs) { bs = sc; best = o; }
  }
  if (!best) return null;
  // één ronde: zoveel mogelijk vakken van dit schap tegelijk
  let room = Math.round(40 * clamp(effSpeed(e), 0.7, 1.7)); const items = [], cap = capOf(best);
  const idx = best.slots.map((s, i) => i).filter(i => best.slots[i].pid).sort((a, b) => bq(best.slots[a].b) - bq(best.slots[b].b));
  for (const i of idx) {
    const s = best.slots[i], key = best.id + ':' + i, have = bq(s.b) + (R.res[key] || 0);
    const q = Math.min(cap - have, stockQty(s.pid), room);
    if (q <= 0) continue;
    R.res[key] = (R.res[key] || 0) + q; items.push({ i, pid: s.pid, q, key }); room -= q;
    if (room <= 0) break;
  }
  if (!items.length) return null;
  return { o: best.id, items, ph: 0 };
}
function roleVak(e, dt, step) {
  const rt = e.rt;
  if (!rt.task) {
    rt.cool = (rt.cool || 0) - dt;
    if (rt.cool > 0) { idleWander(e, dt, step); return false; }
    const t = findRestock(e);
    if (!t) { rt.cool = 1.5; idleWander(e, dt, step); return false; }
    rt.task = t; rt.nx = null; rt.wtile = null;
  }
  const t = rt.task, o = objById(t.o);
  if (!o || !o.slots) { dropTask(e); return true; }
  if (t.ph === 0) {
    rt.state = 'walk';
    const so = storeObj(clsOf(t.items[0].pid));
    const r = so ? moveAgent(rt, objField(so, true), step, true) : moveAgent(rt, tileField(doorX(), WALL_ROW, true), step, true);
    if (r !== 'moving') {
      const list = [];
      for (const it of t.items) { const got = takeBatches(S.stock[it.pid], it.q); if (bq(got) > 0) list.push({ pid: it.pid, i: it.i, b: got }); }
      if (!list.length) { dropTask(e); return true; }
      rt.carry = { pid: list[0].pid, list }; t.ph = 1; rt.nx = null;
    }
  } else if (t.ph === 1) {
    rt.state = 'walk';
    const r = moveAgent(rt, objField(o, true), step, true);
    if (r === 'arrived') { t.ph = 2; rt.timer = (0.9 + 0.5 * rt.carry.list.length) / effSpeed(e); rt.state = 'fill'; }
    else if (r === 'blocked') dropTask(e);
  } else {
    rt.state = 'fill'; rt.timer -= dt;
    if (rt.timer <= 0) {
      const cap = capOf(o);
      for (const c of rt.carry.list) {
        const s = o.slots[c.i];
        if (s && s.pid === c.pid) addBatches(s.b, takeBatches(c.b, cap - bq(s.b)));
        if (c.b.length) addStock(c.pid, c.b);
        if (s && s.pid === c.pid && Math.random() < 0.02 * (1 - e.exp / 120) && bq(s.b) > 0) {     // beschadigd product
          takeBatches(s.b, 1); S.today.waste = r2(S.today.waste + (S.avgCost[c.pid] || PROD[c.pid].cost));
          FX.float(o.x + 0.5, o.y, '💥', '#fff', 1);
        }
      }
      for (const it of t.items) R.res[it.key] = Math.max(0, (R.res[it.key] || 0) - it.q);
      o.fl = 1; S.stats.restocks++; gainExp(e, 0.08); tally(e, 'restock');
      rt.task = null; rt.carry = null; rt.cool = 0.3;
    }
  }
  return true;
}
function freeCap() { const c = whCap(), u = whUse(); return { amb: c.amb - u.amb, cool: c.cool - u.cool, frz: c.frz - u.frz }; }
function takeDock(n) {
  const fc = freeCap();
  for (let i = 0; i < S.dock.length; i++) {
    const d = S.dock[i], free = fc[clsOf(d.pid)];
    if (free <= 0) continue;
    const q = Math.min(n, d.q, free);
    d.q -= q; if (d.q <= 0) S.dock.splice(i, 1);
    return { pid: d.pid, q, exp: d.exp };
  }
  return null;
}
function dockFit() { if (!S.dock.length) return false; const fc = freeCap(); return S.dock.some(d => fc[clsOf(d.pid)] > 0); }
function roleMag(e, dt, step) {
  const rt = e.rt;
  if (rt.task) return roleVak(e, dt, step);
  if (rt.dk) {
    rt.state = 'walk';
    const so = storeObj(clsOf(rt.dk[0].pid));
    const r = so ? moveAgent(rt, objField(so, true), step, true) : 'arrived';
    if (r !== 'moving') { for (const d of rt.dk) { addStock(d.pid, [[d.q, d.exp]]); tally(e, 'unload', d.q); } rt.dk = null; rt.carry = null; gainExp(e, 0.1); FX.dirty('stock'); }
    return true;
  }
  if (dockFit()) {
    rt.state = 'walk'; rt.wtile = null;
    const d = dockTile(), r = moveAgent(rt, tileField(d.x, d.y, true), step, true);
    if (r !== 'moving') {
      let room = Math.round(80 * clamp(effSpeed(e), 0.7, 1.7)); const list = [];
      while (room > 0 && list.length < 8) { const it = takeDock(room); if (!it) break; list.push(it); room -= it.q; }
      if (list.length) { rt.dk = list; rt.carry = { pid: list[0].pid }; rt.nx = null; }
    }
    return true;
  }
  return roleVak(e, dt, step);
}
function roleSchoon(e, dt, step) {
  const rt = e.rt;
  let sp = rt.sp && S.spills.find(s => s.id === rt.sp);
  if (!sp) {
    rt.sp = null; let bd = 1e9;
    for (const s of S.spills) { if (s.c && s.c !== e.id) continue; const d = Math.abs(s.x + 0.5 - rt.x) + Math.abs(s.y + 0.5 - rt.y); if (d < bd) { bd = d; sp = s; } }
    if (sp) { sp.c = e.id; rt.sp = sp.id; rt.nx = null; rt.cph = 0; rt.wtile = null; }
  }
  if (!sp) { idleWander(e, dt, step, true); return false; }
  if (!rt.cph) {
    rt.state = 'walk';
    const r = moveAgent(rt, tileField(sp.x, sp.y, true), step, true);
    if (r === 'arrived') { rt.cph = 1; rt.timer = 2 / effSpeed(e); }
    else if (r === 'blocked') { cleanSpill(sp); rt.sp = null; }
  } else {
    rt.state = 'clean'; rt.timer -= dt;
    if (rt.timer <= 0) { cleanSpill(sp); rt.sp = null; rt.cph = 0; gainExp(e, 0.12); tally(e, 'clean'); }
  }
  return true;
}
/* Beveiliger: loopt wacht bij de uitgang en rent achter vluchtende dieven aan */
function roleBewaker(e, dt, step) {
  const rt = e.rt;
  let th = rt.chase && R.cmap.get(rt.chase);
  if (!th || th.state !== 'exit' || !th.cart.length || !th.fleeing) {
    if (th) th.chased = null;
    rt.chase = null; th = null;
    for (const c of R.customers) {
      if (!c.fleeing || c.state !== 'exit' || !c.cart.length || c.chased) continue;
      if (Math.hypot(c.x - rt.x, c.y - rt.y) < 7 + e.exp / 20) { th = c; c.chased = e.id; rt.chase = c.id; rt.nx = null; rt.wtile = null; break; }
    }
  }
  if (th) {
    rt.state = 'walk';
    if (Math.hypot(th.x - rt.x, th.y - rt.y) < 1.15) { accuse(th, e); tally(e, 'caught'); gainExp(e, 2); rt.chase = null; return true; }
    const r = moveAgent(rt, tileField(clamp(Math.floor(th.x), 0, gw() - 1), clamp(Math.floor(th.y), 0, gh() - 1), true), step * 1.5, true);
    if (r === 'blocked') { th.chased = null; rt.chase = null; }
    return true;
  }
  idleWander(e, dt, step, 'gate');
  return true;
}
function roleKassa(e, dt, step) {
  const rt = e.rt, kid = R.assign[e.id], k = kid && objById(kid);
  if (!k) { rt.at = null; idleWander(e, dt, step); return false; }
  if (rt.at === k.id) {
    rt.state = 'work'; const s = beltSeat(k).seat; rt.x = s.x + 0.5; rt.y = s.y + 0.5; rt.nx = null;
    const q = kqOf(k); return !!q.serving || q.q.length > 0;
  }
  rt.state = 'walk'; rt.wtile = null;
  const r = moveAgent(rt, objField(k, true), step, true);
  if (r !== 'moving') { rt.at = k.id; rt.nx = null; }
  return true;
}
function assignCashiers() {
  const ks = S.objs.filter(o => o.type === 'kassa' && o.open !== false).sort((a, b) => a.id - b.id);
  const es = S.staff.filter(e => e.role === 'kassa' && !e.sick && e.rt && e.rt.state !== 'break');
  const used = new Set(), na = {};
  for (const e of es) { const kid = R.assign[e.id]; if (kid && !used.has(kid) && ks.some(k => k.id === kid)) { na[e.id] = kid; used.add(kid); } }
  for (const e of es) { if (na[e.id]) continue; const k = ks.find(k => !used.has(k.id)); if (k) { na[e.id] = k.id; used.add(k.id); } }
  for (const e of S.staff) if (e.rt && e.rt.at && na[e.id] !== e.rt.at) e.rt.at = null;
  R.assign = na;
}
function updStaff(e, dt) {
  const rt = e.rt; rt.moving = false;
  if (e.sick) return;
  const step = 1.55 * Math.min(1.3, 0.6 + effSpeed(e) * 0.45) * dt;
  if (rt.state === 'break') {
    if (!rt.rest) { const r = moveAgent(rt, tileField(rt.bx, rt.by, true), step, true); if (r !== 'moving') rt.rest = true; }
    else {
      e.energy = Math.min(100, e.energy + dt * (S.upgrades.kantine ? 1.8 : 1.25)); rt.timer -= dt;
      if (rt.timer <= 0 || e.energy >= 96) { rt.state = 'idle'; rt.rest = false; rt.wt = 0; }
    }
    return;
  }
  if (e.energy < 12) { startBreak(e); return; }
  let busy = true;
  switch (e.role) {
    case 'kassa': busy = roleKassa(e, dt, step); break;
    case 'vak': busy = roleVak(e, dt, step); break;
    case 'mag': busy = roleMag(e, dt, step); break;
    case 'schoon': busy = roleSchoon(e, dt, step); break;
    case 'bewaker': busy = roleBewaker(e, dt, step); break;
    case 'manager': idleWander(e, dt, step, true); gainExp(e, dt * 0.002); busy = true; break;
  }
  e.energy = Math.max(0, e.energy - dt * (busy ? (e.role === 'manager' || e.role === 'bewaker' ? 0.085 : 0.115) : 0.035) * (S.upgrades.kantine ? 0.75 : 1) * (S.closeTime > 20 * 60 ? 1.08 : 1));
}
function hireStaff(i) {
  const c = S.cands[i]; if (!c) return;
  if (hired() >= staffCap()) { FX.toast(staffCap() >= stage().staff ? 'Een ' + stage().name.toLowerCase() + ' biedt plek aan maximaal ' + staffCap() + ' medewerker' + (staffCap() === 1 ? '' : 's') + '. Groei door naar een groter formaat.' : 'Op dit niveau kun je maximaal ' + staffCap() + ' medewerkers aannemen.', 'bad'); return; }
  S.cands.splice(i, 1);
  c.id = S.nextStaff++; S.staff.push(c);
  c.rt = { x: doorX() + 0.5, y: WALL_ROW + 0.5, state: 'idle', nx: null, timer: 0, wt: 0, ph: rnd(0, 6), dx: 0, dy: 1 };
  logMsg('🤝', c.name + ' is aangenomen als ' + ROLES[c.role].name.toLowerCase() + '.', 'good');
  FX.sfx('good'); checkMissions();
}
function fireStaff(id) {
  const e = S.staff.find(e => e.id === id); if (!e || e.owner) return;
  dropTask(e);
  S.staff = S.staff.filter(x => x !== e);
  for (const o of S.staff) o.mood = Math.max(0, o.mood - 4);
  logMsg('👋', e.name + ' is ontslagen.', 'info');
}
function setRole(e, role) {
  if (e.role === 'manager' || role === 'manager' || !ROLES[role]) return;
  dropTask(e); e.role = role; e.rt.state = 'idle';
}
function raiseStaff(e) { if (e.owner) return; e.salary = Math.round(e.salary * 1.1); e.mood = Math.min(100, e.mood + 18); FX.sfx('good'); }
function trainStaff(e) {
  const cost = 150 + Math.round(e.exp * 3);
  if (e.exp >= 100) return;
  if (S.cash < cost) { FX.toast('Niet genoeg geld voor een training.', 'bad'); return; }
  spend(cost, 'invest'); e.exp = Math.min(100, e.exp + 20); e.mood = Math.min(100, e.mood + 6); FX.sfx('good');
}
function dailyStaffUpdate() {
  const mgr = S.staff.filter(e => e.role === 'manager' && !e.sick).length;
  const quit = [];
  for (const e of S.staff) {
    if (e.owner) { e.energy = 100; e.sick = false; e.mood = 100; continue; }
    const fair = roleSalary(e.role, e.speed, e.exp);
    let d = (e.salary / fair - 1) * 25;                  // loon
    d += e.energy < 25 ? -2 : 1;                          // werkdruk
    d += S.upgrades.kantine ? 2.5 : 0;
    d += Math.min(2, mgr) * 1.5;
    d += S.closeTime > 20 * 60 ? -2.5 : S.closeTime < 20 * 60 ? 2 : 0;
    d += (66 - e.mood) * 0.12;                            // trekt langzaam naar het midden
    const before = e.mood;
    e.mood = clamp(e.mood + clamp(d, -10, 10), 0, 100);
    e.energy = e.mood < 30 ? 85 : 100; e.sick = false;
    if (e.mood < 12 && Math.random() < 0.35) quit.push(e);
    else if (e.mood < 30 && before >= 30) logMsg('😟', e.name + ' is ontevreden over het werk. Overweeg opslag of een kantine.', 'bad');
  }
  for (const e of quit) { S.staff = S.staff.filter(x => x !== e); logMsg('🚪', e.name + ' heeft ontslag genomen (ontevreden). Geef op tijd opslag!', 'bad'); }
}

/* ---------- bestellen ---------- */
function orderTotals(supId, cart) {
  const sup = SUP[supId]; let units = 0, cost = 0;
  for (const pid in cart) { const q = cart[pid] | 0; if (q > 0 && PROD[pid]) { units += q; cost += q * PROD[pid].cost * sup.mult; } }
  return { units, cost: r2(cost), fee: units ? sup.fee : 0, total: r2(cost + (units ? sup.fee : 0)) };
}
function orderEta(supId) {
  const sup = SUP[supId];
  if (sup.fast) {
    if (S.phase === 'prep') return { day: S.day, time: DAY_START + 30 };
    if (S.phase === 'open' && S.time + 45 < S.closeTime) return { day: S.day, time: Math.floor(S.time) + 45 };
    return { day: S.day + 1, time: DAY_START };
  }
  // vóór de winkel opengaat (08:00) besteld: om 09:00 binnen, ook als de dag al gestart is
  if (S.phase === 'prep' || (S.phase === 'open' && S.time < OPEN_TIME)) return { day: S.day, time: 9 * 60 };
  // in de ochtend besteld: de vrachtwagen komt drie uur later nog langs
  if (S.phase === 'open' && S.time < 11 * 60) return { day: S.day, time: Math.floor(S.time) + 180 };
  return { day: S.day + 1, time: DAY_START };
}
// een bestelling die nog onderweg is annuleren: de leverancier rekent 15% van de inkoopwaarde (minstens € 10)
const cancelFee = o => Math.max(10, Math.round(o.cost * 0.15));
function cancelOrder(id) {
  const i = S.orders.findIndex(o => o.id === id); if (i < 0) return;
  const o = S.orders[i], fee = cancelFee(o), sup = SUP[o.sup];
  for (const pid in o.items) {        // gemiddelde inkoopprijs terugrekenen
    const q = o.items[pid], tot = stockQty(pid) + shelfQty(pid) + incomingQty(pid), rest = tot - q, uc = PROD[pid].cost * sup.mult;
    if (rest > 0) S.avgCost[pid] = Math.max(0.01, Math.round(((S.avgCost[pid] || PROD[pid].cost) * tot - uc * q) / rest * 100) / 100);
  }
  S.orders.splice(i, 1);
  spend(-o.cost, 'purchases'); spend(fee, 'fees');
  // bestelruimte van vandaag teruggeven; bij een bestelling uit een oudere versie (zonder besteldag) leiden we dat af uit de levertijd
  const today = o.placed !== undefined ? o.placed === S.day : (o.day > S.day || o.time > DAY_START) && !o.delayed;
  if (today) S.orderUsed = Math.max(0, S.orderUsed - o.units);
  FX.sfx('pop'); logMsg(sup.icon, 'Bestelling geannuleerd (' + o.units + ' stuks). Je krijgt ' + eur2(o.cost - fee) + ' terug; de annulering kost ' + eur2(fee) + '.', 'info');
  FX.dirty();
}
function etaText(eta) { return (eta.day === S.day ? 'vandaag' : eta.day === S.day + 1 ? 'morgen' : 'dag ' + eta.day) + ' ' + timeStr(eta.time); }
function placeOrder(supId, cart, auto) {
  const sup = SUP[supId], t = orderTotals(supId, cart);
  if (!t.units) return 'Je winkelmand is leeg.';
  if (!S.contracts[supId]) return 'Je hebt nog geen contract met deze leverancier.';
  if (S.orderUsed + t.units > orderCap()) return 'Te veel: je kunt vandaag nog ' + Math.max(0, orderCap() - S.orderUsed) + ' stuks bestellen (upgrade je bestelcapaciteit).';
  if (S.cash < t.total) return 'Niet genoeg geld: je hebt ' + eur2(t.total) + ' nodig.';
  const items = {};
  for (const pid in cart) {
    const q = cart[pid] | 0; if (q <= 0 || !PROD[pid]) continue;
    items[pid] = q;
    const have = stockQty(pid) + shelfQty(pid) + incomingQty(pid), uc = PROD[pid].cost * sup.mult;
    S.avgCost[pid] = r2(((S.avgCost[pid] || PROD[pid].cost) * have + uc * q) / (have + q) * 100) / 100;
  }
  const eta = orderEta(supId);
  S.orders.push({ id: S.nextOrder++, sup: supId, items, day: eta.day, time: eta.time, cost: t.cost, units: t.units, placed: S.day });
  spend(t.cost, 'purchases'); spend(t.fee, 'fees');
  S.orderUsed += t.units; S.stats.orders++;
  if (!auto) { FX.sfx('good'); logMsg(sup.icon, 'Bestelling geplaatst (' + t.units + ' stuks, ' + eur2(t.total) + '). Levering: ' + etaText(eta) + '.', 'info'); }
  checkMissions();
  return '';
}
function processDeliveries() {
  const delay = S.events.some(e => e.id === 'vertraging');
  for (let i = S.orders.length - 1; i >= 0; i--) {
    const o = S.orders[i];
    if (o.day > S.day || (o.day === S.day && o.time > S.time)) continue;
    if (delay && !SUP[o.sup].fast && !o.delayed) {
      o.delayed = true; o.day = S.day; o.time = Math.floor(Math.max(o.time, S.time)) + 180;
      logMsg('🚛', 'Een levering is vertraagd en komt pas om ' + timeStr(o.time) + '.', 'bad');
      continue;
    }
    S.orders.splice(i, 1);
    for (const pid in o.items) S.dock.push({ pid, q: o.items[pid], exp: expFor(pid, S.day, SUP[o.sup]) });
    logMsg('📦', 'Levering van ' + SUP[o.sup].name + ' staat op het laadperron (' + o.units + ' stuks).', 'good');
    R.truck = { t: S.time };
    FX.sfx('pop'); FX.dirty('stock');
  }
}
/* Besteladvies per product */
function avgSales(pid) {           // gemiddelde dagvraag (verkocht + misgegrepen), genormaliseerd op een gewone dag
  const h = S.hist[pid]; let a = 0;
  if (h && h.length) a = Math.max(h.reduce((x, y) => x + y, 0) / h.length, h[h.length - 1] * 0.9);
  return Math.max(a, (S.today.sold[pid] || 0) / Math.max(0.6, visitorMult()));
}
/* Verwachte drukte voor de dag waarvoor je nu bestelt (vandaag vóór opening, anders morgen) */
function demandFactor() {
  const next = orderEta('std').day > S.day, day = next ? S.day + 1 : S.day, evs = next ? (S.nextEvents || []) : S.events;
  let m = WEEK[weekday(day)].f, b = 0;
  for (const e of evs) if (e.vis && (EVDEF[e.id].fc || !next)) m *= e.vis;
  for (const c of S.campaigns) if (c.daysLeft > (next ? 1 : 0)) b += CAMP[c.id].boost;
  return clamp(m * (1 + b), 0.6, 2.4);
}
function orderAdvice(pid) {
  const p = PROD[pid], cap = shelfCap(pid);
  if (!cap) return 0;
  let sales = avgSales(pid);
  if (!sales) sales = cap * 1.5;
  const next = S.phase !== 'prep', evs = next ? (S.nextEvents || []) : S.events;
  let pm = 1; for (const e of evs) { if (e.id === 'hype' && e.pid === pid) pm *= 2.5; if (e.id === 'hitte' && (p.cat === 'drank' || pid === 'ijs')) pm *= 1.8; }
  if (p.season !== undefined && p.season !== season(next ? S.day + 1 : S.day)) pm *= 0.2;
  const td = next ? S.day + 1 : S.day;      // de dag waarvoor je bestelt; begint dan een ander seizoen, dan schuift de vraag mee
  if (td > 1 && season(td) !== season(td - 1)) pm *= seasonF(p, season(td)) / seasonF(p, season(td - 1));
  sales *= pm * demandFactor() / 0.95;
  let target = (p.life && p.life <= 3) ? sales * 1.45 : sales * 1.7;
  target = Math.max(target, cap * 0.7);
  const need = target - stockQty(pid) - shelfQty(pid) - incomingQty(pid);
  return need <= 2 ? 0 : Math.ceil(need / 6) * 6;
}
/* Mandje volgens advies, ingekort tot wat qua bestelcapaciteit en kasgeld kan */
function adviceCart(sup, filter, reserve) {
  const cart = {}; let n = 0;
  for (const p of P) if (unlocked(p) && (!filter || filter(p))) { const q = orderAdvice(p.id); if (q > 0) { cart[p.id] = q; n += q; } }
  let guard = 0, cut = false, full = false;
  // niet meer bestellen dan er in magazijn + schappen past
  const cap = whCap(), use = whUse(), room = { amb: cap.amb - use.amb, cool: cap.cool - use.cool, frz: cap.frz - use.frz }, want = { amb: 0, cool: 0, frz: 0 };
  for (const o of S.objs) if (o.slots) for (const sl of o.slots) if (sl.pid) room[clsOf(sl.pid)] += capOf(o) - bq(sl.b);
  for (const p of P) room[clsOf(p.id)] -= incomingQty(p.id);
  for (const pid in cart) want[clsOf(pid)] += cart[pid];
  for (const cls of ['amb', 'cool', 'frz']) while (want[cls] > Math.max(0, room[cls]) && guard++ < 900) {
    const k = Object.keys(cart).filter(pid => clsOf(pid) === cls); if (!k.length) break;
    const pid = k.reduce((a, b) => cart[a] > cart[b] ? a : b); cart[pid] -= 6; want[cls] -= 6; if (cart[pid] <= 0) delete cart[pid];
    full = true;
  }
  let t = orderTotals(sup, cart); guard = 0;
  while (t.units && (S.orderUsed + t.units > orderCap() || S.cash < t.total + (reserve || 0)) && guard++ < 900) {
    const k = Object.keys(cart); if (!k.length) break;
    const pid = k.reduce((a, b) => cart[a] > cart[b] ? a : b); cart[pid] -= 6; if (cart[pid] <= 0) delete cart[pid];
    t = orderTotals(sup, cart); cut = true;
  }
  return { cart, units: t.units, total: t.total, cut, full };
}
function autoOrder() {
  if (!S.upgrades.autoorder) return;
  const sup = S.contracts.premium ? 'premium' : S.contracts.plus ? 'plus' : 'std';
  const a = adviceCart(sup, p => S.auto[p.id], 200), cart = a.cart, t = a;
  if (!t.units) return;
  const err = placeOrder(sup, cart, true);
  if (!err) logMsg('💻', 'Automatisch bijbesteld: ' + t.units + ' stuks voor ' + eur2(t.total) + '.', 'info');
}

/* ---------- niveau, missies ---------- */
function addXp(v) {
  S.xp += v;
  while (S.level < MAX_LEVEL && S.xp >= xpNeed(S.level)) {
    S.xp -= xpNeed(S.level); S.level++;
    const un = [];
    for (const k of CAT_ORDER) if (CATS[k].lvl === S.level) un.push(CATS[k].icon + ' ' + CATS[k].name);
    for (const k in FURN) if (FURN[k].lvl === S.level) un.push(FURN[k].name);
    for (const u of UPGRADES) if (u.lvl === S.level) un.push(u.name);
    for (let i = 0; i < EXPANSIONS.length; i++) if (EXPANSIONS[i].lvl === S.level && i > S.expansion) un.push('formaat ' + EXPANSIONS[i].name);
    logMsg('⭐', 'Niveau ' + S.level + ' bereikt!' + (un.length ? ' Nieuw: ' + un.slice(0, 5).join(', ') + (un.length > 5 ? ' …' : '') : ''), 'good');
    FX.sfx('level'); FX.dirty();
  }
}
function activeMissions() { return MISSIONS.filter(m => !S.missionsDone[m.id]).slice(0, 5); }      // de vijf eerstvolgende worden getoond
function checkMissions() {
  for (const m of MISSIONS) {          // alle missies tellen mee, ook die nog niet in beeld zijn
    if (S.missionsDone[m.id]) continue;
    let p = 0; try { p = m.prog(); } catch (err) { p = 0; }
    if (p >= m.goal) {
      S.missionsDone[m.id] = S.day;
      const rw = m.rw, parts = [];
      if (rw.cash) { S.cash += rw.cash; parts.push(eur(rw.cash)); }
      if (rw.rep) { S.rep = clamp(S.rep + rw.rep, 0, 100); parts.push('+' + rw.rep + ' reputatie'); }
      if (rw.xp) parts.push('+' + rw.xp + ' XP');
      logMsg('🎯', 'Missie voltooid: ' + m.text.replace(/\s*\(.*\)$/, '') + ' → ' + parts.join(', '), 'good');
      if (rw.xp) addXp(rw.xp);
      FX.sfx('level'); FX.dirty('missions');
    }
  }
}

/* ---------- gebeurtenissen ---------- */
// In elk seizoen valt er minstens één dag regen (in de winter: sneeuw). De dag wordt per seizoen één keer geloot.
function wetDay(day) {
  const b = Math.floor((day - 1) / SEASON_DAYS);
  if (!S.wet || S.wet.b !== b) { const lo = Math.max(day, b * SEASON_DAYS + 1, 3), hi = (b + 1) * SEASON_DAYS; S.wet = { b, d: lo + Math.floor(Math.random() * (hi - lo + 1)) }; }
  return S.wet.d;
}
function rollEvents(day) {
  const out = [];
  if (day < 3) return out;
  if (wetDay(day) === day) out.push({ id: season(day) === 3 ? 'sneeuw' : 'regen', vis: 0.75 });
  const wet = out.length > 0;
  const se = season(day), hasCool = S.objs.some(o => FURN[o.type].disp === 'koel' || FURN[o.type].disp === 'vries');
  const defs = [['hype', 10], ['buurt', 8], ['feestdag', 5], ['hitte', wet ? 0 : se === 1 ? 8 : se === 0 ? 2 : 0], ['regen', wet ? 0 : se === 3 ? 1 : se === 2 ? 4 : se === 1 ? 1.5 : 2], ['sneeuw', wet || se !== 3 ? 0 : 2],      // de vaste natte dag is er al; een tweede komt af en toe voor ['concurrent', 6],
    ['storing', hasCool ? (S.upgrades.eco ? 5 : 10) : 0], ['ziek', hired() > 1 ? 8 : 0], ['controle', 8], ['terugroep', 5], ['stroom', 5], ['lekkage', 7], ['vertraging', 6]];
  let n = Math.random() < 0.62 ? 1 : 0;
  if (n && day > 6 && Math.random() < 0.2) n = 2;
  for (let i = 0; i < n; i++) {
    const dry = out.some(e => e.id === 'hitte'), rained = out.some(e => e.id === 'regen' || e.id === 'sneeuw');
    const pool = defs.filter(d => d[1] > 0 && !out.some(e => e.id === d[0]) && !(dry && (d[0] === 'regen' || d[0] === 'sneeuw')) && !(rained && (d[0] === 'hitte' || d[0] === 'regen' || d[0] === 'sneeuw')));
    let tot = pool.reduce((a, d) => a + d[1], 0), x = Math.random() * tot, id = pool[0][0];
    for (const d of pool) { x -= d[1]; if (x <= 0) { id = d[0]; break; } }
    const e = { id };
    if (id === 'hype') { const c = P.filter(p => unlocked(p) && p.season === undefined); e.pid = pick(c).id; }
    if (id === 'buurt') e.vis = 1.25; if (id === 'feestdag') e.vis = 1.45; if (id === 'regen' || id === 'sneeuw') e.vis = 0.75; if (id === 'concurrent') e.vis = 0.82; if (id === 'hitte') e.vis = 1.05;
    if (id === 'storing') e.time = Math.round(rnd(9.5, 16) * 60);
    if (id === 'controle') e.time = Math.round(rnd(10, 17) * 60);
    if (id === 'terugroep') { e.time = Math.round(rnd(9, 15) * 60); const c = P.filter(p => unlocked(p)); const have = c.filter(p => stockQty(p.id) + shelfQty(p.id) > 0); e.pid = pick(have.length ? have : c).id; }
    if (id === 'stroom') { e.time = Math.round(rnd(10, 17) * 60); e.dur = 80; }
    if (id === 'lekkage') e.time = Math.round(rnd(9, 17) * 60);
    out.push(e);
  }
  return out;
}
const evVisible = e => !e.time || e.fired;
function applyDayStartEvents() {
  for (const e of S.events) {
    if (e.id === 'ziek') {
      const c = S.staff.filter(s => !s.sick && !s.owner);
      if (c.length > 1) { const s = pick(c); s.sick = true; e.who = s.name; } else { e.who = 'Niemand'; e.skip = true; }
    }
    if (evVisible(e) && !e.skip) announceEvent(e);
  }
}
function announceEvent(e) { const d = EVDEF[e.id]; logMsg(d.icon, d.name + ': ' + d.desc(e), d.good ? 'good' : 'bad'); }
function fireEvent(e) {
  e.fired = true;
  const d = EVDEF[e.id];
  if (e.id === 'storing') {
    const c = S.objs.filter(o => (FURN[o.type].disp === 'koel' || FURN[o.type].disp === 'vries') && !o.broken);
    if (!c.length) { e.skip = true; return; }
    const o = pick(c); o.broken = true; o.spoilT = 0;
    logMsg(d.icon, FURN[o.type].name + ' is defect! Klik erop en repareer, anders bederft de inhoud.', 'bad');
    FX.sfx('alarm'); FX.dirty();
    return;
  }
  if (e.id === 'controle') {
    const dirty = S.spills.length > 3, broken = S.objs.some(o => o.broken);
    if (dirty || broken) {
      let fine = 150 + 60 * S.level; if (S.staff.some(s => s.role === 'manager' && !s.sick)) fine = Math.round(fine / 2);
      spend(fine, 'fines'); S.rep = clamp(S.rep - 4, 0, 100);
      logMsg(d.icon, 'Controle: ' + (dirty ? 'de winkel is te vies' : 'een koeling is defect') + '. Boete van ' + eur(fine) + ' en reputatie −4.', 'bad');
      FX.sfx('alarm');
    } else {
      S.rep = clamp(S.rep + 3, 0, 100); S.cash += 100;
      logMsg(d.icon, 'Controle doorstaan! De inspecteur is onder de indruk: reputatie +3 en € 100 bonus.', 'good'); FX.sfx('good');
    }
    return;
  }
  if (e.id === 'terugroep') {
    let q = stockQty(e.pid); delete S.stock[e.pid];
    for (const o of S.objs) if (o.slots) for (const s of o.slots) if (s.pid === e.pid) { q += bq(s.b); s.b = []; }
    for (let i = S.dock.length - 1; i >= 0; i--) if (S.dock[i].pid === e.pid) { q += S.dock[i].q; S.dock.splice(i, 1); }
    const cost = S.avgCost[e.pid] || PROD[e.pid].cost, refund = r2(q * cost * 0.6);
    S.cash = r2(S.cash + refund); S.today.waste = r2(S.today.waste + q * cost * 0.4);
    logMsg(d.icon, d.desc(e) + ' ' + q + ' stuks verwijderd, ' + eur2(refund) + ' vergoed.', 'bad');
    FX.sfx('alarm'); FX.dirty('stock');
    return;
  }
  if (e.id === 'stroom') { R.powerOut = e.time + e.dur; announceEvent(e); FX.sfx('alarm'); return; }
  if (e.id === 'lekkage') {
    let n = 0, g = 0;
    while (n < 7 && g++ < 80) { const x = rndi(0, gw() - 1), y = rndi(WALL_ROW + 1, gh() - 1), b = S.spills.length; addSpill(x, y); if (S.spills.length > b) n++; }
    announceEvent(e); FX.sfx('alarm');
  }
}
function repairObj(o) {
  const cost = S.upgrades.eco ? 90 : 150;
  if (!o.broken) return;
  if (S.cash < cost) { FX.toast('Niet genoeg geld voor de reparatie (' + eur(cost) + ').', 'bad'); return; }
  spend(cost, 'fines'); o.broken = false;
  FX.float(o.x + 0.5, o.y, '🔧 -' + eur(cost), '#ffd166'); FX.sfx('good'); FX.dirty();
}
function wasteFromShelf(o, frac) {
  let v = 0, n = 0;
  for (const s of o.slots) { if (!s.pid) continue; const q = Math.ceil(bq(s.b) * frac); if (q > 0) { takeBatches(s.b, q); n += q; v += q * (S.avgCost[s.pid] || PROD[s.pid].cost); } }
  if (n) { S.today.waste = r2(S.today.waste + v); FX.float(o.x + 0.5, o.y, '-' + n + ' bedorven', '#ff8a80'); }
  return n;
}

/* ---------- dagcyclus ---------- */
function startDay() {
  if (S.phase !== 'prep') return;
  S.phase = 'open'; S.paused = false;
  R.customers = []; R.cmap = new Map(); R.kq = {}; R.res = {}; R.spawnAcc = 0; R.powerOut = 0; R.warnFull = false; R.cars = []; R.nextCar = 1;
  if (!S.seen.park) { S.seen.park = 1; logMsg('🅿️', 'Klanten komen nu ook met de auto. Bij Winkel zie je de parkeerplaats en kun je hem uitbreiden.', 'info'); }
  for (const e of S.staff) if (e.rt) dropTask(e);
  FX.sfx('open'); FX.dirty();
  const manned = S.objs.some(o => o.type === 'kassa' && o.open !== false), self = S.objs.some(o => o.type === 'zelfscan' && o.open !== false);
  if (!self && (!manned || !S.staff.some(e => e.role === 'kassa' && !e.sick))) logMsg('🚫', manned ? 'Let op: er is vandaag geen kassamedewerker! Wijs iemand toe bij Personeel, anders kan niemand afrekenen.' : 'Let op: je hebt geen open kassa. Klanten kunnen niet afrekenen.', 'bad');
  saveGame();
}
function simulate(dt) {       // dt in spelminuten
  S.time += dt;
  R.tickA += dt; R.tickB += dt;
  // geplande gebeurtenissen en leveringen
  if (R.tickA >= 0.5) {
    R.tickA = 0;
    processDeliveries();
    for (const e of S.events) if (e.time && !e.fired && S.time >= e.time) fireEvent(e);
    if (R.powerOut && S.time >= R.powerOut) {
      R.powerOut = 0;
      for (const o of S.objs) if (o.slots && (FURN[o.type].disp === 'koel' || FURN[o.type].disp === 'vries')) wasteFromShelf(o, 0.1);
      logMsg('💡', 'De stroom is terug. Een deel van de gekoelde producten is helaas bedorven.', 'info');
    }
    assignCashiers();
    R.mgr = S.staff.filter(e => e.role === 'manager' && !e.sick && e.rt && e.rt.state !== 'break').length;
  }
  if (R.tickB >= 3) {
    R.tickB = 0; checkMissions();
    if (S.dock.length && !dockFit() && !R.warnFull) { R.warnFull = true; logMsg('🏭', 'Het magazijn is vol! Leveringen blijven op het laadperron staan. Plaats extra stellingen of een koel-/vriescel.', 'bad'); }
  }
  // defecte koelingen bederven
  for (const o of S.objs) if (o.broken && o.slots) { o.spoilT = (o.spoilT || 0) + dt; if (o.spoilT >= 60) { o.spoilT = 0; wasteFromShelf(o, 0.12); } }
  // klanten binnenlaten
  if (S.phase === 'open') {
    if (S.time >= S.closeTime) { S.phase = 'closing'; logMsg('🔔', 'De winkel sluit. De laatste klanten rekenen nog af.', 'info'); FX.dirty(); }
    else {
      // Poisson-proces: kans per stapje, zodat klanten onregelmatig binnenkomen
      if (Math.random() < arrivalRate() * dt / 60) {
        if (R.customers.length < maxCustomers() && Math.random() < crowdFactor()) { if (Math.random() < carShare()) arriveByCar(); else spawnCustomer(); }
        else S.today.passed = (S.today.passed || 0) + 1;        // te druk: deze klant loopt door
      }
    }
  }
  for (const c of R.customers) updCustomer(c, dt);
  if (R.customers.some(c => c.gone)) { for (const c of R.customers) if (c.gone) R.cmap.delete(c.id); R.customers = R.customers.filter(c => !c.gone); }
  for (const car of R.cars) updCar(car, dt);
  if (R.cars.some(a => a.gone)) R.cars = R.cars.filter(a => !a.gone);
  updKassas(dt);
  for (const e of S.staff) updStaff(e, dt);
  // de eigenaar lost zelf ook (langzaam) leveringen
  if (S.dock.length) {
    R.ownerAcc += dt * 3;
    while (R.ownerAcc >= 1) { const it = takeDock(1); if (!it) { R.ownerAcc = 0; break; } addStock(it.pid, [[it.q, it.exp]]); R.ownerAcc -= 1; }
  }
  if (S.phase === 'closing') {
    const inside = R.customers.filter(c => c.state !== 'leave').length;
    if (inside === 0 || S.time >= S.closeTime + 75) endDay();
  }
}
function expireStock() {
  const out = {}; let v = 0;
  const cut = arr => { for (let i = arr.length - 1; i >= 0; i--) if (arr[i][1] && arr[i][1] <= S.day) { const q = arr[i][0]; arr.splice(i, 1); return q + cut(arr); } return 0; };
  const add = (pid, q) => { if (q > 0) { out[pid] = (out[pid] || 0) + q; v += q * (S.avgCost[pid] || PROD[pid].cost); } };
  for (const pid in S.stock) add(pid, cut(S.stock[pid]));
  for (const o of S.objs) if (o.slots) for (const s of o.slots) if (s.pid) add(s.pid, cut(s.b));
  for (let i = S.dock.length - 1; i >= 0; i--) { const d = S.dock[i]; if (d.exp && d.exp <= S.day) { add(d.pid, d.q); S.dock.splice(i, 1); } }
  S.today.waste = r2(S.today.waste + v);
  return out;
}
function dayProfit(t) { return r2(t.rev + (t.extra || 0) + (t.park || 0) - t.cogs - t.waste - t.salaries - t.rent - t.energy - t.marketing - t.interest - t.fines - t.fees); }
function endDay() {
  const t = S.today;
  // resterende klanten rekenen direct af
  for (const c of R.customers) {
    if (c.state !== 'leave' && !c.done) { if (c.cart.length && !c.thief) recordSale(c); else if (c.thief) { for (const it of c.cart) addStock(it.pid, it.b); c.cart = []; c.scared = true; } finishCustomer(c); }
  }
  R.customers = []; R.cmap = new Map(); R.kq = {}; R.res = {}; R.powerOut = 0; R.cars = [];
  if (R.selA && R.selA.k === 'c') R.selA = null;
  for (const e of S.staff) if (e.rt) { dropTask(e); e.rt.chase = null; }
  const hoursF = (S.closeTime - DAY_START) / (13 * 60);
  t.salaries = r2(S.staff.reduce((a, e) => a + e.salary, 0) * hoursF);
  t.rent = EXPANSIONS[S.expansion].rent;
  t.energy = energyPerDay();
  t.interest = r2(S.loan * LOAN_RATE);
  S.cash = r2(S.cash - t.salaries - t.rent - t.energy - t.interest);
  const expired = expireStock();
  // wat 's nachts op het laadperron blijft staan, raakt deels beschadigd of verdwijnt
  let dockLoss = 0;
  for (let i = S.dock.length - 1; i >= 0; i--) { const d = S.dock[i], q = Math.ceil(d.q * 0.15); d.q -= q; dockLoss += q; t.waste = r2(t.waste + q * (S.avgCost[d.pid] || PROD[d.pid].cost)); if (d.q <= 0) S.dock.splice(i, 1); }
  const profit = dayProfit(t), sat = t.satN ? t.satSum / t.satN : S.sat;
  S.history.push({ day: S.day, rev: t.rev, profit, cust: t.served, sat: Math.round(sat), cash: S.cash });
  if (S.history.length > 60) S.history.shift();
  S.stats.bestRev = Math.max(S.stats.bestRev, t.rev);
  S.stats.bestProfit = Math.max(S.stats.bestProfit, profit);
  S.stats.bestCats = Math.max(S.stats.bestCats || 0, Object.keys(t.soldCat).length);
  if (t.served >= 40) S.stats.bestSat = Math.max(S.stats.bestSat, Math.round(sat));
  if (t.served >= 200) S.stats.bestSatBig = Math.max(S.stats.bestSatBig || 0, Math.round(sat));
  S.stats.streak = profit > 0 ? (S.stats.streak || 0) + 1 : 0;
  for (const p of P) { if (!S.hist[p.id]) S.hist[p.id] = []; if (t.sold[p.id] || shelfCap(p.id)) { S.hist[p.id].push(Math.round(((t.sold[p.id] || 0) + (t.miss[p.id] || 0) * 1.5) / Math.max(0.6, visitorMult()))); if (S.hist[p.id].length > 3) S.hist[p.id].shift(); } }
  dailyStaffUpdate();
  for (const c of S.campaigns) c.daysLeft--;
  S.campaigns = S.campaigns.filter(c => c.daysLeft > 0);
  S.cands = makeCandidates();
  S.nextEvents = rollEvents(S.day + 1);
  S.stats.daysNeg = S.cash < 0 ? S.stats.daysNeg + 1 : 0;
  const bankrupt = S.cash < -3000 || S.stats.daysNeg >= 4;
  S.lastSummary = { day: S.day, t: JSON.parse(JSON.stringify(t)), profit, sat: Math.round(sat), expired, dockLoss, cash: S.cash, cashflow: r2(S.cash - t.cashStart), bankrupt, daysNeg: S.stats.daysNeg };
  checkMissions();
  S.orderUsed = 0;              // nachtbestelling telt voor de nieuwe dag
  S.phase = bankrupt ? 'bankrupt' : 'summary';
  if (!bankrupt) { S.phase = 'night'; autoOrder(); S.phase = 'summary'; }
  backupSave(); saveGame();
  FX.dirty();
  if (bankrupt) FX.bankrupt(); else FX.summary();
}
function nextDay() {
  if (S.phase !== 'summary') return;
  S.day++; S.time = DAY_START; S.phase = 'prep'; S.paused = false;
  const used = S.orderUsed;
  S.today = freshToday(); S.today.cashStart = S.cash; S.orderUsed = used;
  S.events = S.nextEvents || []; S.nextEvents = [];
  R.floats = []; R.parts = [];
  for (const e of S.staff) e.sick = false;
  initStaffRt();
  applyDayStartEvents();
  const wd = weekday();
  if (wd === 5) logMsg('🛍️', 'Drukke zaterdag: reken op ruim een kwart meer klanten dan gemiddeld.', 'good');
  if ((S.day - 1) % SEASON_DAYS === 0 && S.day > 1) {
    const up = seasonMovers(season(), 1).slice(0, 5).map(p => p.name).join(', ');
    logMsg(SEASONS[season()].icon, 'Het is nu ' + SEASONS[season()].n.toLowerCase() + '.' + (up ? ' Nu extra gevraagd: ' + up + '.' : ' Let op de seizoensproducten!'), 'info');
  }
  saveGame(); FX.dirty();
}

/* ---------- acties winkel ---------- */
function buyUpgrade(id) {
  const u = UPG[id]; if (!u || S.upgrades[id]) return;
  if (S.level < u.lvl || (u.req && !S.upgrades[u.req])) return;
  if (S.cash < u.cost) { FX.toast('Niet genoeg geld voor ' + u.name + '.', 'bad'); FX.sfx('err'); return; }
  spend(u.cost, 'invest'); S.upgrades[id] = S.day;
  logMsg(u.icon, 'Upgrade gekocht: ' + u.name + '.', 'good'); FX.sfx('level'); FX.layout(); FX.dirty();
}
function buyParking() {
  const n = PARK_LV[S.park.lv + 1]; if (!n || S.expansion < n.exp) return;
  if (S.cash < n.cost) { FX.toast('Niet genoeg geld om de parkeerplaats uit te breiden.', 'bad'); FX.sfx('err'); return; }
  spend(n.cost, 'invest'); S.park.lv++;
  logMsg('🅿️', `De parkeerplaats is uitgebreid naar ${n.n} plekken.`, 'good');
  FX.sfx('level'); checkMissions(); FX.dirty();
}
function setParkFee(v) { if (S.expansion >= PARK_FEE_EXP && PARK_FEES.includes(v)) S.park.fee = v; }
function buyExpansion() {
  const n = EXPANSIONS[S.expansion + 1]; if (!n || S.level < n.lvl) return;
  if (S.cash < n.cost) { FX.toast('Niet genoeg geld voor de uitbreiding.', 'bad'); FX.sfx('err'); return; }
  spend(n.cost, 'invest');
  const oldDock = dockTile();
  S.expansion++;
  R.cars = []; for (const c of R.customers) c.car = 0;        // de voorgevel schuift op: de parkeerplaats wordt opnieuw ingedeeld
  rebuildGrid();
  for (const e of S.staff) if (e.rt) { e.rt.nx = null; e.rt.wtile = null; }
  logMsg(n.icon, 'Gefeliciteerd: je hebt nu een ' + n.name.toLowerCase() + ' van ' + n.w + ' × ' + n.h + ' tegels! Je mag ' + n.maxProd + ' verschillende producten voeren. De ingang ligt aan de nieuwe voorgevel.', 'good');
  FX.sfx('level'); FX.layout(true); checkMissions(); FX.dirty();
  void oldDock;
}
function buyContract(id) {
  const s = SUP[id]; if (!s || S.contracts[id] || S.level < s.lvl) return;
  if (S.cash < s.contract) { FX.toast('Niet genoeg geld voor dit contract.', 'bad'); FX.sfx('err'); return; }
  spend(s.contract, 'invest'); S.contracts[id] = true;
  logMsg(s.icon, 'Contract gesloten met ' + s.name + '.', 'good'); FX.sfx('level'); FX.dirty();
}
function startCampaign(id, cat) {
  const c = CAMP[id]; if (!c || S.level < c.lvl) return;
  if (S.campaigns.some(x => x.id === id && (!c.cat || x.cat === cat))) { FX.toast('Deze campagne loopt al.', 'bad'); return; }
  if (c.cat && S.campaigns.some(x => x.id === id)) { FX.toast('Er loopt al een kortingsactie.', 'bad'); return; }
  if (S.cash < c.cost) { FX.toast('Niet genoeg geld voor deze campagne.', 'bad'); FX.sfx('err'); return; }
  spend(c.cost, 'marketing');
  S.campaigns.push({ id, daysLeft: c.days, cat: c.cat ? cat : undefined });
  logMsg(c.icon, c.name + (c.cat ? ' op ' + CATS[cat].name : '') + ' gestart.', 'good'); FX.sfx('good'); FX.dirty();
}
function takeLoan(v) {
  if (S.loan + v > maxLoan()) { FX.toast('De bank leent je maximaal ' + eur(maxLoan()) + '.', 'bad'); return; }
  S.loan += v; S.cash += v; logMsg('🏦', 'Lening van ' + eur(v) + ' afgesloten.', 'info'); FX.dirty();
}
function repayLoan(v) {
  v = Math.min(v, S.loan, Math.max(0, Math.floor(S.cash)));
  if (v <= 0) { FX.toast('Niet genoeg kasgeld om af te lossen.', 'bad'); return; }
  S.loan = r2(S.loan - v); S.cash = r2(S.cash - v); FX.sfx('good'); FX.dirty();
}

/* ---------- opslaan en laden ---------- */
let storageOk = true;
function serialize() { return JSON.stringify(S, (k, v) => k === 'rt' ? undefined : v); }
function saveGame(manual) {
  if (!S) return false;
  try {
    localStorage.setItem(SAVE_KEY, serialize());
    R.lastSave = Date.now(); storageOk = true;
    if (manual) FX.toast('💾 Spel opgeslagen.', 'good');
    return true;
  } catch (err) {
    storageOk = false;
    if (manual) FX.toast('Opslaan is mislukt (' + err.message + '). Gebruik "Exporteren" om je voortgang te bewaren.', 'bad');
    return false;
  }
}
function backupSave() {
  try { const cur = localStorage.getItem(SAVE_KEY); if (cur) { JSON.parse(cur); localStorage.setItem(SAVE_BACKUP_KEY, cur); } } catch (err) { /* geen back-up mogelijk */ }
}
/* Vult ontbrekende velden aan en verwijdert ongeldige gegevens, zodat oude saves blijven werken */
function migrate(d) {
  if (!d || typeof d !== 'object' || !Array.isArray(d.objs) || typeof d.cash !== 'number') return null;
  const base = blankState(), s = Object.assign({}, base, d);
  // opgeslagen spel van vóór de parkeerplaats: geef een parkeerplaats die bij het formaat past, zodat je geen klanten kwijtraakt
  s.park = d.park && typeof d.park === 'object' ? { lv: clamp(d.park.lv | 0, 0, PARK_LV.length - 1), fee: +d.park.fee || 0 } : { lv: clamp((d.expansion | 0) - 1, 0, PARK_LV.length - 1), fee: 0 };
  for (const k of ['stats', 'settings', 'contracts', 'prices', 'avgCost']) s[k] = Object.assign({}, base[k], d[k] || {});
  s.today = Object.assign(freshToday(), d.today || {});
  for (const k of ['stock', 'auto', 'hist', 'upgrades', 'missionsDone', 'seen']) if (!s[k] || typeof s[k] !== 'object') s[k] = {};
  for (const k of ['dock', 'orders', 'staff', 'cands', 'campaigns', 'history', 'events', 'nextEvents', 'spills', 'log']) if (!Array.isArray(s[k])) s[k] = [];
  // Versie 1 kende vijf formaten vanaf 16 × 13; die schuiven vier plaatsen op en houden hun deur op de oude plek
  const old = !(d.v >= 2);
  if (old) {
    s.expansion = (d.expansion | 0) + 4; s.doorX = DOOR_OLD;
    s.stats.bestSat = 0;
    if (!s.staff.some(e => e && e.owner)) { const o = { id: (s.nextStaff | 0) + 1000, name: 'Jij', owner: true, role: 'vak', speed: 1.0, exp: 15, energy: 100, mood: 100, sick: false, salary: 0, skin: SKINS[1], hair: HAIRS[1] }; s.staff.unshift(o); }
  }
  if (s.doorX !== DOOR_OLD && s.doorX !== DOOR_NEW) s.doorX = old ? DOOR_OLD : DOOR_NEW;
  s.v = SAVE_VERSION;
  s.expansion = clamp(s.expansion | 0, 0, EXPANSIONS.length - 1);
  s.level = clamp(s.level | 0, 1, MAX_LEVEL);
  const W = EXPANSIONS[s.expansion].w, H = EXPANSIONS[s.expansion].h;
  s.objs = s.objs.filter(o => o && FURN[o.type] && o.x >= 0 && o.y >= 0 && o.x < W && o.y < H);
  if (!(d.v >= 3)) {
    convertShelves(s);
    if (s.level >= 3 && !s.upgrades.manden) s.upgrades.manden = 1;        // wie al verder was, houdt zijn karren
    if (s.level >= 6 && !s.upgrades.karren) s.upgrades.karren = 1;
  }
  let maxId = 0;
  for (const o of s.objs) {
    maxId = Math.max(maxId, o.id | 0); o.rot = (o.rot | 0) % 4; if (o.slots || (FURN[o.type] && FURN[o.type].kind === 'store')) o.lv = clamp(o.lv | 0, 0, 2);
    const f = FURN[o.type];
    if (f.kind === 'shelf') {
      if (!Array.isArray(o.slots)) o.slots = [];
      while (o.slots.length < f.slots) o.slots.push({ pid: null, b: [] });
      for (const sl of o.slots) { if (!PROD[sl.pid] || PROD[sl.pid].disp !== f.disp) { sl.pid = null; sl.b = []; } if (!Array.isArray(sl.b)) sl.b = []; }
    }
  }
  s.nextId = Math.max(s.nextId | 0, maxId + 1);
  for (const pid in s.stock) if (!PROD[pid] || !Array.isArray(s.stock[pid])) delete s.stock[pid];
  s.dock = s.dock.filter(x => x && PROD[x.pid] && x.q > 0);
  s.orders = s.orders.filter(o => o && SUP[o.sup] && o.items);
  for (const o of s.orders) for (const pid in o.items) if (!PROD[pid]) delete o.items[pid];
  s.staff = s.staff.filter(e => e && ROLES[e.role]); s.cands = s.cands.filter(e => e && ROLES[e.role]);
  for (const e of s.staff) { delete e.rt; e.energy = clamp(+e.energy || 100, 0, 100); e.mood = clamp(+e.mood || 60, 0, 100); }
  s.campaigns = s.campaigns.filter(c => c && CAMP[c.id]);
  s.events = s.events.filter(e => e && EVDEF[e.id] && (!e.pid || PROD[e.pid])); s.nextEvents = s.nextEvents.filter(e => e && EVDEF[e.id] && (!e.pid || PROD[e.pid]));
  for (const sp of s.spills) delete sp.c;
  if (!['prep', 'open', 'closing', 'summary', 'bankrupt'].includes(s.phase)) s.phase = 'prep';
  if (s.phase === 'summary' && !s.lastSummary) s.phase = 'prep';
  if (s.phase === 'closing') s.phase = 'open';
  s.speed = clamp(s.speed | 0, 1, 3); s.paused = false;
  if (![18 * 60, 20 * 60, 22 * 60].includes(s.closeTime)) s.closeTime = 20 * 60;
  return s;
}
function loadGame() {
  let raw = null;
  try { raw = localStorage.getItem(SAVE_KEY); } catch (err) { storageOk = false; return 'none'; }
  const tryParse = r => { try { return migrate(JSON.parse(r)); } catch (err) { return null; } };
  if (raw) {
    const s = tryParse(raw);
    if (s) { S = s; return 'ok'; }
    try { localStorage.setItem(SAVE_CORRUPT_KEY, raw); } catch (err) { /* negeren */ }
  }
  let b = null; try { b = localStorage.getItem(SAVE_BACKUP_KEY); } catch (err) { /* negeren */ }
  if (b) { const s = tryParse(b); if (s) { S = s; return 'backup'; } }
  return raw ? 'corrupt' : 'none';
}
function afterLoad() {
  resetRuntime();
  rebuildGrid();
  initStaffRt();
  if (S.phase === 'open') { /* klanten komen opnieuw binnen */ }
}
