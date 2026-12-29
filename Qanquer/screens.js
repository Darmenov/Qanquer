// Home, Jump Rope and Workout summary.
import { $, sum, num, clock, esc, iso, dayAt, today, asDate, long, short, weekday, last7, icon, SPORT, LEVELS, tile, chips, bars, split, ring, state, save, plural, toast } from './lib.js';
import { workouts, inDays, streak } from './data.js';

let day = null;
const open = {};

export const row = w => `
  <li><a href="#workout-${w.id}">
    <span class="what">${state.names[w.id] ? `<em>${esc(state.names[w.id])}</em>` : ''}<strong>${long(w.date)}, ${w.at}</strong><small>${clock(w.seconds)}, ${w.pace} ${SPORT[w.type].pace}, ~${w.kcal} kcal</small></span>
    <span class="count"><b>${w.count}</b>${SPORT[w.type].unit}</span>${icon('right')}
  </a></li>`;

export const empty = (text, hash, label) => `<div class="empty"><p>${text}</p><a class="soft" href="${hash}">${label}</a></div>`;
export const note = () => state.settings.sample ? '<p class="note">Includes sample data. You can turn it off in More.</p>' : '';

export function history(type, limit) {
  const all = workouts(type), list = limit && !open[type] ? all.slice(0, limit) : all;
  if (!all.length) return empty('No workouts yet.', '#' + SPORT[type].tab, type === 'rope' ? 'Start jumping' : 'Start boxing');
  return `<ul>${list.map(row).join('')}</ul>${limit && all.length > limit ? `<button class="more" data-more="${type}" aria-expanded="${!!open[type]}">${open[type] ? 'See less' : 'See more'}</button>` : ''}`;
}

const addTricks = list => Object.fromEntries(LEVELS.map(l => [l.id, sum(list, w => w.tricks?.[l.id] || 0)]));

function dayPart() {
  const list = workouts().filter(w => w.date === day), rope = list.filter(w => w.type === 'rope'), box = list.filter(w => w.type === 'box');
  const tricks = addTricks(rope), n = sum(Object.values(tricks));
  const words = LEVELS.filter(l => tricks[l.id]).map(l => `${tricks[l.id]} ${l.name}`).join(', ');
  const monday = dayAt(-((asDate(day).getDay() + 6) % 7), day), done = new Set(workouts().map(w => w.date));
  return `<section class="tiles" aria-label="Day totals">
      ${tile('Jumps', sum(rope, w => w.count), { ic: 'rope' })}${tile('Time', clock(sum(rope, w => w.seconds)))}
      <div class="tile"><span>Tricks</span><svg class="ring" viewBox="-30 -30 60 60" role="img" aria-label="${n} tricks${words && ': ' + words}">${ring(tricks, 25, 6)}<text y="8">${n}</text></svg></div>
      ${tile('Punches', sum(box, w => w.count), { ic: 'glove' })}${tile('Time', clock(sum(box, w => w.seconds)))}${tile('Combos', sum(box, w => w.combos))}
    </section>
    <section class="week" aria-label="Streak">
      <div class="streak">${icon('flame')}<b>${streak()}</b><span>${streak() === 1 ? 'day' : 'days'}</span></div>
      <div class="days">${Array.from({ length: 7 }, (_, i) => dayAt(i, monday)).map(d => `
        <button data-day="${d}" ${d > today() ? 'disabled' : ''} ${done.has(d) ? 'class="done"' : ''} ${d === day ? 'aria-current="date"' : ''} aria-label="${weekday(d)} ${short(d)}${done.has(d) ? ', trained' : ''}"><span>${weekday(d)}</span><i>${done.has(d) ? icon('flame') : ''}<b>${asDate(d).getDate()}</b></i></button>`).join('')}</div>
    </section>`;
}
const dayName = () => day === today() ? 'Today' : day === dayAt(-1) ? 'Yesterday' : short(day);

