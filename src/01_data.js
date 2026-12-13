/* =====================================================================
   SUPERMARKT TYCOON
   Opbouw van dit bestand:
     1. DATA      - vaste spelgegevens (producten, meubilair, upgrades ...)
     2. CORE      - spelstatus, raster, looproutes, voorraad
     3. LOGICA    - klanten, kassa's, personeel, events, dagcyclus, opslaan
     4. RENDERING - tekenen van de winkel op het canvas
     5. INTERFACE - panelen, knoppen, meldingen
     6. MAIN      - invoer en game-loop
   ===================================================================== */

/* ============================ 1. DATA ============================ */
// taal van deze bundel: de lader zet window.__ST_LANG voordat het spel start
const LANG = (typeof window !== 'undefined' && window.__ST_LANG) || 'nl', NL = LANG === 'nl';
const DEC = NL ? ',' : '.', THO = NL ? '.' : ',';        // decimaalteken en duizendtalscheiding
const VERSION = '3.9.0';
const SAVE_KEY = 'supermarktTycoon.save';
const SAVE_BACKUP_KEY = 'supermarktTycoon.save.backup';
const SAVE_CORRUPT_KEY = 'supermarktTycoon.save.corrupt';
const SAVE_VERSION = 3;

const MAG_ROWS = 3;          // rijen 0..2 = magazijn
const WALL_ROW = 3;          // rij 3 = tussenmuur met deur
const DOOR_NEW = 4;           // deur magazijn in een nieuw spel: kolom 4 en 5
const DOOR_OLD = 7;           // in opgeslagen spellen van vóór versie 2: kolom 7 en 8
const ENT_X = 2;             // ingang: kolom 2 (in) en 3 (uit) op de onderste rij
const DAY_START = 7 * 60;    // personeel begint om 07:00
const OPEN_TIME = 8 * 60;    // klanten vanaf 08:00
const MIN_PER_SEC = 2.4;     // spelminuten per echte seconde op 1x
const START_CASH = 900;
const LOAN_RATE = 0.008;     // rente per dag
const MAX_LEVEL = 20;

/* Winkelformaten: van marktkraam tot hypermarkt. maxProd = aantal verschillende producten dat je mag voeren,
   traffic = hoeveel publiek het formaat trekt, staff = maximaal aantal medewerkers in loondienst */
const EXPANSIONS = [
  { name: 'Marktkraam',       icon: '⛺', w: 8,  h: 8,  cost: 0,      rent: 15,  lvl: 1,  maxProd: 5,  traffic: 0.55, staff: 1 },
  { name: 'Kiosk',            icon: '🏠', w: 10, h: 9,  cost: 1200,   rent: 28,  lvl: 2,  maxProd: 8,  traffic: 0.68, staff: 2 },
  { name: 'Buurtwinkel',      icon: '🏡', w: 12, h: 11, cost: 2400,   rent: 48,  lvl: 3,  maxProd: 12, traffic: 0.80, staff: 4 },
  { name: 'Buurtsuper',       icon: '🏪', w: 14, h: 12, cost: 6500,   rent: 75,  lvl: 5,  maxProd: 17, traffic: 0.90, staff: 7 },
  { name: 'Supermarkt',       icon: '🛒', w: 16, h: 13, cost: 13000,  rent: 110, lvl: 7,  maxProd: 23, traffic: 1.00, staff: 11 },
  { name: 'Grote supermarkt', icon: '🏬', w: 20, h: 14, cost: 25000,  rent: 170, lvl: 9,  maxProd: 30, traffic: 1.08, staff: 16 },
  { name: 'Stadssupermarkt',  icon: '🏢', w: 24, h: 15, cost: 42000,  rent: 250, lvl: 11, maxProd: 37, traffic: 1.16, staff: 22 },
  { name: 'Megamarkt',        icon: '🏙️', w: 28, h: 16, cost: 68000,  rent: 350, lvl: 13, maxProd: 44, traffic: 1.24, staff: 28 },
  { name: 'Hypermarkt',       icon: '🌆', w: 32, h: 18, cost: 105000, rent: 480, lvl: 15, maxProd: 51, traffic: 1.32, staff: 36 }
];

const WEEK = [
  { n: 'maandag', f: 0.85 }, { n: 'dinsdag', f: 0.9 }, { n: 'woensdag', f: 0.95 }, { n: 'donderdag', f: 1.0 },
  { n: 'vrijdag', f: 1.1 }, { n: 'zaterdag', f: 1.28 }, { n: 'zondag', f: 0.85 }
];
const SEASONS = [
  { n: 'Lente', icon: '🌷' }, { n: 'Zomer', icon: '☀️' }, { n: 'Herfst', icon: '🍂' }, { n: 'Winter', icon: '❄️' }
];
const SEASON_DAYS = 7;

/* Parkeerplaats: een rij vakken tussen de stoep en de straat. */
const PARK_D = 2.0, BAY_W = 1.2;      // diepte van de strook en breedte van één vak, in tegels
// uitbreidingen: aantal plekken, prijs en het winkelformaat dat je minstens moet hebben
const PARK_LV = [{ n: 3 }, { n: 5, cost: 300, exp: 1 }, { n: 8, cost: 750, exp: 2 }, { n: 12, cost: 1600, exp: 3 }, { n: 17, cost: 3400, exp: 4 }, { n: 23, cost: 6500, exp: 5 }, { n: 30, cost: 12000, exp: 6 }, { n: 38, cost: 20000, exp: 7 }];
const CAR_SHARE = [0.12, 0.16, 0.2, 0.25, 0.3, 0.36, 0.42, 0.48, 0.54];      // deel van de klanten dat met de auto komt, per winkelformaat
const PARK_FEES = [0, 0.5, 1, 1.5, 2], PARK_FEE_EXP = 5;      // parkeergeld kan vanaf de Grote supermarkt
const CAR_COLS = ['#d84a3f', '#3d6fd6', '#f3f3ef', '#4c5260', '#f0b429', '#3aa76d', '#b9bec9', '#8a5fcf'];
const CAR_EDGE = 17;      // zo ver buiten de winkel komen auto's het beeld in en uit

