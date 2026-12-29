// Strike library and the little fighter that shows each move.
// A pose lists only what differs from the guard: hip, neck, head, fh/rh (front/rear hand), ff/rf (feet).
const GUARD = { hip: [92, 122], neck: [100, 72], head: [108, 50], fh: [130, 66], rh: [119, 74], ff: [122, 184], rf: [64, 184], fe: 1, re: 1 };
export const POSES = {
  guard: {},
  jab: { neck: [104, 72], head: [110, 51], fh: [163, 70] },
  cross: { hip: [98, 122], neck: [112, 74], head: [117, 54], rh: [168, 74], fh: [128, 60], rf: [68, 184] },
  hook: { hip: [97, 122], neck: [106, 73], head: [111, 52], fh: [143, 62], fe: -1.6, rh: [122, 70] },
  uppercut: { hip: [99, 124], neck: [108, 74], head: [111, 52], rh: [146, 50], re: 1.4, fh: [124, 72] },
  body: { hip: [88, 134], neck: [108, 92], head: [120, 73], fh: [160, 100], rh: [130, 88] },
  overhand: { hip: [99, 124], neck: [114, 80], head: [116, 62], rh: [168, 74], re: -1.5, fh: [130, 84] },
  frontkick: { hip: [92, 116], neck: [82, 68], head: [86, 46], fh: [110, 62], rh: [101, 70], ff: [162, 102] },
  knee: { hip: [98, 116], neck: [92, 66], head: [98, 44], fh: [122, 78], rh: [112, 84], ff: [116, 144], rf: [84, 184] },
  lowkick: { hip: [94, 119], neck: [86, 71], head: [92, 49], fh: [118, 62], rh: [98, 90], rf: [152, 158] },
  round: { hip: [92, 114], neck: [68, 74], head: [66, 52], fh: [90, 56], rh: [70, 102], rf: [160, 90], ff: [94, 184] },
  highkick: { hip: [92, 114], neck: [62, 86], head: [54, 65], fh: [78, 64], rh: [66, 112], rf: [142, 58], ff: [94, 184] },
  block: { neck: [98, 75], head: [106, 55], fh: [122, 48], rh: [116, 54] },
  parry: { neck: [98, 72], head: [105, 50], fh: [141, 56], rh: [120, 70] },
  slip: { hip: [88, 128], neck: [112, 86], head: [126, 70], fh: [140, 82], rh: [134, 92] },
  roll: { hip: [86, 142], neck: [106, 102], head: [118, 84], fh: [136, 98], rh: [128, 106] },
  lean: { hip: [90, 124], neck: [78, 78], head: [76, 56], fh: [108, 70], rh: [96, 76] },
  // jump rope demo
  stand: { hip: [100, 120], neck: [100, 68], head: [100, 45], fh: [128, 108], rh: [72, 108], ff: [106, 186], rf: [94, 186], re: -1 },
};