export const home = {
  top: () => { day = today(); return `<h1 class="sr">Home</h1><div class="day"><button id="prev" aria-label="Previous day">${icon('left')}</button><strong id="day-name" aria-live="polite">${dayName()}</strong><button id="next" aria-label="Next day" disabled>${icon('right')}</button></div>`; },
  html: () => `<main><div id="day-part">${dayPart()}</div>
    <h2 class="rule"><span>Progress</span></h2>
    ${['rope', 'box'].map(t => `<section class="log" id="log-${t}"><h3>${SPORT[t].name}</h3><p>Workout history</p>${history(t, 3)}</section>`).join('')}${note()}</main>`,
  after() {
    const go = d => {
      day = d; $('day-part').innerHTML = dayPart(); $('day-name').textContent = dayName();
      $('prev').disabled = day <= dayAt(-13); $('next').disabled = day === today();
    };
    $('prev').onclick = () => go(dayAt(-1, day));
    $('next').onclick = () => go(dayAt(1, day));
    $('day-part').onclick = e => { const d = e.target.closest('[data-day]')?.dataset.day; if (d) { go(d); document.querySelector(`[data-day="${d}"]`).focus(); } };
    for (const t of ['rope', 'box']) $('log-' + t).onclick = e => {
      if (!e.target.closest('[data-more]')) return;
      open[t] = !open[t];
      $('log-' + t).innerHTML = `<h3>${SPORT[t].name}</h3><p>Workout history</p>${history(t, 3)}`;
      $('log-' + t).querySelector('[data-more]').focus();
    };
  },
};

export function bests(list, cards) {
  return `<div class="tiles">${cards.map(([label, key, unit]) => {
    const w = list.reduce((a, b) => (b[key] || 0) > (a[key] || 0) ? b : a);
    return tile(label, w[key] || 0, { note: `${unit}, ${short(w.date)}`, href: '#workout-' + w.id });
  }).join('')}</div>`;
}
export function weekLead(list, unit, pace) {
  const n = sum(list, w => w.count), min = sum(list, w => w.pace ? w.count / w.pace : 0);
  return `<p class="lead"><b>${num(n)}</b> ${unit} in ${clock(sum(list, w => w.seconds))}, ${min ? Math.round(n / min) : 0} ${pace} on average</p>`;
}

export const jump = {
  title: 'Jump Rope',
  html() {
    const list = workouts('rope'), days = last7(), week = inDays(list, days), tricks = addTricks(week), n = sum(Object.values(tricks)), p = state.plan;
    return `<form class="start" id="start">
      <div class="loop">
        <svg viewBox="0 0 360 236" aria-hidden="true"><path class="rope" d="M130 211C185 200 272 172 272 98 272 46 230 10 180 10S88 46 88 98c0 74 87 102 142 113"/><path class="handle" d="M126 212l-40 9M234 212l40 9"/></svg>
        <p aria-live="polite"><b id="goal-n"></b><span id="goal-text"></span></p>
      </div>
      <fieldset><legend>Jump goal</legend>${chips('goal', [[0, 'Free'], [100, '100'], [250, '250'], [500, '500'], [1000, '1000']], p.goal)}</fieldset>
      <fieldset><legend>Time limit</legend>${chips('limit', [[0, 'None'], [1, '1 min'], [3, '3 min'], [5, '5 min'], [10, '10 min']], p.limit)}</fieldset>
      <button class="go">${icon('camera')}Start jumping</button>
    </form>
    <main>${list.length ? `
      <section><h2>Last 7 days</h2>${weekLead(week, 'jumps', 'JPM')}${bars(days, d => sum(week.filter(w => w.date === d), w => w.count))}</section>
      <section><h2>Personal bests</h2>${bests(list, [['Best run', 'run', 'jumps'], ['Top speed', 'top', 'JPM'], ['Most jumps', 'count', 'jumps']])}</section>
      <section><h2>Tricks this week</h2><div class="mix"><svg viewBox="-60 -60 120 120" role="img" aria-label="${n} tricks">${ring(tricks, 50, 11)}<text y="15">${n}</text></svg>
        <ul>${LEVELS.map(l => `<li><i style="background:${l.color}"></i>${l.name}<b>${tricks[l.id]}</b></li>`).join('')}</ul></div></section>
      <section class="log"><h2>Workout history</h2>${history('rope')}</section>` : '<div class="empty"><p>Your week, personal bests and history appear here after the first workout.</p></div>'}
      ${note()}</main>`;
  },
  after() {
    const p = state.plan, draw = () => {
      const time = p.limit ? p.limit + ' min' : '';
      $('goal-n').textContent = p.goal || 'Free';
      $('goal-text').textContent = p.goal ? (time ? `jumps in ${time}` : 'jumps') : (time ? `for ${time}` : 'no goal');
    };
    draw();
    $('start').onchange = e => { p[e.target.name] = +e.target.value; draw(); save('plan'); };
    $('start').onsubmit = e => { e.preventDefault(); location.hash = 'train-rope'; };
  },
};

