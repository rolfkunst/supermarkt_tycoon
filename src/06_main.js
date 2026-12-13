
/* ============================ 6. MAIN ============================ */
function boot(loaded) {
  if (loaded) afterLoad();
  UI.cart = {}; UI.pickSlot = null; UI.cashShown = S.cash; R.sel = null; R.selA = null; R.build = null; R.hoverObj = null;
  $('#buildHint').hidden = true;
  if (!SUP[UI.sup] || !S.contracts[UI.sup]) UI.sup = 'std';
  cam.user = false; bgKey = ''; resizeCanvas(); sprPreload();
  closeModal();
  if (UI.panel === 'object' || UI.panel === 'agent') UI.panel = null;
  renderPanel();
  updateHud();
  if (S.phase === 'summary') showSummary();
  else if (S.phase === 'bankrupt') showBankrupt();
  else if (!S.seen.welcome) { S.seen.welcome = true; showWelcome(); }
}

/* ---------- muis op het canvas ---------- */
const mouse = { down: false, sx: 0, sy: 0, lx: 0, ly: 0, drag: false, btn: 0, x: 0, y: 0, inside: false };
function mpos(ev) { const r = cv.getBoundingClientRect(); return { x: ev.clientX - r.left, y: ev.clientY - r.top }; }
function objAtWorld(wx, wy) {
  const w = gw(), h = gh(), tx = Math.floor(wx);
  if (tx < 0 || tx >= w) return null;
  for (const yy of [wy, wy + 0.26]) {
    const ty = Math.floor(yy);
    if (ty < 0 || ty >= h) continue;
    const id = R.occ[ty * w + tx] || R.over[ty * w + tx];
    if (id) return objById(id);
  }
  return null;
}
function agentAtWorld(wx, wy) {
  // dichtstbijzijnde poppetje onder de muis (ruime marge, zodat aanklikken makkelijk gaat)
  let best = null, bd = 1e9;
  const test = (ax, ay, v) => { const dx = Math.abs(wx - ax); if (dx < 0.36 && wy > ay - 1.0 && wy < ay + 0.34) { const d = dx + Math.abs(wy - (ay - 0.35)) * 0.5; if (d < bd) { bd = d; best = v; } } };
  for (const e of S.staff) if (e.rt && !e.sick) test(e.rt.x, e.rt.y + 0.22, { e });
  for (const c of R.customers) test(c.x + c.ox, c.y + c.oy + 0.22, { c });
  return best;
}
function updateHover(ev) {
  const p = mpos(ev); mouse.x = p.x; mouse.y = p.y;
  const wx = (p.x - cam.x) / cam.ts, wy = (p.y - cam.y) / cam.ts;
  R.hoverTile = { x: Math.floor(wx), y: Math.floor(wy) };
  const b = R.build;
  if (b) {
    const d = dims(b.type, b.rot);
    b.gx = Math.round(wx - d.w / 2); b.gy = Math.round(wy - d.h / 2 + 0.1);
    R.hoverObj = null; hideTip(); cv.style.cursor = 'crosshair';
    return;
  }
  const ag = agentAtWorld(wx, wy), o = ag ? null : objAtWorld(wx, wy);
  R.hoverObj = o ? o.id : null;
  const sp = !ag && !o && S.spills.find(s => s.x === Math.floor(wx) && s.y === Math.floor(wy));
  cv.style.cursor = ag || o || sp ? 'pointer' : mouse.drag ? 'grabbing' : 'default';
  if (ag) showTip(ag.e ? staffTip(ag.e) : custTip(ag.c), ev.clientX, ev.clientY);
  else if (o) showTip(objTip(o), ev.clientX, ev.clientY);
  else if (sp) showTip('🧹 Klik om op te ruimen', ev.clientX, ev.clientY);
  else hideTip();
}
function canvasClick(ev) {
  const p = mpos(ev), wx = (p.x - cam.x) / cam.ts, wy = (p.y - cam.y) / cam.ts, b = R.build;
  if (b) {
    if (b.move) {
      const o = objById(b.move);
      if (o && moveObj(o, b.gx, b.gy, b.rot)) { R.sel = o.id; stopBuild(); openPanel('object', true); }
      else { toast(canPlace(b.type, b.gx, b.gy, b.rot, b.move) || 'Dat kan hier niet.', 'bad'); sfx('err'); }
    } else {
      const err = canPlace(b.type, b.gx, b.gy, b.rot);
      if (err) { toast(err, 'bad'); sfx('err'); }
      else { const o = buyObj(b.type, b.gx, b.gy, b.rot); if (o) { checkMissions(); if (!R.reachObj[o.id] && FURN[o.type].kind !== 'deco') toast('Let op: dit object is niet bereikbaar. Maak een looproute vrij.', 'bad'); } }
    }
    return;
  }
  const ag = agentAtWorld(wx, wy);
  if (ag) { selectAgent(ag); hideTip(); return; }
  const tx = Math.floor(wx), ty = Math.floor(wy);
  const o = objAtWorld(wx, wy);
  if (!o) {
    const sp = S.spills.find(s => s.x === tx && s.y === ty);
    if (sp) { cleanSpill(sp, 'player'); hideTip(); return; }
  }
  selectObj(o || null);
}
cv.addEventListener('mousedown', ev => { const p = mpos(ev); mouse.down = true; mouse.btn = ev.button; mouse.sx = mouse.lx = p.x; mouse.sy = mouse.ly = p.y; mouse.drag = false; if (ev.button === 1) ev.preventDefault(); });
window.addEventListener('mousemove', ev => {
  if (mouse.down) {
    const p = mpos(ev);
    if (!mouse.drag && Math.hypot(p.x - mouse.sx, p.y - mouse.sy) > 6) { mouse.drag = true; hideTip(); }
    if (mouse.drag) { cam.x += p.x - mouse.lx; cam.y += p.y - mouse.ly; cam.user = true; mouse.lx = p.x; mouse.ly = p.y; cv.style.cursor = 'grabbing'; if (R.build) updateHover(ev); return; }
  }
  if (ev.target === cv) { mouse.inside = true; updateHover(ev); }
  else {
    if (mouse.inside) { mouse.inside = false; R.hoverObj = null; R.hoverTile = null; }
    const el = !UI.touch && ev.target.closest ? ev.target.closest('[data-tip]') : null;
    if (el) showTip(esc(el.dataset.tip), ev.clientX, ev.clientY); else hideTip();
  }
});
window.addEventListener('mouseup', ev => {
  if (!mouse.down) return;
  mouse.down = false;
  if (!mouse.drag && ev.target === cv && mouse.btn === 0) { try { canvasClick(ev); } catch (err) { reportError(err); } }
  mouse.drag = false;
});
cv.addEventListener('contextmenu', ev => { ev.preventDefault(); if (R.build) stopBuild(); else if (R.sel || R.selA) selectObj(null); });
cv.addEventListener('mouseleave', () => { hideTip(); R.hoverObj = null; });
cv.addEventListener('wheel', ev => {
  ev.preventDefault();
  const p = mpos(ev), wx = (p.x - cam.x) / cam.ts, wy = (p.y - cam.y) / cam.ts;
  const nts = clamp(cam.ts * (ev.deltaY < 0 ? 1.12 : 1 / 1.12), 12, 84);
  cam.x = p.x - wx * nts; cam.y = p.y - wy * nts; cam.ts = nts; cam.user = true;
}, { passive: false });

