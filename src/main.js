// Écrans, commandes tactiles et clavier, boucle de jeu.
import { Game } from './game.js';
import { LEVELS } from './levels.js';
import { ITEMS, POCKETS } from './items.js';
import { moteur, icone, visage, frimousse, vignette } from './studio.js';
import { Vue } from './vue.js';
import { affiche } from './affiche.js';
import { Sound } from './audio.js';

const $ = (id) => document.getElementById(id);
const app = $('app'), sheet = $('sheet'), card = $('card');
const KEY = 'encore-une';
const save = { stars: {}, best: {}, sound: true, retro: false, seen: false };
try { Object.assign(save, JSON.parse(localStorage.getItem(KEY)) || {}); } catch { /* pas de stockage : on joue quand même */ }
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* idem */ } };

try { moteur(); } catch (e) {
  $('title').insertAdjacentHTML('beforeend', '<p class="panne" role="alert">Ce téléphone ou ce navigateur ne sait pas afficher la 3D (WebGL). Essaie avec une version récente de Chrome, Firefox ou Safari.</p>');
  throw e;
}
const gl = moteur().domElement;
$('poster').append(gl);

const icons = Object.fromEntries(Object.keys(ITEMS).map((k) => [k, icone(k)]));
icons.flaque = icone('flaque');
const sound = new Sound();
sound.on = save.sound;
const view = new Vue($('view'));
view.retro = save.retro;
let game = null, levelIndex = 0, paused = false, tuto = -1, hintLeft = 0;
const input = { dir: 0, jump: false };
const keys = new Set();

// --- petits éléments ------------------------------------------------------
const nf = new Intl.NumberFormat('fr-FR');
const STAR = '<path d="m12 2 3 6.6 7 .8-5.2 4.8 1.4 7L12 17.7l-6.200 3.500 1.400-7L2 9.400l7-.8z"/>';
const star = (on) => `<svg class="star${on ? ' on' : ''}" viewBox="0 0 24 24" aria-hidden="true">${STAR}</svg>`;
const stars = (id) => { const s = save.stars[id] || []; return `<span class="stars" role="img" aria-label="${s.filter(Boolean).length} étoiles sur 3">${[0, 1, 2].map((i) => star(s[i])).join('')}</span>`; };
const clock = (t) => `${Math.floor(Math.ceil(t) / 60)}:${String(Math.ceil(t) % 60).padStart(2, '0')}`;
const unlocked = (i) => i === 0 || LEVELS[i].id === 'libre' || !!save.stars[LEVELS[i - 1].id]?.[0];

for (let i = 0; i < 3; i++) $('lives').append(frimousse(96, 108));
const rageFace = document.createElement('canvas');
rageFace.width = 144; rageFace.height = 160;
$('rage').querySelector('b').append(rageFace);

$('pockets').innerHTML = Array.from({ length: POCKETS }, (_, i) => `<button data-i="${i}"><small>${(i + 1) % 10}</small></button>`).join('');
const pocketEls = [...$('pockets').children];

// --- panneaux -------------------------------------------------------------
let sheetBack = null;
function open(html, back) {
  card.innerHTML = html;
  sheet.hidden = false;
  sheetBack = back || null;
  card.scrollTop = 0;
  card.focus({ preventScroll: true });
}
function close() { sheet.hidden = true; sheetBack = null; }
sheet.addEventListener('click', (e) => {
  if (e.target === sheet && sheetBack) return sheetBack();
  const b = e.target.closest('[data-do]');
  if (!b) return;
  sound.play({ type: 'tap' });
  DO[b.dataset.do](b.dataset.arg);
});
const DO = {
  close,
  home,
  resume,
  retry: () => start(levelIndex),
  start: (i) => start(Number(i)),
  brief: (i) => brief(Number(i)),
  levels: () => levels(),
  toggle: (k) => { toggle(k); pauseSheet(); },
};

function levels() {
  open(`<h2>Le week-end</h2><ul>${LEVELS.map((l, i) => `<li><button class="level" data-do="brief" data-arg="${i}" ${unlocked(i) ? '' : 'disabled'}><canvas data-l="${i}" width="312" height="198"></canvas><span>${l.day}<b>${l.name}</b>${
    !unlocked(i) ? 'Réussis d’abord le niveau précédent' : l.time ? stars(l.id) : save.best[l.id] ? `Record : ${nf.format(save.best[l.id])}` : 'La maison entière, comme en 1986'}</span></button></li>`).join('')}</ul><div class="btns"><button class="btn" data-do="close">Retour</button></div>`, close);
  for (const cv of card.querySelectorAll('canvas')) cv.getContext('2d').drawImage(vignette(LEVELS[cv.dataset.l], view.xmas), 0, 0);
}

