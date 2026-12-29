// Club tab: ranking and homework for the athlete, control panel for the coach.
import { $, sum, num, esc, ordinal, icon, chips, state, save, myName, face, today, toast, plural } from './lib.js';
import { workouts, athletes, homework, titles, CLUB } from './data.js';
import { MOVES } from './moves.js';

let role = 'athlete', scope = 'club', metric = 'jumps';
const SCOPES = { club: a => a.club === CLUB.name, city: a => a.city === CLUB.city, country: a => a.country === CLUB.country, world: () => true };
const ONE = { jumps: 'jump', punches: 'punch', tricks: 'trick', streak: 'day' };
const gap = n => `${num(n)} ${n === 1 ? ONE[metric] : metric === 'streak' ? 'days' : metric}`;
const nameOf = a => a.me ? myName() : a.name;
const lastSeen = a => { const i = a.days.lastIndexOf(1); return i === 6 ? 'Trained today' : i === 5 ? 'Trained yesterday' : i < 0 ? 'No training this week' : `Trained ${6 - i} days ago`; };
const ranked = () => athletes().filter(SCOPES[scope]).sort((a, b) => b[metric] - a[metric]);

function board() {
  const list = ranked(), i = list.findIndex(a => a.me), me = list[i], up = list[i - 1], place = { club: 'in the club', city: 'in ' + CLUB.city, country: 'in ' + CLUB.country, world: 'in the world' }[scope];
  return `<div class="place"><b>${ordinal(i + 1)}</b><p>${place}<span>${up ? `${gap(Math.max(1, up[metric] - me[metric]))} to ${ordinal(i)} place` : 'You lead the table'}</span></p>
      <div class="meter"><i style="width:${up ? me[metric] / (up[metric] || 1) * 100 : 100}%"></i></div></div>
    <ol class="rank">${list.map((a, k) => {
      const t = titles().filter(x => x.who === a.id).at(-1);
      return `<li class="${a.me ? 'me' : ''}"><b class="n">${k + 1}</b>${face(nameOf(a), a.me ? state.me.photo : '')}<span class="who"><strong>${esc(nameOf(a))}</strong>${t ? `<em>${icon('cup')}${esc(t.text)}</em>` : ''}<small>${scope === 'club' ? lastSeen(a) : `${esc(a.club)}, ${esc(scope === 'world' ? a.country : a.city)}`}</small></span><b class="v">${num(a[metric])}</b></li>`;
    }).join('')}</ol>`;
}

const what = h => { const m = MOVES.find(x => x.id === h.what); return m ? { title: m.name, unit: 'times', href: '#move-' + m.id } : { title: h.what === 'jumps' ? 'Jump rope' : 'Shadowboxing', unit: h.what, href: h.what === 'jumps' ? '#jump' : '#box' }; };
export function homeworkList(coach) {
  const list = homework().filter(h => coach || h.who === 'all' || h.who === 'me');
  if (!list.length) return '<p class="lead">No homework right now.</p>';
  return `<ul class="tasks">${list.map(h => {
    const w = what(h), type = h.what === 'jumps' ? 'rope' : h.what === 'punches' ? 'box' : '';
    const done = type ? sum(workouts(type).filter(x => x.date === today()), x => x.count) : h.done || 0, ok = done >= h.n;
    const who = h.who === 'all' ? 'Everyone' : nameOf(athletes().find(a => a.id === h.who));
    return `<li><div><strong>${w.title}</strong><small>${num(h.n)} ${w.unit}${coach ? `, ${esc(who)}` : ' today'}</small></div>
      ${coach ? `<button class="mini" data-drop="${h.id}" aria-label="Remove ${w.title}">${icon('x')}</button>` : type ? (ok ? `<span class="ok">${icon('check')}Done</span>` : `<a class="mini wide" href="${w.href}">Start</a>`) : `<button class="mini wide" data-done="${h.id}" aria-pressed="${ok}">${ok ? icon('check') + 'Done' : 'Mark done'}</button>`}
      ${coach ? '' : `<div class="meter"><i style="width:${Math.min(100, done / h.n * 100)}%"></i></div><small class="of">${num(Math.min(done, h.n))} of ${num(h.n)}</small>`}</li>`;
  }).join('')}</ul>`;
}

