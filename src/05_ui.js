
/* ============================ 5. INTERFACE ============================ */
const $ = s => document.querySelector(s);
/* ---------- parkeerplaats in het menu Winkel ---------- */
function parkBlock() {
  const lv = PARK_LV[S.park.lv], n = PARK_LV[S.park.lv + 1], used = (R.cars || []).filter(a => a.bay >= 0).length, t = S.today;
  let h = `<h3>🅿️ Parkeerplaats</h3><div class="card flat"><div class="kv"><span>Nu</span><b>${lv.n} plekken · ${used} bezet</b></div>`;
  h += `<div class="kv sub"><span>Vandaag</span><b>${t.cars || 0} geparkeerd · ${t.parkLost || 0} doorgereden</b></div>`;
  if (n) {
    const lock = S.expansion < n.exp;
    h += `<button class="btn primary wide" data-act="parkUp" ${lock ? 'disabled' : ''}>${lock ? `🔒 ${n.n} plekken · vanaf ${EXPANSIONS[n.exp].name} · ${eur(n.cost)}` : `🅿️ Uitbreiden naar ${n.n} plekken voor ${eur(n.cost)}`}</button>`;
  } else h += '<p class="hint">De parkeerplaats is zo groot als hij kan worden.</p>';
  h += `<p class="hint">Ongeveer ${Math.round(carShare() * 100)}% van je klanten komt met de auto, en dat worden er meer naarmate je winkel groeit. Wie met de auto komt, koopt meer. Is de parkeerplaats vol, dan rijdt de helft door.</p>`;
  h += `<div class="kv"><span>Parkeergeld</span><b>${S.park.fee ? `${eur2(S.park.fee)} per auto` : 'Gratis'}</b></div>`;
  if (S.expansion >= PARK_FEE_EXP) h += '<div class="row">' + PARK_FEES.map(f => `<button class="btn small ${S.park.fee === f ? 'primary' : ''}" data-act="parkFee" data-arg="${f}">${f ? eur2(f) : 'Gratis'}</button>`).join('') + '</div><p class="hint">Elke euro parkeergeld kost je ongeveer 10% van de klanten die met de auto komen. Het loont vooral als je parkeerplaats vaak vol staat.</p>';
  else h += `<p class="hint">🔒 Parkeergeld vragen kan vanaf het formaat ${EXPANSIONS[PARK_FEE_EXP].name}.</p>`;
  return h + '</div>';
}

/* ---------- seizoenen in de menu's ---------- */
const szPct = f => (f > 1 ? '+' : '−') + Math.abs(Math.round((f - 1) * 100)) + '%';
function szBadge(p) {        // labeltje achter de productnaam: loopt dit product nu beter of slechter dan normaal?
  const se = season();
  if (p.season !== undefined) return p.season === se ? ` <em class="sz up" data-tip="Seizoensproduct: nu in het seizoen">${SEASONS[se].icon} nu</em>` : ` <em class="sz down" data-tip="Seizoensproduct: buiten het seizoen verkoopt dit bijna niet">${SEASONS[p.season].icon} later</em>`;
  const f = seasonF(p, se); if (f === 1) return '';
  return ` <em class="sz ${f > 1 ? 'up' : 'down'}" data-tip="${f > 1 ? 'Dit seizoen is er meer vraag naar dit product' : 'Dit seizoen is er minder vraag naar dit product'}">${SEASONS[se].icon} ${szPct(f)}</em>`;
}
const szNames = (se, dir, n) => seasonMovers(se, dir).slice(0, n).map(p => p.name).join(', ');
function seasonBlock() {      // overzicht bij Nieuws: wat loopt er dit seizoen beter en slechter
  const se = season(), left = SEASON_DAYS - ((S.day - 1) % SEASON_DAYS), nx = (se + 1) % 4;
  const row = (s, dir) => seasonMovers(s, dir).slice(0, 9).map(p => `<span class="szi">${pic(p)} ${p.name} <b>${szPct(seasonF(p, s))}</b></span>`).join('');
  const up = row(se, 1), dn = row(se, -1);
  let h = `<h3>${SEASONS[se].icon} Dit seizoen</h3>`;
  h += up ? `<p class="hint">Meer vraag naar:</p><div class="szl up">${up}</div>` : '<p class="hint">Geen van je producten loopt dit seizoen extra hard.</p>';
  if (dn) h += `<p class="hint">Minder vraag naar:</p><div class="szl down">${dn}</div>`;
  if (left <= 2) { const nu = szNames(nx, 1, 5); h += '<p class="hint">' + SEASONS[nx].icon + ' ' + (left === 1 ? 'Morgen wordt het ' : 'Overmorgen wordt het ') + SEASONS[nx].n.toLowerCase() + '.' + (nu ? ' Dan is er meer vraag naar ' + nu + '.' : '') + '</p>'; }
  return h;
}

const UI = { panel: null, dirty: false, assCat: 'all', orderCat: 'all', pickSlot: null, staffTab: 'team', actieCat: 'agf', cart: {}, sup: 'std', liveT: 0, hudT: 0, cashShown: null, saveT: 0 };

/* ---------- meldingen en geluid ---------- */
function toast(msg, type) {
  const box = $('#toasts'), el = document.createElement('div');
  el.className = 'toast ' + (type || 'info'); el.textContent = msg;
  box.appendChild(el);
  while (box.children.length > 4) box.firstChild.remove();
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 450); }, type === 'bad' ? 6500 : 4500);
}
let actx = null, lastCoin = 0, lastBub = 0;
function sfx(name) {
  if (!S || !S.settings.sound) return;
  try {
    if (!actx) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; actx = new AC(); }
    if (actx.state === 'suspended') actx.resume();
    const now = actx.currentTime;
    const tone = (f, t0, d, type, vol) => {
      const o = actx.createOscillator(), g = actx.createGain();
      o.type = type || 'sine'; o.frequency.setValueAtTime(f, now + t0);
      g.gain.setValueAtTime(0.0001, now + t0); g.gain.exponentialRampToValueAtTime(vol || 0.06, now + t0 + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, now + t0 + d);
      o.connect(g); g.connect(actx.destination); o.start(now + t0); o.stop(now + t0 + d + 0.02);
    };
    switch (name) {
      case 'bubble': {        // een paar opborrelende zeepbellen
        if (now - lastBub < 0.18) return; lastBub = now;
        for (let i = 0; i < 4; i++) {
          const o = actx.createOscillator(), g = actx.createGain(), t0 = now + i * 0.075 + Math.random() * 0.02, f = 420 + Math.random() * 480;
          o.type = 'sine'; o.frequency.setValueAtTime(f, t0); o.frequency.exponentialRampToValueAtTime(f * 2.1, t0 + 0.09);
          g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.07, t0 + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.11);
          o.connect(g); g.connect(actx.destination); o.start(t0); o.stop(t0 + 0.13);
        }
        break;
      }
      case 'coin': if (now - lastCoin < 0.12) return; lastCoin = now; tone(1320, 0, 0.07, 'square', 0.025); tone(1760, 0.06, 0.12, 'square', 0.025); break;
      case 'place': tone(220, 0, 0.08, 'triangle', 0.08); tone(330, 0.05, 0.1, 'triangle', 0.06); break;
      case 'pop': tone(660, 0, 0.06, 'sine', 0.05); break;
      case 'good': tone(523, 0, 0.09, 'triangle', 0.06); tone(784, 0.08, 0.14, 'triangle', 0.06); break;
      case 'level': tone(523, 0, 0.1, 'triangle', 0.07); tone(659, 0.1, 0.1, 'triangle', 0.07); tone(784, 0.2, 0.1, 'triangle', 0.07); tone(1047, 0.3, 0.25, 'triangle', 0.07); break;
      case 'err': tone(160, 0, 0.16, 'sawtooth', 0.04); break;
      case 'alarm': tone(440, 0, 0.12, 'square', 0.035); tone(330, 0.14, 0.18, 'square', 0.035); break;
      case 'open': tone(392, 0, 0.1, 'triangle', 0.06); tone(523, 0.1, 0.1, 'triangle', 0.06); tone(659, 0.2, 0.2, 'triangle', 0.06); break;
      case 'click': tone(880, 0, 0.03, 'sine', 0.025); break;
    }
  } catch (err) { /* geluid is optioneel */ }
}
// achtergrondmuziek: een zacht, rustig deuntje zolang de winkel open is
let musT = 0, musI = 0;
const MUS = [0, 4, 7, 4, 9, 7, 4, 2, 0, 2, 4, 7, 12, 9, 7, -1, 5, 9, 12, 9, 7, 4, 2, 4, 0, 4, 7, 9, 7, 4, 2, -1];
function musicTick() {
  if (!S || !actx || !S.settings.sound || S.settings.music === false || !S.upgrades.muziek || S.paused || S.phase !== 'open') return;
  try {
    const now = actx.currentTime; if (now < musT) return;
    const n = MUS[musI % MUS.length], bar = musI % 8 === 0; musI++; musT = now + 0.44;
    const note = (semi, type, vol, d) => { const o = actx.createOscillator(), g = actx.createGain(); o.type = type; o.frequency.setValueAtTime(261.63 * Math.pow(2, semi / 12), now); g.gain.setValueAtTime(0.0001, now); g.gain.exponentialRampToValueAtTime(vol, now + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, now + d); o.connect(g); g.connect(actx.destination); o.start(now); o.stop(now + d + 0.05); };
    if (n >= 0) note(n, 'triangle', 0.022, 0.5);
    if (bar) note([-12, -7, -3, -5][(musI >> 3) % 4], 'sine', 0.03, 1.6);
  } catch (e) { /* muziek is nooit kritiek */ }
}
FX.toast = toast; FX.sfx = sfx;
FX.float = (x, y, text, col, size) => { if (R.floats.length < 80) R.floats.push({ x, y, text, col: col || '#fff', t: 0, life: 1.6, size }); };
FX.spark = (x, y) => { for (let i = 0; i < 8; i++) R.parts.push({ x, y, vx: rnd(-1, 1), vy: rnd(-1.4, 0.2), t: 0, life: rnd(0.4, 0.8), r: rnd(0.04, 0.08), col: pick(['#fff', '#ffe066', '#9ad1ff']) }); };
FX.dirty = scope => { if (!scope || scope === UI.panel) UI.dirty = true; UI.hudT = 9; };
FX.layout = fit => { bgKey = ''; if (fit) { cam.user = false; fitCam(); } };
FX.summary = () => showSummary();
FX.bankrupt = () => showBankrupt();

/* ---------- kleine bouwstenen ---------- */
const bar = (pct, col, live) => `<div class="bar"><i ${live ? `data-livew="${live}"` : ''} style="width:${clamp(pct, 0, 100)}%;${col ? 'background:' + col : ''}"></i></div>`;
const stars = n => '★★★★★'.slice(0, n) + '☆☆☆☆☆'.slice(0, 5 - n);
const popStars = p => clamp(Math.round(p.pop * Math.min(2, popMult(p)) * 5), 1, 5);
function priceTag(pid) {
  const r = S.prices[pid] / PROD[pid].price;
  if (r <= 0.9) return { t: 'Goedkoop', c: 'g' }; if (r <= 1.1) return { t: 'Marktconform', c: 'n' };
  if (r <= 1.25) return { t: 'Aan de prijs', c: 'o' }; return { t: 'Te duur', c: 'r' };
}
function chips(act, cur, withAll, filter) {
  let h = '<div class="chips">';
  if (withAll) h += `<button class="chip ${cur === 'all' ? 'active' : ''}" data-act="${act}" data-arg="all">Alles</button>`;
  for (const k of CAT_ORDER) {
    const c = CATS[k], lock = S.level < c.lvl;
    if (filter && !filter(k)) continue;
    h += `<button class="chip ${cur === k ? 'active' : ''} ${lock ? 'locked' : ''}" ${lock ? `data-tip="Vanaf niveau ${c.lvl}"` : `data-act="${act}" data-arg="${k}"`}>${c.icon} ${lock ? '🔒' : c.name}</button>`;
  }
  return h + '</div>';
}
function invValue() {
  let v = 0;
  for (const pid in S.stock) v += stockQty(pid) * (S.avgCost[pid] || PROD[pid].cost);
  for (const o of S.objs) if (o.slots) for (const s of o.slots) if (s.pid) v += bq(s.b) * (S.avgCost[s.pid] || PROD[s.pid].cost);
  return v;
}
function expectedToday() {
  const t = Object.assign({}, S.today);
  if (S.phase !== 'summary') {
    t.salaries = r2(S.staff.reduce((a, e) => a + e.salary, 0) * (S.closeTime - DAY_START) / (13 * 60));
    t.rent = EXPANSIONS[S.expansion].rent; t.energy = energyPerDay(); t.interest = r2(S.loan * LOAN_RATE);
  }
  return t;
}
function staffState(e) {
  if (e.sick) return '🤒 Ziek thuis';
  if (S.phase === 'prep' || S.phase === 'summary') return '🕖 Wacht op de start van de dag';
  const rt = e.rt; if (!rt) return '';
  if (rt.state === 'break') return rt.rest ? '💤 Pauze' : '☕ Loopt naar de pauzeplek';
  if (e.role === 'kassa') return rt.state === 'work' ? '🧾 Achter de kassa' : R.assign[e.id] ? '🚶 Loopt naar de kassa' : '⚠️ Geen vrije kassa – plaats er een bij of wijzig de functie';
  if (e.role === 'manager') return '👔 Houdt toezicht op de vloer';
  if (e.role === 'bewaker') return rt.chase ? '🏃 Rent achter een winkeldief aan!' : '🛡️ Loopt wacht bij de uitgang';
  if (rt.dk) return '🚚 Lost levering: ' + rt.dk.map(d => pic(PROD[d.pid])).join('');
  if (rt.task) return (rt.task.ph === 0 ? '📦 Haalt voorraad: ' : '📦 Vult bij: ') + rt.task.items.map(it => pic(PROD[it.pid])).join('');
  if (rt.sp) return '🧹 Ruimt rommel op';
  return e.role === 'schoon' ? '👀 Zoekt naar rommel' : e.role === 'mag' ? '🙂 Geen levering te lossen' : '🙂 Alle schappen zijn gevuld';
}