function brief(i) {
  const l = LEVELS[i];
  open(`<div><p>${l.day}</p><h2>${l.name}</h2></div>${l.time
    ? `<ul class="goals"><li>${star(1)}<span>Marque ${nf.format(l.target)} points en ${clock(l.time)}</span></li><li>${star(1)}<span>${l.dare}</span></li><li>${star(1)}<span>Ne te fais jamais attraper</span></li></ul>`
    : '<p>Pas de chronomètre : tiens le plus longtemps possible dans les 30 pièces. Au bout de trois fois, c’est au lit ! Alfred court de plus en plus vite.</p>'}
    <h3>Dans la maison</h3><div class="tally">${Object.entries(l.items).map(([k, n]) => `<div><img src="${icons[k]}" alt="${ITEMS[k].n}">${n}</div>`).join('')}</div>
    <div class="btns"><button class="btn" data-do="levels">Retour</button><button class="btn red" data-do="start" data-arg="${i}">C’est parti !</button></div>`, levels);
}

function help() {
  open(`<h2>Les farces</h2><p class="note">Touche une pièce et Valentin y va. Touche une poche pour poser ou lancer l’objet. Tant qu’Alfred est rouge, chaque nouvelle farce vaut plus cher : x2, x3, jusqu’à x5. S’il t’attrape, il vide tes poches.</p>
    <ul class="farces">${Object.entries(ITEMS).map(([k, m]) => `<li><img src="${icons[k]}" alt=""><p><b>${m.n}</b> <em>${m.pts} pts</em><br>${m.how}</p></li>`).join('')}</ul>
    <h3>Pour t’échapper</h3><p class="note">Prends un escalier (les portes rouges), glisse-toi dans une armoire quand il ne te voit pas, et saute par-dessus tes propres pièges. Si Alfred te voit poser un piège, il le confisque.</p>
    <p class="note">Au clavier : flèches, Espace pour sauter, Entrée pour agir, 1 à 0 pour les poches.</p>
    <div class="btns"><button class="btn red" data-do="close">Compris</button></div>`, close);
}

function about() {
  open(`<h2>Il était une fois ONE</h2>
    <p class="note">En 1986, sur Amstrad CPC, le jeune Valentin profitait de l’absence de ses parents pour en faire voir de toutes les couleurs à Alfred Martinien. Trente pièces, dix poches, des peaux de banane, des seaux d’eau, et un Alfred qui devenait rouge de colère.</p>
    <p class="note">ONE a été écrit par Gil Espeche chez EH Services, le futur Titus. Ce jeu-ci est un hommage : tout le code, les modèles 3D et les sons ont été refaits. Rien ne vient de l’original.</p>
    <p class="note">Musique : « Dans l’antre du roi de la montagne », Edvard Grieg. Polices : Spicy Rice et Grandstander (licence OFL). Moteur 3D : three.js (licence MIT).</p>
    <div class="btns"><button class="btn red" data-do="close">Fermer</button></div>`, close);
}

function pauseSheet() {
  open(`<h2>Pause</h2><p>${LEVELS[levelIndex].time ? `Objectif : ${nf.format(LEVELS[levelIndex].target)} points. Défi : ${LEVELS[levelIndex].dare.toLowerCase()}.` : 'Alfred en profite pour souffler.'}</p>
    <div class="btns"><button class="btn small" data-do="toggle" data-arg="sound">Son : ${save.sound ? 'oui' : 'non'}</button><button class="btn small" data-do="toggle" data-arg="retro">Pixels 1986 : ${save.retro ? 'oui' : 'non'}</button></div>
    <div class="btns"><button class="btn" data-do="home">Accueil</button><button class="btn" data-do="retry">Recommencer</button></div><div class="btns"><button class="btn red" data-do="resume">Reprendre</button></div>`, resume);
}