/* ---------- aanraakbediening: slepen = schuiven, knijpen = zoomen, tikken = klikken ---------- */
const touch = { n: 0, sx: 0, sy: 0, lx: 0, ly: 0, drag: false, t0: 0, d0: 1, ts0: 40 };
const tMid = ts => ({ x: (ts[0].clientX + ts[1].clientX) / 2, y: (ts[0].clientY + ts[1].clientY) / 2, d: Math.hypot(ts[0].clientX - ts[1].clientX, ts[0].clientY - ts[1].clientY) || 1 });
window.addEventListener('pointerdown', ev => { UI.touch = ev.pointerType === 'touch'; if (UI.touch) hideTip(); }, true);
window.addEventListener('pointermove', ev => { if (ev.pointerType === 'mouse') UI.touch = false; }, true);
cv.addEventListener('touchstart', ev => {
  ev.preventDefault(); UI.touch = true; hideTip();
  const ts = ev.touches;
  if (ts.length === 1) { touch.n = 1; touch.sx = touch.lx = ts[0].clientX; touch.sy = touch.ly = ts[0].clientY; touch.drag = false; touch.t0 = performance.now(); }
  else if (ts.length >= 2) { const m = tMid(ts); touch.n = 2; touch.drag = true; touch.d0 = m.d; touch.ts0 = cam.ts; touch.lx = m.x; touch.ly = m.y; }
}, { passive: false });
cv.addEventListener('touchmove', ev => {
  ev.preventDefault();
  const ts = ev.touches;
  if (ts.length === 1 && touch.n === 1) {
    const x = ts[0].clientX, y = ts[0].clientY;
    if (!touch.drag && Math.hypot(x - touch.sx, y - touch.sy) > 9) touch.drag = true;
    if (touch.drag) { cam.x += x - touch.lx; cam.y += y - touch.ly; cam.user = true; }
    touch.lx = x; touch.ly = y;
  } else if (ts.length >= 2 && touch.n === 2) {
    const m = tMid(ts), r = cv.getBoundingClientRect(), px = m.x - r.left, py = m.y - r.top;
    cam.x += m.x - touch.lx; cam.y += m.y - touch.ly; touch.lx = m.x; touch.ly = m.y;
    const nts = clamp(touch.ts0 * m.d / touch.d0, 12, 84), wx = (px - cam.x) / cam.ts, wy = (py - cam.y) / cam.ts;
    cam.x = px - wx * nts; cam.y = py - wy * nts; cam.ts = nts; cam.user = true;
  }
}, { passive: false });
function touchTap(x, y) {
  const ev = { clientX: x, clientY: y, target: cv };
  try {
    // bouwen: de eerste tik zet het voorbeeld neer, een tweede tik op dezelfde plek (of de knop Plaats) bouwt het
    if (R.build) { const b = R.build, ox = b.gx, oy = b.gy; updateHover(ev); if (b.gx === ox && b.gy === oy) canvasClick(ev); }
    else canvasClick(ev);
  } catch (err) { reportError(err); }
  hideTip(); R.hoverObj = null;
}
cv.addEventListener('touchend', ev => {
  ev.preventDefault();
  if (ev.touches.length === 0) { if (touch.n === 1 && !touch.drag && performance.now() - touch.t0 < 600) touchTap(touch.sx, touch.sy); touch.n = 0; }
  else if (ev.touches.length === 1) { touch.n = 1; touch.drag = true; touch.lx = ev.touches[0].clientX; touch.ly = ev.touches[0].clientY; }
}, { passive: false });
cv.addEventListener('touchcancel', () => { touch.n = 0; });
// kleine schermen: bouwbalk bijwerken. Het beeld schuift bewust niet mee als je iets aantikt: het blad valt er gewoon overheen.
function syncMobile() {
  const b = R.build;
  $('#app').classList.toggle('building', !!b);
  if ($('#app').dataset.phase !== S.phase) $('#app').dataset.phase = S.phase;
  if (b) {
    const key = b.type + (b.move ? 'm' : '');
    if (UI.bbKey !== key) {
      UI.bbKey = key; $('#buildBarT').textContent = b.move ? FURN[b.type].name + ' verplaatsen' : FURN[b.type].name + ' · ' + eur(FURN[b.type].cost);
      if (compactUI() && b.gx === -99) { const d = dims(b.type, b.rot); b.gx = Math.round((VW / 2 - cam.x) / cam.ts - d.w / 2); b.gy = Math.round((VH * 0.45 - cam.y) / cam.ts - d.h / 2); }
    }
  } else UI.bbKey = null;
}
/* ---------- knoppen, formulieren, toetsen ---------- */
document.addEventListener('click', ev => {
  const el = ev.target.closest('[data-act]');
  if (!el || el.disabled) return;
  const f = ACTIONS[el.dataset.act]; if (!f) return;
  hideTip();
  try { f(el.dataset.arg, el, ev); if (el.tagName === 'BUTTON' && el.dataset.act !== 'price' && el.dataset.act !== 'cart') sfx('click'); } catch (err) { reportError(err); }
  UI.hudT = 9;
});
document.addEventListener('change', ev => {
  const el = ev.target.closest('[data-chg]'); if (!el) return;
  const f = CHANGES[el.dataset.chg]; if (!f) return;
  try { f(el.dataset.arg, el, ev); } catch (err) { reportError(err); }
});
document.getElementById('modal').addEventListener('mousedown', ev => { ev.stopPropagation(); });
const PANEL_KEYS = { o: 'order', p: 'assort', m: 'missions', f: 'finance', w: 'store', t: 'staff' };
window.addEventListener('keydown', ev => {
  const tag = ev.target && ev.target.tagName;
  if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') { if (ev.key === 'Enter') ev.target.blur(); return; }
  const modal = !$('#modal').hidden;
  if (ev.key === 'Escape') {
    if (modal) { if (UI.confirm) closeModal(); return; }
    if (R.build) stopBuild(); else if (R.sel || R.selA) selectObj(null); else if (UI.panel) closePanel();
    return;
  }
  if (modal) return;
  const k = ev.key.toLowerCase();
  if (ev.key === ' ') { ev.preventDefault(); ACTIONS.pause(); UI.hudT = 9; }
  else if (k === '1' || k === '2' || k === '3') { ACTIONS.speed(k); UI.hudT = 9; }
  else if (k === 'r' && R.build) { R.build.rot = (R.build.rot + 1) % 4; const d = dims(R.build.type, R.build.rot); const wx = (mouse.x - cam.x) / cam.ts, wy = (mouse.y - cam.y) / cam.ts; R.build.gx = Math.round(wx - d.w / 2); R.build.gy = Math.round(wy - d.h / 2 + 0.1); }
  else if (k === 'b') ACTIONS.panel('build');
  else if (k === 'v') {        // vullen: het schap onder de muis, anders het geselecteerde schap
    const h = objAtWorld((mouse.x - cam.x) / cam.ts, (mouse.y - cam.y) / cam.ts), o = h && h.slots ? h : objById(R.sel);
    if (!o || !o.slots) toast('Wijs een schap aan (of klik erop) en druk dan op V.', 'info');
    else { const n = fillShelf(o); if (n) { o.fl = 1; sfx('place'); } else toast(o.slots.some(s => s.pid) ? 'Niets bij te vullen: het schap is vol of het magazijn is leeg.' : 'Dit schap heeft nog geen product.', 'info'); }
  }
  else if (PANEL_KEYS[k] && !ev.ctrlKey && !ev.metaKey && !ev.altKey) ACTIONS.panel(PANEL_KEYS[k]);
  else if (ev.key === 'Delete' && R.sel && !R.build) { ev.preventDefault(); ACTIONS.objSell(); }
});
window.addEventListener('mousedown', () => { UI.mouseDown = true; }, true);
window.addEventListener('mouseup', () => { UI.mouseDown = false; }, true);
window.addEventListener('resize', () => resizeCanvas());
window.addEventListener('orientationchange', () => setTimeout(() => { cam.user = false; resizeCanvas(); }, 250));
window.addEventListener('beforeunload', () => { if (S && S.phase !== 'bankrupt') saveGame(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && S) saveGame(); });