/* ---------- live-waarden in panelen ---------- */
function custStateText(c) {
  if (c.caught) return { t: c.gone ? 'Betrapt en de winkel uitgezet' : 'Betrapt! Wordt de winkel uitgezet', c: 'pos' };
  if (c.escaped) return { t: 'Ontsnapt met gestolen spullen', c: 'neg' };
  if (c.gone || c.state === 'leave') return { t: c.paid ? 'Heeft afgerekend en is naar huis' : 'Is vertrokken zonder iets te kopen', c: '' };
  if (c.fleeing && c.state === 'exit' && c.cart.length) return { t: 'Loopt naar de uitgang zonder af te rekenen!', c: 'neg' };
  switch (c.state) {
    case 'enter': return { t: 'Komt de winkel binnen', c: '' };
    case 'walk': return { t: 'Loopt naar ' + (PROD[c.list[c.idx]] ? PROD[c.list[c.idx]].icon + ' ' + PROD[c.list[c.idx]].name : 'een schap'), c: '' };
    case 'pick': return { t: 'Pakt ' + (PROD[c.list[c.idx]] ? PROD[c.list[c.idx]].icon + ' ' + PROD[c.list[c.idx]].name : 'een product'), c: '' };
    case 'queue': { const q = R.kq[c.kassa], i = q ? q.q.indexOf(c.id) : -1; return { t: q && q.serving === c.id ? 'Rekent af bij de kassa' : 'Staat in de rij' + (i >= 0 ? ' (plek ' + (i + 1) + ')' : ''), c: '' }; }
    case 'nokassa': return { t: 'Zoekt een open kassa', c: 'neg' };
    case 'exit': return { t: c.paid ? 'Heeft afgerekend en loopt naar buiten' : 'Loopt met lege handen naar buiten', c: '' };
  }
  return { t: 'Winkelt', c: '' };
}
function custResTag(c, i) {
  const r = c.res[i];
  if (r === 'ok') { const it = (c.cart.length ? c.cart : c.bought || []).find(x => x.pid === c.list[i]); return { t: '✔ gepakt' + (it ? ' (' + it.q + '×)' : ''), c: 'g' }; }
  if (r === 'uit') return { t: '✖ uitverkocht', c: 'r' };
  if (r === 'assort') return { t: 'niet in assortiment', c: 'o' };
  if (r === 'duur') return { t: 'te duur', c: 'r' };
  if (r === 'budget') return { t: 'past niet in budget', c: 'n' };
  if (r === 'route') return { t: 'niet bereikbaar', c: 'r' };
  if (i === c.idx && (c.state === 'walk' || c.state === 'pick')) return { t: 'is ermee bezig…', c: 'n' };
  if (i < c.idx || c.idx >= c.list.length || c.state === 'exit' || c.state === 'leave' || c.gone) return { t: 'niet meer aan toegekomen', c: '' };
  return { t: 'nog te doen', c: '' };
}
const selCust = () => R.selA && R.selA.k === 'c' ? R.selA.ref : null;
const selStaff = () => R.selA && R.selA.k === 'e' ? S.staff.find(e => e.id === R.selA.id) : null;
const LIVE = {
  ac: f => {
    const c = selCust(); if (!c) return '';
    if (f === 'state') return custStateText(c);
    if (f === 'sat') return Math.round(clamp(c.sat, 0, 100)) + '%';
    if (f === 'cart') { const l = c.cart.length ? c.cart : (c.bought || []); return l.length ? l.map(it => pic(PROD[it.pid]) + '×' + it.q).join('  ') : 'leeg'; }
    if (f === 'val') return c.items + ' stuks · ' + eur2(c.val) + (c.paid ? ' (betaald)' : '');
    if (f === 'pat') return c.gone ? '–' : 'nog ' + Math.max(0, Math.round(c.patience - c.t)) + ' min winkeltijd';
    if (f === 'wait') return 'wacht ' + Math.round(c.wait) + ' van max. ' + Math.round(c.qtol) + ' min';
    if (f === 'why') { const k = Object.keys(c.why); return k.length ? k.map(x => REASONS[x].icon + ' ' + REASONS[x].t + (c.why[x] > 1 ? ' (' + c.why[x] + '×)' : '')).join(' · ') : 'Geen klachten 👍'; }
    return '';
  },
  acres: i => { const c = selCust(); return c ? custResTag(c, +i) : ''; },
  ae: f => {
    const e = selStaff(); if (!e) return '';
    const rt = e.rt || {}, n = rt.n || {};
    if (f === 'done') {
      const p = [];
      if (n.served) p.push(n.served + ' klanten afgerekend'); if (n.restock) p.push(n.restock + '× schap bijgevuld'); if (n.unload) p.push(n.unload + ' stuks gelost');
      if (n.clean) p.push(n.clean + '× opgeruimd'); if (n.caught) p.push(n.caught === 1 ? '1 dief betrapt' : n.caught + ' dieven betrapt');
      return p.length ? p.join(' · ') : 'nog niets';
    }
    if (f === 'carry') { if (rt.dk) return rt.dk.map(d => pic(PROD[d.pid]) + '×' + d.q).join('  '); if (rt.carry && rt.carry.list) return rt.carry.list.map(x => pic(PROD[x.pid]) + '×' + bq(x.b)).join('  '); return 'niets'; }
    if (f === 'energy') return Math.round(e.energy) + '%';
    return '';
  },
  stock: pid => stockQty(pid),
  shelf: pid => shelfQty(pid),
  sold: pid => S.today.sold[pid] || 0,
  inc: pid => incomingQty(pid),
  miss: pid => { const m = S.today.miss[pid]; return m ? '· ' + m + '× misgegrepen' : ''; },
  price: pid => eur2(S.prices[pid]),
  ptag: pid => { const t = priceTag(pid); return { t: t.t, c: t.c }; },
  margin: pid => Math.round((1 - (S.avgCost[pid] || PROD[pid].cost) / priceOf(pid)) * 100) + '%',
  slotq: (id, i) => { const o = objById(+id); return o && o.slots[i] ? bq(o.slots[i].b) : 0; },
  cartq: pid => UI.cart[pid] || 0,
  cartline: pid => UI.cart[pid] ? eur2(UI.cart[pid] * PROD[pid].cost * SUP[UI.sup].mult) : '',
  adv: pid => { const a = orderAdvice(pid); return a ? '+' + a : '–'; },
  cartunits: () => orderTotals(UI.sup, UI.cart).units,
  carttotal: () => eur2(orderTotals(UI.sup, UI.cart).total),
  cartfee: () => eur2(orderTotals(UI.sup, UI.cart).fee),
  ordercap: () => S.orderUsed + ' / ' + orderCap(),
  eta: () => etaText(orderEta(UI.sup)),
  whuse: cls => { const c = whCap(), u = whUse(); let inc = 0; for (const p of P) if (clsOf(p.id) === cls) inc += incomingQty(p.id) + (UI.cart[p.id] || 0); return u[cls] + ' / ' + c[cls] + (inc ? ' (+' + inc + ' onderweg/mandje)' : ''); },
  docklist: () => S.dock.length ? S.dock.map(d => pic(PROD[d.pid]) + '×' + d.q).join('  ') : 'leeg',
  senergy: id => { const e = S.staff.find(e => e.id === +id); return e ? Math.round(e.energy) + '%' : ''; },
  sstate: id => { const e = S.staff.find(e => e.id === +id); return e ? staffState(e) : ''; },
  sexp: id => { const e = S.staff.find(e => e.id === +id); return e ? Math.round(e.exp) : ''; },
  cash: () => eur2(S.cash),
  fin: k => {
    const t = expectedToday();
    if (k === 'gross') return eur2(t.rev - t.cogs);
    if (k === 'profit') { const p = dayProfit(t); return { t: eur2(p), c: p >= 0 ? 'pos' : 'neg' }; }
    if (k === 'cashflow') { const p = S.cash - t.cashStart; return { t: eur2(p), c: p >= 0 ? 'pos' : 'neg' }; }
    if (k === 'inv') return eur(invValue());
    return eur2(t[k] || 0);
  },
  kq: id => { const q = R.kq[+id]; return q ? q.q.length : 0; },
  kstate: id => { const k = objById(+id); if (!k) return ''; if (k.open === false) return { t: 'Gesloten door jou', c: 'neg' }; if (S.phase === 'prep') return { t: 'Wacht op start van de dag', c: '' }; if (kassaOpen(k)) return { t: 'Open', c: 'pos' }; return { t: FURN[k.type].self ? 'Buiten gebruik' : 'Onbemand – geen kassamedewerker beschikbaar', c: 'neg' }; },
  kcash: id => { const k = objById(+id), e = k && cashierAt(k); return e ? e.name : '–'; },
  mis: id => { const m = MISSIONS.find(m => m.id === id); if (!m) return ''; const p = Math.min(m.goal, Math.floor(m.prog())); return m.money ? eur(p) + ' / ' + eur(m.goal) : nf(p) + ' / ' + nf(m.goal); },
  vis: () => 'Bezoekersfactor nu: ×' + nf(visitorMult(), 2)
};
const LIVEW = {
  ac: () => { const c = selCust(); return c ? clamp(c.sat, 0, 100) : 0; },
  slotp: (id, i) => { const o = objById(+id); return o && o.slots[i] ? bq(o.slots[i].b) / capOf(o) * 100 : 0; },
  senergy: id => { const e = S.staff.find(e => e.id === +id); return e ? e.energy : 0; },
  sexp: id => { const e = S.staff.find(e => e.id === +id); return e ? e.exp : 0; },
  wh: cls => { const c = whCap(), u = whUse(); return c[cls] ? u[cls] / c[cls] * 100 : 0; },
  ordercap: () => S.orderUsed / orderCap() * 100,
  mis: id => { const m = MISSIONS.find(m => m.id === id); return m ? m.prog() / m.goal * 100 : 0; }
};
function refreshLive() {
  const root = document.body;
  root.querySelectorAll('[data-live]').forEach(el => {
    const a = el.dataset.live.split(':'), f = LIVE[a[0]]; if (!f) return;
    let v; try { v = f(a[1], a[2]); } catch (err) { v = ''; }
    if (v && typeof v === 'object') {
      if (el.textContent !== v.t) el.textContent = v.t;
      if (el.dataset.c !== v.c) { if (el.dataset.c) el.classList.remove(el.dataset.c); if (v.c) el.classList.add(v.c); el.dataset.c = v.c; }
    } else { v = String(v); if (el.__v !== v) { el.__v = v; if (v.indexOf('<img') >= 0) el.innerHTML = v; else el.textContent = v; } }
  });
  root.querySelectorAll('[data-livew]').forEach(el => {
    const a = el.dataset.livew.split(':'), f = LIVEW[a[0]]; if (!f) return;
    let v = 0; try { v = f(a[1], a[2]); } catch (err) { v = 0; }
    el.style.width = clamp(v, 0, 100).toFixed(1) + '%';
  });
  root.querySelectorAll('[data-livev]').forEach(el => {
    if (document.activeElement === el) return;
    const v = S.prices[el.dataset.livev]; if (v !== undefined) { const s = v.toFixed(2).replace('.', DEC); if (el.value !== s) el.value = s; }
  });
}