const CATS = {
  agf:     { name: 'Groente & fruit', icon: '🥕', lvl: 1, color: '#5fb548' },
  brood:   { name: 'Brood & bakkerij', icon: '🥖', lvl: 1, color: '#d9a05b' },
  drank:   { name: 'Dranken', icon: '🥤', lvl: 1, color: '#4a9fe0' },
  zuivel:  { name: 'Zuivel', icon: '🥛', lvl: 2, color: '#9fb6d9' },
  snack:   { name: 'Snacks', icon: '🍫', lvl: 3, color: '#e8743b' },
  huis:    { name: 'Huishoudelijk', icon: '🧻', lvl: 4, color: '#8f7be0' },
  vlees:   { name: 'Vlees', icon: '🥩', lvl: 5, color: '#d9534f' },
  vries:   { name: 'Diepvries', icon: '🧊', lvl: 6, color: '#4fc3dc' },
  zorg:    { name: 'Verzorging', icon: '🧴', lvl: 7, color: '#e884b8' },
  seizoen: { name: 'Seizoensproducten', icon: '🎁', lvl: 8, color: '#e0b21e' }
};
const CAT_ORDER = Object.keys(CATS);

/* disp = type schap waarop het product hoort: schap | kraam | brood | koel | vries */
const P = [];
const PROD = {};
function prod(id, name, icon, cat, cost, price, life, pop, disp, color, extra) {
  const p = Object.assign({ id, name, icon, cat, cost, price, life, pop, disp, color }, extra || {});
  P.push(p); PROD[id] = p;
}
// Groente & fruit
prod('appel', 'Appels', '🍎', 'agf', 0.80, 1.59, 5, 0.80, 'kraam', '#e0483c');
prod('banaan', 'Bananen', '🍌', 'agf', 0.70, 1.39, 4, 0.85, 'kraam', '#f2d13c');
prod('tomaat', 'Tomaten', '🍅', 'agf', 0.95, 1.89, 4, 0.70, 'kraam', '#e8553d');
prod('sla', 'Kropsla', '🥬', 'agf', 0.60, 1.29, 3, 0.55, 'kraam', '#7cc34a');
prod('aardappel', 'Aardappelen', '🥔', 'agf', 1.10, 2.29, 9, 0.62, 'kraam', '#c9a25e');
prod('wortel', 'Wortelen', '🥕', 'agf', 0.55, 1.19, 7, 0.50, 'kraam', '#f08a2c');
// Brood
prod('witbrood', 'Wit brood', '🍞', 'brood', 0.85, 1.79, 2, 0.85, 'brood', '#e8c48a');
prod('volkoren', 'Volkorenbrood', '🥖', 'brood', 0.95, 2.09, 2, 0.75, 'brood', '#b8843f');
prod('croissant', 'Croissants', '🥐', 'brood', 0.45, 1.09, 2, 0.62, 'brood', '#e9b04d');
prod('taart', 'Appeltaart', '🥧', 'brood', 2.30, 4.99, 3, 0.40, 'brood', '#d89548', { lvl: 4 });
// Dranken
prod('water', 'Bronwater', '💧', 'drank', 0.25, 0.79, 0, 0.70, 'drank', '#7cc6ee');
prod('cola', 'Cola', '🥤', 'drank', 0.70, 1.59, 0, 0.82, 'drank', '#7a2e22');
prod('sap', 'Sinaasappelsap', '🍊', 'drank', 0.95, 2.09, 20, 0.60, 'drank', '#f5a31f');
prod('koffie', 'Koffie', '☕', 'drank', 2.40, 4.99, 0, 0.55, 'drank', '#6b4226');
prod('thee', 'Thee', '🍵', 'drank', 0.95, 2.19, 0, 0.50, 'drank', '#6fae5c');
prod('bier', 'Bier', '🍺', 'drank', 0.55, 1.25, 0, 0.66, 'drank', '#e3b23c', { lvl: 3 });
// Zuivel
prod('melk', 'Melk', '🥛', 'zuivel', 0.60, 1.19, 5, 0.90, 'koel', '#f4f4ee');
prod('kaas', 'Jonge kaas', '🧀', 'zuivel', 2.80, 5.59, 14, 0.70, 'koel', '#f3c33b');
prod('boter', 'Roomboter', '🧈', 'zuivel', 1.45, 2.89, 21, 0.60, 'koel', '#f2cf4a');
prod('yoghurt', 'Yoghurt', '🥣', 'zuivel', 0.75, 1.59, 7, 0.60, 'koel', '#e3daf5');
prod('ei', 'Eieren', '🥚', 'zuivel', 1.30, 2.69, 12, 0.75, 'koel', '#efd9b4');
prod('vla', 'Vanillevla', '🍮', 'zuivel', 0.90, 1.89, 8, 0.52, 'koel', '#f6e27a');
// Snacks
prod('chips', 'Chips & zoutjes', '🥨', 'snack', 0.65, 1.49, 0, 0.80, 'schap', '#f2b632');
prod('choco', 'Chocolade', '🍫', 'snack', 0.80, 1.79, 0, 0.75, 'schap', '#6e3b1f');
prod('koek', 'Koekjes', '🍪', 'snack', 0.70, 1.59, 0, 0.65, 'schap', '#c98b4a');
prod('drop', 'Drop', '🍬', 'snack', 0.75, 1.69, 0, 0.50, 'schap', '#3a3340');
// Huishoudelijk
prod('wcpapier', 'Wc-papier', '🧻', 'huis', 2.10, 4.39, 0, 0.70, 'schap', '#e4e9f0');
prod('afwas', 'Afwasmiddel', '🧽', 'huis', 0.95, 2.19, 0, 0.50, 'schap', '#4fc3a1');
prod('wasmiddel', 'Wasmiddel', '🧺', 'huis', 3.20, 6.89, 0, 0.45, 'schap', '#4d7fe0');
prod('vuilzak', 'Vuilniszakken', '🗑️', 'huis', 1.10, 2.49, 0, 0.40, 'schap', '#6b7280');
// Vlees
prod('kip', 'Kipfilet', '🍗', 'vlees', 2.90, 5.89, 4, 0.75, 'koel', '#f0b79a');
prod('gehakt', 'Gehakt', '🥩', 'vlees', 2.20, 4.59, 3, 0.70, 'koel', '#c9463d');
prod('worst', 'Rookworst', '🌭', 'vlees', 1.40, 2.99, 10, 0.55, 'koel', '#a8482f');
prod('beleg', 'Vleeswaren', '🥓', 'vlees', 1.10, 2.39, 7, 0.60, 'koel', '#e07a6a');
// Diepvries
prod('pizza', 'Diepvriespizza', '🍕', 'vries', 1.30, 2.89, 0, 0.80, 'vries', '#e9853a');
prod('ijs', 'Roomijs', '🍦', 'vries', 1.50, 3.39, 0, 0.62, 'vries', '#f7e3c4');
prod('friet', 'Diepvriesfriet', '🍟', 'vries', 0.90, 1.99, 0, 0.70, 'vries', '#f0c544');
prod('vriesgroente', 'Diepvriesgroente', '🥦', 'vries', 0.80, 1.79, 0, 0.45, 'vries', '#4fa860');
prod('vissticks', 'Vissticks', '🐟', 'vries', 1.60, 3.39, 0, 0.50, 'vries', '#6aa6d6');
// Verzorging
prod('shampoo', 'Shampoo', '🧴', 'zorg', 1.40, 3.19, 0, 0.55, 'schap', '#c86bd0');
prod('tandpasta', 'Tandpasta', '🦷', 'zorg', 0.90, 2.09, 0, 0.60, 'schap', '#52c7c0');
prod('zeep', 'Zeep', '🧼', 'zorg', 0.60, 1.49, 0, 0.50, 'schap', '#f3a6c8');
prod('deo', 'Deodorant', '🌸', 'zorg', 1.50, 3.49, 0, 0.45, 'schap', '#8aa2e8');
// Seizoensproducten (season: 0 lente, 1 zomer, 2 herfst, 3 winter)
prod('paasei', 'Paaseitjes', '🐣', 'seizoen', 1.20, 2.99, 0, 0.85, 'schap', '#f6d651', { season: 0 });
prod('tulp', 'Bos tulpen', '💐', 'seizoen', 1.60, 3.99, 4, 0.70, 'schap', '#f0668d', { season: 0 });
prod('bbq', 'Barbecuekolen', '🔥', 'seizoen', 2.20, 4.99, 0, 0.80, 'schap', '#3d3a3a', { season: 1 });
prod('zonnebrand', 'Zonnebrand', '🕶️', 'seizoen', 2.60, 6.49, 0, 0.75, 'schap', '#f59e3a', { season: 1 });
prod('pompoen', 'Pompoen', '🎃', 'seizoen', 1.00, 2.49, 12, 0.75, 'schap', '#ee7d22', { season: 2 });
prod('pepernoot', 'Pepernoten', '🍘', 'seizoen', 0.70, 1.79, 0, 0.90, 'schap', '#b7793b', { season: 2 });
prod('kerststol', 'Kerststol', '🎄', 'seizoen', 1.80, 4.29, 8, 0.85, 'schap', '#2f9d58', { season: 3 });
prod('gluhwein', 'Glühwein', '🍷', 'seizoen', 1.70, 3.99, 0, 0.75, 'schap', '#a3243b', { season: 3 });

