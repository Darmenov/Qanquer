// Camera workout for both modules. The picture is analysed on the device, frame by frame,
// and thrown away: only the times of jumps and strikes are kept.
import { $, clock, iso, icon, SPORT, state, save, toast } from './lib.js';
import { JumpCounter, StrikeCounter, stats, paceNow, combos, wholeBody, bodyVisible } from './detect.js';
import { figure, POSES, play } from './moves.js';

const BONES = [[11, 12], [11, 23], [12, 24], [23, 24], [11, 13], [13, 15], [12, 14], [14, 16], [23, 25], [25, 27], [24, 26], [26, 28]];
const NAMES = { jab: 'Jab', cross: 'Cross', hook: 'Hook', uppercut: 'Uppercut', kick: 'Kick' };

let tracker; // kept between workouts, so the second start is instant
async function loadTracker(onProgress) {
  if (tracker) return tracker;
  const files = ['vendor/vision_wasm_internal.wasm', 'vendor/pose.bin'], got = [0, 0], total = 19_571_672;
  const read = async (url, i) => {
    const res = await fetch(url);
    if (!res.ok) throw new Error('Could not load ' + url);
    const reader = res.body.getReader(), parts = [];
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      parts.push(value); got[i] += value.length;
      onProgress(Math.min(99, Math.round((got[0] + got[1]) / total * 100)));
    }
    return new Blob(parts, { type: i ? 'application/octet-stream' : 'application/wasm' });
  };
  const [{ PoseLandmarker }, wasm, model] = await Promise.all([import('./vendor/vision.js'), read(files[0], 0), read(files[1], 1)]);
  const set = { wasmLoaderPath: new URL('vendor/vision_wasm_internal.js', location.href).href, wasmBinaryPath: URL.createObjectURL(wasm) };
  const bytes = new Uint8Array(await model.arrayBuffer());
  const make = delegate => PoseLandmarker.createFromOptions(set, { baseOptions: { modelAssetBuffer: bytes.slice(), delegate }, runningMode: 'VIDEO', numPoses: 1 });
  try { tracker = await make('GPU'); } catch { tracker = await make('CPU'); }
  return tracker;
}

let audio;
function beep(freq = 880, time = 0.12) {
  if (!state.settings.sound) return;
  try {
    audio ??= new AudioContext();
    audio.resume();
    const o = audio.createOscillator(), g = audio.createGain();
    o.frequency.value = freq; g.gain.setValueAtTime(0.25, audio.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + time);
    o.connect(g).connect(audio.destination); o.start(); o.stop(audio.currentTime + time);
  } catch { /* sound is optional */ }
}

export const train = type => ({
  title: type === 'rope' ? 'Jump Rope' : 'Shadowboxing', full: true,
  html: () => `<div class="train" data-type="${type}">
    <div class="view" id="view">
      <video id="video" playsinline muted></video><canvas id="bones"></canvas>
      <svg class="fighter" id="demo-art" viewBox="0 10 200 190" hidden aria-hidden="true"></svg>
      <div class="bar"><button id="close" aria-label="Close">${icon('x')}</button><span id="mode" hidden></span><button id="flip" aria-label="Switch camera" hidden>${icon('flip')}</button></div>
      <div class="over" id="over"></div><p class="flash" id="flash" aria-hidden="true"></p>
    </div>
    <div class="panel" id="panel"></div></div>`,
  after() { return run(type); },
});