/* ---------- panelen ---------- */
function priceCtl(pid) {
  return `<div class="stepper"><button data-act="price" data-arg="${pid}:-1" data-tip="5 cent goedkoper (Shift = 25 cent)">−</button><input type="text" inputmode="decimal" value="${S.prices[pid].toFixed(2).replace('.', DEC)}" data-chg="priceSet" data-arg="${pid}" data-livev="${pid}" data-tip="Typ zelf een prijs"><button data-act="price" data-arg="${pid}:1" data-tip="5 cent duurder (Shift = 25 cent)">+</button></div>`;
}
const sbar = (label, pct, col, live) => `<div class="sbar"><span>${label}</span>${bar(pct, col, live)}</div>`;
function roleOptions(e) {
  return ['kassa', 'vak', 'mag', 'schoon', 'bewaker'].filter(r => r !== 'bewaker' || e.role === 'bewaker' || S.level >= ROLES.bewaker.lvl).map(r => `<option value="${r}" ${e.role === r ? 'selected' : ''}>${ROLES[r].name}</option>`).join('');
}
function custPanel(c) {
  const tol = c.tol < 0.15 ? 'let scherp op de prijs' : c.tol < 0.3 ? 'gemiddeld prijsbewust' : 'geeft makkelijk geld uit';
  const nerv = c.nerv > 78 ? { t: 'erg zenuwachtig, kijkt steeds om zich heen', c: 'neg' } : c.nerv > 55 ? { t: 'wat onrustig', c: '' } : { t: 'rustig', c: '' };
  let h = `<div class="objhead"><canvas width="96" height="116" data-avatar="1"></canvas><div class="grow"><b class="astate" data-live="ac:state"></b><div class="kv"><span>Tevredenheid</span><b data-live="ac:sat"></b></div>${bar(0, '#ffb020', 'ac')}</div></div>`;
  h += '<h3>Boodschappenlijst</h3>';
  c.list.forEach((pid, i) => { h += `<div class="lrow"><span class="pi sm">${pic(PROD[pid])}</span><div class="grow"><b>${PROD[pid].name}</b></div><span class="tag" data-live="acres:${i}"></span></div>`; });
  h += `<h3>Mandje</h3><div class="kv"><span>Inhoud</span><b data-live="ac:cart"></b></div><div class="kv"><span>Waarde</span><b data-live="ac:val"></b></div><div class="kv"><span>Budget</span><b>${eur(c.budget)}</b></div>`;
  h += `<h3>Over deze klant</h3><div class="kv"><span>Voorkeur</span><b>${CATS[c.pref].icon} ${CATS[c.pref].name}</b></div><div class="kv"><span>Prijsgevoel</span><b>${tol}</b></div><div class="kv"><span>Geduld</span><b data-live="ac:pat"></b></div><div class="kv"><span>Wachtrij</span><b data-live="ac:wait"></b></div><div class="kv"><span>Uiterlijk</span><b class="${c.shades ? 'neg' : ''}">${c.shades ? 'donkere capuchon en zonnebril' : c.hood ? 'donkere capuchon' : 'gewoon gekleed'}</b></div><div class="kv"><span>Gedrag</span><b class="${nerv.c}">${nerv.t}</b></div><div class="kv"><span>Klachten</span><b data-live="ac:why"></b></div>`;
  h += `<h3>Winkeldief?</h3><button class="btn danger wide" data-act="accuse" data-tip="Spreek deze klant aan en controleer de winkelwagen">🚨 Aanspreken op diefstal</button>`;
  h += `<p class="hint"><b>Zo herken je een dief:</b> hij draagt een donkere capuchon <b>én een zonnebril</b>, laadt meer in dan zijn budget en loopt met een <b>volle kar</b> langs de kassa naar de uitgang (je krijgt dan een melding en hij krijgt een ❗). Betrap je hem met spullen in zijn kar, dan gaan die terug en int je € 50 boete. Spreek je hem aan vóór hij iets gepakt heeft, dan gaat hij er alleen vandoor. Een capuchon zonder zonnebril is een gewone klant: beschuldig je die, dan kost het je reputatie.</p>`;
  return h;
}
function staffPanel(e) {
  const role = ROLES[e.role], fair = roleSalary(e.role, e.speed, e.exp), run = S.phase === 'open' || S.phase === 'closing';
  let h = `<div class="objhead"><canvas width="96" height="116" data-avatar="1"></canvas><div class="grow"><div class="srow"><b class="astate">${esc(e.name)}</b>${e.role === 'manager' ? '<span class="rolelbl">Manager</span>' : `<select data-chg="role" data-arg="${e.id}" data-tip="Wijs een andere taak toe">${roleOptions(e)}</select>`}</div><p class="state" data-live="sstate:${e.id}"></p></div></div>`;
  h += sbar('Tempo', (e.speed - 0.6) / 0.7 * 100, '#3d9bf0') + sbar('Ervaring', e.exp, '#7a5cf0', 'sexp:' + e.id) + sbar('Energie', e.energy, '#2fbf7b', 'senergy:' + e.id) + sbar('Tevreden', e.mood, e.mood < 30 ? '#f0564f' : '#ffb020');
  h += `<div class="kv"><span>Energie</span><b data-live="ae:energy"></b></div><div class="kv"><span>Vandaag gedaan</span><b data-live="ae:done"></b></div><div class="kv"><span>Draagt nu</span><b data-live="ae:carry"></b></div>`;
  h += e.owner ? `<div class="kv"><span>Loon per dag</span><b>geen – dit ben jij zelf</b></div>` : `<div class="kv"><span>Loon per dag</span><b>${eur(e.salary)}${e.salary < fair * 0.97 ? ' <em class="neg">(onderbetaald, verwacht ' + eur(fair) + ')</em>' : ''}</b></div>`;
  h += `<div class="row">${e.owner ? '' : `<button class="btn small" data-act="raise" data-arg="${e.id}" data-tip="10% opslag: tevredenheid +18">💶 Opslag</button>`}<button class="btn small" data-act="train" data-arg="${e.id}" data-tip="Training: ervaring +20 (${eur(150 + Math.round(e.exp * 3))})" ${e.exp >= 100 ? 'disabled' : ''}>🎓 Training</button><button class="btn small" data-act="staffBreak" data-arg="${e.id}" data-tip="Stuur nu met pauze om energie op te laden" ${run && !e.sick && e.rt && e.rt.state !== 'break' ? '' : 'disabled'}>☕ Pauze</button>${e.owner ? '' : `<button class="btn small danger" data-act="fire" data-arg="${e.id}">Ontslaan</button>`}</div>`;
  h += `<p class="hint"><b>${role.name}</b> – ${role.desc} Een vermoeide of ontevreden medewerker werkt trager.</p>`;
  return h;
}
const PANELS = {
  agent: {
    title: () => { const a = R.selA; if (!a) return '🔍 Selectie'; if (a.k === 'c') return '🧍 Klant'; const e = selStaff(); return e ? (e.owner ? '👑 Jij (eigenaar)' : ROLES[e.role].icon + ' ' + e.name) : '🔍 Medewerker'; },
    render() {
      const a = R.selA;
      if (!a) return '<p class="hint">Klik op een klant of medewerker in de winkel.</p>';
      if (a.k === 'c') return custPanel(a.ref);
      const e = selStaff();
      return e ? staffPanel(e) : '<p class="hint">Deze medewerker is niet meer in dienst.</p>';
    },
    after(body) { const cvs = body.querySelector('canvas[data-avatar]'); if (cvs && R.selA) drawAvatar(cvs, R.selA); }
  },
  build: {
    title: '🔨 Bouwen & inrichten',
    render() {
      let h = compactUI() ? `<p class="hint">Kies een object. Tik in de winkel waar het moet komen en tik daarna op <b>Plaats</b> (of nog een keer op dezelfde plek). Met <b>Draai</b> draai je het, met <b>Klaar</b> stop je. Tik op een bestaand object om het te verplaatsen of te verkopen. 🚧 betekent onbereikbaar.</p>` : `<p class="hint">Kies een object en klik in de winkel om het te plaatsen. <b>R</b> draait, <b>Esc</b> of rechtermuisknop stopt. Klik op een bestaand object om het te verplaatsen, te draaien of te verkopen. Zorg dat klanten overal bij kunnen: 🚧 betekent onbereikbaar.</p>`;
      for (const g of FURN_GROUPS) {
        h += `<h3>${g.name}</h3><div class="grid2">`;
        for (const k in FURN) {
          const f = FURN[k]; if (f.grp !== g.id || f.old) continue;
          const lock = furnLocked(k), act = R.build && R.build.type === k && !R.build.move;
          h += `<button class="card furn ${lock ? 'locked' : ''} ${act ? 'active' : ''}" ${lock ? '' : `data-act="build" data-arg="${k}"`} data-tip="${esc(f.desc)}"><canvas width="104" height="84" data-furn="${k}"></canvas><b>${f.name}</b><span class="price">${lock ? '🔒 ' + lock : eur(f.cost)}</span><small>${f.w}×${f.h} tegels${f.energy ? ' · ⚡ ' + nf(f.energy, 1) + '/dag' : ''}</small></button>`;
        }
        h += '</div>';
      }
      const n = EXPANSIONS[S.expansion + 1];
      h += `<h3>Meer ruimte nodig?</h3><button class="btn wide" data-act="panel" data-arg="store">🏗️ ${n ? 'Doorgroeien naar ' + n.name.toLowerCase() : 'Winkel & upgrades'}</button>`;
      return h;
    }
  },
  object: {
    title: () => { const o = objById(R.sel); return o ? '🔍 ' + FURN[o.type].name : '🔍 Object'; },
    auto: () => { const o = objById(R.sel); return o && FURN[o.type].kind === 'store' ? 2 : 0; },
    render() {
      const o = objById(R.sel);
      if (!o) return '<p class="hint">Klik op een schap, kassa of ander object in de winkel om het te bekijken.</p>';
      const f = FURN[o.type];
      let h = `<div class="objhead"><canvas width="110" height="92" data-furn="${o.type}"></canvas><div><p>${f.desc}</p><div class="row"><button class="btn small" data-act="objMove" data-tip="Verplaats dit object (inhoud blijft erin)">✥ Verplaats</button><button class="btn small" data-act="objRotate" data-tip="Kwartslag draaien">⟳ Draai</button><button class="btn small danger" data-act="objSell" data-tip="Verkoop voor ${eur(f.cost * 0.5)}. Voorraad gaat terug naar het magazijn.">Verkoop ${eur(f.cost * 0.5)}</button></div></div></div>`;
      if (o.broken) h += `<div class="warn bad">🔧 Defect! De inhoud bederft langzaam en klanten kunnen niets pakken.<button class="btn primary" data-act="repair">Repareer (${eur(S.upgrades.eco ? 90 : 150)})</button></div>`;
      if (R.reachObj[o.id] === false && f.kind !== 'deco') h += `<div class="warn bad">🚧 ${f.kind === 'store' ? 'Personeel' : 'Klanten'} kunnen hier niet bij. Maak een looproute vrij.</div>`;
      else if ((f.kind === 'shelf' || f.kind === 'kassa') && R.reachStaff[o.id] === false) h += `<div class="warn bad">🚪 Personeel kan hier niet komen vanuit het magazijn. Maak een looproute vrij naar de magazijndeur.</div>`;
      if (f.kind === 'shelf') {
        h += `<button class="btn primary wide" data-act="objFill" data-tip="Vul dit schap aan vanuit het magazijn">📦 Bijvullen uit magazijn</button>`;
        { const lv = o.lv | 0, nx = SHELF_LV[lv + 1];
          h += nx ? `<button class="btn wide" data-act="shelfUp" data-tip="Meer stuks van hetzelfde product in dit schap: van ${capOf(o)} naar ${Math.round(f.cap * nx.mult)}.${S.level < nx.lvl ? ' Kan vanaf niveau ' + nx.lvl + '.' : ''}" ${S.level < nx.lvl ? 'disabled' : ''}>⬆️ Uitbreiden naar ${Math.round(f.cap * nx.mult)} stuks · ${eur(Math.round(f.cost * nx.cost))}${S.level < nx.lvl ? ' · niveau ' + nx.lvl : ''}</button>` : `<p class="hint">⭐⭐ Dit schap is maximaal uitgebreid (${capOf(o)} stuks).</p>`;
          h += o.spot ? `<p class="hint">💡 Boven dit schap hangt een spot: het product verkoopt 20% beter.</p>` : `<button class="btn wide" data-act="shelfSpot" data-tip="Een spot boven het schap: het product erin verkoopt 20% beter en de sfeer stijgt met 1.${S.level < SPOT_LVL ? ' Kan vanaf niveau ' + SPOT_LVL + '.' : ''}" ${S.level < SPOT_LVL ? 'disabled' : ''}>💡 Spot ophangen · ${eur(SPOT_COST)}${S.level < SPOT_LVL ? ' · niveau ' + SPOT_LVL : ''}</button>`; }
        o.slots.forEach((s, i) => {
          const p = s.pid && PROD[s.pid];
          h += `<div class="slot ${UI.pickSlot === i ? 'open' : ''}">`;
          if (p) {
            h += `<div class="slothead"><span class="pi">${pic(p)}</span><div class="grow"><b>${p.name}</b><small>${o.slots.length > 1 ? 'Vak ' + (i + 1) + ': ' : 'In het schap: '}<span data-live="slotq:${o.id}:${i}"></span> / ${capOf(o)} · magazijn: <span data-live="stock:${p.id}"></span></small></div><button class="btn small" data-act="pickSlot" data-arg="${i}">Wissel</button></div>`;
            h += bar(0, p.color === '#f4f4ee' ? '#9fb6d9' : p.color, `slotp:${o.id}:${i}`);
            h += `<div class="pricerow"><span>Verkoopprijs</span>${priceCtl(p.id)}<span class="tag" data-live="ptag:${p.id}"></span></div>`;
          } else {
            h += `<div class="slothead"><span class="pi empty">＋</span><div class="grow"><b>Vak ${i + 1} is leeg</b><small>Kies welk product hier komt te liggen</small></div><button class="btn small primary" data-act="pickSlot" data-arg="${i}">Kies product</button></div>`;
          }
          if (UI.pickSlot === i) {
            h += '<div class="pickgrid">';
            let lockedN = 0;
            for (const q of P) {
              if (q.disp !== f.disp) continue;
              const ul = unlocked(q);
              if (!ul) { lockedN++; continue; }
              h += `<button class="pickbtn ${q.id === s.pid ? 'active' : ''} ${ul ? '' : 'locked'}" ${ul ? `data-act="setSlot" data-arg="${i}:${q.id}"` : ''} data-tip="${ul ? `${esc(q.name)} · inkoop ${eur2(q.cost)} · advies ${eur2(q.price)} · ${q.life ? q.life + ' dagen houdbaar' : 'onbeperkt houdbaar'} · magazijn ${stockQty(q.id)}` : 'Vanaf niveau ' + Math.max(CATS[q.cat].lvl, q.lvl || 1)}"><span>${ul ? pic(q) : '🔒'}</span><small>${q.name}</small></button>`;
            }
            if (s.pid) h += `<button class="pickbtn" data-act="setSlot" data-arg="${i}:"><span>🚫</span><small>Vak leegmaken</small></button>`;
            h += '</div>';
            if (lockedN) h += `<p class="hint">🔒 Nog ${lockedN} product${lockedN === 1 ? '' : 'en'} voor dit meubel op hogere niveaus.</p>`;
          }
          h += '</div>';
        });
        h += `<p class="hint">Past alleen: producten voor een ${DISP_NAME[f.disp].toLowerCase()}. Bij wisselen gaat de oude inhoud terug naar het magazijn. Assortiment: ${carriedSet().size} van max. ${maxProducts()} producten.</p>`;
      } else if (f.kind === 'kassa') {
        h += `<div class="kv"><span>Status</span><b data-live="kstate:${o.id}"></b></div><div class="kv"><span>Klanten in de rij</span><b data-live="kq:${o.id}"></b></div>`;
        if (!f.self) h += `<div class="kv"><span>Kassamedewerker</span><b data-live="kcash:${o.id}"></b></div>`;
        h += `<button class="btn wide" data-act="toggleKassa">${o.open === false ? '✅ Kassa openen' : '⛔ Kassa sluiten'}</button>`;
        h += `<p class="hint">De blauwe tegels in de winkel tonen waar de rij zich vormt. Houd die ruimte vrij. ${f.self ? 'Klanten met meer dan 10 artikelen gebruiken een bemande kassa.' : 'Kassamedewerkers verdelen zich automatisch over de open kassa\'s.'}</p>`;
      } else if (o.type === 'promo') {
        const car = [...carriedSet()].map(id => PROD[id]);
        h += `<p class="hint">Kies welk product je in de schijnwerpers zet. Dat product verkoopt 35% beter zolang de blikvanger er staat.</p><div class="pickgrid">` + car.map(q => `<button class="pickbtn ${q.id === o.pid ? 'active' : ''}" data-act="promoPid" data-arg="${q.id}"><span>${pic(q)}</span><small>${q.name}</small></button>`).join('') + `</div>`;
      } else if (o.type === 'seizoen') {
        h += `<p class="hint">Deze decoratie verandert mee met het seizoen. Zolang ze er staat, verkopen seizoensproducten 30% beter en gewone producten die in dit seizoen goed lopen 15% beter.</p>`;
      } else if (f.kind === 'store') {
        const grp = f.cls === 'amb' ? 'alle stellingen' : f.cls === 'cool' ? 'alle koelcellen' : 'alle vriescellen', nSame = S.objs.filter(x => x.type === o.type).length, add = storeCapOf(o);
        h += `<div class="kv"><span>${CLS_NAME[f.cls]} opslag in gebruik</span><b data-live="whuse:${f.cls}"></b></div>${bar(0, '', 'wh:' + f.cls)}`;
        h += `<p class="hint">Je hebt ${nSame} ${nSame === 1 ? f.name.toLowerCase() : f.name.toLowerCase().replace(/cel$/, 'cellen').replace(/ing$/, 'ingen')}; deze biedt plek aan ${add} stuks. De voorraad wordt niet per meubel bijgehouden: hieronder staat wat er in ${grp} samen ligt.</p>`;
        { const lv = o.lv | 0, nx = STORE_LV[lv + 1], to = nx ? Math.round(add / STORE_LV[lv].mult * nx.mult) : 0;
          h += nx ? `<button class="btn wide" data-act="shelfUp" data-tip="Hoger stapelen: van ${add} naar ${to} stuks, zonder extra vloer.${S.level < nx.lvl ? ' Kan vanaf niveau ' + nx.lvl + '.' : ''}" ${S.level < nx.lvl ? 'disabled' : ''}>⬆️ Uitbreiden naar ${to} stuks · ${eur(Math.round(f.cost * nx.cost))}${S.level < nx.lvl ? ' · niveau ' + nx.lvl : ''}</button>` : `<p class="hint">⭐⭐ Maximaal uitgebreid (${add} stuks).</p>`; }
        h += `<h3>Inhoud van ${grp}</h3>`;
        const rows = P.filter(p => clsOf(p.id) === f.cls && stockQty(p.id) > 0).sort((a, b) => stockQty(b.id) - stockQty(a.id));
        for (const p of rows) {
          const b0 = S.stock[p.id][0], exp = b0 && b0[1];
          h += `<div class="lrow"><span class="pi sm">${pic(p)}</span><div class="grow"><b>${p.name}</b><small>${!exp ? 'lang houdbaar' : exp <= S.day ? '<em class="neg">oudste partij verloopt vannacht</em>' : 'oudste partij houdbaar t/m dag ' + exp} · op schap ${shelfQty(p.id)}</small></div><b class="qty" data-live="stock:${p.id}"></b></div>`;
        }
        if (!rows.length) h += `<p class="hint">Hier ligt nu niets. Bestel voorraad bij 🚚 Bestellen.</p>`;
        const inc = P.filter(p => clsOf(p.id) === f.cls && incomingQty(p.id) > 0);
        if (inc.length) h += `<h3>Onderweg of op het laadperron</h3><p class="hint">${inc.map(p => pic(p) + '×' + incomingQty(p.id)).join('  ')}</p>`;
      } else {
        h += `<div class="kv"><span>Sfeer in de winkel</span><b>${nf(appeal(), 1)}</b></div><p class="hint">Sfeer maakt klanten tevredener en trekt meer bezoekers. Het effect is begrensd door de winkelgrootte.</p>`;
      }
      return h;
    }
  },
  assort: {
    title: '🏷️ Assortiment & prijzen',
    render() {
      const nCar = carriedSet().size;
      let h = `<div class="kv"><span>Assortiment van je ${stage().name.toLowerCase()}</span><b class="${nCar >= maxProducts() ? 'neg' : ''}">${nCar} van max. ${maxProducts()} producten</b></div>${bar(nCar / maxProducts() * 100, nCar >= maxProducts() ? '#f0564f' : '#3d9bf0')}<p class="hint">Bepaal je verkoopprijzen. Goedkoop trekt klanten en maakt ze blij, duur levert meer marge op maar jaagt een deel weg. Een product komt in je assortiment zodra je het een plek in een schap geeft.</p>`;
      h += chips('assCat', UI.assCat, true);
      h += `<div class="row"><button class="btn small" data-act="priceBulk" data-arg="-1">Alles −5%</button><button class="btn small" data-act="priceBulk" data-arg="0">Adviesprijzen</button><button class="btn small" data-act="priceBulk" data-arg="1">Alles +5%</button></div>`;
      const car = carriedSet();
      for (const k of CAT_ORDER) {
        if (S.level < CATS[k].lvl || (UI.assCat !== 'all' && UI.assCat !== k)) continue;
        h += `<h3>${CATS[k].icon} ${CATS[k].name}</h3>`;
        for (const p of P) {
          if (p.cat !== k) continue;
          if (!unlocked(p)) { h += `<div class="prow locked"><span class="pi">🔒</span><div class="pinfo"><b>${p.name}</b><small>Vanaf niveau ${p.lvl}</small></div></div>`; continue; }
          const seas = p.season !== undefined ? ` · ${SEASONS[p.season].icon} ${p.season === season() ? 'nu in het seizoen' : 'buiten het seizoen'}` : '';
          const szb = p.season === undefined ? szBadge(p) : '';
          h += `<div class="prow"><span class="pi">${pic(p)}</span><div class="pinfo"><b>${p.name}${szb}${car.has(p.id) ? '' : ' <em class="nb">niet in schap</em>'}</b><small>Inkoop ${eur2(S.avgCost[p.id] || p.cost)} · ${p.life ? p.life + ' d houdbaar' : 'lang houdbaar'} · <span class="stars" data-tip="Populariteit">${stars(popStars(p))}</span>${seas}</small><small>Magazijn <b data-live="stock:${p.id}"></b> · schap <b data-live="shelf:${p.id}"></b> · verkocht <b data-live="sold:${p.id}"></b> <span class="neg" data-live="miss:${p.id}"></span></small></div><div class="pprice">${priceCtl(p.id)}<small><span class="tag" data-live="ptag:${p.id}"></span> marge <b data-live="margin:${p.id}"></b></small></div></div>`;
        }
      }
      const next = CAT_ORDER.find(k => CATS[k].lvl > S.level);
      if (next) h += `<p class="hint">🔒 Volgende categorie: ${CATS[next].icon} ${CATS[next].name} (niveau ${CATS[next].lvl}).</p>`;
      return h;
    }
  },
  order: {
    title: '🚚 Bestellen',
    render() {
      let h = '<div class="tabs">';
      for (const s of SUPPLIERS) {
        const has = S.contracts[s.id];
        h += `<button class="tab ${UI.sup === s.id ? 'active' : ''} ${has ? '' : 'locked'}" ${has ? `data-act="orderSup" data-arg="${s.id}"` : `data-act="panel" data-arg="store"`} data-tip="${esc(s.name + ': ' + s.desc + (has ? '' : ' (contract afsluiten bij Winkel)'))}">${has ? s.icon : '🔒'} ${s.short}</button>`;
      }
      const sup = SUP[UI.sup];
      h += `</div><p class="hint"><b>${sup.name}</b> – ${sup.desc} Bezorgkosten ${eur(sup.fee)}. Levering nu: <b data-live="eta"></b>.</p>`;
      h += `<div class="kv"><span>Bestelcapaciteit vandaag</span><b data-live="ordercap"></b></div>${bar(0, '#7a5cf0', 'ordercap')}`;
      for (const cls of ['amb', 'cool', 'frz']) {
        if (cls !== 'amb' && !P.some(p => unlocked(p) && clsOf(p.id) === cls)) continue;
        h += `<div class="kv"><span>Magazijn ${CLS_NAME[cls].toLowerCase()}</span><b data-live="whuse:${cls}"></b></div>${bar(0, cls === 'amb' ? '#e39a2d' : cls === 'cool' ? '#4fb3e8' : '#3a8ed6', 'wh:' + cls)}`;
      }
      const cap = whCap();
      if (P.some(p => unlocked(p) && clsOf(p.id) === 'cool') && !cap.cool) h += `<div class="warn">❄️ Je hebt nog geen <b>koelcel</b> in het magazijn. Zonder koelcel kun je geen zuivel of vlees opslaan.</div>`;
      if (P.some(p => unlocked(p) && clsOf(p.id) === 'frz') && !cap.frz) h += `<div class="warn">🧊 Voor diepvries heb je een <b>vriescel</b> in het magazijn nodig.</div>`;
      h += `<div class="kv"><span>Op het laadperron</span><b data-live="docklist"></b></div>`;
      h += `<div class="row"><button class="btn small primary" data-act="cartAdvice" data-tip="Zet voor elk product in je schappen het aanbevolen aantal in het mandje">✨ Advies overnemen</button><button class="btn small" data-act="cartClear">Mandje legen</button></div>`;
      h += chips('orderCat', UI.orderCat, true, k => S.level >= CATS[k].lvl);
      const auto = S.upgrades.autoorder, car = carriedSet();
      for (const k of CAT_ORDER) {
        if (S.level < CATS[k].lvl || (UI.orderCat !== 'all' && UI.orderCat !== k)) continue;
        h += `<h3>${CATS[k].icon} ${CATS[k].name}</h3>`;
        for (const p of P) {
          if (p.cat !== k || !unlocked(p)) continue;
          h += `<div class="orow ${car.has(p.id) ? '' : 'dim'}"><span class="pi">${pic(p)}</span><div class="pinfo"><b>${p.name}${szBadge(p)}</b><small>${eur2(p.cost * sup.mult)} · voorraad <b data-live="stock:${p.id}"></b>+<b data-live="shelf:${p.id}"></b> · onderweg <b data-live="inc:${p.id}"></b></small><small>Advies <b data-live="adv:${p.id}"></b> ${car.has(p.id) ? '' : '· niet in schap'}${auto ? ` · <label class="auto" data-tip="Elke nacht automatisch het advies bijbestellen"><input type="checkbox" data-chg="auto" data-arg="${p.id}" ${S.auto[p.id] ? 'checked' : ''}> auto</label>` : ''}</small></div><div class="oqty"><div class="stepper"><button data-act="cart" data-arg="${p.id}:-6">−</button><b data-live="cartq:${p.id}"></b><button data-act="cart" data-arg="${p.id}:6" data-tip="+6 (Shift = +24)">+</button></div><small data-live="cartline:${p.id}"></small></div></div>`;
        }
      }
      h += `<div class="orderfoot"><div><small><span data-live="cartunits"></span> stuks · bezorging <span data-live="cartfee"></span></small><b data-live="carttotal"></b></div><button class="btn primary" data-act="placeOrder">Bestellen</button></div>`;
      if (S.orders.length) {
        h += '<h3>Onderweg</h3>';
        for (const o of S.orders) h += `<div class="kv"><span>${SUP[o.sup].icon} ${o.units} stuks · ${Object.keys(o.items).map(pid => pic(PROD[pid])).slice(0, 8).join('')}</span><b>${etaText(o)}</b></div><div style="text-align:right;margin:-2px 0 10px"><button class="btn" style="padding:3px 10px;font-size:12.5px" data-act="cancelOrder" data-arg="${o.id}" data-tip="Je krijgt de inkoopwaarde terug (${eur2(o.cost)}) min ${eur(cancelFee(o))} annuleringskosten. De bezorgkosten ben je kwijt.">✖ Annuleren · kost ${eur(cancelFee(o))}</button></div>`;
      }
      return h;
    }
  },
  staff: {
    title: '👥 Personeel',
    render() {
      let h = `<div class="tabs"><button class="tab ${UI.staffTab === 'team' ? 'active' : ''}" data-act="staffTab" data-arg="team">Team (${hired()}/${staffCap()})</button><button class="tab ${UI.staffTab === 'cand' ? 'active' : ''}" data-act="staffTab" data-arg="cand">Sollicitanten (${S.cands.length})</button><button class="tab ${UI.staffTab === 'info' ? 'active' : ''}" data-act="staffTab" data-arg="info">Functies</button></div>`;
      if (UI.staffTab === 'team') {
        const tot = S.staff.reduce((a, e) => a + e.salary, 0);
        h += `<div class="kv"><span>Loonkosten per dag</span><b>${eur(tot * (S.closeTime - DAY_START) / (13 * 60))}</b></div>`;
        for (const e of S.staff) {
          const role = ROLES[e.role], fair = roleSalary(e.role, e.speed, e.exp);
          h += `<div class="scard ${e.owner ? 'owner' : ''}"><div class="avatar" style="background:${e.owner ? '#f2b632' : role.color}">${e.owner ? '👑' : role.icon}</div><div class="sinfo"><div class="srow"><b>${esc(e.name)}${e.owner ? ' <span class="rolelbl">eigenaar</span>' : ''}</b>`;
          if (e.role === 'manager') h += `<span class="rolelbl">Manager</span>`;
          else h += `<select data-chg="role" data-arg="${e.id}" data-tip="Wijs een andere taak toe">${roleOptions(e)}</select>`;
          h += `</div><small class="state" data-live="sstate:${e.id}"></small>`;
          h += sbar('Tempo', (e.speed - 0.6) / 0.7 * 100, '#3d9bf0') + sbar('Ervaring', e.exp, '#7a5cf0', 'sexp:' + e.id) + sbar('Energie', e.energy, '#2fbf7b', 'senergy:' + e.id) + (e.owner ? '' : sbar('Tevreden', e.mood, e.mood < 30 ? '#f0564f' : '#ffb020'));
          if (e.owner) h += `<div class="srow"><small>Jij werkt zelf mee en kost geen loon.</small><span class="sbtns"><button class="btn tiny" data-act="train" data-arg="${e.id}" data-tip="Cursus: ervaring +20 (${eur(150 + Math.round(e.exp * 3))})" ${e.exp >= 100 ? 'disabled' : ''}>🎓 Train</button></span></div></div></div>`;
          else h += `<div class="srow"><small>Loon ${eur(e.salary)}/dag ${e.salary < fair * 0.97 ? '<em class="neg">(onderbetaald)</em>' : ''}</small><span class="sbtns"><button class="btn tiny" data-act="raise" data-arg="${e.id}" data-tip="10% opslag: tevredenheid +18">💶 Opslag</button><button class="btn tiny" data-act="train" data-arg="${e.id}" data-tip="Training: ervaring +20 (${eur(150 + Math.round(e.exp * 3))})" ${e.exp >= 100 ? 'disabled' : ''}>🎓 Train</button><button class="btn tiny danger" data-act="fire" data-arg="${e.id}" data-tip="Ontslaan">✕</button></span></div></div></div>`;
        }
        h += `<p class="hint">Medewerkers worden moe en nemen dan pauze. Ontevreden medewerkers werken trager en nemen uiteindelijk ontslag. Hoeveel mensen je kunt aannemen hangt af van je niveau en je winkelformaat (nu ${hired()} van ${staffCap()}).</p>`;
      } else if (UI.staffTab === 'cand') {
        h += `<p class="hint">Elke dag melden zich nieuwe sollicitanten. Team: ${hired()} van ${staffCap()} plekken bezet${staffCap() >= stage().staff ? ' (maximum voor een ' + stage().name.toLowerCase() + ')' : ''}.</p>`;
        S.cands.forEach((e, i) => {
          const role = ROLES[e.role];
          h += `<div class="scard"><div class="avatar" style="background:${role.color}">${role.icon}</div><div class="sinfo"><div class="srow"><b>${esc(e.name)}</b><span class="rolelbl">${role.name}</span></div>${sbar('Tempo', (e.speed - 0.6) / 0.7 * 100, '#3d9bf0')}${sbar('Ervaring', e.exp, '#7a5cf0')}<div class="srow"><small>Vraagt ${eur(e.salary)}/dag</small><button class="btn small primary" data-act="hire" data-arg="${i}" ${hired() >= staffCap() ? 'disabled' : ''}>Aannemen</button></div></div></div>`;
        });
        if (!S.cands.length) h += '<p class="hint">Geen sollicitanten meer vandaag. Morgen komen er nieuwe.</p>';
      } else {
        for (const r of ROLE_ORDER) h += `<div class="scard"><div class="avatar" style="background:${ROLES[r].color}">${ROLES[r].icon}</div><div class="sinfo"><b>${ROLES[r].name}${ROLES[r].lvl && S.level < ROLES[r].lvl ? ' 🔒 niveau ' + ROLES[r].lvl : ''}</b><small>${ROLES[r].desc}</small><small>Basisloon ± ${eur(ROLES[r].base)}/dag</small></div></div>`;
        h += `<p class="hint">Zonder vakvuller vul je zelf bij (klik op een schap). Zonder schoonmaker ruim je zelf op (klik op een vlek). Zonder magazijnmedewerker lost de eigenaar leveringen – langzaam.</p>`;
      }
      return h;
    }
  },
  finance: {
    title: '💶 Financiën',
    render() {
      const line = (label, key, neg, tip) => `<div class="kv ${neg ? 'sub' : ''}" ${tip ? `data-tip="${tip}"` : ''}><span>${label}</span><b data-live="fin:${key}"></b></div>`;
      let h = `<div class="tiles"><div class="tile"><small>Kas</small><b data-live="cash"></b></div><div class="tile"><small>Lening</small><b>${eur(S.loan)}</b></div><div class="tile"><small>Voorraadwaarde</small><b data-live="fin:inv"></b></div></div>`;
      h += `<h3>Vandaag (dag ${S.day}, verwacht)</h3>` + line('Omzet', 'rev') + line('Inkoopwaarde verkochte producten', 'cogs', true) + line('Brutowinst', 'gross') + line('Overige inkomsten (boetes winkeldieven)', 'extra')
        + line('Derving (bederf, schade, diefstal)', 'waste', true) + line('Salarissen', 'salaries', true) + line('Huur', 'rent', true) + line('Energie', 'energy', true)
        + line('Marketing', 'marketing', true) + line('Bezorgkosten', 'fees', true) + line('Rente', 'interest', true) + line('Boetes & reparaties', 'fines', true)
        + `<div class="kv total"><span>Resultaat</span><b data-live="fin:profit"></b></div>`
        + line('Betaald aan inkoop', 'purchases', false, 'Geld dat vandaag naar leveranciers ging. Telt niet direct mee in het resultaat, wel in je kas.') + line('Investeringen (bouw, upgrades)', 'invest')
        + `<div class="kv total"><span>Cashflow (verandering kas)</span><b data-live="fin:cashflow"></b></div>`;
      h += `<h3>Afgelopen dagen</h3><canvas id="finChart" width="720" height="300"></canvas><div class="legend"><span><i style="background:#3d9bf0"></i>Omzet</span><span><i style="background:#2fbf7b"></i>Winst</span><span><i style="background:#f0564f"></i>Verlies</span></div>`;
      if (S.history.length) {
        h += '<table class="tbl"><tr><th>Dag</th><th>Klanten</th><th>😊</th><th>Omzet</th><th>Resultaat</th></tr>';
        for (const d of S.history.slice(-7).reverse()) h += `<tr><td>${d.day}</td><td>${d.cust}</td><td>${d.sat}%</td><td>${eur(d.rev)}</td><td class="${d.profit >= 0 ? 'pos' : 'neg'}">${eur(d.profit)}</td></tr>`;
        h += '</table>';
      } else h += '<p class="hint">Na je eerste dag zie je hier de resultaten.</p>';
      h += `<h3>Lening</h3><div class="kv"><span>Openstaand</span><b>${eur(S.loan)} van max. ${eur(maxLoan())}</b></div><div class="kv sub"><span>Rente per dag (0,8%)</span><b>${eur2(S.loan * LOAN_RATE)}</b></div><div class="row"><button class="btn small" data-act="loan" data-arg="1000">Leen € 1.000</button><button class="btn small" data-act="loan" data-arg="5000">Leen € 5.000</button><button class="btn small" data-act="repay" data-arg="1000" ${S.loan ? '' : 'disabled'}>Los € 1.000 af</button><button class="btn small" data-act="repay" data-arg="999999" ${S.loan ? '' : 'disabled'}>Alles aflossen</button></div>`;
      h += `<p class="hint">Sta je vier dagen achter elkaar rood of zakt je kas onder −€ 3.000, dan ben je failliet. Een lening kan je door een moeilijke periode helpen.</p>`;
      return h;
    },
    after() {
      const cvs = document.getElementById('finChart'); if (!cvs) return;
      const c = cvs.getContext('2d'), W = cvs.width, H = cvs.height, d = S.history.slice(-14);
      c.clearRect(0, 0, W, H);
      if (!d.length) { c.fillStyle = '#9aa0b5'; c.font = '26px sans-serif'; c.textAlign = 'center'; c.fillText('Nog geen gegevens', W / 2, H / 2); return; }
      let mx = 100, mn = 0; for (const x of d) { mx = Math.max(mx, x.rev, x.profit); mn = Math.min(mn, x.profit); }
      c.font = '20px sans-serif';
      const ticks = [0, 1, 2, 3].map(i => mn + (mx - mn) * i / 3);
      // de bedragen krijgen een eigen kolom links, zodat de balken er niet doorheen lopen
      const pad = 40, left = Math.ceil(Math.max(...ticks.map(v => c.measureText(eur(v)).width))) + 22, y0 = v => pad + (H - pad * 2) * (1 - (v - mn) / (mx - mn)), bw = (W - left - 16) / Math.max(7, d.length);
      c.strokeStyle = '#e7dfcf'; c.lineWidth = 2; c.fillStyle = '#8a8fa3'; c.textAlign = 'right'; c.textBaseline = 'middle';
      for (const v of ticks) { c.beginPath(); c.moveTo(left, y0(v)); c.lineTo(W - 10, y0(v)); c.stroke(); c.fillText(eur(v), left - 10, y0(v)); }
      c.textBaseline = 'alphabetic';
      c.textAlign = 'center';
      d.forEach((x, i) => {
        const bx = left + i * bw + bw * 0.12;
        c.fillStyle = '#3d9bf0'; rr(c, bx, y0(x.rev), bw * 0.36, y0(0) - y0(x.rev), 5); c.fill();
        c.fillStyle = x.profit >= 0 ? '#2fbf7b' : '#f0564f';
        if (x.profit >= 0) { rr(c, bx + bw * 0.4, y0(x.profit), bw * 0.36, y0(0) - y0(x.profit), 5); c.fill(); } else { rr(c, bx + bw * 0.4, y0(0), bw * 0.36, y0(x.profit) - y0(0), 5); c.fill(); }
        c.fillStyle = '#8a8fa3'; c.fillText(x.day, bx + bw * 0.38, H - 10);
      });
      c.strokeStyle = '#555c75'; c.beginPath(); c.moveTo(left, y0(0)); c.lineTo(W - 10, y0(0)); c.stroke();
    }
  },
  store: {
    title: '🏬 Winkel & upgrades',
    render() {
      const cur = EXPANSIONS[S.expansion], n = EXPANSIONS[S.expansion + 1];
      let h = `<h3>Winkelformaat</h3><div class="card flat"><div class="kv"><span>Nu</span><b>${cur.icon} ${cur.name} · ${cur.w} × ${cur.h} tegels</b></div><div class="kv sub"><span>Huur ${eur(cur.rent)}/dag</span><b>max. ${cur.maxProd} producten · ${cur.staff} medewerker${cur.staff === 1 ? '' : 's'}</b></div>`;
      if (n) {
        const lock = S.level < n.lvl;
        h += `<div class="kv"><span>Volgende stap</span><b>${n.icon} ${n.name} · ${n.w} × ${n.h} tegels</b></div><div class="kv sub"><span>Huur ${eur(n.rent)}/dag</span><b>max. ${n.maxProd} producten · ${n.staff} medewerkers</b></div><button class="btn primary wide" data-act="expand" ${lock ? 'disabled' : ''}>${lock ? '🔒 Vanaf niveau ' + n.lvl + ' · ' + eur(n.cost) : '🏗️ Groei door voor ' + eur(n.cost)}</button>`;
      } else h += '<p class="hint">Je hebt het grootste formaat bereikt. 🎉</p>';
      h += '<div class="ladder">';
      EXPANSIONS.forEach((e, i) => { h += `<span class="${i < S.expansion ? 'done' : i === S.expansion ? 'cur' : ''}" data-tip="${esc(e.name + ' – ' + e.w + ' × ' + e.h + ' tegels, max. ' + e.maxProd + ' producten, vanaf niveau ' + e.lvl + (i ? ', ' + eur(e.cost) : ''))}">${e.icon}</span>`; });
      h += '</div><p class="hint">Een groter formaat trekt meer publiek en biedt ruimte aan meer producten en personeel. Je inrichting blijft staan; de ruimte groeit naar rechts en naar voren.</p>';
      h += '</div>' + parkBlock() + '<h3>Openingstijden</h3><div class="row">';
      for (const t of [18, 20, 22]) {
        const lock = t === 22 && !S.upgrades.laat;
        h += `<button class="btn small ${S.closeTime === t * 60 ? 'primary' : ''}" data-act="hours" data-arg="${t}" ${lock ? 'disabled' : ''} data-tip="${t === 18 ? 'Korter open: minder loon- en energiekosten, tevredener personeel, maar je mist de avondklanten.' : t === 20 ? 'Standaard.' : lock ? 'Koop eerst de upgrade Avondopenstelling.' : 'Langer open: extra omzet, maar hogere kosten en vermoeider personeel.'}">08:00 – ${t}:00${lock ? ' 🔒' : ''}</button>`;
      }
      h += `</div><p class="hint">Wijzigen kan alleen vóór de start van de dag.</p><h3>Leveranciers</h3>`;
      for (const s of SUPPLIERS) {
        const has = S.contracts[s.id], lock = S.level < s.lvl;
        h += `<div class="ucard ${has ? 'owned' : ''}"><span class="uicon">${s.icon}</span><div class="grow"><b>${s.name}</b><small>${s.desc}</small></div>${has ? '<span class="ok">✔ Contract</span>' : `<button class="btn small primary" data-act="contract" data-arg="${s.id}" ${lock ? 'disabled' : ''}>${lock ? '🔒 Niv. ' + s.lvl : eur(s.contract)}</button>`}</div>`;
      }
      h += '<h3>Upgrades</h3>';
      const list = UPGRADES.slice().sort((a, b) => (S.upgrades[a.id] ? 1 : 0) - (S.upgrades[b.id] ? 1 : 0) || a.lvl - b.lvl);
      for (const u of list) {
        const has = S.upgrades[u.id], lock = S.level < u.lvl ? '🔒 Niv. ' + u.lvl : (u.req && !S.upgrades[u.req]) ? '🔒 Eerst ' + UPG[u.req].name.replace(/.*(I+)$/, '$1') : '';
        h += `<div class="ucard ${has ? 'owned' : ''}"><span class="uicon">${u.icon}</span><div class="grow"><b>${u.name}</b><small>${u.desc}</small></div>${has ? '<span class="ok">✔</span>' : `<button class="btn small primary" data-act="upgrade" data-arg="${u.id}" ${lock ? 'disabled' : ''}>${lock || eur(u.cost)}</button>`}</div>`;
      }
      return h;
    }
  },
  marketing: {
    title: '📣 Marketing',
    render() {
      let h = `<p class="hint">Campagnes trekken extra bezoekers. Zorg wel dat je voorraad en kassa's de drukte aankunnen. <b data-live="vis"></b></p>`;
      if (S.campaigns.length) {
        h += '<h3>Lopende campagnes</h3>';
        for (const c of S.campaigns) h += `<div class="ucard owned"><span class="uicon">${CAMP[c.id].icon}</span><div class="grow"><b>${CAMP[c.id].name}${c.cat ? ': ' + CATS[c.cat].name : ''}</b><small>Nog ${c.daysLeft} dag${c.daysLeft === 1 ? '' : 'en'}</small></div><span class="ok">Actief</span></div>`;
      }
      h += '<h3>Nieuwe campagne</h3>';
      for (const c of CAMPAIGNS) {
        const lock = S.level < c.lvl, run = S.campaigns.some(x => x.id === c.id);
        h += `<div class="ucard col"><div class="urow"><span class="uicon">${c.icon}</span><div class="grow"><b>${c.name}</b><small>${c.desc}</small></div><button class="btn small primary" data-act="campaign" data-arg="${c.id}" ${lock || run ? 'disabled' : ''}>${lock ? '🔒 Niv. ' + c.lvl : run ? 'Loopt' : eur(c.cost)}</button></div>`;
        if (c.cat && !lock && !run) h += chips('actieCat', UI.actieCat, false, k => S.level >= CATS[k].lvl);
        h += '</div>';
      }
      return h;
    }
  },
  missions: {
    title: '🎯 Missies',
    render() {
      const done = Object.keys(S.missionsDone).length, act = activeMissions();
      let h = `<div class="kv"><span>Voltooid</span><b>${done} / ${MISSIONS.length}</b></div>${bar(done / MISSIONS.length * 100, '#ffb020')}<h3>Actieve opdrachten</h3>`;
      for (const m of act) {
        const rw = []; if (m.rw.cash) rw.push('💶 ' + eur(m.rw.cash)); if (m.rw.rep) rw.push('🏆 +' + m.rw.rep); if (m.rw.xp) rw.push('⭐ +' + m.rw.xp + ' XP');
        h += `<div class="mission"><span class="uicon">${m.icon}</span><div class="grow"><b>${m.text}</b>${bar(0, '#2fbf7b', 'mis:' + m.id)}<small><span data-live="mis:${m.id}"></span> · beloning: ${rw.join(' · ')}</small></div></div>`;
      }
      if (!act.length) h += '<p class="hint">Alle missies voltooid. Je bent een echte supermarktmagnaat! 👑</p>';
      h += `<h3>Winkelstatistieken</h3><div class="kv"><span>Klanten geholpen</span><b>${nf(S.stats.customers)}</b></div><div class="kv"><span>Totale omzet</span><b>${eur(S.stats.rev)}</b></div><div class="kv"><span>Beste dagomzet</span><b>${eur(S.stats.bestRev)}</b></div><div class="kv"><span>Beste dagresultaat</span><b>${eur(S.stats.bestProfit)}</b></div><div class="kv"><span>Dagen open</span><b>${S.history.length}</b></div>`;
      const dl = MISSIONS.filter(m => S.missionsDone[m.id]);
      if (dl.length) { h += '<h3>Voltooid</h3>'; for (const m of dl.slice().reverse()) h += `<div class="kv sub"><span>✔ ${m.text.replace(/\s*\(.*\)$/, '')}</span><b>dag ${S.missionsDone[m.id]}</b></div>`; }
      return h;
    }
  },
  news: {
    title: '📰 Nieuws & feedback',
    render() {
      const wd = WEEK[weekday()], se = SEASONS[season()];
      let h = `<div class="tiles"><div class="tile"><small>Vandaag</small><b>${wd.n}</b><small>drukte ×${nf(wd.f, 2)}</small></div><div class="tile"><small>Seizoen</small><b>${se.icon} ${se.n}</b><small>nog ${SEASON_DAYS - ((S.day - 1) % SEASON_DAYS)} d</small></div><div class="tile"><small>Sfeer</small><b>${nf(appeal(), 1)}</b><small>decoratie</small></div></div>${seasonBlock()}<h3>Gebeurtenissen vandaag</h3>`;
      const ev = S.events.filter(e => evVisible(e) && !e.skip);
      if (!ev.length) h += '<p class="hint">Een rustige dag, tot nu toe…</p>';
      for (const e of ev) { const d = EVDEF[e.id]; h += `<div class="ucard ${d.good ? 'owned' : 'badc'}"><span class="uicon">${d.icon}</span><div class="grow"><b>${d.name}</b><small>${d.desc(e)}</small></div></div>`; }
      h += '<h3>Klantfeedback vandaag</h3>';
      const rs = Object.entries(S.today.reasons).sort((a, b) => b[1] - a[1]);
      if (!rs.length) h += '<p class="hint">Nog geen klachten. 👍</p>';
      for (const [k, n] of rs) h += `<div class="kv"><span>${REASONS[k].icon} ${REASONS[k].t}</span><b>${n}×</b></div>`;
      const ms = Object.entries(S.today.miss).sort((a, b) => b[1] - a[1]).slice(0, 5);
      if (ms.length) h += `<p class="hint">Vaakst misgegrepen: ${ms.map(([pid, n]) => pic(PROD[pid]) + ' ' + PROD[pid].name + ' (' + n + '×)').join(', ')}</p>`;
      h += '<h3>Logboek</h3>';
      for (const l of S.log.slice(0, 30)) h += `<div class="logrow ${l.type}"><small>D${l.d} ${timeStr(l.t)}</small><span>${l.icon} ${esc(l.msg)}</span></div>`;
      return h;
    }
  },
  options: {
    title: '⚙️ Opties & hulp',
    render() {
      let h = `<div class="row"><button class="btn primary" data-act="save">💾 Opslaan</button><button class="btn" data-act="export" data-tip="Download je voortgang als bestand (back-up)">⬇️ Exporteren</button><button class="btn" data-act="import" data-tip="Laad een eerder geëxporteerd bestand">⬆️ Importeren</button></div>`;
      h += `<h3>Sneltoetsen</h3><p class="hint"><b>Spatie</b> pauze · <b>1 2 3</b> snelheid · <b>V</b> schap onder de muis bijvullen · <b>B</b> bouwen · <b>O</b> bestellen · <b>P</b> prijzen · <b>T</b> personeel (team) · <b>F</b> financiën · <b>W</b> winkel · <b>M</b> missies · <b>R</b> draaien tijdens het bouwen · <b>Delete</b> geselecteerd meubel verkopen · <b>Esc</b> sluiten</p>`;
      h += `<div class="row"><button class="btn" data-act="sound">${S.settings.sound ? '🔊 Geluid aan' : '🔇 Geluid uit'}</button><button class="btn" data-act="fitCam">🔍 Beeld passend</button><button class="btn" data-act="lang">${NL ? '🌐 English' : '🌐 Nederlands'}</button><button class="btn" data-act="sprites" data-tip="Wissel tussen de nieuwe sprites en de oude getekende vormen">${sprOn() ? '🎨 Sprites aan' : '🎨 Sprites uit'}</button>${S.upgrades.muziek ? `<button class="btn" data-act="music">${S.settings.music === false ? '🎵 Muziek uit' : '🎵 Muziek aan'}</button>` : ''}<button class="btn danger" data-act="reset">🗑️ Opnieuw beginnen</button></div>`;
      h += `<p class="hint">${storageOk ? 'Het spel slaat automatisch op: elke minuut en aan het begin en einde van elke dag. Er wordt ook een reservekopie van de vorige dag bewaard.' : '⚠️ Deze browser staat opslaan niet toe. Gebruik Exporteren om je voortgang te bewaren.'}</p>`;
      h += `<h3>Zo werkt het</h3><ol class="help"><li><b>Voorbereiden</b> – de winkel is dicht. Bestel producten, vul schappen, bepaal prijzen en bouw. Klik daarna op <b>Start dag</b>.</li><li><b>Open</b> – klanten komen binnen met een boodschappenlijst, pakken producten uit de schappen en rekenen af bij een open kassa.</li><li><b>Bijvullen</b> – klik op een schap en kies <i>Bijvullen</i>, of neem vakvullers aan die het automatisch doen.</li><li><b>Bestellen</b> – leveringen komen op het laadperron (rechtsboven) en moeten eerst het magazijn in.</li><li><b>Einde dag</b> – je betaalt lonen, huur en energie. Verlopen producten worden weggegooid.</li><li><b>Aanklikken</b> – klik op een klant of medewerker voor alle details.</li><li><b>Winkeldieven</b> – een dief draagt een donkere capuchon én een zonnebril en loopt met een volle kar langs de kassa naar buiten. Klik hem aan en spreek hem aan vóór hij buiten is.</li><li><b>Formaten</b> – je begint als marktkraam en groeit in acht stappen naar hypermarkt. Elk formaat heeft een maximum aantal producten en medewerkers.</li><li><b>Groeien</b> – omzet en tevreden klanten leveren XP op. Hogere niveaus geven nieuwe producten, meubels en upgrades.</li></ol>`;
      h += `<h3>Besturing</h3><div class="kv sub"><span>Object, klant of medewerker bekijken / vlek opruimen</span><b>klik</b></div><div class="kv sub"><span>Beeld verschuiven</span><b>slepen</b></div><div class="kv sub"><span>In- en uitzoomen</span><b>muiswiel</b></div><div class="kv sub"><span>Pauze</span><b>spatie</b></div><div class="kv sub"><span>Snelheid</span><b>1 · 2 · 3</b></div><div class="kv sub"><span>Draaien tijdens bouwen</span><b>R</b></div><div class="kv sub"><span>Bouwen stoppen / deselecteren</span><b>Esc</b></div><div class="kv sub"><span>Geselecteerd object verkopen</span><b>Delete</b></div>`;
      h += `<p class="hint ver">Supermarkt Tycoon v${VERSION}</p>`;
      return h;
    }
  }
};
function openPanel(name, keepScroll) {
  if (name !== 'object') UI.pickSlot = null;
  UI.panel = name; renderPanel(keepScroll);
}
function closePanel() { UI.panel = null; renderPanel(); }
function renderPanel(keepScroll) {
  const el = $('#panel'), body = $('#panelBody'), def = PANELS[UI.panel], was = el.classList.contains('closed');
  document.querySelectorAll('#tools button').forEach(b => b.classList.toggle('active', b.dataset.arg === UI.panel));
  if (!def) { el.classList.add('closed'); if (!was) resizeCanvas(); return; }
  const st = body.scrollTop;
  el.classList.remove('closed');
  $('#panelTitle').textContent = typeof def.title === 'function' ? def.title() : def.title;
  try { body.innerHTML = def.render(); } catch (err) { body.innerHTML = '<p class="hint">Dit paneel kon niet worden getoond.</p>'; console.error(err); }
  body.scrollTop = keepScroll ? st : 0;
  body.querySelectorAll('canvas[data-furn]').forEach(cvs => { try { drawFurnIcon(cvs, cvs.dataset.furn); } catch (err) { /* icoon overslaan */ } });
  if (def.after) def.after(body);
  refreshLive();
  if (was) resizeCanvas();
  UI.dirty = false;
}