/* ---------- foutafhandeling ---------- */
let errCount = 0;
function reportError(err) {
  errCount++;
  if (window.console) console.error(err);
  if (errCount === 1) toast('Er ging iets mis (' + ((err && err.message) || err) + '). Het spel probeert door te gaan.', 'bad');
  if (errCount > 120 && S && !S.paused) { S.paused = true; toast('Het spel is gepauzeerd vanwege herhaalde fouten. Exporteer je spel via Opties en herlaad de pagina.', 'bad'); }
}
window.addEventListener('error', ev => { if (errCount < 3) reportError(ev.error || ev.message); });

/* ---------- game-loop ---------- */
function animate(dt) {
  animT += dt;
  const run = (S.phase === 'open' || S.phase === 'closing') && !S.paused, k = dt * 10 * Math.min(2.2, S.speed);
  if (run) {
    for (const c of R.customers) if (c.moving) c.ph += k;
    for (const e of S.staff) if (e.rt && e.rt.moving) e.rt.ph += k;
  }
  for (let i = R.floats.length - 1; i >= 0; i--) { const f = R.floats[i]; f.t += dt; if (f.t >= f.life) R.floats.splice(i, 1); }
  for (let i = R.parts.length - 1; i >= 0; i--) { const p = R.parts[i]; p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 2.5 * dt; if (p.t >= p.life) R.parts.splice(i, 1); }
  for (const o of S.objs) if (o.fl > 0) o.fl = Math.max(0, o.fl - dt * 3);
}
function uiTick(dt) {
  UI.hudT += dt; UI.liveT += dt; UI.saveT += dt; musicTick(); syncMobile();
  // plaatjes die net klaar zijn met laden: het bouwmenu opnieuw tekenen zodat geen kaartje leeg blijft
  if (SPR.fresh && !SPR.pending) { SPR.fresh = false; if (UI.panel === 'build' && !UI.mouseDown) renderPanel(true); }
  if (UI.hudT >= 0.15) { UI.hudT = 0; updateHud(); }
  if (UI.liveT >= 0.4) {
    UI.liveT = 0;
    const ae = document.activeElement, busy = ae && (ae.tagName === 'INPUT' || ae.tagName === 'SELECT') && $('#panel').contains(ae);
    const def = PANELS[UI.panel], auto = def && def.auto && def.auto();
    if (auto) UI.autoT = (UI.autoT || 0) + 0.4;
    if (UI.panel && !busy && !UI.mouseDown && (UI.dirty || (auto && UI.autoT >= auto))) { UI.autoT = 0; renderPanel(true); } else refreshLive();
  }
  if (UI.saveT >= 60) { UI.saveT = 0; if (S.phase !== 'bankrupt') saveGame(); }
}
let lastT = 0;
function frame(t) {
  requestAnimationFrame(frame);
  let dt = (t - lastT) / 1000; lastT = t;
  if (!(dt > 0)) return;
  if (dt > 0.1) dt = 0.1;
  try {
    if (!S.paused) for (let i = 0; i < S.speed; i++) { if (S.phase !== 'open' && S.phase !== 'closing') break; simulate(dt * MIN_PER_SEC); }
    animate(dt);
    render();
    uiTick(dt);
    if (errCount) errCount = Math.max(0, errCount - 0.02);
  } catch (err) { reportError(err); }
}

