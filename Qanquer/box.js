// Shadowboxing tab and the strike library.
import { $, sum, last7, icon, chips, bars, split, state, save, level, clock } from './lib.js';
import { workouts, inDays } from './data.js';
import { bests, weekLead, history, note } from './screens.js';
import { MOVES, CATS, still, play } from './moves.js';

const pic = m => `<svg class="fighter" viewBox="14 24 172 176" aria-hidden="true">${still(m)}</svg>`;
const STATUS = { 0: 'Not started', 1: 'Learning', 2: 'Mastered' };
const card = m => `<a class="move" href="#move-${m.id}">${pic(m)}<strong>${m.name}</strong><small><i style="background:${level(m.level).color}"></i>${level(m.level).name}${state.moves[m.id] ? ', ' + STATUS[state.moves[m.id]].toLowerCase() : ''}</small></a>`;

export const box = {
  title: 'Shadowboxing',
  html() {
    const list = workouts('box'), days = last7(), week = inDays(list, days), p = state.boxPlan;
    const type = t => sum(week, w => w.types[t]);
    return `<form class="start" id="start">
      <div class="ring-side"><p aria-live="polite"><b id="plan-n"></b><span id="plan-text"></span></p><svg class="fighter" id="hero" viewBox="14 24 172 176" aria-hidden="true"></svg></div>
      <fieldset><legend>Rounds</legend>${chips('rounds', [[1, '1'], [2, '2'], [3, '3'], [4, '4'], [6, '6']], p.rounds)}</fieldset>
      <div class="pair"><fieldset><legend>Round length</legend>${chips('length', [[1, '1 min'], [2, '2 min'], [3, '3 min']], p.length)}</fieldset>
      <fieldset><legend>Rest</legend>${chips('rest', [[15, '15 s'], [30, '30 s'], [60, '60 s']], p.rest)}</fieldset></div>
      <button class="go">${icon('camera')}Start boxing</button>
    </form>
    <main>${list.length ? `
      <section><h2>Last 7 days</h2>${weekLead(week, 'punches', 'PPM')}${bars(days, d => sum(week.filter(w => w.date === d), w => w.count))}</section>
      <section><h2>Personal bests</h2>${bests(list, [['Longest combo', 'longest', 'strikes'], ['Top speed', 'top', 'PPM'], ['Most punches', 'count', 'punches']])}</section>
      <section><h2>Punches this week</h2>${split([['Jab', type('jab')], ['Cross', type('cross')], ['Hook', type('hook')], ['Uppercut', type('uppercut')]])}</section>` : '<div class="empty"><p>Your week, personal bests and history appear here after the first workout.</p></div>'}
      <section><h2>Strike library</h2><div class="moves">${['jab', 'hook', 'roundhouse', 'five-punch'].map(id => card(MOVES.find(m => m.id === id))).join('')}</div>
        <a class="soft" href="#moves">See all ${MOVES.length} moves</a></section>
      ${list.length ? `<section class="log"><h2>Workout history</h2>${history('box')}</section>` : ''}${note()}</main>`;
  },
  after() {
    const p = state.boxPlan, draw = () => {
      $('plan-n').textContent = `${p.rounds} × ${p.length}`;
      $('plan-text').textContent = `min, ${clock(p.rounds * p.length * 60 + (p.rounds - 1) * p.rest)} in total`;
    };
    draw();
    play($('hero'), ['jab', 'cross', 'hook']);
    $('start').onchange = e => { p[e.target.name] = +e.target.value; draw(); save('boxPlan'); };
    $('start').onsubmit = e => { e.preventDefault(); location.hash = 'train-box'; };
  },
};

let cat = 'All';
export const moves = {
  title: 'Strike library', back: '#box',
  html() {
    const done = MOVES.filter(m => state.moves[m.id] === 2).length, learning = MOVES.filter(m => state.moves[m.id] === 1).length;
    return `<main><p class="lead"><b>${done}</b> of ${MOVES.length} mastered, ${learning} learning</p>
      <div class="filter" id="filter">${chips('cat', ['All', ...CATS].map(c => [c, c]), cat)}</div>
      <div class="moves" id="list">${this.list()}</div></main>`;
  },
  list: () => MOVES.filter(m => cat === 'All' || m.cat === cat).map(card).join(''),
  after() { $('filter').onchange = e => { cat = e.target.value; $('list').innerHTML = this.list(); }; },
};

export const move = m => ({
  title: m.name, back: '#moves',
  html: () => `<div class="stage-art"><svg class="fighter" id="hero" viewBox="14 24 172 176" role="img" aria-label="${m.name} shown step by step"></svg></div>
    <main><p class="tag"><i style="background:${level(m.level).color}"></i>${level(m.level).name}, ${m.cat.toLowerCase()}</p>
      <p class="big">${m.text}</p>
      <section><h2>How to do it</h2><ol class="steps">${m.steps.map(s => `<li>${s}</li>`).join('')}</ol></section>
      <section id="status"><h2>My status</h2>${chips('status', Object.entries(STATUS), state.moves[m.id] || 0)}<p class="hint">You set this yourself. The camera never changes it.</p></section>
      <a class="go link" href="#train-box">${icon('camera')}Practice with the camera</a></main>`,
  after() {
    play($('hero'), m.seq);
    $('status').onchange = e => { state.moves[m.id] = +e.target.value; save('moves'); };
  },
});