/* Seizoensgevoeligheid van het gewone assortiment: factor op de vraag per seizoen (0 lente, 1 zomer, 2 herfst, 3 winter).
   Een product dat hier niet staat, of een seizoen dat ontbreekt, loopt gewoon (factor 1). */
const SEASON_SZ = {
  appel: { 2: 1.35 }, tomaat: { 1: 1.35, 3: 0.8 }, sla: { 0: 1.25, 1: 1.4, 3: 0.7 }, aardappel: { 1: 0.85, 2: 1.2, 3: 1.35 }, wortel: { 2: 1.2, 3: 1.3 },
  taart: { 2: 1.3, 3: 1.2 },
  water: { 1: 1.5, 3: 0.8 }, cola: { 1: 1.3 }, sap: { 0: 1.15, 1: 1.2 }, koffie: { 2: 1.15, 3: 1.25 }, thee: { 1: 0.7, 2: 1.3, 3: 1.5 }, bier: { 0: 1.1, 1: 1.45 },
  boter: { 2: 1.1, 3: 1.25 }, yoghurt: { 0: 1.15, 1: 1.25 }, ei: { 0: 1.5 }, vla: { 3: 1.15 },
  chips: { 1: 1.25 }, choco: { 1: 0.8, 2: 1.2, 3: 1.4 }, koek: { 2: 1.15, 3: 1.25 },
  kip: { 1: 1.3 }, worst: { 1: 0.6, 2: 1.3, 3: 1.6 },
  ijs: { 0: 1.15, 1: 1.8, 3: 0.5 }, friet: { 1: 1.15 }, vriesgroente: { 3: 1.25 },
  deo: { 1: 1.4 }
};
for (const id in SEASON_SZ) PROD[id].sz = SEASON_SZ[id];

const DISP_NAME = { schap: 'Schap droge waren', drank: 'Drankenschap', kraam: 'Groente- en fruitkrat', brood: 'Broodschap', koel: 'Koeling', vries: 'Vrieskist' };
const SHELF_BY_DISP = { schap: 'schap_s', drank: 'drankrek', kraam: 'kist', brood: 'broodmand', koel: 'koeling_s', vries: 'vriezer_s' };
// een schap is twee keer uit te breiden: meer stuks van hetzelfde product
const SPOT_COST = 180, SPOT_LVL = 4;
// magazijnstelling, koelcel en vriescel zijn ook twee keer uit te breiden (hoger stapelen in plaats van meer vloer)
const STORE_LV = [{ mult: 1 }, { mult: 1.6, lvl: 3, cost: 0.6 }, { mult: 2.4, lvl: 6, cost: 1.2 }];
const SHELF_LV = [{ mult: 1 }, { mult: 1.6, lvl: 4, cost: 0.6 }, { mult: 2.4, lvl: 8, cost: 1.2 }];
const CLS_NAME = { amb: 'Droog', cool: 'Gekoeld', frz: 'Diepvries' };
const BASE_CAP = { amb: 100, cool: 0, frz: 0 };