/* ---------- start ---------- */
(function init() {
  let res = 'none';
  try { res = loadGame(); } catch (err) { res = 'none'; }
  if (res === 'ok' || res === 'backup') {
    try { boot(true); } catch (err) { console.error(err); newGame(); boot(false); }
    if (res === 'backup') toast('Je opslag was beschadigd; de reservekopie is geladen.', 'bad');
  } else {
    newGame(); boot(false);
    if (res === 'corrupt') toast('Je opslag kon niet worden gelezen. Er is een nieuw spel gestart; de oude gegevens zijn apart bewaard.', 'bad');
  }
  window.__cam = () => cam;
  window.__ST = { get S() { return S; }, R, simulate, startDay, nextDay, endDay, ACTIONS, UI, placeOrder, orderAdvice, fillShelf, hireStaff, buyObj, canPlace, checkMissions, saveGame, serialize, migrate, addXp, accuse, spawnCustomer, selectAgent, countBlocked, adviceCart, sellObj, setSlot, carryBlocked, maxProducts, staffCap, hired, stockQty, whCap, whUse, queueTiles, __EXP: EXPANSIONS, ATLAS, xpNeed, objField, tileIdxOf, storeCapOf, cancelOrder, cancelFee, orderEta, buySpot, demandBoost, musicTick, capOf, upgradeShelf, basketMax, basketTier, sfx, isRain, SPR, __MISSIONS: MISSIONS, __P: P, __FURN: FURN, __UPG: UPG, __unlocked: unlocked, buyUpgrade, kassaOpen, rebuildGrid, buyParking, setParkFee, parkN, bayX, freeBay, arriveByCar, carShare, wetDay, makeList, popMult, season, seasonF, seasonMovers, rollEvents, isSnow, sceneTrees };
  requestAnimationFrame(t => { lastT = t; requestAnimationFrame(frame); });
})();