export const summary = w => ({
  title: 'Workout summary', back: '#' + SPORT[w.type].tab,
  html() {
    const s = SPORT[w.type], active = w.pace ? Math.min(w.seconds, w.count / w.pace * 60) : 0;
    let extra;
    if (w.type === 'rope') {
      const t = w.tricks || {}, n = sum(LEVELS, l => t[l.id] || 0);
      let at = 0;
      const labels = LEVELS.filter(l => t[l.id]).map(l => {
        const part = t[l.id] / n, a = (at + part / 2) * 2 * Math.PI;
        at += part;
        const x = Math.sin(a) * 104, y = -Math.cos(a) * 104;
        return `<text x="${x}" y="${y + 7}" style="fill:${l.color};text-anchor:${x > 12 ? 'start' : x < -12 ? 'end' : 'middle'}">${+(part * 100).toFixed(1)}%</text>`;
      }).join('');
      extra = `<section><h2>Tricks</h2>${w.tricks ? `
        <svg class="big-ring" viewBox="-180 -122 360 244" role="img" aria-label="${n} tricks by difficulty">${ring(t, 80, 15)}<text class="n" y="22">${n}</text>${labels}</svg>
        <ul class="levels">${[...LEVELS].reverse().map(l => `<li class="${t[l.id] ? '' : 'none'}"><i style="background:${l.color}"></i>${l.name}<b>${t[l.id]}</b></li>`).join('')}</ul>` : '<p class="lead">The camera counts jumps for now. Trick recognition comes later.</p>'}</section>
        <section><h2>How it went</h2><div class="tiles">${tile('Jumping', clock(active))}${tile('Resting', clock(w.seconds - active))}${tile('Misses', w.misses ?? 0)}${tile('Average', w.pace, { note: 'JPM' })}${tile('Top speed', w.top, { note: 'JPM' })}${tile('Best run', w.run, { note: 'jumps' })}</div></section>`;
    } else {
      const right = w.count - w.left;
      extra = `<section><h2>Punch types</h2>${split([['Jab', w.types.jab], ['Cross', w.types.cross], ['Hook', w.types.hook], ['Uppercut', w.types.uppercut]])}</section>
        <section><h2>How it went</h2><div class="tiles">${tile('Combos', w.combos)}${tile('Longest', w.longest, { note: 'strikes in a combo' })}${tile('Kicks', w.kicks)}${tile('Average', w.pace, { note: 'PPM' })}${tile('Top speed', w.top, { note: 'PPM' })}${tile('Active', clock(active))}</div></section>
        <section><h2>Punches by round</h2>${split(w.rounds.map((n, i) => ['Round ' + (i + 1), n]))}</section>
        ${w.count ? `<section><h2>Left and right hand</h2><div class="hands"><span style="flex:${w.left || .01}"></span><span style="flex:${right || .01}"></span></div><p class="hands-text"><span><b>${w.left}</b> left</span><span><b>${right}</b> right</span></p></section>` : ''}`;
    }
    return `<main>
      <p class="when">${s.name}, ${long(w.date)}, ${w.at}</p>
      ${w.demo ? '<p class="demo">Demo result. It is not saved and does not count.</p>' : `<input class="field" id="workout-name" maxlength="40" autocomplete="off" aria-label="Workout name" placeholder="Name this workout…" value="${esc(state.names[w.id] || '')}">`}
      <section class="tiles">${tile(s.total, w.count)}${tile('Time', clock(w.seconds))}${tile('Calories', w.kcal, { unit: 'kcal' })}</section>${extra}
      ${w.sample || w.demo ? '' : '<button class="more" id="delete">Delete this workout</button>'}</main>`;
  },
  after() {
    if ($('workout-name')) $('workout-name').oninput = e => { state.names[w.id] = e.target.value.trim(); save('names'); };
    if ($('delete')) $('delete').onclick = e => {
      if (!e.target.dataset.sure) { e.target.dataset.sure = 1; e.target.textContent = 'Tap again to delete it for good'; return; }
      state.own = state.own.filter(x => x.id !== w.id); save('own'); toast('Workout deleted'); location.replace('#' + SPORT[w.type].tab);
    };
  },
});