/* ---------- HUD ---------- */
function updateHud() {
  if (UI.cashShown === null) UI.cashShown = S.cash;
  UI.cashShown += (S.cash - UI.cashShown) * 0.35; if (Math.abs(S.cash - UI.cashShown) < 0.6) UI.cashShown = S.cash;
  const set = (id, v) => { const el = document.getElementById(id); if (el && el.textContent !== v) el.textContent = v; };
  set('hCash', eur(UI.cashShown)); $('#hCash').classList.toggle('neg', S.cash < 0);
  set('hLvl', String(S.level)); $('#hXp').style.width = clamp(S.xp / xpNeed(S.level) * 100, 0, 100) + '%';
  set('hXpT', S.level >= MAX_LEVEL ? 'max' : Math.floor(S.xp / xpNeed(S.level) * 100) + '%');
  const lv = $('#hud .stat.lvl'), lt = 'Winkelniveau ' + S.level + (S.level >= MAX_LEVEL ? ' (maximum).' : ': ' + nf(Math.floor(S.xp)) + ' van ' + nf(xpNeed(S.level)) + ' XP.') + ' XP verdien je met omzet, tevreden klanten en missies. Elk niveau speelt nieuwe mogelijkheden vrij.';
  if (lv.dataset.tip !== lt) lv.dataset.tip = lt;
  set('hRep', String(Math.round(S.rep))); set('hSat', Math.round(S.sat) + '%');
  set('hCust', R.customers.filter(c => c.state !== 'leave' && c.state !== 'enter').length + ' · ' + S.today.served);
  set('hDay', stage().name + ' · dag ' + S.day + ' · ' + WEEK[weekday()].n + ' ' + SEASONS[season()].icon);
  set('hTime', timeStr(S.time));
  const ph = S.phase === 'prep' ? 'Voorbereiden' : S.phase === 'open' ? (S.time < OPEN_TIME ? 'Opent om 08:00' : 'Open tot ' + timeStr(S.closeTime)) : S.phase === 'closing' ? 'Sluiten…' : 'Gesloten';
  set('hPhase', (S.paused && S.phase !== 'prep' ? '⏸ Pauze · ' : '') + ph);
  const sb = $('#startBtn');
  sb.style.display = S.phase === 'prep' ? '' : 'none';
  document.querySelectorAll('#speed button').forEach(b => { const a = b.dataset.arg; b.classList.toggle('active', a === 'p' ? S.paused : (!S.paused && +a === S.speed)); });
  // gebeurtenissen en campagnes
  let h = '';
  for (const e of S.events) if (evVisible(e) && !e.skip) { const d = EVDEF[e.id]; h += `<span class="evchip ${d.good ? 'good' : 'bad'}" data-tip="${esc(d.name + ': ' + d.desc(e))}">${d.icon}</span>`; }
  for (const c of S.campaigns) h += `<span class="evchip good" data-tip="${esc(CAMP[c.id].name + (c.cat ? ' op ' + CATS[c.cat].name : '') + ' – nog ' + c.daysLeft + ' dag(en)')}">${CAMP[c.id].icon}</span>`;
  if (S.objs.some(o => o.broken)) h += `<span class="evchip bad blink" data-tip="Er is een koeling defect. Klik erop in de winkel om te repareren.">🔧</span>`;
  if (countBlocked()) h += `<span class="evchip bad" data-tip="Er zijn objecten die klanten of personeel niet kunnen bereiken (🚧 / 🚪 in de winkel). Maak de looproutes vrij.">🚧</span>`;
  if (R.customers.some(c => (c.marked || (c.fleeing && c.state === 'exit')) && c.cart.length && !c.caught && c.state !== 'leave')) h += `<span class="evchip bad blink" data-tip="De camera's volgen een winkeldief. Klik op de rood gemarkeerde klant om hem te betrappen.">🚨</span>`;
  if (S.dock.length && !dockFit()) h += `<span class="evchip bad" data-tip="Het magazijn is vol: leveringen blijven op het laadperron staan.">🏭</span>`;
  if (S.cash < 0) h += `<span class="evchip bad blink" data-tip="Je staat rood! Los dit binnen een paar dagen op of sluit een lening af.">💸</span>`;
  const he = $('#hEvents'); if (he.dataset.h !== h) { he.innerHTML = h; he.dataset.h = h; }
  // badges
  const bm = $('#tools [data-arg="order"] .badge'); if (bm) { const n = S.orders.length; bm.textContent = n || ''; bm.style.display = n ? '' : 'none'; }
  const bs = $('#tools [data-arg="staff"] .badge'); if (bs) { const n = S.staff.filter(e => e.sick).length; bs.textContent = n ? '🤒' : ''; bs.style.display = n ? '' : 'none'; }
}