export const CATS = ['Punches', 'Kicks', 'Defence', 'Combos'];
// seq = poses in order; show = the pose for the still picture
export const MOVES = [
  { id: 'jab', name: 'Jab', cat: 'Punches', level: 'easy', seq: ['jab'], text: 'The fastest punch. It keeps distance and opens the way for everything else.', steps: ['Push off the back foot', 'Send the front hand straight from the chin', 'Bring it back the same way, just as fast'] },
  { id: 'cross', name: 'Cross', cat: 'Punches', level: 'easy', seq: ['cross'], text: 'A straight punch with the rear hand. The power comes from the hips.', steps: ['Turn the back heel and the hip', 'Send the rear hand straight ahead', 'Keep the front hand at the chin'] },
  { id: 'hook', name: 'Lead hook', cat: 'Punches', level: 'medium', seq: ['hook'], text: 'A short side punch that goes around the guard.', steps: ['Lift the elbow to shoulder height', 'Turn the body, not only the arm', 'Stop the fist in line with the chin'] },
  { id: 'uppercut', name: 'Rear uppercut', cat: 'Punches', level: 'medium', seq: ['uppercut'], text: 'An upward punch for close distance.', steps: ['Bend the knees a little', 'Drive up from the legs with a bent elbow', 'Stop at chin height and return to guard'] },
  { id: 'body-jab', name: 'Body jab', cat: 'Punches', level: 'medium', seq: ['body'], text: 'A jab to the body. It makes the opponent drop their hands.', steps: ['Go down with the knees, not the back', 'Punch at the level of your own shoulder', 'Keep the rear hand high'] },
  { id: 'overhand', name: 'Overhand', cat: 'Punches', level: 'hard', seq: ['overhand'], text: 'A rear hand that travels over the top of the guard.', steps: ['Step slightly to the outside', 'Throw the fist in an arc, elbow high', 'Finish with the head off the centre line'] },
  { id: 'front-kick', name: 'Front kick', cat: 'Kicks', level: 'easy', seq: ['knee', 'frontkick'], text: 'A straight push with the foot that stops an attack.', steps: ['Lift the knee first', 'Push the hips and foot forward', 'Pull the leg back before stepping down'] },
  { id: 'low-kick', name: 'Low kick', cat: 'Kicks', level: 'medium', seq: ['lowkick'], text: 'A rear leg kick at thigh height.', steps: ['Turn the front foot out', 'Rotate the hip over', 'Land with the shin, hand at the chin'] },
  { id: 'knee', name: 'Knee strike', cat: 'Kicks', level: 'medium', seq: ['knee'], text: 'A close range strike straight up the middle.', steps: ['Rise on the supporting foot', 'Drive the knee up and forward', 'Lean back slightly for balance'] },
  { id: 'roundhouse', name: 'Roundhouse', cat: 'Kicks', level: 'hard', seq: ['knee', 'round'], text: 'A rear leg kick to the body with a full hip turn.', steps: ['Pivot on the front foot', 'Turn the hip, then open the knee', 'Return to guard through the same path'] },
  { id: 'high-kick', name: 'High kick', cat: 'Kicks', level: 'epic', seq: ['knee', 'highkick'], text: 'A kick at head height. It needs flexibility and balance.', steps: ['Warm up and stretch first', 'Pivot fully and lean away', 'Lift the knee high before the kick'] },
  { id: 'high-guard', name: 'High guard', cat: 'Defence', level: 'easy', seq: ['block'], text: 'Both gloves protect the head.', steps: ['Gloves to the temples', 'Elbows close to the body', 'Keep looking between the gloves'] },
  { id: 'parry', name: 'Parry', cat: 'Defence', level: 'easy', seq: ['parry'], text: 'A small push that moves a straight punch off its line.', steps: ['Wait for the punch', 'Tap it aside with the palm', 'Do not reach out'] },
  { id: 'slip', name: 'Slip', cat: 'Defence', level: 'medium', seq: ['slip'], text: 'The head moves off the line and the punch goes past.', steps: ['Turn the shoulders and bend the knees', 'Move the head just enough', 'Stay ready to hit back'] },
  { id: 'roll', name: 'Roll under', cat: 'Defence', level: 'hard', seq: ['slip', 'roll'], text: 'Going under a hook in a U shape.', steps: ['Sit down with the legs', 'Move under the punch', 'Come up on the other side in guard'] },
  { id: 'one-two', name: 'One-two', cat: 'Combos', level: 'easy', seq: ['jab', 'cross'], text: 'Jab, cross. The base of every combination.', steps: ['Jab to find the distance', 'Cross while the jab comes back', 'Return to guard'] },
  { id: 'one-two-hook', name: 'One-two-hook', cat: 'Combos', level: 'medium', seq: ['jab', 'cross', 'hook'], text: 'Jab, cross, lead hook.', steps: ['Start with a quick one-two', 'Use the turn of the cross to load the hook', 'Finish with both hands at the chin'] },
  { id: 'pull-cross', name: 'Pull and cross', cat: 'Combos', level: 'hard', seq: ['jab', 'lean', 'cross'], text: 'Jab, pull back from the answer, counter with the cross.', steps: ['Show the jab', 'Lean back over the rear leg', 'Come back with the cross at once'] },
  { id: 'five-punch', name: 'Slip and uppercut', cat: 'Combos', level: 'epic', seq: ['jab', 'cross', 'hook', 'slip', 'uppercut'], text: 'One-two, hook, slip, uppercut, then out.', steps: ['Throw the one-two and hook without a pause', 'Slip the answer', 'Uppercut from low position and step out'] },
];