function results() {
  const l = LEVELS[levelIndex], g = game;
  const record = g.score > (save.best[l.id] || 0);
  if (record) save.best[l.id] = g.score;
  if (l.time) { const old = save.stars[l.id] || []; save.stars[l.id] = [0, 1, 2].map((i) => !!(old[i] || g.stars[i])); }
  store();
  const next = levelIndex + 1 < LEVELS.length && unlocked(levelIndex + 1);
  const title = !l.time ? 'Au lit !' : g.over === 'win' ? (g.lives > 0 ? 'Ni vu, ni connu !' : 'Au lit… mais bien joué !') : g.lives > 0 ? 'Pas assez de bêtises !' : 'Au lit !';
  const tricks = Object.entries(g.stats).sort((a, b) => b[1] - a[1]);
  open(`<h2>${title}</h2><div><p class="bigscore">${nf.format(g.score)}</p><p>${record && g.score ? 'Nouveau record !' : `Record : ${nf.format(save.best[l.id] || 0)}.`}${g.bestChain > 1 ? ` Ta plus belle série : ${g.bestChain} farces.` : ''}</p></div>
    ${l.time ? `<ul class="goals"><li>${star(g.stars[0])}<span>${nf.format(l.target)} points</span></li><li>${star(g.stars[1])}<span>${l.dare}</span></li><li>${star(g.stars[2])}<span>${g.caught ? `Attrapé ${g.caught} fois` : 'Jamais attrapé'}</span></li></ul>` : ''}
    ${tricks.length ? `<div class="tally">${tricks.map(([k, n]) => `<div><img src="${icons[k]}" alt="">${n}</div>`).join('')}</div>` : '<p>Alfred a passé une excellente soirée.</p>'}
    <div class="btns"><button class="btn" data-do="home">Accueil</button><button class="btn${next && l.time ? '' : ' red'}" data-do="retry">Rejouer</button></div>${next && l.time ? `<div class="btns"><button class="btn red" data-do="brief" data-arg="${levelIndex + 1}">Niveau suivant</button></div>` : ''}`);
}

// --- déroulement ----------------------------------------------------------
function home() {
  game = null; close(); app.dataset.screen = 'title'; $('poster').append(gl); sound.setMode('title'); refreshToggles();
}
function start(i) {
  levelIndex = i;
  game = new Game(LEVELS[i], (Math.random() * 1e9) | 0);
  close();
  app.dataset.screen = 'game';
  $('stage').prepend(gl);
  view.reset(game);
  paused = false; hud.score = -1; hud.pockets = ''; hud.lives = -1;
  input.dir = 0; keys.clear();
  sound.setMode('sneak');
  hint('');
  tuto = LEVELS[i].tuto && !save.seen ? 0 : -1;
}
function pause() { if (!game || game.over || paused) return; paused = true; sound.setMode('off'); pauseSheet(); }
function resume() { paused = false; close(); }

function toggle(k) {
  save[k] = !save[k]; store();
  if (k === 'sound') sound.setOn(save.sound); else view.retro = save.retro;
  refreshToggles();
}
function refreshToggles() {
  for (const b of document.querySelectorAll('[data-toggle]')) { b.setAttribute('aria-pressed', save[b.dataset.toggle]); b.querySelector('b').textContent = save[b.dataset.toggle] ? 'oui' : 'non'; }
}

// --- leçon du premier niveau ----------------------------------------------
const TUTO = [
  { say: 'Touche la peau de banane pour aller la ramasser. Les flèches marchent aussi.', until: (e) => e.type === 'pickup' && e.item === 'banane' },
  { say: 'Elle est dans ta poche ! Touche la poche pour poser la peau sur le chemin d’Alfred.', until: (e) => e.type === 'place' || e.type === 'throw' },
  { say: 'Éloigne-toi, surveille le plan en haut à gauche… et attends.', until: (e) => e.type === 'hit' },
  { say: 'Il est ROUGE ! Cours : prends une porte, ou cache-toi dans une armoire.', until: (e) => e.type === 'calm' || e.type === 'caught' },
  { say: 'Tu as compris. Refais-lui une farce pendant qu’il est rouge et les points se multiplient !', for: 6 },
];
function hint(text, d = 0) { const p = $('hint'); if (text) p.textContent = text; p.classList.toggle('off', !text); hintLeft = d; }