/* ---------- vensters ---------- */
function showModal(html, cls) {
  const m = $('#modal'); m.innerHTML = `<div class="mbox ${cls || ''}">${html}</div>`; m.hidden = false; hideTip();
}
function closeModal() { const m = $('#modal'); m.hidden = true; m.innerHTML = ''; UI.confirm = null; }
function confirmBox(title, text, yes, fn, danger) {
  UI.confirm = fn;
  showModal(`<h2>${title}</h2><p>${text}</p><div class="mrow"><button class="btn" data-act="closeModal">Annuleren</button><button class="btn ${danger ? 'danger' : 'primary'}" data-act="confirmYes">${yes}</button></div>`, 'small');
}
function showWelcome(restored) {
  showModal(`<div class="mhero">🛒</div><h2>Welkom bij Supermarkt Tycoon</h2>
  <p>Je begint met een <b>marktkraam</b>: drie kratten fruit, twee broodschappen, € ${nf(START_CASH)} en jijzelf achter de kassa. Groei via kiosk en buurtwinkel in acht stappen door tot hypermarkt!</p>
  <ol class="help"><li>De winkel is nu <b>gesloten</b>. Bekijk je schappen en klik op <b>▶ Start dag</b> zodra je klaar bent.</li><li>Raakt een schap leeg? <b>Klik erop</b> en kies <i>Bijvullen</i>.</li><li>Bestel op tijd nieuwe voorraad bij <b>🚚 Bestellen</b> – levering kost tijd.</li><li>Verdien geld en XP. Elk groter formaat (bij <b>🏬 Winkel</b>) geeft ruimte voor meer producten en personeel.</li></ol>
  <p class="hint">Tip: bij <b>🎯 Missies</b> staan opdrachten die je op weg helpen en geld opleveren.</p>
  ${restored ? '<p class="warn">Je opslag was beschadigd; de reservekopie van de vorige dag is geladen.</p>' : ''}
  <div class="mrow"><small class="hint" style="margin-right:auto;align-self:center">v${VERSION}</small><button class="btn primary big" data-act="closeModal">Aan de slag!</button></div>`);
}
function showSummary() {
  const s = S.lastSummary; if (!s) return;
  const t = s.t, row = (l, v, cls) => `<div class="kv ${cls || ''}"><span>${l}</span><b>${v}</b></div>`;
  let h = `<h2>Dag ${s.day} afgesloten <small>${WEEK[weekday(s.day)].n}</small></h2><div class="tiles four"><div class="tile"><small>Klanten geholpen</small><b>${t.served}</b><small>${t.customers} bezoekers</small></div><div class="tile"><small>Tevredenheid</small><b>${s.sat}%</b><small>${t.happy} blije klanten</small></div><div class="tile"><small>Omzet</small><b>${eur(t.rev)}</b><small>brutowinst ${eur(t.rev - t.cogs)}</small></div><div class="tile ${s.profit >= 0 ? 'pos' : 'neg'}"><small>Resultaat</small><b>${eur(s.profit)}</b><small>kas ${eur(s.cash)}</small></div></div><div class="cols"><div>`;
  h += '<h3>Kosten</h3>' + row('Inkoopwaarde verkocht', eur2(t.cogs), 'sub') + row('Salarissen', eur2(t.salaries), 'sub') + row('Huur', eur2(t.rent), 'sub') + row('Energie', eur2(t.energy), 'sub');
  if (t.waste) h += row('Derving', eur2(t.waste), 'sub'); if (t.marketing) h += row('Marketing', eur2(t.marketing), 'sub'); if (t.fees) h += row('Bezorgkosten', eur2(t.fees), 'sub');
  if (t.interest) h += row('Rente', eur2(t.interest), 'sub'); if (t.fines) h += row('Boetes & reparaties', eur2(t.fines), 'sub');
  if (t.extra) h += row('Boetes van winkeldieven', '+ ' + eur2(t.extra), 'sub');
  if (t.park) h += row('Parkeergeld', '+ ' + eur2(t.park), 'sub');
  h += row('Cashflow vandaag', eur2(s.cashflow), 'total');
  h += '</div><div><h3>Aandachtspunten</h3>';
  const ex = Object.entries(s.expired);
  if (ex.length) h += `<p class="warn">🗑️ Over de datum weggegooid: ${ex.map(([pid, q]) => pic(PROD[pid]) + '×' + q).join('  ')}</p>`;
  if (s.dockLoss) h += `<p class="warn">🏭 ${s.dockLoss} stuks zijn 's nachts op het laadperron verloren gegaan. Zorg voor genoeg magazijnruimte en mensen om te lossen.</p>`;
  if (t.parkLost) h += '<p class="warn">🅿️ ' + (t.parkLost === 1 ? 'Eén auto reed door omdat de parkeerplaats vol was.' : `${t.parkLost} auto's reden door omdat de parkeerplaats vol was.`) + ' Uitbreiden kan bij Winkel.</p>';
  if (t.passed) h += `<p class="warn">🚶 ${t.passed} mensen liepen door omdat het te druk was (vol of lange rijen). Meer kassa's of een groter formaat helpt.</p>`;
  if (t.caught || t.escaped) h += `<p class="${t.escaped ? 'warn' : 'good'}">🚨 Winkeldieven: ${t.caught || 0} betrapt, ${t.escaped || 0} ontsnapt${t.stolen ? ' (schade ' + eur2(t.stolen) + ')' : ''}.${t.escaped && !S.staff.some(e => e.role === 'bewaker') ? ' Een beveiliger of camera\'s helpen.' : ''}</p>`;
  const rs = Object.entries(t.reasons).sort((a, b) => b[1] - a[1]).slice(0, 3);
  if (rs.length) h += `<p>Klachten: ${rs.map(([k, n]) => REASONS[k].icon + ' ' + REASONS[k].t + ' (' + n + '×)').join(', ')}</p>`; else h += '<p>Geen klachten vandaag. 👏</p>';
  const low = P.filter(p => unlocked(p) && shelfCap(p.id) && stockQty(p.id) + shelfQty(p.id) + incomingQty(p.id) < Math.max(4, avgSales(p.id) * 0.5));
  if (low.length) h += `<p class="warn">📉 Bijna op: ${low.slice(0, 10).map(p => pic(p)).join(' ')} – bestel bij vóór je de dag start.</p>`;
  h += '<h3>Vooruitblik morgen</h3>';
  const nd = s.day + 1, fc = (S.nextEvents || []).filter(e => EVDEF[e.id].fc);
  h += `<p>${WEEK[weekday(nd)].n[0].toUpperCase() + WEEK[weekday(nd)].n.slice(1)} – drukte ×${nf(WEEK[weekday(nd)].f, 2)}${season(nd) !== season(s.day) ? ' · het wordt ' + SEASONS[season(nd)].n.toLowerCase() + ' ' + SEASONS[season(nd)].icon : ''}</p>`;
  if (season(nd) !== season(s.day)) { const up = szNames(season(nd), 1, 5), dn = szNames(season(nd), -1, 4); if (up || dn) h += `<p>${SEASONS[season(nd)].icon} ${up ? 'Meer vraag naar ' + up + '.' : ''} ${dn ? 'Minder vraag naar ' + dn + '.' : ''}</p>`; }
  for (const e of fc) h += `<p class="${EVDEF[e.id].good ? 'good' : 'badt'}">${EVDEF[e.id].icon} <b>${EVDEF[e.id].name}</b>: ${EVDEF[e.id].desc(e)}</p>`;
  if (!fc.length) h += '<p class="hint">Geen bijzonderheden voorspeld.</p>';
  h += '</div></div>';
  if (s.cash < 0) h += `<p class="warn bad">💸 Je staat ${eur(-s.cash)} rood (dag ${s.daysNeg} van 4). Zorg voor winst of sluit een lening af bij Financiën, anders ga je failliet.</p>`;
  h += `<div class="mrow"><button class="btn primary big" data-act="nextDay">Naar dag ${s.day + 1} →</button></div>`;
  showModal(h, 'wide');
}
function showBankrupt() {
  let hasBackup = false; try { hasBackup = !!localStorage.getItem(SAVE_BACKUP_KEY); } catch (err) { /* negeren */ }
  showModal(`<div class="mhero">💸</div><h2>Failliet!</h2><p>Na ${S.day} dagen is het geld op: je kas staat op ${eur(S.cash)}. De bank draait de kraan dicht.</p><p class="hint">Tip voor de volgende keer: houd je loonkosten in de gaten, bestel niet meer dan je verkoopt en gebruik een lening om investeringen voor te financieren.</p><div class="mrow">${hasBackup ? '<button class="btn" data-act="loadBackup">↩️ Laatste dag opnieuw proberen</button>' : ''}<button class="btn primary big" data-act="newGame">Opnieuw beginnen</button></div>`, 'small');
}