// Two-part limb: finds the elbow or knee between a and b.
function limb(a, b, l, bend) {
  let dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1;
  const max = l * 2 * 0.995;
  if (d > max) { dx *= max / d; dy *= max / d; d = max; }
  const h = Math.sqrt(l * l - d * d / 4) * Math.sign(bend) * Math.min(1, Math.abs(bend));
  const end = [a[0] + dx, a[1] + dy];
  return { j: [a[0] + dx / 2 - dy / d * h, a[1] + dy / 2 + dx / d * h], end };
}
const P = p => p.map(v => v.toFixed(1)).join(' ');

export function figure(pose) {
  const p = { ...GUARD, ...pose }, s = [p.neck[0], p.neck[1] + 5];
  const ra = limb([s[0] - 5, s[1]], p.rh, 27, p.re), fa = limb([s[0] + 3, s[1]], p.fh, 27, p.fe);
  const rl = limb(p.hip, p.rf, 37, -1), fl = limb([p.hip[0] + 3, p.hip[1]], p.ff, 37, -1);
  const arm = (a, from, c) => `<path class="${c}" d="M${P(from)}L${P(a.j)}L${P(a.end)}"/><circle class="glove ${c}" cx="${a.end[0]}" cy="${a.end[1]}" r="9.5"/>`;
  const leg = (l, c) => {
    const kick = l.end[1] < 170, dx = l.end[0] - l.j[0], dy = l.end[1] - l.j[1], n = Math.hypot(dx, dy);
    const toe = kick ? [l.end[0] + dy / n * 9 + dx / n * 3, l.end[1] - dx / n * 9 + dy / n * 3] : [l.end[0] + 10, l.end[1] + 2];
    return `<path class="${c}" d="M${P(p.hip)}L${P(l.j)}L${P(l.end)}L${P(toe)}"/>`;
  };
  return `<ellipse class="floor" cx="${p.hip[0]}" cy="192" rx="62" ry="5"/>${arm(ra, [s[0] - 5, s[1]], 'rear')}${leg(rl, 'rear')}
    <path class="torso" d="M${P(p.hip)}L${P(s)}"/><circle class="head" cx="${p.head[0]}" cy="${p.head[1]}" r="13"/>${leg(fl, 'front')}${arm(fa, [s[0] + 3, s[1]], 'front')}`;
}

const mix = (a, b, k) => {
  const A = { ...GUARD, ...a }, B = { ...GUARD, ...b }, o = {};
  for (const n in A) o[n] = Array.isArray(A[n]) ? A[n].map((v, i) => v + (B[n][i] - v) * k) : A[n] + (B[n] - A[n]) * k;
  return o;
};

export const still = m => figure(POSES[m.seq.at(-1)]);

// Plays guard, the move, guard in a loop. Stops by itself once the element leaves the page.
export function play(svg, seq) {
  const poses = seq.map(n => POSES[n]);
  svg.innerHTML = figure(poses[seq.length > 1 && seq[0] !== 'knee' ? 0 : poses.length - 1]);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const keys = [{ p: POSES.guard, hold: 700 }, ...poses.map(p => ({ p, hold: 170 }))], move = 150;
  const total = keys.reduce((s, k) => s + k.hold + move, 0);
  const t0 = performance.now();
  requestAnimationFrame(function step(now) {
    if (!svg.isConnected) return;
    let t = Math.max(0, now - t0) % total;
    for (let i = 0; i < keys.length; i++) {
      const next = keys[(i + 1) % keys.length];
      if (t < keys[i].hold) { svg.innerHTML = figure(keys[i].p); break; }
      t -= keys[i].hold;
      if (t < move) { const k = t / move; svg.innerHTML = figure(mix(keys[i].p, next.p, k * k * (3 - 2 * k))); break; }
      t -= move;
    }
    requestAnimationFrame(step);
  });
}
