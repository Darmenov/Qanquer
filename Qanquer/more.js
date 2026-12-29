// More, Profile, Parent report and Plans.
import { $, sum, num, clock, esc, icon, last7, bars, tile, chips, state, save, myName, face, toast, plural } from './lib.js';
import { workouts, inDays, streak, titles, CLUB } from './data.js';
import { MOVES } from './moves.js';

const link = (href, ic, title, text) => `<li><a href="${href}">${icon(ic)}<span class="who"><strong>${title}</strong><small>${text}</small></span>${icon('right')}</a></li>`;
const toggle = (id, title, text) => `<li><label>${icon(id === 'sound' ? 'sound' : 'data')}<span class="who"><strong>${title}</strong><small>${text}</small></span><input class="switch" type="checkbox" role="switch" id="set-${id}" ${state.settings[id] ? 'checked' : ''}></label></li>`;

export const more = {
  title: 'More',
  html: () => `<main>
    <a class="me-card" href="#profile">${face(myName(), state.me.photo)}<span class="who"><strong>${esc(myName())}</strong><small>${plural(workouts().length, 'workout')}, ${plural(streak(), 'day')} in a row</small></span>${icon('right')}</a>
    <ul class="menu">${link('#parents', 'family', 'Parent report', 'The week in simple numbers')}${link('#moves', 'glove', 'Strike library', plural(MOVES.length, 'move') + ' with technique')}${link('#club', 'cup', 'Rankings', 'Club, city, country, world')}${link('#plans', 'card', 'Plans', 'For clubs and athletes')}</ul>
    <section><h2>Settings</h2><ul class="menu">${toggle('sound', 'Sound', 'Countdown, rounds and every 100 jumps')}${toggle('sample', 'Sample data', 'Turn off to see only your own workouts')}</ul></section>
    <section><h2>Camera and privacy</h2><p class="text">The camera picture is analysed on this phone and is never saved or sent. Qanquer keeps only numbers: jumps, punches and time. They stay in this browser.</p></section></main>`,
  after() {
    for (const id of ['sound', 'sample']) $('set-' + id).onchange = e => { state.settings[id] = e.target.checked; save('settings'); };
  },
};

export const profile = {
  title: 'Profile', back: '#more',
  html() {
    const all = workouts(), m = state.me, mine = titles().filter(t => t.who === 'me');
    return `<div class="stage-art who-art"><label class="photo">${face(myName(), m.photo)}<span>${icon('camera')}</span><input type="file" id="me-photo" accept="image/*" aria-label="Choose a photo"></label><strong id="me-title">${esc(myName())}</strong>${state.settings.sample ? `<small>${CLUB.name}</small>` : ''}</div>
      <main><section class="tiles">${tile('Jumps', num(sum(all, w => w.type === 'rope' ? w.count : 0)))}${tile('Punches', num(sum(all, w => w.type === 'box' ? w.count : 0)))}${tile('Streak', streak(), { note: 'days in a row' })}</section>
      ${state.settings.sample ? `<section><h2>Titles</h2><ul class="cups">${mine.map(t => `<li>${icon('cup')}${esc(t.text)}</li>`).join('')}</ul><p class="hint">Titles are given by your coach.</p></section>` : ''}
      <section><h2>About me</h2><form class="form" id="me-form">
        <label>Name<input id="me-name" maxlength="30" autocomplete="off" value="${esc(m.name)}" placeholder="First name"></label>
        <div class="pair"><label>Age<input id="me-age" type="number" inputmode="numeric" min="10" max="99" value="${esc(m.age)}"></label><label>Weight, kg<input id="me-weight" type="number" inputmode="decimal" min="20" max="200" step="0.1" value="${esc(m.weight)}"></label></div>
        <p class="hint">Weight is used only to estimate calories. Until you set it, 50 kg is used.</p>
        <fieldset><legend>Boxing stance</legend>${chips('stance', [['orthodox', 'Left hand first'], ['southpaw', 'Right hand first']], m.stance)}</fieldset></form></section>
      <section><h2>Parent permission</h2><p class="text">${state.settings.consent ? 'Confirmed on this phone.' : 'Not confirmed yet. We ask before the first camera workout.'}</p>${state.settings.consent ? '<button class="soft" id="revoke">Take permission back</button>' : ''}</section></main>`;
  },
  after() {
    $('me-form').onsubmit = e => e.preventDefault();
    $('me-form').oninput = e => {
      if (e.target.name === 'stance') state.me.stance = e.target.value;
      else if (e.target.validity.valid) state.me[e.target.id.slice(3)] = e.target.value;
      else return;
      save('me'); $('me-title').textContent = myName();
    };
    if ($('revoke')) $('revoke').onclick = () => { state.settings.consent = false; save('settings'); dispatchEvent(new Event('hashchange')); };
    $('me-photo').onchange = async e => {
      try {
        const img = await createImageBitmap(e.target.files[0]), side = Math.min(img.width, img.height), c = document.createElement('canvas');
        c.width = c.height = 240;
        c.getContext('2d').drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, 240, 240);
        state.me.photo = c.toDataURL('image/jpeg', 0.85);
        save('me'); dispatchEvent(new Event('hashchange'));
      } catch { toast('This picture could not be opened'); }
    };
  },
};