/* ---------- tooltips ---------- */
function showTip(html, x, y) {
  const t = $('#tip'); t.innerHTML = html; t.style.display = 'block';
  const r = t.getBoundingClientRect(); let px = x + 14, py = y + 16;
  if (px + r.width > innerWidth - 8) px = x - r.width - 10; if (py + r.height > innerHeight - 8) py = y - r.height - 10;
  t.style.left = Math.max(4, px) + 'px'; t.style.top = Math.max(4, py) + 'px';
}
function hideTip() { $('#tip').style.display = 'none'; }
function objTip(o) {
  const f = FURN[o.type]; let h = `<b>${f.name}</b>`;
  if (o.broken) h += '<br>🔧 Defect – klik om te repareren';
  if (R.reachObj[o.id] === false && f.kind !== 'deco') h += '<br>🚧 Niet bereikbaar';
  else if ((f.kind === 'shelf' || f.kind === 'kassa') && R.reachStaff[o.id] === false) h += '<br>🚪 Niet bereikbaar voor personeel';
  if (o.slots) for (const s of o.slots) h += '<br>' + (s.pid ? `${pic(PROD[s.pid])} ${PROD[s.pid].name}: ${bq(s.b)}/${capOf(o)} · ${eur2(priceOf(s.pid))}` : '<i>leeg vak</i>');
  if (f.kind === 'kassa') { const q = R.kq[o.id]; h += '<br>' + (o.open === false ? 'Gesloten' : S.phase === 'prep' ? 'Nog niet open' : kassaOpen(o) ? 'Open · rij: ' + (q ? q.q.length : 0) : 'Onbemand'); }
  if (f.kind === 'store') { const c = whCap(), u = whUse(); h += `<br>${CLS_NAME[f.cls]}: ${u[f.cls]}/${c[f.cls]}`; }
  return h;
}
function custTip(c) {
  const st = { enter: 'Komt binnen', walk: 'Zoekt ' + (PROD[c.list[c.idx]] ? PROD[c.list[c.idx]].name : ''), pick: 'Pakt een product', queue: 'Staat in de rij', nokassa: 'Zoekt een open kassa', exit: 'Loopt naar de uitgang', leave: 'Gaat naar huis', shop: 'Winkelt' }[c.state] || '';
  return `<b>Klant</b> – ${st}<br>Lijstje: ${c.list.map((pid, i) => `<span style="opacity:${i < c.idx ? 0.4 : 1}">${pic(PROD[pid])}</span>`).join('')}<br>Mandje: ${c.items} stuks · ${eur2(c.val)} van budget ${eur(c.budget)}<br>Voorkeur: ${CATS[c.pref].icon} ${CATS[c.pref].name} · geduld ${Math.round(c.patience)} min<br>Tevredenheid: ${Math.round(clamp(c.sat, 0, 100))}% · wachttolerantie ${Math.round(c.qtol)} min<br>${c.shades ? 'Draagt een capuchon en een zonnebril' : c.hood ? 'Draagt een capuchon' : ''}${c.hood ? '<br>' : ''}<i>Klik voor details</i>`;
}
function staffTip(e) { return `<b>${esc(e.name)}</b> – ${ROLES[e.role].name}<br>${staffState(e)}<br>Energie ${Math.round(e.energy)}% · ervaring ${Math.round(e.exp)} · tevreden ${Math.round(e.mood)}%<br><i>Klik voor details</i>`; }