/* Meubilair. kind: shelf | kassa | store | deco. zone: floor | mag */
const FURN = {
  schap_s:   { name: 'Schap droge waren', w: 1, h: 1, cost: 130, kind: 'shelf', disp: 'schap', slots: 1, cap: 30, zone: 'floor', lvl: 1, grp: 'winkel', desc: 'Eén product, 30 stuks. Voor snacks, huishoudelijk, verzorging en seizoensproducten. Later uit te breiden.' },
  drankrek:  { name: 'Drankenschap', w: 1, h: 1, cost: 140, kind: 'shelf', disp: 'drank', slots: 1, cap: 30, zone: 'floor', lvl: 1, grp: 'winkel', desc: 'Eén product, 30 stuks. Voor water, fris, sap, koffie, thee en bier. Later uit te breiden.' },
  broodmand: { name: 'Broodschap', w: 1, h: 1, cost: 120, kind: 'shelf', disp: 'brood', slots: 1, cap: 24, zone: 'floor', lvl: 1, grp: 'winkel', desc: 'Eén product, 24 stuks. Voor brood en gebak. Later uit te breiden.' },
  schap:     { old: true, name: 'Middelgroot schap', w: 1, h: 2, cost: 240, kind: 'shelf', disp: 'schap', slots: 2, cap: 30, zone: 'floor', lvl: 2, grp: 'winkel', desc: '2 vakken × 30 stuks.' },
  schap_l:   { old: true, name: 'Groot schap', w: 1, h: 3, cost: 520, kind: 'shelf', disp: 'schap', slots: 4, cap: 36, zone: 'floor', lvl: 5, grp: 'winkel', desc: '4 vakken × 36 stuks.' },
  kist:      { name: 'Groente- en fruitkrat', w: 1, h: 1, cost: 100, kind: 'shelf', disp: 'kraam', slots: 1, cap: 30, zone: 'floor', lvl: 1, grp: 'winkel', desc: 'Eén product, 30 stuks. Voor groente en fruit. Later uit te breiden.' },
  kraam:     { old: true, name: 'Groentekraam', w: 2, h: 2, cost: 380, kind: 'shelf', disp: 'kraam', slots: 4, cap: 36, zone: 'floor', lvl: 3, grp: 'winkel', desc: '4 kratten × 36 stuks onder één luifel.' },
  broodrek:  { old: true, name: 'Broodrek', w: 1, h: 2, cost: 230, kind: 'shelf', disp: 'brood', slots: 2, cap: 24, zone: 'floor', lvl: 1, grp: 'winkel', desc: '2 manden × 24 stuks voor brood en gebak.' },
  koeling_s: { name: 'Koeling', w: 1, h: 1, cost: 340, kind: 'shelf', disp: 'koel', slots: 1, cap: 28, zone: 'floor', lvl: 2, energy: 3, grp: 'winkel', desc: 'Eén product, 28 stuks. Voor zuivel en vlees. Later uit te breiden.' },
  vriezer_s: { name: 'Vrieskist', w: 1, h: 1, cost: 420, kind: 'shelf', disp: 'vries', slots: 1, cap: 28, zone: 'floor', lvl: 6, energy: 3.5, grp: 'winkel', desc: 'Eén product, 28 stuks. Voor diepvries. Later uit te breiden.' },
  koeling:   { old: true, name: 'Middelgrote koeling', w: 1, h: 2, cost: 620, kind: 'shelf', disp: 'koel', slots: 2, cap: 28, zone: 'floor', lvl: 3, energy: 5, grp: 'winkel', desc: '2 vakken × 28 stuks voor zuivel en vlees.' },
  koeling_l: { old: true, name: 'Grote koeling', w: 1, h: 3, cost: 1250, kind: 'shelf', disp: 'koel', slots: 4, cap: 32, zone: 'floor', lvl: 6, energy: 8, grp: 'winkel', desc: '4 vakken × 32 stuks.' },
  vriezer:   { old: true, name: 'Vrieskist', w: 1, h: 2, cost: 820, kind: 'shelf', disp: 'vries', slots: 3, cap: 24, zone: 'floor', lvl: 6, energy: 7, grp: 'winkel', desc: '3 vakken × 24 stuks voor diepvries.' },
  kassa:     { name: 'Kassa', w: 1, h: 2, cost: 480, kind: 'kassa', zone: 'floor', lvl: 1, energy: 1.5, grp: 'kassa', desc: 'Bemande kassa. Heeft een kassamedewerker nodig (dat mag je ook zelf zijn).' },
  zelfscan:  { name: 'Zelfscankassa', w: 1, h: 1, cost: 1400, kind: 'kassa', self: true, zone: 'floor', lvl: 7, req: 'zelfscan', energy: 2, grp: 'kassa', desc: 'Geen personeel nodig, max. 12 artikelen per klant.' },
  stelling:  { name: 'Magazijnstelling', w: 1, h: 2, cost: 190, kind: 'store', cls: 'amb', capAdd: 160, zone: 'mag', lvl: 1, grp: 'mag', desc: '+160 opslag voor droge waren, brood, groente. Later uit te breiden tot 384.' },
  koelcel:   { name: 'Koelcel', w: 2, h: 2, cost: 650, kind: 'store', cls: 'cool', capAdd: 200, zone: 'mag', lvl: 2, energy: 6, grp: 'mag', desc: '+200 gekoelde opslag. Nodig voor zuivel en vlees. Later uit te breiden tot 480.' },
  vriescel:  { name: 'Vriescel', w: 2, h: 2, cost: 900, kind: 'store', cls: 'frz', capAdd: 160, zone: 'mag', lvl: 6, energy: 8, grp: 'mag', desc: '+160 diepvriesopslag. Later uit te breiden tot 384.' },
  plant:     { name: 'Plant', w: 1, h: 1, cost: 70, kind: 'deco', appeal: 2, zone: 'floor', lvl: 1, grp: 'deco', desc: 'Sfeer +2. Klanten voelen zich prettiger.' },
  bak:       { name: 'Prullenbak', w: 1, h: 1, cost: 50, kind: 'deco', appeal: 0.5, clean: 1, zone: 'floor', lvl: 1, grp: 'deco', desc: 'Minder rommel op de vloer.' },
  lamp:      { name: 'Sfeerverlichting', w: 1, h: 1, cost: 110, kind: 'deco', appeal: 2.5, walk: true, zone: 'floor', lvl: 4, energy: 0.8, grp: 'deco', desc: 'Hanglamp: sfeer +2,5. Klanten kunnen eronderdoor lopen.' },
  bord:      { name: 'Reclamebord', w: 1, h: 1, cost: 150, kind: 'deco', appeal: 3, zone: 'floor', lvl: 4, grp: 'deco', desc: 'Sfeer +3.' },
  promo:     { name: 'Reuzenproduct', w: 1, h: 1, cost: 350, kind: 'deco', appeal: 2, zone: 'floor', lvl: 3, grp: 'deco', desc: 'Een reusachtige banaan, kaas of fles als blikvanger. Klik erop en kies het product: dat verkoopt 35% beter. Sfeer +2.' },
  seizoen:   { name: 'Seizoensdecoratie', w: 1, h: 1, cost: 260, kind: 'deco', appeal: 3, zone: 'floor', lvl: 3, grp: 'deco', desc: 'Verandert mee met het seizoen: paastakken, strandparasol, pompoenen of een kerstboom. Seizoensproducten verkopen 30% beter, en gewone producten die in dit seizoen goed lopen 15% beter. Sfeer +3.' }
};
const FURN_GROUPS = [
  { id: 'winkel', name: 'Schappen, kratten & koelingen' },
  { id: 'kassa', name: "Kassa's" },
  { id: 'mag', name: 'Magazijn' },
  { id: 'deco', name: 'Decoratie & verlichting' }
];