function run(type) {
  const rope = type === 'rope', plan = rope ? state.plan : state.boxPlan, video = $('video'), canvas = $('bones');
  const counter = rope ? new JumpCounter() : new StrikeCounter(state.me.stance);
  let phase = 'ready', demo = false, stream = null, facing = 'user', alive = true, lock = null;
  let acc = 0, since = 0;                      // workout clock, stops on pause
  let hits = [], pauses = [], rounds = [0], round = 1, phaseEnd = 0;
  let bodyAt = 0, bodyFrom = 0, timer = 0, demoNext = 600, painted = 0;
  const limit = rope ? plan.limit * 60000 : 0;
  const now = () => acc + (phase === 'run' || phase === 'rest' ? performance.now() - since : 0);
  const punches = () => hits.filter(h => h.type !== 'kick');
  const total = () => rope ? hits.length : punches().length;
  const over = html => { $('over').innerHTML = html; $('over').hidden = !html; };
  const panel = html => { $('panel').innerHTML = html; };

  // ---- screens ----
  function ready(problem = '') {
    phase = 'ready';
    over(`<div class="guide"><svg class="fighter" viewBox="0 10 200 190" aria-hidden="true">${figure(POSES[rope ? 'stand' : 'guard'])}</svg></div>`);
    panel(`<h1>${problem ? 'The camera is not available' : 'Set up your phone'}</h1>
      ${problem ? `<p>${problem}</p>` : '<ul class="setup"><li>Stand the phone upright, about 2 to 3 metres away</li><li>Your whole body must fit in the picture</li><li>Leave space around you and turn on the light</li></ul>'}
      ${state.settings.consent || problem ? '' : '<label class="agree"><input type="checkbox" id="agree"><span>I am 10 or older. My parent allows me to train with the camera, or I am an adult.</span></label>'}
      <button class="go" id="cam">${icon('camera')}${problem ? 'Try the camera again' : 'Turn on the camera'}</button>
      <button class="ghost" id="try">Watch a demo without the camera</button>
      <p class="tiny">The picture stays on this phone. No video is saved or sent.</p>`);
    $('cam').onclick = () => {
      if ($('agree')) {
        if (!$('agree').checked) { $('agree').focus(); toast('Please confirm the permission first'); return; }
        state.settings.consent = true; save('settings');
      }
      beep(1, 0.01); // unlocks sound on iPhone
      camera();
    };
    $('try').onclick = () => { demo = true; beep(1, 0.01); $('mode').textContent = 'Demo'; $('mode').hidden = false; $('demo-art').removeAttribute('hidden'); rope ? $('demo-art').innerHTML = ropeArt(false) : $('demo-art').innerHTML = figure(POSES.guard); countdown(3); };
  }

  async function camera() {
    phase = 'load';
    over('<p class="say">Allow the camera</p>');
    panel('<h1>Getting ready</h1><p id="progress">Waiting for the camera permission</p><div class="meter"><i id="load" style="width:0"></i></div>');
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error(), { name: 'Unsupported' });
      await openCamera();
    } catch (e) {
      if (!alive) return;
      const text = { NotAllowedError: 'Permission was not given. Allow the camera in the browser settings and try again.', NotFoundError: 'No camera was found on this device.', NotReadableError: 'Another app is using the camera. Close it and try again.', Unsupported: 'This browser cannot open the camera here. Open the app through a secure https link in Safari or Chrome.' };
      return ready(text[e.name] || text.NotAllowedError);
    }
    if (!alive) return stop();
    over('');
    try {
      await loadTracker(p => { if (alive && $('load')) { $('load').style.width = p + '%'; $('progress').textContent = `Loading body tracking, ${p}% of 20 MB. Only the first time.`; } });
    } catch (e) {
      console.error(e);
      if (!alive) return;
      closeCamera();
      return ready('Body tracking could not be loaded. Check the internet connection and try again.');
    }
    if (!alive) return stop();
    $('mode').textContent = 'Camera on'; $('mode').hidden = $('flip').hidden = false;
    position();
  }
  async function openCamera() {
    const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: facing, width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30 } } });
    if (!alive) { s.getTracks().forEach(t => t.stop()); return; }
    stream = s; video.srcObject = s;
    $('view').classList.toggle('mirror', facing === 'user');
    await video.play();
    try { lock = await navigator.wakeLock?.request('screen'); } catch { /* optional */ }
  }
  function closeCamera() { stream?.getTracks().forEach(t => t.stop()); stream = null; video.srcObject = null; }

  function position() {
    phase = 'position'; bodyFrom = 0;
    over('<p class="say" id="say">Step into the picture</p>');
    panel(`<h1>${rope ? 'Stand with your rope' : 'Take your stance'}</h1><p>The countdown starts by itself when your whole body is visible.</p><button class="go" id="now">Start now</button>`);
    $('now').onclick = () => countdown(5);
    frame();
  }
  function countdown(n) {
    clearTimeout(timer);
    phase = 'count';
    panel(`<h1>Get ready</h1><p>${rope ? (plan.goal ? plan.goal + ' jumps' : 'Free jumping') + (plan.limit ? ` in ${plan.limit} min` : '') : `${plan.rounds} × ${plan.length} min, rest ${plan.rest} s`}</p>`);
    const tick = () => {
      if (!alive) return;
      if (!n) { over(''); beep(1320, 0.5); return begin(); }
      over(`<b class="num" role="status">${n--}</b>`); beep(660); timer = setTimeout(tick, 1000);
    };
    tick();
  }
  function begin() {
    phase = 'run'; since = performance.now(); counter.reset();
    if (!rope) phaseEnd = plan.length * 60000;
    live(); loop();
  }
  function live() {
    panel(`<div class="score"><b id="n">0</b><span id="n-text"></span></div>
      <div class="meter"><i id="meter"></i></div>
      <div class="facts"><p><b id="f-time">0:00</b>${rope ? (limit ? 'left' : 'time') : `<span id="f-round"></span>`}</p><p><b id="f-pace">0</b>${SPORT[type].pace}</p><p><b id="f-run">0</b>${rope ? 'in a row' : 'combos'}</p></div>
      <div class="pair" id="keys"><button class="ghost" id="pause">Pause</button><button class="go" id="end">Finish</button></div>`);
    $('pause').onclick = () => phase === 'pause' ? resume() : pause();
    $('end').onclick = finish;
    paint(true);
  }
  function pause() {
    if (phase !== 'run' && phase !== 'rest') return;
    acc = now(); pauses.push(acc); run.was = phase; phase = 'pause';
    over('<p class="say">Paused</p>'); $('pause').textContent = 'Resume';
  }
  function resume() { phase = run.was; since = performance.now(); counter.reset(); over(''); $('pause').textContent = 'Pause'; loop(); }

  // ---- counting ----
  function hit(h) {
    hits.push(h);
    if (rope) { if (hits.length === plan.goal) { beep(1320, 0.5); flash('Goal reached'); } else if (hits.length % 100 === 0) { beep(); flash(hits.length); } }
    else { if (h.type !== 'kick') rounds[round - 1]++; flash(NAMES[h.type]); }
  }
  function flash(text) { const f = $('flash'); f.textContent = text; f.classList.remove('go-on'); void f.offsetWidth; f.classList.add('go-on'); }

  function frame() {
    if (!alive || !stream) return;
    const next = () => video.requestVideoFrameCallback ? video.requestVideoFrameCallback(frame) : requestAnimationFrame(frame);
    if (phase !== 'pause' && video.readyState > 1 && video.currentTime !== frame.at) {
      frame.at = video.currentTime;
      let res;
      try { res = tracker.detectForVideo(video, performance.now()); } catch (e) { console.error(e); }
      if (res) {
        const lm = res.landmarks[0], world = res.worldLandmarks[0], t = performance.now();
        draw(lm);
        if (phase === 'position') {
          const ok = wholeBody(lm);
          $('say').textContent = ok ? 'Great, hold still' : bodyVisible(lm) ? 'Step back, show your feet' : 'Step into the picture';
          if (!ok) bodyFrom = 0; else if (!bodyFrom) bodyFrom = t; else if (t - bodyFrom > 1500) countdown(5);
        } else if (phase === 'run') {
          if (bodyVisible(lm)) { if (bodyAt < 0) over(''); bodyAt = t; } else if (bodyAt > 0 && t - bodyAt > 1500) { bodyAt = -1; over('<p class="say">Step back into the picture</p>'); }
          const at = now();
          if (rope) { if (lm && counter.push(lm, at)) hit({ t: at }); }
          else if (lm && bodyVisible(lm)) counter.push(world, at).forEach(hit);
        }
      }
    }
    next();
  }
  function draw(lm) {
    const w = canvas.width = video.videoWidth, h = canvas.height = video.videoHeight, c = canvas.getContext('2d');
    if (!lm) return;
    c.lineCap = 'round'; c.lineWidth = w / 90; c.strokeStyle = '#c39bf5'; c.fillStyle = '#fff';
    const good = i => (lm[i].visibility ?? 1) > 0.5;
    for (const [a, b] of BONES) if (good(a) && good(b)) { c.beginPath(); c.moveTo(lm[a].x * w, lm[a].y * h); c.lineTo(lm[b].x * w, lm[b].y * h); c.stroke(); }
    for (const i of rope ? [27, 28] : [15, 16]) if (good(i)) { c.beginPath(); c.arc(lm[i].x * w, lm[i].y * h, w / 45, 0, 7); c.fill(); }
  }

  // ---- demo: made-up movement, the result is not saved ----
  const ropeArt = up => `<g transform="translate(0 ${up ? -13 : 0})">${figure(POSES.stand)}</g><path class="arc" d="${up ? 'M72 95C-10 230 210 230 128 95' : 'M72 108C-20 -20 220 -20 128 108'}"/>`;
  function fake(at) {
    if (at < demoNext) return;
    if (rope) {
      hit({ t: at }); $('demo-art').innerHTML = ropeArt(true);
      setTimeout(() => { if (alive && $('demo-art')) $('demo-art').innerHTML = ropeArt(false); }, 190);
      demoNext = at + (Math.random() < 0.03 ? 1800 : 430 + Math.random() * 60);
    } else {
      const last = hits.at(-1), seq = ['jab', 'cross', 'hook', 'uppercut', 'kick'], i = last && at - last.t < 900 ? seq.indexOf(last.type) + 1 : 0;
      const kind = seq[i] || 'jab', side = kind === 'jab' || kind === 'hook' ? 'left' : 'right';
      hit({ t: at, type: kind, side }); $('demo-art').innerHTML = figure(POSES[kind === 'kick' ? 'round' : kind]);
      setTimeout(() => { if (alive && $('demo-art')) $('demo-art').innerHTML = figure(POSES.guard); }, 230);
      demoNext = at + (i > 0 && Math.random() < 0.45 || i > 3 ? 1700 : 420);
    }
  }

  function loop() {
    if (!alive || (phase !== 'run' && phase !== 'rest')) return;
    const at = now();
    if (demo && phase === 'run') fake(at);
    if (rope && limit && at >= limit) return finish();
    if (!rope && at >= phaseEnd) {
      if (phase === 'run') {
        if (round >= plan.rounds) return finish();
        phase = 'rest'; pauses.push(at); phaseEnd = at + plan.rest * 1000; beep(440, 0.7);
      } else { phase = 'run'; round++; rounds.push(0); phaseEnd = at + plan.length * 60000; counter.reset(); over(''); beep(1320, 0.5); }
      paint(true);
    }
    paint();
    requestAnimationFrame(loop);
  }
  function paint(force) {
    if (!$('n') || (!force && performance.now() - painted < 90)) return;
    painted = performance.now();
    const at = now(), times = (rope ? hits : punches()).map(h => h.t), n = total();
    $('n').textContent = n;
    $('f-pace').textContent = Math.round(paceNow(times, at));
    if (rope) {
      $('n-text').textContent = plan.goal ? `of ${plan.goal} jumps` : 'jumps';
      $('f-time').textContent = clock((limit ? limit - at : at) / 1000);
      const run = stats(times, pauses, at).runs.at(-1);
      $('f-run').textContent = run && at - run.to < 1200 ? run.n : 0;
      $('meter').style.width = Math.min(100, (plan.goal ? n / plan.goal : limit ? at / limit : 0) * 100) + '%';
    } else {
      const left = Math.max(0, phaseEnd - at), length = phase === 'rest' ? plan.rest * 1000 : plan.length * 60000;
      $('n-text').textContent = 'punches';
      $('f-time').textContent = clock(left / 1000); $('f-round').textContent = phase === 'rest' ? 'rest' : `round ${round} of ${plan.rounds}`;
      $('f-run').textContent = combos(hits).count;
      $('meter').style.width = (1 - left / length) * 100 + '%';
      if (phase === 'rest') over(`<p class="say">Rest</p><b class="num">${Math.ceil(left / 1000)}</b>`);
    }
  }

  function result() {
    const seconds = Math.round(now() / 1000), list = rope ? hits : punches(), s = stats(list.map(h => h.t), pauses, now(), rope ? 1200 : 3000);
    const start = new Date(Date.now() - now()), kg = +state.me.weight || 50;
    // Energy estimate: MET × weight × active hours (jump rope about 11.8, shadowboxing about 6)
    const w = { id: Date.now(), type, date: iso(start), at: start.toTimeString().slice(0, 5), count: list.length, seconds, pace: Math.round(s.pace), top: Math.round(s.top), kcal: Math.round((rope ? 11.8 : 6) * kg * s.active / 3.6e6) };
    if (rope) return { ...w, run: s.run, misses: s.misses, tricks: null };
    const c = combos(hits), count = k => hits.filter(h => h.type === k).length;
    return { ...w, combos: c.count, longest: c.longest, kicks: count('kick'), types: { jab: count('jab'), cross: count('cross'), hook: count('hook'), uppercut: count('uppercut') }, left: list.filter(h => h.side === 'left').length, rounds: rounds.slice(0, round) };
  }
  // Leaving the screen in the middle keeps what was already done.
  function keep() {
    if (!hits.length || phase === 'done') return null;
    const w = result();
    phase = 'done';
    if (demo) state.demo = { ...w, demo: true }; else { state.own = [w, ...state.own]; save('own'); }
    return w;
  }
  function finish() {
    acc = now(); since = performance.now();
    const w = keep();
    phase = 'done'; stop(); beep(990, 0.6);
    if (!w) toast('Nothing was counted, so nothing was saved');
    location.replace(w ? '#workout-' + w.id : '#' + SPORT[type].tab);
  }
  function stop() { alive = false; clearTimeout(timer); closeCamera(); lock?.release?.().catch(() => {}); removeEventListener('visibilitychange', hide, true); }
  function hide() { if (document.hidden) pause(); }

  addEventListener('visibilitychange', hide, true);
  $('close').onclick = () => { if (hits.length) finish(); else location.replace('#' + SPORT[type].tab); };
  $('flip').onclick = async () => {
    facing = facing === 'user' ? 'environment' : 'user'; closeCamera();
    try { await openCamera(); frame(); } catch { facing = facing === 'user' ? 'environment' : 'user'; toast('The other camera is not available'); try { await openCamera(); frame(); } catch { ready('The camera stopped working.'); } }
  };
  ready();
  return () => { const real = !demo; if (keep() && real) toast('Workout saved'); stop(); };
}