const athleteView = () => `<section><h2>Homework</h2>${homeworkList()}</section>
  <section><h2>Ranking</h2><form id="board-form">${chips('scope', [['club', 'Club'], ['city', 'City'], ['country', 'Country'], ['world', 'World']], scope)}${chips('metric', [['jumps', 'Jumps'], ['punches', 'Punches'], ['tricks', 'Tricks'], ['streak', 'Streak']], metric)}</form>
  <div id="board">${board()}</div></section>`;

function coachView() {
  const list = athletes().filter(SCOPES.club), trained = list.filter(a => a.days[6]).length;
  const who = list.map(a => `<option value="${a.id}">${esc(nameOf(a))}</option>`).join('');
  return `<section><h2>Home training</h2><p class="lead"><b>${trained}</b> of ${list.length} athletes trained today</p>
    <ul class="squad">${list.sort((a, b) => a.days[6] - b.days[6] || sum(a.days) - sum(b.days)).map(a => `<li>${face(nameOf(a), a.me ? state.me.photo : '')}<span class="who"><strong>${esc(nameOf(a))}</strong><small>${lastSeen(a)}</small></span><span class="dots" role="img" aria-label="${plural(sum(a.days), 'day')} of the last 7">${a.days.map(d => `<i class="${d ? 'on' : ''}"></i>`).join('')}</span></li>`).join('')}</ul>
    <p class="hint">Dots show the last 7 days, today on the right.</p></section>
  <section><h2>Give homework</h2><form class="form" id="give">
    <label>For<select id="give-who"><option value="all">Everyone</option>${who}</select></label>
    <label>Exercise<select id="give-what"><option value="jumps">Jump rope, jumps</option><option value="punches">Shadowboxing, punches</option>${MOVES.map(m => `<option value="${m.id}">${m.name}</option>`).join('')}</select></label>
    <label>How many<input id="give-n" type="number" inputmode="numeric" min="1" max="10000" value="500" required></label>
    <button class="go">Give homework</button></form>${homeworkList(true)}</section>
  <section><h2>Award a title</h2><form class="form" id="award">
    <label>Athlete<select id="award-who">${who}</select></label>
    <label>Title<input id="award-text" maxlength="28" placeholder="City champion" autocomplete="off" required></label>
    <button class="go">Award title</button></form></section>`;
}

export const club = {
  title: 'Club',
  html: () => state.settings.sample ? `<main><div class="club-head"><strong>${CLUB.name}</strong><span>${CLUB.city}, ${plural(athletes().filter(SCOPES.club).length, 'athlete')}</span></div>
    <form id="role">${chips('role', [['athlete', 'Athlete'], ['coach', 'Coach']], role)}</form><div id="club-body">${role === 'athlete' ? athleteView() : coachView()}</div>
    <p class="note">Club, athletes and rankings are samples. They become real when the server is connected.</p></main>`
    : '<main><div class="empty"><p>You are not in a club yet. Your coach adds you, and then the ranking and homework appear here.</p></div></main>',
  after() {
    if (!$('club-body')) return;
    const redraw = () => { $('club-body').innerHTML = role === 'athlete' ? athleteView() : coachView(); };
    $('role').onchange = e => { role = e.target.value; redraw(); };
    $('club-body').onchange = e => {
      if (e.target.name === 'scope') scope = e.target.value; else if (e.target.name === 'metric') metric = e.target.value; else return;
      $('board').innerHTML = board();
    };
    $('club-body').onclick = e => {
      const drop = e.target.closest('[data-drop]')?.dataset.drop, done = e.target.closest('[data-done]')?.dataset.done;
      if (!drop && !done) return;
      state.homework = drop ? homework().filter(h => h.id != drop) : homework().map(h => h.id == done ? { ...h, done: h.done ? 0 : h.n } : h);
      save('homework'); redraw();
    };
    $('club-body').onsubmit = e => {
      e.preventDefault();
      if (e.target.id === 'give') {
        state.homework = [...homework(), { id: Date.now(), who: $('give-who').value, what: $('give-what').value, n: +$('give-n').value }];
        save('homework'); toast('Homework given');
      } else if (e.target.id === 'award') {
        const text = $('award-text').value.trim();
        if (!text) return;
        state.titles = [...titles(), { who: $('award-who').value, text }];
        save('titles'); toast('Title awarded');
      } else return;
      const y = scrollY; redraw(); scrollTo(0, y);
    };
  },
};