function report() {
  const all = workouts(), days = last7(), now = inDays(all, days), before = inDays(all, last7(1));
  const minutes = l => Math.round(sum(l, w => w.seconds) / 60), n = new Set(now.map(w => w.date)).size;
  const jumps = sum(now, w => w.type === 'rope' ? w.count : 0), punches = sum(now, w => w.type === 'box' ? w.count : 0), diff = minutes(now) - minutes(before);
  const name = state.me.name.trim() || 'Your child';
  return { days, now, n, jumps, punches, name, min: minutes(now),
    compare: !before.length ? '' : diff === 0 ? 'The same time as the week before.' : `${plural(Math.abs(diff), 'minute')} ${diff > 0 ? 'more' : 'less'} than the week before.` };
}
export const parents = {
  title: 'Parent report', back: '#more',
  html() {
    const r = report();
    return `<div class="stage-art words"><p><b>${r.n} of 7 days</b>${esc(r.name)} trained at home for ${plural(r.min, 'minute')} in the last week. ${r.compare}</p></div>
      <main><section><h2>Minutes per day</h2>${bars(r.days, d => Math.round(sum(r.now.filter(w => w.date === d), w => w.seconds) / 60))}</section>
      <section class="tiles">${tile('Jumps', num(r.jumps))}${tile('Punches', num(r.punches))}${tile('Workouts', r.now.length)}</section>
      <button class="go" id="copy">Copy report for a message</button><p class="note">Only numbers are shared. Qanquer never records video.</p></main>`;
  },
  after() {
    $('copy').onclick = async () => {
      const r = report();
      try { await navigator.clipboard.writeText(`Qanquer, last 7 days. ${r.name} trained on ${r.n} of 7 days, ${plural(r.min, 'minute')} in total: ${num(r.jumps)} jumps, ${num(r.punches)} punches. ${r.compare}`.trim()); toast('Report copied'); }
      catch { toast('Copying is not allowed here'); }
    };
  },
};

export const plans = {
  title: 'Plans', back: '#more',
  html: () => `<main class="plans">${[
    ['Club athlete', '1,000 ₸', 'per athlete, paid by the club or coach', ['Jump Rope and Shadowboxing', 'Club ranking and homework', 'Coach and parents see progress'], 'main'],
    ['Solo athlete', '$6.99', 'subscription, no club needed', ['Jump Rope and Shadowboxing', 'City, country and world rankings']],
    ['Nutrition add-on', '+2,000 ₸', 'for club athletes, planned', ['Calories from a photo of food']],
  ].map(([name, price, text, list, c = '']) => `<section class="plan ${c}"><h2>${name}</h2><p><b>${price}</b> ${text}</p><ul>${list.map(x => `<li>${icon('check')}${x}</li>`).join('')}</ul></section>`).join('')}<p class="note">Payments are not connected yet.</p></main>`,
};