const SUPPLIERS = [
  { id: 'std', name: 'Van Dijk Groothandel', short: 'Van Dijk', icon: '🚚', mult: 1, fee: 15, fast: false, lvl: 1, desc: 'Standaardprijs. Vóór 08:00 besteld: om 09:00 binnen. Tussen 08:00 en 11:00 besteld: drie uur later. Daarna: morgen 07:00.' },
  { id: 'spoed', name: 'FlitsBezorgd (spoed)', short: 'Spoed', icon: '⚡', mult: 1.3, fee: 30, fast: true, lvl: 1, desc: 'Binnen 45 minuten geleverd, maar 30% duurder. Voor noodgevallen.' },
  { id: 'plus', name: 'Groothandel Plus', short: 'Plus', icon: '🏭', mult: 0.88, fee: 20, fast: false, lvl: 6, contract: 3000, desc: '12% goedkoper inkopen. Zelfde levertijd als standaard.' },
  { id: 'premium', name: 'Premium Vers', short: 'Premium', icon: '🌿', mult: 0.94, fee: 25, fast: false, lvl: 10, contract: 7000, lifeBonus: 1.5, desc: '6% goedkoper én 50% langer houdbaar.' }
];
const SUP = {}; SUPPLIERS.forEach(s => SUP[s.id] = s);