/* ---------- acties (knoppen) ---------- */
function startBuild(type) {
  if (furnLocked(type)) return;
  R.build = { type, rot: 0, gx: -99, gy: -99 }; R.sel = null;
  $('#buildHint').hidden = false;
  $('#buildHint').innerHTML = `<b>${FURN[type].name}</b> plaatsen · ${eur(FURN[type].cost)} per stuk · <kbd>R</kbd> draaien · <kbd>Esc</kbd> stoppen`;
  if (UI.panel === 'build') renderPanel(true);
}
function stopBuild() { if (!R.build) return; R.build = null; $('#buildHint').hidden = true; if (UI.panel === 'build') renderPanel(true); }
function selectObj(o) { R.sel = o ? o.id : null; R.selA = null; UI.pickSlot = null; if (o) openPanel('object'); else if (UI.panel === 'object' || UI.panel === 'agent') closePanel(); }
function selectAgent(ag) { R.selA = ag ? (ag.c ? { k: 'c', id: ag.c.id, ref: ag.c } : { k: 'e', id: ag.e.id }) : null; R.sel = null; UI.pickSlot = null; if (R.selA) openPanel('agent'); else if (UI.panel === 'agent') closePanel(); }
function exportSave() {
  try {
    const blob = new Blob([serialize()], { type: 'application/json' }), a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'supermarkt_tycoon_dag' + S.day + '.json';
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    toast('Opslagbestand gedownload.', 'good');
  } catch (err) { toast('Exporteren is mislukt.', 'bad'); }
}
function importSave() {
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json,application/json';
  inp.onchange = () => {
    const f = inp.files[0]; if (!f) return;
    const rd = new FileReader();
    rd.onload = () => {
      let s = null; try { s = migrate(JSON.parse(rd.result)); } catch (err) { s = null; }
      if (!s) { toast('Dit is geen geldig opslagbestand. Je huidige spel is niet gewijzigd.', 'bad'); return; }
      backupSave(); S = s; boot(true); toast('Spel geladen uit bestand.', 'good');
    };
    rd.readAsText(f);
  };
  inp.click();
}
const ACTIONS = {
  panel(a) { if (UI.panel === a) closePanel(); else openPanel(a); },
  closePanel() { if (UI.panel === 'object') R.sel = null; if (UI.panel === 'agent') R.selA = null; closePanel(); },
  accuse() { const c = selCust(); if (!c) return; const msg = accuse(c, 'player'); if (msg) toast(msg, 'info'); renderPanel(true); },
  staffBreak(a) { const e = S.staff.find(e => e.id === +a); if (e && e.rt && !e.sick && (S.phase === 'open' || S.phase === 'closing') && e.rt.state !== 'break') { startBreak(e); renderPanel(true); } },
  closeModal() { closeModal(); },
  confirmYes() { const f = UI.confirm; closeModal(); if (f) f(); },
  startDay() { stopBuild(); startDay(); },
  nextDay() { closeModal(); nextDay(); if (UI.panel) renderPanel(); },
  pause() { if (S.phase === 'open' || S.phase === 'closing') S.paused = !S.paused; },
  speed(a) { S.speed = clamp(+a, 1, 3); S.paused = false; },
  build(a) { if (R.build && R.build.type === a && !R.build.move) stopBuild(); else startBuild(a); },
  objMove() { const o = objById(R.sel); if (!o) return; R.build = { type: o.type, rot: o.rot, move: o.id, gx: o.x, gy: o.y }; $('#buildHint').hidden = false; $('#buildHint').innerHTML = `<b>${FURN[o.type].name}</b> verplaatsen · klik op de nieuwe plek · <kbd>R</kbd> draaien · <kbd>Esc</kbd> annuleren`; },
  objRotate() { const o = objById(R.sel); if (!o) return; for (let i = 1; i <= 3; i++) { const r = (o.rot + i) % 4; if (!canPlace(o.type, o.x, o.y, r, o.id)) { moveObj(o, o.x, o.y, r); return; } } toast('Geen ruimte om te draaien. Gebruik Verplaats.', 'bad'); },
  objSell() { const o = objById(R.sel); if (!o) return; sellObj(o); R.sel = null; closePanel(); },
  cancelOrder(a) { cancelOrder(+a); renderPanel(true); },
  lang() { saveGame(); try { localStorage.setItem('supermarktTycoon.lang', NL ? 'en' : 'nl'); } catch (e) { /* dan blijft de taal zoals hij is */ } location.reload(); },
  sheet() { $('#panel').classList.toggle('tall'); },
  buildRot() { if (R.build) R.build.rot = (R.build.rot + 1) % 4; },
  buildOk() { const b = R.build; if (!b) return; const r = cv.getBoundingClientRect(), d = dims(b.type, b.rot); canvasClick({ clientX: r.left + cam.x + (b.gx + d.w / 2) * cam.ts, clientY: r.top + cam.y + (b.gy + d.h / 2) * cam.ts, target: cv }); },
  buildStop() { stopBuild(); },
  shelfSpot() { const o = objById(R.sel); if (o) { buySpot(o); renderPanel(true); } },
  promoPid(a) { const o = objById(R.sel); if (o && o.type === 'promo' && PROD[a]) { o.pid = a; o.fl = 1; sfx('pop'); renderPanel(true); } },
  music() { S.settings.music = S.settings.music === false; renderPanel(true); },
  shelfUp() { const o = objById(R.sel); if (o) { upgradeShelf(o); renderPanel(true); } },
  objFill() { const o = objById(R.sel); if (!o || !o.slots) return; const n = fillShelf(o); if (!n) toast(o.slots.some(s => s.pid) ? 'Niets bij te vullen: het schap is vol of het magazijn is leeg.' : 'Kies eerst een product voor dit schap.', 'info'); checkMissions(); },
  pickSlot(a) { UI.pickSlot = UI.pickSlot === +a ? null : +a; renderPanel(true); },
  setSlot(a) { const [i, pid] = a.split(':'), o = objById(R.sel); if (!o) return; const cur = o.slots[+i] && o.slots[+i].pid, others = cur && shelfCapOther(cur, o, +i); const blk = pid && !(cur && !others && !carriedSet().has(pid)) ? carryBlocked(pid) : ''; if (blk) { toast(blk, 'bad'); sfx('err'); return; } setSlot(o, +i, pid || null); if (pid) fillSlot(o, +i); UI.pickSlot = null; sfx('pop'); renderPanel(true); },
  repair() { const o = objById(R.sel); if (o) repairObj(o); },
  toggleKassa() { const o = objById(R.sel); if (!o) return; o.open = o.open === false; renderPanel(true); },
  assCat(a) { UI.assCat = a; renderPanel(); },
  orderCat(a) { UI.orderCat = a; renderPanel(); },
  actieCat(a) { UI.actieCat = a; renderPanel(true); },
  price(a, el, ev) { const [pid, d] = a.split(':'), step = ev.shiftKey ? 0.25 : 0.05; S.prices[pid] = clamp(r2(S.prices[pid] + step * +d), 0.05, 99); refreshLive(); },
  priceBulk(a) {
    for (const p of P) { if (!unlocked(p) || (UI.assCat !== 'all' && p.cat !== UI.assCat)) continue; S.prices[p.id] = +a === 0 ? p.price : clamp(Math.round(S.prices[p.id] * (1 + 0.05 * +a) * 20) / 20, 0.05, 99); }
    refreshLive(); sfx('click');
  },
  orderSup(a) { UI.sup = a; renderPanel(true); },
  cart(a, el, ev) { const [pid, d] = a.split(':'); UI.cart[pid] = Math.max(0, (UI.cart[pid] || 0) + +d * (ev.shiftKey ? 4 : 1)); if (!UI.cart[pid]) delete UI.cart[pid]; refreshLive(); },
  cartAdvice() { const a = adviceCart(UI.sup); UI.cart = a.cart; refreshLive(); toast(a.units ? 'Advies overgenomen: ' + a.units + ' stuks in het mandje.' + (a.full ? ' Ingekort: je magazijn zit bijna vol.' : '') + (a.cut ? ' Ingekort tot wat je vandaag kunt bestellen en betalen.' : '') : (a.full ? 'Je magazijn zit vol: plaats extra opslag.' : a.cut ? 'Je bestelcapaciteit of kasgeld is op voor vandaag.' : 'Je hebt voorlopig genoeg voorraad.'), 'info'); },
  cartClear() { UI.cart = {}; refreshLive(); },
  placeOrder() { const err = placeOrder(UI.sup, UI.cart); if (err) { toast(err, 'bad'); sfx('err'); return; } UI.cart = {}; renderPanel(true); },
  staffTab(a) { UI.staffTab = a; renderPanel(); },
  hire(a) { hireStaff(+a); renderPanel(true); },
  fire(a) { const e = S.staff.find(e => e.id === +a); if (!e) return; confirmBox('Ontslaan?', `Weet je zeker dat je ${esc(e.name)} wilt ontslaan? De rest van het team vindt dat niet leuk.`, 'Ontslaan', () => { fireStaff(e.id); if (R.selA && R.selA.k === 'e' && R.selA.id === e.id) selectAgent(null); else renderPanel(true); }, true); },
  raise(a) { const e = S.staff.find(e => e.id === +a); if (e) { raiseStaff(e); renderPanel(true); } },
  train(a) { const e = S.staff.find(e => e.id === +a); if (e) { trainStaff(e); renderPanel(true); } },
  loan(a) { takeLoan(+a); renderPanel(true); },
  repay(a) { repayLoan(+a); renderPanel(true); },
  upgrade(a) { buyUpgrade(a); renderPanel(true); },
  expand() { buyExpansion(); renderPanel(true); },
  parkUp() { buyParking(); renderPanel(true); },
  parkFee(a) { setParkFee(+a); renderPanel(true); },
  contract(a) { buyContract(a); renderPanel(true); },
  hours(a) { if (S.phase !== 'prep') { toast('Openingstijden kun je alleen vóór de start van de dag wijzigen.', 'bad'); return; } S.closeTime = +a * 60; renderPanel(true); },
  campaign(a) { startCampaign(a, UI.actieCat); renderPanel(true); },
  save() { saveGame(true); },
  export() { exportSave(); },
  import() { importSave(); },
  sprites() { S.settings.sprites = !sprOn(); renderPanel(true); },
  sound() { S.settings.sound = !S.settings.sound; if (S.settings.sound) sfx('good'); renderPanel(true); },
  fitCam() { fitCam(); bgKey = ''; },
  reset() { confirmBox('Opnieuw beginnen?', 'Je huidige winkel wordt gewist en je start met een nieuw spel. Dit kan niet ongedaan worden gemaakt.', 'Ja, wis alles', () => { backupSave(); newGame(); boot(false, true); saveGame(); }, true); },
  newGame() { closeModal(); newGame(); boot(false, true); saveGame(); },
  loadBackup() {
    let s = null; try { s = migrate(JSON.parse(localStorage.getItem(SAVE_BACKUP_KEY))); } catch (err) { s = null; }
    if (!s || s.phase === 'bankrupt') { toast('Geen bruikbare reservekopie gevonden.', 'bad'); return; }
    closeModal(); S = s; S.phase = 'prep'; S.time = DAY_START; S.today = Object.assign(freshToday(), { cashStart: S.cash }); boot(true); toast('Reservekopie geladen: je begint deze dag opnieuw.', 'good');
  }
};
const CHANGES = {
  role(a, el) { const e = S.staff.find(e => e.id === +a); if (e) { setRole(e, el.value); renderPanel(true); } },
  auto(a, el) { if (el.checked) S.auto[a] = true; else delete S.auto[a]; },
  priceSet(a, el) { const v = parseFloat(String(el.value).replace(',', '.')); if (isFinite(v) && v > 0) S.prices[a] = clamp(r2(v), 0.05, 99); el.value = S.prices[a].toFixed(2).replace('.', DEC); refreshLive(); }
};