// --- affichage tête haute -------------------------------------------------
const hud = { score: -1, pockets: '', lives: -1, time: '', act: '', red: -1 };
const ACT = { monter: 'Monter', descendre: 'Descendre', cacher: 'Se cacher', sortir: 'Sortir', reprendre: 'Reprendre' };
function drawHud() {
  const g = game;
  if (hud.score !== g.score) { hud.score = g.score; $('score').textContent = nf.format(g.score); }
  if (hud.lives !== g.lives) { hud.lives = g.lives; [...$('lives').children].forEach((el, i) => el.classList.toggle('off', i >= g.lives)); $('lives').setAttribute('aria-label', `${g.lives} vies`); }
  const t = g.level.time ? clock(g.time) : clock(Math.floor(g.t));
  if (hud.time !== t) { hud.time = t; $('clock').textContent = t; $('clock').classList.toggle('soon', !!g.level.time && g.time <= 15); }
  const p = g.v.pockets.join();
  if (hud.pockets !== p) {
    hud.pockets = p;
    pocketEls.forEach((el, i) => {
      const k = g.v.pockets[i];
      if (el.dataset.k === (k || '')) return;
      el.dataset.k = k || '';
      el.classList.toggle('full', !!k);
      el.style.backgroundImage = k ? `url(${icons[k]})` : '';
      el.setAttribute('aria-label', `Poche ${i + 1} : ${k ? ITEMS[k].n : 'vide'}`);
    });
  }
  const c = g.context()?.k || '';
  if (hud.act !== c) { hud.act = c; $('act').disabled = !c; $('act').textContent = ACT[c] || 'Action'; }
  const red = Math.min(1, g.a.anger / 24);
  const q = Math.round(red * 100);
  if (hud.red !== q || g.a.st === 'hit' || hud.mood !== g.a.st) {
    hud.red = q; hud.mood = g.a.st;
    $('rage').querySelector('i').style.clipPath = `inset(0 ${100 - q}% 0 0 round 6px)`;
    $('rage').querySelector('b').style.left = `${q}%`;
    $('rage').setAttribute('aria-valuenow', q);
    const x = rageFace.getContext('2d');
    x.clearRect(0, 0, 144, 160);
    x.drawImage(visage(g.a.st === 'hit' ? 'choc' : g.a.anger > 0 ? 'colere' : 'calme', Math.min(1, g.a.anger / 11)), 0, 0);
  }
}

function bump(el, cls) { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }
const buzz = (p) => { try { navigator.vibrate?.(p); } catch { /* non géré */ } };

function onEvent(e) {
  sound.play(e);
  if (e.type !== 'no' && e.type !== 'over') view.on(e);
  if (e.type === 'pickup' && e.pocket != null) bump(pocketEls[e.pocket], 'new');
  if (e.type === 'no') hint(e.msg, 1.6);
  if (e.type === 'hit') buzz(40);
  if (e.type === 'caught') buzz([60, 40, 60, 40, 120]);
  if (e.type === 'over') { sound.setMode('off'); setTimeout(() => { if (game?.over) results(); }, 700); }
  if (tuto >= 0 && TUTO[tuto].until?.(e)) { tuto++; hint(''); }
}

// --- commandes ------------------------------------------------------------
function usePocket(i) {
  if (!game || paused || game.over) return;
  if (!game.use(i) && game.v.pockets[i]) bump(pocketEls[i], 'no');
}
const pad = $('pad');
let padId = null;
const padDir = (e) => { const r = pad.getBoundingClientRect(); input.dir = e.clientX < r.left + r.width / 2 ? -1 : 1; padShow(); };
const padShow = () => { $('left').classList.toggle('down', input.dir < 0); $('right').classList.toggle('down', input.dir > 0); };
pad.addEventListener('pointerdown', (e) => { e.preventDefault(); padId = e.pointerId; try { pad.setPointerCapture(padId); } catch { /* pointeur déjà levé */ } padDir(e); });
pad.addEventListener('pointermove', (e) => { if (e.pointerId === padId) padDir(e); });
for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(t, (e) => { if (e.pointerId === padId) { padId = null; input.dir = 0; padShow(); } });
$('jump').addEventListener('pointerdown', (e) => { e.preventDefault(); input.jump = true; });
$('act').addEventListener('pointerdown', (e) => { e.preventDefault(); if (game && !paused) game.action(); });
$('pockets').addEventListener('pointerdown', (e) => { const b = e.target.closest('button'); if (b) { e.preventDefault(); usePocket(Number(b.dataset.i)); } });
$('view').addEventListener('pointerdown', (e) => {
  if (!game || paused || game.over) return;
  const r = $('view').getBoundingClientRect();
  const p = view.pick(e.clientX - r.left, e.clientY - r.top);
  game.goTo(p.x, p.f);
});
document.addEventListener('contextmenu', (e) => { if (e.target.closest('#game')) e.preventDefault(); });
document.addEventListener('gesturestart', (e) => e.preventDefault());