const UPGRADES = [
  { id: 'order1', name: 'Bestelcapaciteit I', icon: '🚚', cost: 900, lvl: 3, desc: 'Bestel tot 1.200 stuks per dag (nu 600).' },
  { id: 'order2', name: 'Bestelcapaciteit II', icon: '🚚', cost: 2800, lvl: 6, req: 'order1', desc: 'Bestel tot 2.400 stuks per dag.' },
  { id: 'order3', name: 'Bestelcapaciteit III', icon: '🚛', cost: 7500, lvl: 10, req: 'order2', desc: 'Bestel tot 4.800 stuks per dag.' },
  { id: 'laat', name: 'Avondopenstelling', icon: '🌙', cost: 1200, lvl: 4, desc: 'Je mag open blijven tot 22:00 (stel in bij Openingstijden).' },
  { id: 'train1', name: 'Personeelsopleiding I', icon: '🎓', cost: 1500, lvl: 4, desc: 'Alle medewerkers werken 10% sneller en doen sneller ervaring op.' },
  { id: 'train2', name: 'Personeelsopleiding II', icon: '🎓', cost: 4500, lvl: 8, req: 'train1', desc: 'Alle medewerkers werken 20% sneller.' },
  { id: 'kantine', name: 'Personeelskantine', icon: '☕', cost: 2000, lvl: 5, desc: 'Medewerkers raken minder snel moe, herstellen sneller en zijn tevredener.' },
  { id: 'manden', name: 'Grote winkelmanden', icon: '🧺', cost: 500, lvl: 3, desc: 'Klanten beginnen met een handmandje (hooguit 4 verschillende producten). Met grote rolmanden nemen ze er tot 8 mee.' },
  { id: 'karren', name: 'Winkelwagens', icon: '🛒', cost: 2200, lvl: 6, req: 'manden', desc: 'Echte winkelwagens: klanten doen hun hele weekboodschappen, tot wel 16 verschillende producten.' },
  { id: 'mat', name: 'Deurmat', icon: '🚪', cost: 150, lvl: 2, desc: 'Een stevige mat bij de ingang: op regendagen komt er veel minder modder de winkel in.' },
  { id: 'muziek', name: 'Achtergrondmuziek', icon: '🎵', cost: 900, lvl: 3, desc: 'Een rustig muziekje in de winkel. Klanten hebben meer geduld in de rij. Het muziekje zelf kun je onder Opties uitzetten.' },
  { id: 'neon', name: 'Lichtreclame', icon: '💡', cost: 1800, lvl: 4, desc: 'Neonverlichting op de gevel trekt voorbijgangers naar binnen: 8% meer bezoekers, na 17:00 zelfs 20%.' },
  { id: 'snelkassa', name: 'Snelle scanners', icon: '📠', cost: 2500, lvl: 5, desc: "Alle kassa's rekenen 25% sneller af." },
  { id: 'autoorder', name: 'Digitaal voorraadsysteem', icon: '💻', cost: 3000, lvl: 5, desc: "Laat producten 's nachts automatisch bijbestellen (vinkje per product bij Bestellen)." },
  { id: 'eco', name: 'Energiezuinige koeling', icon: '🍃', cost: 2600, lvl: 6, desc: '30% lagere energiekosten en koelingen vallen minder vaak uit.' },
  { id: 'camera', name: "Beveiligingscamera's", icon: '📹', cost: 2000, lvl: 4, desc: "Schrikt af: 60% minder winkeldieven. De camera's markeren een dief rood zodra hij iets in zijn kar legt, zodat je hem de hele tijd kunt volgen." },
  { id: 'reno1', name: 'Renovatie: houten vloer', icon: '🏠', cost: 3500, lvl: 5, desc: 'Nieuwe vloer in de winkel. Sfeer +8.' },
  { id: 'hoogbouw', name: 'Hoogbouwstellingen', icon: '🏗️', cost: 4000, lvl: 7, desc: 'Groter magazijn: alle stellingen, koel- en vriescellen bergen 50% meer op.' },
  { id: 'zelfscan', name: 'Zelfscan-technologie', icon: '🤖', cost: 4000, lvl: 7, desc: "Speelt zelfscankassa's vrij in het bouwmenu." },
  { id: 'reno2', name: 'Renovatie: luxe uitstraling', icon: '💎', cost: 10000, lvl: 10, req: 'reno1', desc: 'Marmeren vloer, sfeer +10 extra. Klanten accepteren hogere prijzen en wachten langer.' }
];
const UPG = {}; UPGRADES.forEach(u => UPG[u.id] = u);

const CAMPAIGNS = [
  { id: 'actie', name: 'Kortingsactie', icon: '🏷️', cost: 120, days: 1, boost: 0.2, lvl: 2, cat: true, desc: 'Eén categorie 20% goedkoper: veel meer vraag naar die producten en +20% bezoekers. Let op je marge!' },
  { id: 'folder', name: 'Huis-aan-huisfolder', icon: '📰', cost: 180, days: 2, boost: 0.2, lvl: 2, desc: '+20% bezoekers gedurende 2 dagen.' },
  { id: 'social', name: 'Sociale-mediacampagne', icon: '📱', cost: 420, days: 3, boost: 0.3, lvl: 4, desc: '+30% bezoekers gedurende 3 dagen.' },
  { id: 'radio', name: 'Radioreclame', icon: '📻', cost: 1100, days: 3, boost: 0.6, lvl: 7, desc: '+60% bezoekers gedurende 3 dagen.' }
];
const CAMP = {}; CAMPAIGNS.forEach(c => CAMP[c.id] = c);

const ROLES = {
  kassa:   { name: 'Kassamedewerker', icon: '🧾', base: 58, color: '#e94f64', desc: "Bedient een bemande kassa." },
  vak:     { name: 'Vakvuller', icon: '📦', base: 52, color: '#3b8fe0', desc: 'Vult schappen bij vanuit het magazijn.' },
  mag:     { name: 'Magazijnmedewerker', icon: '🚚', base: 54, color: '#e39a2d', desc: 'Lost leveringen en helpt met vakkenvullen.' },
  schoon:  { name: 'Schoonmaker', icon: '🧹', base: 46, color: '#35b58a', desc: 'Ruimt rommel en vlekken op.' },
  bewaker: { name: 'Beveiliger', icon: '🛡️', base: 56, color: '#3a4a6b', lvl: 3, desc: 'Loopt wacht bij de uitgang en houdt winkeldieven staande die zonder betalen weglopen.' },
  manager: { name: 'Manager', icon: '👔', base: 105, color: '#5b4bc4', desc: 'Al het personeel werkt 12% sneller en is tevredener. Halveert boetes.' }
};
const ROLE_ORDER = ['kassa', 'vak', 'mag', 'schoon', 'bewaker', 'manager'];

const NAMES = ['Sanne', 'Daan', 'Emma', 'Lars', 'Fleur', 'Bram', 'Lotte', 'Sem', 'Noor', 'Finn', 'Iris', 'Ruben', 'Eva', 'Thijs', 'Julia', 'Jesse', 'Mila', 'Stijn', 'Roos', 'Luuk', 'Femke', 'Niels', 'Anouk', 'Joris', 'Yara', 'Mees', 'Sara', 'Koen', 'Lieke', 'Tim', 'Amira', 'Hugo', 'Naomi', 'Wout', 'Esra', 'Gijs', 'Maud', 'Pim', 'Zoë', 'Jelle'];
const SKINS = ['#f6d3b3', '#eebf98', '#d9a070', '#b9794c', '#8c5a3a', '#f9dcc4'];
const HAIRS = ['#2b2118', '#5a3a22', '#8a5a2b', '#c99a4a', '#d8c08a', '#3a3a3f', '#a23b2a', '#e7e2da'];
const SHIRTS = ['#e85d75', '#4aa3df', '#f2a73b', '#5cc48d', '#9b7be8', '#f07c4a', '#3fb7b0', '#d8669d', '#7c8ea8', '#e2c23f', '#5a7de0', '#b85c5c'];

