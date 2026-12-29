// Small helpers shared by all screens.
export const $ = id => document.getElementById(id);
export const sum = (list, f = x => x) => list.reduce((n, x) => n + f(x), 0);
export const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
export const num = n => Math.round(n).toLocaleString('en-US');
export const clock = s => `${Math.floor(Math.round(s) / 60)}:${String(Math.round(s) % 60).padStart(2, '0')}`;
export const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
export const ordinal = n => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');

// Days are local dates written as YYYY-MM-DD.
export const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const dayAt = (offset, from = today()) => { const d = asDate(from); d.setDate(d.getDate() + offset); return iso(d); };
export const today = () => iso(new Date());
export const asDate = d => new Date(d + 'T12:00:00');
const fmt = o => d => asDate(d).toLocaleDateString('en-GB', o);
export const long = fmt({ day: 'numeric', month: 'long', year: 'numeric' });
export const short = fmt({ day: 'numeric', month: 'short' });
export const weekday = fmt({ weekday: 'short' });
export const last7 = (shift = 0) => Array.from({ length: 7 }, (_, i) => dayAt(i - 6 - shift * 7));

export const icon = n => `<svg class="icon" aria-hidden="true"><use href="#i-${n}"/></svg>`;

export const SPORT = {
  rope: { name: 'Jump Rope', unit: 'jumps', pace: 'JPM', total: 'Total jumps', tab: 'jump' },
  box: { name: 'Shadowboxing', unit: 'punches', pace: 'PPM', total: 'Total punches', tab: 'box' },
};
export const LEVELS = [
  { id: 'epic', name: 'Epic', color: 'var(--epic)' },
  { id: 'hard', name: 'Hard', color: 'var(--hard)' },
  { id: 'medium', name: 'Medium', color: 'var(--medium)' },
  { id: 'easy', name: 'Easy', color: 'var(--easy)' },
];
export const level = id => LEVELS.find(l => l.id === id);

export const tile = (label, value, { unit = '', note = '', ic = '', href = '' } = {}) =>
  `<${href ? `a href="${href}"` : 'div'} class="tile"><span>${label}${ic && icon(ic)}</span><b>${value}${unit && `<small> ${unit}</small>`}</b>${note && `<small class="under">${note}</small>`}</${href ? 'a' : 'div'}>`;

export const chips = (name, options, value) => `<div class="chips" style="--n:${options.length}">${options.map(([v, label]) =>
  `<label><input type="radio" name="${name}" id="${name}-${v}" value="${v}" ${String(value) === String(v) ? 'checked' : ''}><span>${label}</span></label>`).join('')}</div>`;

export function bars(days, value, label = v => v || '') {
  const all = days.map(d => ({ d, v: value(d) })), max = Math.max(1, ...all.map(x => x.v));
  return `<div class="bars">${all.map(({ d, v }) =>
    `<div class="${d === today() ? 'now' : ''}"><div class="col"><b>${label(v)}</b><i style="height:${v / max * 100}%"></i></div><span>${weekday(d)}</span></div>`).join('')}</div>`;
}

export const split = rows => {
  const max = Math.max(1, ...rows.map(r => r[1]));
  return `<ul class="split">${rows.map(([name, v]) => `<li><span>${name}</span><i><u style="width:${v / max * 100}%"></u></i><b>${v}</b></li>`).join('')}</ul>`;
};

// Ring of trick difficulty; starts at 12 o'clock, hardest first.
export function ring(tricks, r, width) {
  const total = sum(LEVELS, l => tricks[l.id] || 0);
  let at = 0;
  const arcs = LEVELS.filter(l => tricks[l.id]).map(l => {
    const part = tricks[l.id] / total * 100, gap = part < 100 ? 1.5 : 0;
    const arc = `<circle r="${r}" pathLength="100" stroke="${l.color}" stroke-width="${width}" stroke-dasharray="${part - gap} 100" stroke-dashoffset="${-(at + gap / 2)}" transform="rotate(-90)"/>`;
    at += part;
    return arc;
  }).join('');
  return `<circle r="${r}" stroke="var(--line)" stroke-width="${width}"/>${arcs}`;
}

let timer;
export function toast(text) {
  $('toast').textContent = text;
  $('toast').className = 'on';
  clearTimeout(timer);
  timer = setTimeout(() => { $('toast').className = ''; }, 2600);
}

const saved = (key, fallback) => { try { return JSON.parse(localStorage.getItem('qanquer-' + key)) ?? fallback; } catch { return fallback; } };
export const state = {
  names: saved('names', {}), plan: { goal: 500, limit: 0, ...saved('plan', {}) }, boxPlan: { rounds: 3, length: 2, rest: 30, ...saved('boxPlan', {}) },
  settings: { sound: true, sample: true, consent: false, ...saved('settings', {}) },
  me: { name: '', age: '', weight: '', stance: 'orthodox', photo: '', ...saved('me', {}) },
  own: saved('own', []), homework: saved('homework', null), titles: saved('titles', null), moves: saved('moves', {}),
};
export function save(key) {
  try { localStorage.setItem('qanquer-' + key, JSON.stringify(state[key])); return true; }
  catch { toast('This browser does not allow saving'); return false; }
}
export const myName = () => state.me.name.trim() || 'You';
export const face = (name, photo) => photo ? `<img class="face" src="${esc(photo)}" alt="">` : `<span class="face" aria-hidden="true">${esc([...name][0] || '?')}</span>`;