const keyDir = () => { input.dir = (keys.has('ArrowRight') || keys.has('KeyD') ? 1 : 0) - (keys.has('ArrowLeft') || keys.has('KeyA') ? 1 : 0); padShow(); };
addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !sheet.hidden && sheetBack) return sheetBack();
  if (!game || !sheet.hidden || e.metaKey || e.ctrlKey) return;
  const onButton = e.target.closest?.('button');
  if (e.code === 'Escape' || e.code === 'KeyP') return pause();
  if (/^(Digit|Numpad)\d$/.test(e.code)) { if (!e.repeat) usePocket((Number(e.code.slice(-1)) + 9) % 10); return; }
  if (e.code === 'Space' || e.code === 'ArrowUp') {
    if (e.code === 'Space' && onButton) onButton.blur();
    e.preventDefault(); if (!e.repeat) input.jump = true; return;
  }
  if (e.code === 'Enter' || e.code === 'ArrowDown' || e.code === 'KeyE') { if (onButton) onButton.blur(); e.preventDefault(); if (!e.repeat && !paused) game.action(); return; }
  if (/^Arrow|^Key[AD]$/.test(e.code)) { e.preventDefault(); keys.add(e.code); keyDir(); }
});
addEventListener('keyup', (e) => { if (keys.delete(e.code)) keyDir(); });
addEventListener('blur', () => { keys.clear(); input.dir = 0; padShow(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
for (const t of ['pointerup', 'keydown']) addEventListener(t, () => sound.unlock());

$('play').onclick = () => { const i = LEVELS.findIndex((l) => l.time && !save.stars[l.id]?.[0]); start(i < 0 ? LEVELS.length - 1 : i); };
$('open-levels').onclick = levels;
$('open-help').onclick = help;
$('open-about').onclick = about;
$('pause').onclick = pause;
for (const b of document.querySelectorAll('[data-toggle]')) b.onclick = () => toggle(b.dataset.toggle);

// --- boucle ---------------------------------------------------------------
const STEP = 1 / 120;
let last = 0, acc = 0;
function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.05, (now - last) / 1000 || 0);
  last = now;
  if (!game) { affiche($('poster'), view.calm ? 0.4 : now / 1000, view.xmas, $('logo').firstElementChild.getBoundingClientRect().bottom); return; }
  if (!paused && !game.over) {
    acc += dt;
    while (acc >= STEP && !game.over) { acc -= STEP; game.step(STEP, input); input.jump = false; }
    for (const e of game.drain()) onEvent(e);
    if (!game.over) sound.setMode(game.a.anger > 0 ? 'chase' : 'sneak');
    if (hintLeft > 0) { if ((hintLeft -= dt) <= 0) hint(''); } else if (tuto >= 0 && tuto < TUTO.length && $('hint').classList.contains('off')) {
      hint(TUTO[tuto].say, TUTO[tuto].for || 0);
      if (TUTO[tuto].for) { tuto = -1; save.seen = true; store(); }
    }
  }
  drawHud();
  view.frame(dt, paused);
}
refreshToggles();
sound.setMode('title');
requestAnimationFrame(loop);
document.fonts?.load('20px "Spicy Rice"').catch(() => {});

// Hors ligne une fois installé (inutile dans un cadre intégré, et dans l'appli Android qui contient déjà tout).
if ('serviceWorker' in navigator && window.top === window && /^https?:$/.test(location.protocol) && location.hostname !== 'appassets.androidplatform.net') navigator.serviceWorker.register('sw.js').catch(() => {});

// Pour les essais automatiques et les curieux.
// `retour` : bouton Retour d'Android. Répond faux quand il n'y a plus rien à fermer.
function retour() {
  if (!sheet.hidden) { if (sheetBack === resume) home(); else if (sheetBack) sheetBack(); else home(); return true; }
  if (game) { pause(); return true; }
  return false;
}
window.encoreUne = { get game() { return game; }, view, start, LEVELS, retour };