/* Reden-labels voor klantfeedback */
const REASONS = {
  uit: { t: 'Product uitverkocht', icon: '❌' },
  assort: { t: 'Niet in het assortiment', icon: '❓' },
  duur: { t: 'Te duur', icon: '💸' },
  wachtrij: { t: 'Te lange wachtrij', icon: '⏳' },
  vies: { t: 'Rommelige winkel', icon: '🧹' },
  niets: { t: 'Niets kunnen kopen', icon: '🛒' },
  geenkassa: { t: 'Geen kassa open', icon: '🚫' },
  route: { t: 'Schap niet bereikbaar', icon: '🚧' },
  beschuldigd: { t: 'Onterecht beschuldigd van diefstal', icon: '🚨' }
};

/* Missies: prog() geeft de voortgang, goal het doel. Beloning: cash / rep / xp */
const hired = () => S.staff.filter(e => !e.owner).length;
const bestRevNow = () => Math.max(S.stats.bestRev, S.today.rev);
const MISSIONS = [
  { id: 'm_fill', icon: '📦', text: 'Vul een schap of krat bij uit het magazijn (klik erop → Bijvullen)', goal: 1, prog: () => S.stats.restocks, rw: { cash: 40 } },
  { id: 'm_day1', icon: '☀️', text: 'Draai je eerste dag en sluit af', goal: 1, prog: () => S.history.length, rw: { cash: 60, xp: 40 } },
  { id: 'm_order', icon: '🚚', text: 'Plaats een bestelling bij een leverancier', goal: 1, prog: () => S.stats.orders, rw: { cash: 40 } },
  { id: 'm_rev250', icon: '💶', text: 'Haal € 250 omzet op één dag', goal: 250, prog: bestRevNow, rw: { cash: 80 }, money: true },
  { id: 'm_kiosk', icon: '🏠', text: 'Groei van marktkraam naar kiosk', goal: 1, prog: () => S.expansion, rw: { cash: 150, rep: 2 } },
  { id: 'm_prod8', icon: '🧺', text: 'Voer 8 verschillende producten', goal: 8, prog: () => carriedSet().size, rw: { cash: 120, xp: 80 } },
  { id: 'm_brood', icon: '🥖', text: 'Verkoop 200 broodproducten', goal: 200, prog: () => S.stats.soldCat.brood || 0, rw: { cash: 150, xp: 100 } },
  { id: 'm_hire1', icon: '🤝', text: 'Neem je eerste medewerker aan', goal: 1, prog: hired, rw: { cash: 100 } },
  { id: 'm_rev600', icon: '💶', text: 'Haal € 600 omzet op één dag', goal: 600, prog: bestRevNow, rw: { cash: 150, rep: 2 }, money: true },
  { id: 'm_winkel', icon: '🏡', text: 'Open een echte buurtwinkel', goal: 2, prog: () => S.expansion, rw: { cash: 300, rep: 2 } },
  { id: 'm_sat80', icon: '🙂', text: 'Sluit een dag af met minstens 80% klanttevredenheid (min. 40 klanten)', goal: 80, prog: () => S.stats.bestSat, rw: { rep: 3, cash: 150 } },
  { id: 'm_zuivel', icon: '🥛', text: 'Ontwikkel de zuivelafdeling: 4 verschillende zuivelproducten in de koeling', goal: 4, prog: () => carriedInCat('zuivel'), rw: { cash: 300, xp: 150 } },
  { id: 'm_profit', icon: '📈', text: 'Maak € 250 winst op één dag', goal: 250, prog: () => S.stats.bestProfit, rw: { cash: 200, xp: 150 }, money: true },
  { id: 'm_deco', icon: '🌿', text: 'Plaats 5 decoraties of lampen', goal: 5, prog: () => S.objs.filter(o => FURN[o.type].kind === 'deco').length, rw: { rep: 3, xp: 100 } },
  { id: 'm_thief', icon: '🚨', text: 'Betrap 5 winkeldieven (capuchon + zonnebril, loopt met een volle kar langs de kassa)', goal: 5, prog: () => S.stats.caught || 0, rw: { cash: 300, rep: 3 } },
  { id: 'm_cust1000', icon: '👥', text: 'Help in totaal 1.500 klanten', goal: 1500, prog: () => S.stats.customers, rw: { cash: 400, rep: 3 } },
  { id: 'm_rev1500', icon: '💰', text: 'Haal € 1.500 omzet op één dag', goal: 1500, prog: bestRevNow, rw: { cash: 400, rep: 3 }, money: true },
  { id: 'm_buurtsuper', icon: '🏪', text: 'Bouw uit tot buurtsuper', goal: 3, prog: () => S.expansion, rw: { cash: 500, rep: 3 } },
  { id: 'm_kassa3', icon: '🧾', text: "Heb 3 kassa's in de winkel", goal: 3, prog: () => countKassas(), rw: { cash: 300, xp: 200 } },
  { id: 'm_streak5', icon: '📅', text: 'Maak 5 dagen achter elkaar winst', goal: 5, prog: () => S.stats.streak || 0, rw: { cash: 500, xp: 250 } },
  { id: 'm_sat85', icon: '😊', text: 'Sluit een dag af met minstens 85% klanttevredenheid (min. 40 klanten). Tip: sfeer (planten, lampen, renovatie), volle schappen en een schone vloer', goal: 85, prog: () => S.stats.bestSat, rw: { rep: 5, cash: 400 } },
  { id: 'm_cats6', icon: '🛒', text: 'Verkoop producten uit 6 categorieën op één dag', goal: 6, prog: () => Math.max(S.stats.bestCats || 0, Object.keys(S.today.soldCat).length), rw: { cash: 500, xp: 250 } },
  { id: 'm_agf', icon: '🥕', text: 'Verkoop 3.000 stuks groente en fruit', goal: 3000, prog: () => S.stats.soldCat.agf || 0, rw: { cash: 500, xp: 250 } },
  { id: 'm_staff6', icon: '👥', text: 'Heb 6 medewerkers in dienst', goal: 6, prog: hired, rw: { cash: 600, xp: 250 } },
  { id: 'm_super', icon: '🛒', text: 'Open een volwaardige supermarkt', goal: 4, prog: () => S.expansion, rw: { cash: 1000, rep: 4 } },
  { id: 'm_profit600', icon: '📈', text: 'Maak € 700 winst op één dag', goal: 700, prog: () => S.stats.bestProfit, rw: { cash: 600, xp: 300 }, money: true },
  { id: 'm_rev3000', icon: '🤑', text: 'Haal € 3.500 omzet op één dag', goal: 3500, prog: bestRevNow, rw: { cash: 900, rep: 4 }, money: true },
  { id: 'm_vries', icon: '🧊', text: 'Ontwikkel de diepvriesafdeling: 4 verschillende diepvriesproducten', goal: 4, prog: () => carriedInCat('vries'), rw: { cash: 800, xp: 400 } },
  { id: 'm_cust8000', icon: '👥', text: 'Help in totaal 8.000 klanten', goal: 8000, prog: () => S.stats.customers, rw: { cash: 1200, rep: 4 } },
  { id: 'm_kassa5', icon: '🏪', text: "Heb vijf kassa's in de winkel", goal: 5, prog: () => countKassas(), rw: { cash: 900, xp: 400 } },
  { id: 'm_streak14', icon: '🗓️', text: 'Maak 14 dagen achter elkaar winst', goal: 14, prog: () => S.stats.streak || 0, rw: { cash: 1500, rep: 4 } },
  { id: 'm_staff10', icon: '👔', text: 'Heb tien medewerkers in dienst', goal: 10, prog: hired, rw: { cash: 1200, rep: 4 } },
  { id: 'm_rep90', icon: '🏆', text: 'Bereik een reputatie van 90', goal: 90, prog: () => Math.floor(S.rep), rw: { cash: 1500 } },
  { id: 'm_lvl10', icon: '👑', text: 'Bereik winkelniveau 10', goal: 10, prog: () => S.level, rw: { cash: 2000, rep: 4 } },
  { id: 'm_profit1500', icon: '📊', text: 'Maak € 2.000 winst op één dag', goal: 2000, prog: () => S.stats.bestProfit, rw: { cash: 2000, xp: 500 }, money: true },
  { id: 'm_prod40', icon: '🧺', text: 'Voer 40 verschillende producten', goal: 40, prog: () => carriedSet().size, rw: { cash: 2000, xp: 500 } },
  { id: 'm_sat90', icon: '🤩', text: 'Sluit een drukke dag af met minstens 90% klanttevredenheid (min. 200 klanten)', goal: 90, prog: () => S.stats.bestSatBig || 0, rw: { rep: 5, cash: 2500 } },
  { id: 'm_rev8000', icon: '💎', text: 'Haal € 8.000 omzet op één dag', goal: 8000, prog: bestRevNow, rw: { cash: 4000 }, money: true },
  { id: 'm_cust30000', icon: '🌍', text: 'Help in totaal 30.000 klanten', goal: 30000, prog: () => S.stats.customers, rw: { cash: 5000, rep: 5 } },
  { id: 'm_max', icon: '🌆', text: 'Bouw uit tot hypermarkt, het grootste formaat', goal: 8, prog: () => S.expansion, rw: { cash: 8000 } },
  { id: 'm_rev15000', icon: '🏅', text: 'Haal € 15.000 omzet op één dag', goal: 15000, prog: bestRevNow, rw: { cash: 10000 }, money: true }
];

