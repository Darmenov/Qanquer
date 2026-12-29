// Navigation: every screen has its own #address. Tabs stay at the bottom, other screens get a back arrow.
import { $, icon, state, face, myName, toast } from './lib.js';
import { findWorkout } from './data.js';
import { home, jump, summary } from './screens.js';
import { box, moves, move } from './box.js';
import { club } from './club.js';
import { more, profile, parents, plans } from './more.js';
import { MOVES } from './moves.js';
import { train } from './train.js';

const TABS = { home, jump, box, club, more };
const PAGES = { ...TABS, profile, parents, plans, moves, 'train-rope': train('rope'), 'train-box': train('box') };

function find(hash) {
  if (Object.hasOwn(PAGES, hash)) return [hash, PAGES[hash]];
  const w = hash.startsWith('workout-') && findWorkout(hash.slice(8));
  if (w) return [hash, summary(w)];
  const m = hash.startsWith('move-') && MOVES.find(x => x.id === hash.slice(5));
  return m ? [hash, move(m)] : ['home', home];
}

const trail = [], scrolls = {};
let leave = null, y = 0;
addEventListener('scroll', () => { y = scrollY; }, { passive: true });

function route() {
  const last = trail.at(-1);
  if (last) scrolls[last] = y;
  leave?.(); leave = null;
  const [name, page] = find(location.hash.slice(1)), same = name === last, back = !same && trail.at(-2) === name;
  if (Object.hasOwn(TABS, name)) trail.length = 0; else if (back) trail.pop();
  if (last?.startsWith('train-')) while (trail.at(-1)?.startsWith('train-')) trail.pop();
  if (trail.at(-1) !== name) trail.push(name);
  const tab = Object.hasOwn(TABS, name), to = trail.length > 1 ? '#' + trail.at(-2) : page.back;

  $('screen').className = 'screen' + (tab ? ' has-tabs' : '') + (page.full ? ' full' : '');
  $('screen').innerHTML = (page.full ? '' : tab
    ? `<header class="top"><img src="logo.png" alt="Qanquer" width="48" height="48">${page.top ? page.top() : `<h1 tabindex="-1">${page.title}</h1>`}<a class="avatar" href="#profile" aria-label="Profile">${state.me.photo || state.me.name ? face(myName(), state.me.photo) : icon('user')}</a></header>`
    : `<header class="top back"><a href="${to}" aria-label="Back">${icon('left')}</a><h1 tabindex="-1">${page.title}</h1></header>`) + page.html();
  $('tabs').hidden = !tab;
  for (const a of $('tabs').children) { if (a.hash === '#' + name) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); }
  document.title = page.title ? page.title + ' – Qanquer' : 'Qanquer';
  leave = page.after?.() ?? null;
  y = same || back || (tab && last && !Object.hasOwn(TABS, last)) ? scrolls[name] || 0 : 0;
  scrollTo(0, y);
  if (last && !same) $('screen').querySelector('h1[tabindex]')?.focus({ preventScroll: true });
}

addEventListener('hashchange', route);
addEventListener('pagehide', () => { leave?.(); leave = null; });
route();