/* Gebeurtenissen. fc = wordt een dag van tevoren aangekondigd */
const EVDEF = {
  hype:       { name: 'Producthype', icon: '🔥', fc: true, good: true, desc: e => `${PROD[e.pid].icon} ${PROD[e.pid].name} is razend populair: 3× zoveel vraag.` },
  buurt:      { name: 'Buurtfeest', icon: '🎉', fc: true, good: true, desc: () => 'Feest in de wijk: 25% meer bezoekers.' },
  feestdag:   { name: 'Feestdag', icon: '🎊', fc: true, good: true, desc: () => 'Iedereen doet extra boodschappen: 45% meer bezoekers.' },
  hitte:      { name: 'Hittegolf', icon: '🌡️', fc: true, good: true, desc: () => 'Dranken verkopen 2× zo goed, ijs zelfs 2,5×.' },
  regen:      { name: 'Regendag', icon: '🌧️', fc: true, desc: () => 'Slecht weer: 25% minder bezoekers, en met al die natte schoenen wordt de vloer veel sneller vies.' },
  sneeuw:     { name: 'Sneeuwdag', icon: '🌨️', fc: true, desc: () => 'Het sneeuwt: 25% minder bezoekers, en met al die natte schoenen wordt de vloer veel sneller vies.' },
  concurrent: { name: 'Actie bij de concurrent', icon: '🏪', fc: true, desc: () => 'De concurrent stunt met prijzen: 18% minder bezoekers.' },
  vertraging: { name: 'Leverancier vertraagd', icon: '🚛', desc: () => 'Standaardleveringen komen vandaag 3 uur later.' },
  ziek:       { name: 'Ziekmelding', icon: '🤒', desc: e => `${e.who} heeft zich ziek gemeld en werkt vandaag niet.` },
  storing:    { name: 'Koeling defect', icon: '🧊', desc: () => 'Een koeling is uitgevallen! Klik erop om te repareren, anders bederft de inhoud.' },
  controle:   { name: 'Onverwachte controle', icon: '🕵️', desc: () => 'De voedselinspectie komt langs.' },
  terugroep:  { name: 'Terugroepactie', icon: '⚠️', desc: e => `${PROD[e.pid].icon} ${PROD[e.pid].name} wordt teruggeroepen door de fabrikant.` },
  stroom:     { name: 'Stroomstoring', icon: '⚡', desc: () => "Zelfscankassa's liggen plat, bemande kassa's werken half zo snel." },
  lekkage:    { name: 'Omgevallen pallet', icon: '💦', desc: () => 'Overal rommel in de winkel. Snel opruimen!' }
};
