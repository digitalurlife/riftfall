const $ = (q, el = document) => el.querySelector(q), $$ = (q, el = document) => [...el.querySelectorAll(q)];
const root = document.documentElement, still = matchMedia('(prefers-reduced-motion: reduce)');
const wait = ms => new Promise(r => setTimeout(r, ms));

/* ---------- sound ---------- */
let soundOn = true, audio, out, last = {};
try { soundOn = localStorage.getItem('rift_sound') !== 'off'; } catch { /* private mode: sound just isn't remembered */ }
const SOUNDS = ['open', 'tick', 'click', 'shut', 'slot', 'page', 'chest', 'locked', 'copy', 'gain', 'lose', 'levelup', 'sword', 'axe', 'trident', 'shield', 'bow', 'crossbow', 'armor'], ready = {};
/** Fetches the sounds one by one, so the first use has no delay. */
async function prepare() {
  if (!soundOn || !window.OfflineAudioContext) return;
  for (const n of SOUNDS) if (!ready[n]) try { ready[n] = await new OfflineAudioContext(1, 1, 44100).decodeAudioData(await (await fetch(`/assets/sounds/${n}.mp3`, { cache: 'no-cache' /* ask the server, so a changed sound is heard at once */ })).arrayBuffer()); } catch { /* this one stays silent */ }
}
function wake() { if (!audio) { audio = new AudioContext(); out = audio.createDynamicsCompressor(); out.threshold.value = -10; out.ratio.value = 6; out.connect(audio.destination); } }
function play(name, { x = innerWidth / 2, speed = 1, volume = 1 } = {}) {
  if (!soundOn || !ready[name] || !window.AudioContext || performance.now() - (last[name] ?? -99) < 45) return;
  last[name] = performance.now();
  try {
    wake();
    if (audio.state === 'suspended') { if (!(navigator.userActivation?.hasBeenActive ?? true)) return; audio.resume(); }
    const src = audio.createBufferSource(), gain = audio.createGain(), pan = audio.createStereoPanner();
    src.buffer = ready[name]; src.playbackRate.value = speed * (.96 + Math.random() * .08); gain.gain.value = volume; pan.pan.value = Math.max(-.4, Math.min(.4, (x / innerWidth - .5) * .8));
    src.connect(gain).connect(pan).connect(out); src.start();
  } catch { /* the website works without sound */ }
}
const soundBtn = $('#sound');
function paintSound() { soundBtn.setAttribute('aria-pressed', soundOn); $('img', soundBtn).src = `/assets/emoji/${soundOn ? 'bell' : 'mute'}.png`; soundBtn.title = soundOn ? 'Sounds are on' : 'Sounds are off'; }
soundBtn.onclick = () => { soundOn = !soundOn; try { localStorage.setItem('rift_sound', soundOn ? 'on' : 'off'); } catch { /* not remembered */ } paintSound(); prepare().then(() => play('copy')); };
paintSound();

/* ---------- small helpers ---------- */
/** A picture that did not arrive gets one more try. */
const retry = i => { if (i.dataset.again) return; i.dataset.again = 1; setTimeout(() => { i.src = i.src; }, 700); };
document.addEventListener('error', e => { if (e.target.matches?.('img')) retry(e.target); }, true); $$('img').forEach(i => { if (i.complete && !i.naturalWidth) retry(i); });
let hush; function say(text) { const el = $('#say'); el.textContent = text; el.classList.add('on'); clearTimeout(hush); hush = setTimeout(() => el.classList.remove('on'), 1600); }
const middle = el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
const again = (el, cls) => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };

/* ---------- the night forest behind the logo (pictures come from art.py) ---------- */
const picture = {}; const load = n => picture[n] ??= Object.assign(new Image(), { src: `/assets/night/${n}.png` });
function scene(canvas, stop) {
  const g = canvas.getContext('2d', { alpha: false }), SIZE = innerWidth < 760 ? 3 : 4, art = Object.fromEntries(['ground', 'rocks', 'tree1', 'tree2', 'bush', 'bush2', 'tufts', 'log', 'fox', 'fire', 'moon', 'far', 'mid'].map(n => [n, load(n)]));
  let W, H, G, sky, stars, place, cx, top, len, fire, mx = 0, tx = 0, seen = true, frame = 0, before = 0;
  const noise = n => { n = Math.sin(n * 127.1) * 43758.5; return n - Math.floor(n); };
  const smooth = t => { const i = Math.floor(t), f = t - i, u = f * f * (3 - 2 * f); return noise(i) * (1 - u) + noise(i + 1) * u; };
  const SKY = [[0, '#0f1757'], [.16, '#16237a'], [.3, '#1c3096'], [.42, '#2743b4'], [.5, '#2f52c6'], [.6, '#2546b0'], [.8, '#1f3a9c'], [1, '#1a318a']], GRID = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  function size() {
    W = canvas.width = Math.ceil(canvas.clientWidth / SIZE); H = canvas.height = Math.ceil(canvas.clientHeight / SIZE); G = H - 28;
    sky = new OffscreenCanvas(W, G); const s = sky.getContext('2d');
    for (let y = 0; y < G; y++) { const p = y / G, i = SKY.findLastIndex(k => k[0] <= p), a = SKY[i], b = SKY[i + 1] ?? a, k = (p - a[0]) / (b[0] - a[0] || 1); s.fillStyle = a[1]; s.fillRect(0, y, W, 1); s.fillStyle = b[1]; for (let x = 0; x < W; x++) if (GRID[(y % 4) * 4 + x % 4] < k * 16) s.fillRect(x, y, 1, 1); }
    stars = Array.from({ length: Math.round(W / 6) }, (_, i) => [noise(i) * W | 0, noise(i + 99) * G * .55 | 0, noise(i + 7) * 6, noise(i + 40) > .88 ? 2 : 1]);
    // What stands where: [picture, x]. The middle stays free for the logo and the words.
    const side = W / 2 - 58, big = side > 60; fire = big ? Math.round((W - side * .8) / 16) * 16 : Math.round(W * .52 / 16) * 16;
    place = big ? [['tree2', -16], ['tree1', side * .55], ['tree1', W - 40], ['bush', side * .34], ['tufts', side * .08], ['bush2', side * .88], ['tufts', W / 2 - 34], ['tufts', W / 2 + 26], ['bush2', fire - 30], ['log', Math.min(W - 46, fire + 58)], ['tufts', fire + 50]] : [['tree2', -44], ['tree1', W - 28], ['bush', 4], ['tufts', 36], ['log', W - 42]];
    // The rift ends behind the logo, so it never runs through the words.
    const logo = $('.logo'), low = logo.offsetTop + logo.offsetHeight + logo.offsetParent.offsetTop;
    cx = W / 2 | 0; top = H * .03 | 0; len = Math.max(40, (low / SIZE | 0) + 3 - top);
  }
  const RIFT = ['#ffffff', '#ead1ff', '#c07bff', '#9b45f5', '#6d22c9', '#43118c', '#2a0a5e'];
  function rift(t) {
    for (let y = 0; y < len; y += 2) {
      const p = y / len, half = Math.sin(Math.PI * p) ** .7 * Math.min(34, W * .13) * (1 + .05 * Math.sin(t * 1.4)) + (smooth(y / 5 + t * 1.1) - .5) * 9;
      if (half < 1) continue;
      const mid = cx + Math.round((smooth(y / 9) - .5) * 14);
      for (let x = -Math.round(half / 2) * 2; x <= half; x += 2) {
        const e = 1 - Math.abs(x) / half, swirl = smooth(x / 6 + Math.sin(y / 13 + t) * 1.7 + 50) + smooth(y / 7 - t * 2.2 + 20);
        g.fillStyle = e < .12 ? RIFT[0] : e < .24 ? RIFT[1] : e < .4 ? RIFT[2] : RIFT[Math.min(6, 3 + Math.floor(swirl * 2))]; g.fillRect(mid + x, top + y, 2, 2);
      }
    }
  }
  const dot = (x, y, s, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), s, s); };
  const strip = (im, x, y) => { x = Math.round(x) % im.width; for (x = x > 0 ? x - im.width : x; x < W; x += im.width) g.drawImage(im, x, Math.round(y)); };
  function draw(now) {
    if (!canvas.isConnected || stop.aborted) return;
    frame = requestAnimationFrame(draw); if (!seen || document.hidden || now - before < 32) return; before = now;
    mx += (tx - mx) * .08; paint(now / 1000);
  }
  function paint(t) {
    const deep = scrollY / SIZE, near = Math.round(mx * 9);
    g.drawImage(sky, 0, 0);
    for (const [x, y, p, s] of stars) if (Math.sin(t * 1.3 + p) > -.6) dot(x, y, s, Math.sin(t * 1.3 + p) > .4 ? '#e8f0ff' : '#7f9bea');
    const shot = t % 9; if (shot < .7) for (let i = 0; i < 9; i++) dot(W * (.2 + noise(Math.floor(t / 9)) * .4) + shot * 130 - i * 2, 8 + shot * 46 - i * .8, 1, i < 3 ? '#fff' : '#9db7f5');
    g.drawImage(art.moon, Math.round(W > 230 ? W * .77 - 29 : W - 46) + Math.round(mx * 2), Math.round(H * .04 + deep * .3));
    for (let i = 0; i < 5; i++) { const w = 40 + noise(i + 2) * 60 | 0, x = Math.floor((noise(i + 5) * W * 1.5 + t * (1.5 + i * .4)) % (W + 130)) - 110, y = G * (.08 + i * .1) + deep * .25 | 0; g.fillStyle = i % 2 ? '#3557c9' : '#16247c'; g.fillRect(x, y, w, 4); g.fillRect(x + 8, y - 4, w * .55 | 0, 4); g.fillRect(x + 18, y + 4, w * .7 | 0, 3); }
    strip(art.far, mx * 3 + 40, G - 78 + deep * .16); g.fillStyle = '#3c62d822'; g.fillRect(0, G - 42, W, 14); g.fillStyle = '#3c62d833'; g.fillRect(0, G - 35, W, 5);
    strip(art.mid, mx * 5, G - 86 + deep * .08);
    rift(t);
    // Everything close: the trees, then the light of the fire, then what the light falls on.
    const put = n => ([k, x]) => { if (k.startsWith('tree') === n) g.drawImage(art[k], Math.round(x) + near, G - art[k].height + 1); };
    place.forEach(put(true));
    const fx = fire + near, glow = .8 + .2 * smooth(t * 7); g.fillStyle = '#ff8f3c';
    for (const [w, h, a] of [[132, 80, .035], [108, 66, .04], [84, 52, .05], [60, 38, .07], [38, 26, .1]]) { g.globalAlpha = a * glow; g.fillRect(fx + 24 - w / 2 | 0, G - h, w, h); g.fillRect(fx + 24 - w / 2 + 6 | 0, G - h - 6, w - 12, 6); } g.globalAlpha = 1;
    strip(art.ground, near, G); g.drawImage(art.rocks, fx, G); place.forEach(put(false));
    const log = place.find(p => p[0] === 'log')[1]; g.drawImage(art.fox, t % 3.4 < 1.7 ? 0 : 24, 0, 24, 10, Math.round(log) + near + 12, G - 25, 24, 10);
    g.drawImage(art.fire, (t * 9 | 0) % 8 * 20, 0, 20, 24, fx + 14, G - 23, 20, 24);
  }
  const go = () => {
    if (stop.aborted) return; size(); paint(1); addEventListener('resize', () => { size(); paint(1); }, { signal: stop }); $('.logo').addEventListener('load', size, { signal: stop });
    if (still.matches) return;
    new IntersectionObserver(e => { seen = e[0].isIntersecting; }).observe(canvas);
    addEventListener('pointermove', e => { tx = .5 - e.clientX / innerWidth; }, { passive: true, signal: stop });
    frame = requestAnimationFrame(draw); stop.addEventListener('abort', () => cancelAnimationFrame(frame));
  };
  return Promise.all(Object.entries(art).map(async ([n, i]) => { try { await i.decode(); } catch { await wait(700); i.src = `/assets/night/${n}.png?again`; await i.decode(); } })).then(go, () => { canvas.hidden = true; /* the plain blue sky stays */ });
}

/* ---------- things on the pages ---------- */
/** Arrow keys and clicks for a row of tabs. */
function tabs(list, choose) {
  const all = $$('[role=tab]', list); const go = (i, focus) => { const b = all[(i + all.length) % all.length]; if (b.ariaSelected === 'true') return; all.forEach(o => { o.ariaSelected = String(o === b); o.tabIndex = o === b ? 0 : -1; }); if (focus) b.focus(); choose(b, all.indexOf(b)); };
  all.forEach((b, i) => { b.onclick = () => go(i); b.onkeydown = e => { const d = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: all.length - 1 }[e.key]; if (d !== undefined) { e.preventDefault(); go(d, true); } }; });
  return go;
}
function hotbar(stop) {
  const bar = $('.hotbar'); if (!bar) return;
  const kit = bar.closest('.kit'), panel = $('#class'), img = $('.stage img'); let turn = 0;
  // The turning picture is bigger, so it replaces the still one only once it has loaded.
  const spin = id => { const mine = ++turn; if (still.matches) return; const full = new Image(); full.src = `/assets/spin/${id}.webp`; full.decode().then(() => { if (mine === turn) setTimeout(() => { if (mine === turn) img.src = full.src; }, 450); }).catch(() => {}); };
  const go = tabs(bar, (b, i) => {
    const d = b.dataset; kit.style.setProperty('--c', d.color); $('.pick').style.setProperty('--at', i); img.src = $('img', b).src;
    $('h3', panel).textContent = d.name; $('.role').textContent = d.role; $('#passive').textContent = d.passive; $('#ultimate').textContent = d.ultimate; panel.setAttribute('aria-labelledby', b.id);
    again(panel, 'swap'); play('slot', { x: middle(b)[0], volume: .7 }); play(d.class, { x: middle(b)[0] }); spin(d.class);
  });
  new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { o.disconnect(); if (!turn) spin($('[aria-selected=true]', bar).dataset.class); } }).observe(bar);
  addEventListener('keydown', e => { if (e.key >= '1' && e.key <= $$('button', bar).length && !e.ctrlKey && !e.metaKey && !e.altKey) { const r = kit.getBoundingClientRect(); if (r.bottom > 0 && r.top < innerHeight) go(e.key - 1); } }, { signal: stop });
}
function strength() {
  const pips = $('#pips'); if (!pips) return; let v = 0; const box = $('.meter');
  const show = () => {
    $$('i', pips).forEach(p => { const n = +p.dataset.v; p.className = `${n >= 0 && n <= v && v >= 0 ? 'on' : ''} ${n < 0 && n >= v ? 'low' : ''} ${n === v ? 'at' : ''} ${n === 5 && v === 5 ? 'max' : ''}`; });
    pips.ariaLabel = `Strength ${v}`;
    $('#now').innerHTML = `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v)} Strength<span>${v === 5 ? 'Ultimate unlocked!' : `${5 - v} more for your ultimate`}</span>`;
    $('#kill').disabled = v === 5; $('#die').disabled = v === -3;
  };
  $('#kill').onclick = e => { if (v >= 5) return; v++; show(); const at = middle($('.at', pips)); play('gain', { speed: 1 + (v + 3) * .06, x: at[0] }); if (v === 5) { play('levelup'); again(box, 'boom'); } };
  $('#die').onclick = () => { if (v <= -3) return; const at = middle($('.at', pips)); v--; show(); play('lose', { speed: 1 + v * .04, x: at[0] }); again(box, 'shake'); };
  show();
}
/** The real ranks and teams. The bot puts them on GitHub from the game server. Without an answer the page stays as it was built. */
async function live(stop) {
  const boxes = $$('[data-live]'); if (!boxes.length) return;
  try {
    const answer = await fetch('https://raw.githubusercontent.com/digitalurlife/riftfall/data/ranks.json', { signal: stop }); if (!answer.ok) return;
    const lists = await answer.json();
    boxes.forEach(box => {
      const rows = lists[box.dataset.live]; if (!rows?.length) return;
      const list = document.createElement('ol'); list.className = 'rows';
      rows.forEach((r, k) => { const li = document.createElement('li'); for (const [tag, text] of [['b', r.rank ?? k + 1], ['span', r.name], ...(r.elo === undefined ? [] : [['em', r.elo.toLocaleString('en-US')]])]) li.append(Object.assign(document.createElement(tag), { textContent: text })); list.append(li); });
      $('.empty, .rows', box).replaceWith(list);
    });
  } catch { /* offline: the page still works */ }
}
/** The creators who picked a code, also from the bot. */
async function creators(stop) {
  const box = $('[data-creators]'); if (!box) return;
  try {
    const answer = await fetch('https://raw.githubusercontent.com/digitalurlife/riftfall/data/creators.json', { signal: stop }); if (!answer.ok) return;
    const all = await answer.json(); if (!all.length) return;
    const el = (tag, props, ...inside) => { const e = Object.assign(document.createElement(tag), props); e.append(...inside); return e; };
    const pic = (src, size, cls = 'pix') => el('img', { src, alt: '', width: size, height: size, className: cls });
    box.replaceChildren(el('ul', { className: 'tiles two' }, ...all.map(c => el('li', { className: `panel creator${c.week ? ' week' : ''}` },
      pic(c.uuid ? `https://mc-heads.net/avatar/${encodeURIComponent(c.uuid)}/64` : '/assets/rf-logo.jpg', 64),
      el('div', {}, ...(c.week ? [el('small', {}, pic('/assets/emoji/crown.png', 20), 'Creator of the Week')] : []), el('b', { textContent: c.name }),
        ...(c.players ? [el('span', { textContent: `${c.players} ${c.players === 1 ? 'player' : 'players'} used the code` })] : []),
        ...(c.post?.url.startsWith('https://') ? [el('a', { href: c.post.url, target: '_blank', rel: 'noopener', textContent: `Last ${c.post.kind} on ${c.post.site}` })] : [])),
      (() => { const b = el('button', { type: 'button', ariaLabel: `Copy /creator ${c.code}` }, el('code', { textContent: c.code }), pic('/assets/emoji/order.png', 22)); b.dataset.copy = `/creator ${c.code}`; return b; })()))));
    copies(box);
  } catch { /* offline: the page still works */ }
}
const copies = box => $$('[data-copy]', box).forEach(b => { b.onclick = async () => { const ok = await COPY(b.dataset.copy); say(ok ? 'Copied!' : b.dataset.copy); play(ok ? 'copy' : 'slot', { x: middle(b)[0] }); }; });
/** The application forms. The bot gives each player their own link: #kind.token.webhook.key. It opens the form, and the answers go to Discord through that webhook. */
function apply(stop) {
  if (!$('#how')) return;
  const [kind, token, hook, key] = location.hash.slice(1).split('.'), form = $$('form[data-apply]').find(f => f.dataset.apply === kind);
  if (!form || !/^[0-9a-f]{32}$/.test(token) || !/^\d{17,20}$/.test(hook) || !/^[\w-]{50,100}$/.test(key)) return;
  const url = `https://discord.com/api/webhooks/${hook}/${key}`, saved = `apply-${kind}`, problem = $('.problem', form), send = $('[type=submit]', form);
  // Only our own Discord, so nobody can use a made-up link to this page to collect answers. 'old' if the link stopped working.
  const check = async () => { const r = await fetch(url, { signal: stop }); return r.ok ? (await r.json()).guild_id === '1518614059677651056' : r.status === 401 || r.status === 404 ? false : Promise.reject(new Error(r.status)); };
  const old = () => { form.hidden = true; $('#how').hidden = false; $('#how .problem').textContent = 'This link does not work any more. Get a new one in our Discord. Your answers are kept.'; };
  const texts = $$('input[type=text], textarea', form);
  $('#how').hidden = true; form.hidden = false;
  // A reload does not lose the answers. They are gone when the tab closes.
  try { for (const [n, v] of Object.entries(JSON.parse(sessionStorage.getItem(saved) ?? '{}'))) { const f = form.elements[n]; if (f) f.value = v; } } catch { /* start empty */ }
  form.oninput = e => { e.target.setCustomValidity?.(''); try { sessionStorage.setItem(saved, JSON.stringify(Object.fromEntries(new FormData(form)))); } catch { /* not kept */ } };
  check().then(ok => { if (!ok) old(); }, () => { /* no internet right now: it is checked again when they send */ });
  form.onsubmit = async e => {
    e.preventDefault();
    for (const t of texts) { const n = t.value.trim().length; t.setCustomValidity(n < t.dataset.min && (t.required || n) ? n ? 'Please write a bit more.' : 'Please fill this in.' : ''); }
    if (!form.reportValidity()) return;
    send.disabled = true; problem.textContent = '';
    try {
      if (!await check()) return old();
      const answers = new FormData(form), body = new FormData();
      body.append('files[0]', new Blob([JSON.stringify({ token, answers: $$('.ask', form).map((_, k) => answers.get(`q${k}`)) })], { type: 'application/json' }), 'application.json');
      const r = await fetch(url, { method: 'POST', body }); if (!r.ok) throw new Error(r.status);
      try { sessionStorage.removeItem(saved); } catch { /* nothing was kept */ }
      history.replaceState(null, '', location.pathname); form.hidden = true;
      $('#sent').hidden = false; $('#sent').scrollIntoView({ block: 'center' }); $('#sent').focus({ preventScroll: true }); play('levelup');
    } catch { problem.textContent = 'That did not work. Your answers are still here, so please try again.'; play('lose'); } finally { send.disabled = false; }
  };
}
const COPY = async text => { try { await navigator.clipboard.writeText(text); return true; } catch { return false; } };
let stopPage = new AbortController(), painted;
function start() {
  stopPage.abort(); stopPage = new AbortController(); const stop = stopPage.signal;
  if ($('#scene')) painted = scene($('#scene'), stop);
  // The title drops in letter by letter. Screen readers get the whole words.
  $$('main h1').forEach(h => { const text = h.textContent; let k = 0; h.ariaLabel = text; h.replaceChildren(...text.split(/(\s+)/).map(w => { if (!w.trim()) return w; const s = document.createElement('span'); s.ariaHidden = 'true'; s.className = 'word'; s.append(...[...w].map(c => { const i = document.createElement('i'); i.textContent = c; i.style.setProperty('--k', k++); return i; })); return s; })); });
  hotbar(stop); strength(); live(stop); creators(stop); apply(stop);
  if ($('.tabs')) tabs($('.tabs'), b => { $$('[role=tabpanel]').forEach(p => { p.hidden = p.id !== b.getAttribute('aria-controls'); if (!p.hidden) again(p, 'pop'); }); play('slot', { x: middle(b)[0] }); });
  copies(document);
  $$('[data-locked]').forEach(b => { b.onclick = () => { again(b, 'no'); play('locked', { x: middle(b)[0] }); say('Still locked'); }; });
  $$('.rule').forEach(d => { $$('li', d).forEach((l, k) => l.style.setProperty('--k', k)); $('summary', d).onclick = () => play('page', { x: middle(d)[0] }); });
  $$('[data-spin]').forEach(img => { const quiet = img.src, card = img.closest('a'); card.onpointerenter = e => { if (e.pointerType === 'mouse' && !still.matches) img.src = img.dataset.spin; }; card.onpointerleave = () => { img.src = quiet; }; });
  const line = $('.depth'); if (line) { const fall = () => { const p = Math.min(1, scrollY / Math.max(1, root.scrollHeight - innerHeight)); line.style.setProperty('--fall', p); $('span', line).textContent = `Y ${Math.round(72 - p * 136)}`; }; addEventListener('scroll', fall, { passive: true, signal: stop }); fall(); }
  // Boxes drop into place the first time you reach them.
  const see = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('on'); see.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
  $$('main .panel, main .title, .hotbar, .frames li, .cmds li, .steps, .end').forEach(el => { if (el.closest('[hidden]') || el.parentElement.closest('.place')) return; el.classList.add('place'); el.style.setProperty('--k', el.matches('li, li > *') ? Math.min(6, [...(el.closest('li').parentElement.children)].indexOf(el.closest('li'))) : 0); see.observe(el); });
}

/* ---------- one click sound for everything else, and a quiet tick on hover ---------- */
document.addEventListener('click', e => { const b = e.target.closest?.('a, button'); if (b && !b.matches('[role=tab], [data-copy], [data-locked], #kill, #die, #sound, #menu')) { play('click', { x: e.clientX || undefined }); } });
document.addEventListener('pointerover', e => { if (e.pointerType !== 'mouse') return; const b = e.target.closest?.('a, button, summary'); if (b && !b.contains(e.relatedTarget)) play('tick', { x: e.clientX }); });

/* ---------- menu on phones ---------- */
const nav = $('#nav'), menu = $('#menu');
function toggle(on) { if (nav.classList.contains('on') === on) return; nav.classList.toggle('on', on); menu.setAttribute('aria-expanded', on); }
menu.onclick = () => { toggle(!nav.classList.contains('on')); play(nav.classList.contains('on') ? 'chest' : 'slot', { x: innerWidth }); };
addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('on')) { toggle(false); menu.focus(); } });
document.addEventListener('pointerdown', e => { if (!e.target.closest('.top')) toggle(false); });

/* ---------- pages change behind the closed wall ---------- */
const state = (...on) => { root.classList.remove('shut', 'open', 'gone', 'bump', 'first'); root.classList.add(...on); };
let trip = 0;
async function openWall(sound = true) { state('open'); if (sound) play('open', { volume: .75 });
  const mine = trip; await wait(still.matches ? 0 : 520); if (mine === trip) state('open', 'gone'); }
const same = u => u.pathname === location.pathname;
const jump = hash => { let el = null; try { if (hash) el = document.getElementById(decodeURIComponent(hash.slice(1))); } catch { /* a broken link: stay at the top */ } if (el?.matches('details')) el.open = true; if (el) el.scrollIntoView({ behavior: 'instant' }); else scrollTo({ top: 0, behavior: 'instant' }); };
async function visit(url, push) {
  const mine = ++trip; toggle(false); root.classList.remove('gone'); void root.offsetWidth; state('shut'); play('shut', { volume: .8 });
  const get = fetch(url).then(r => { if (!r.ok) throw new Error(r.status); return r.text(); });
  try {
    const [text] = await Promise.all([get, wait(still.matches ? 0 : 300)]); if (mine !== trip) return;
    const page = new DOMParser().parseFromString(text, 'text/html'), next = $('#main', page); if (!next) throw new Error('not a page');
    root.classList.add('bump'); if (push) history.pushState(null, '', url);
    $('#main').replaceWith(document.adoptNode(next)); document.title = page.title; $('meta[name=description]').content = $('meta[name=description]', page)?.content ?? '';
    $$('a', nav).forEach(a => { if (same(new URL(a.href))) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    jump(new URL(url, location.href).hash); start(); $('#main').focus({ preventScroll: true }); await Promise.all([wait(still.matches ? 0 : 130), Promise.race([painted, wait(900)])]); if (mine === trip) openWall();
  } catch (e) { console.warn('Opening the page the normal way:', e); if (mine === trip) location.href = url; }
}
document.addEventListener('click', e => {
  const a = e.target.closest?.('a[href]'); if (!a || e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || a.target) return;
  const u = new URL(a.href); if (u.origin !== location.origin) return;
  if (same(u)) { if (!u.hash) { e.preventDefault(); toggle(false); scrollTo({ top: 0 }); } return; }
  e.preventDefault(); visit(u.href, true);
});
let here = location.pathname; history.scrollRestoration = 'manual';
addEventListener('popstate', () => { if (location.pathname !== here) visit(location.href, false); });
new MutationObserver(() => { here = location.pathname; }).observe($('title'), { childList: true });

/* ---------- first look ---------- */
let known = false; try { known = !!sessionStorage.getItem('rift_seen'); sessionStorage.setItem('rift_seen', '1'); } catch { /* show the opening again */ }
root.classList.add('ready', 'first'); root.style.setProperty('--wait', known ? '.15s' : '.8s');
start(); try { if (soundOn) wake(); } catch { /* no sound in this browser */ }
const logo = $('.logo');
await Promise.all([wait(still.matches ? 0 : known ? 180 : 900), Promise.race([Promise.all([document.fonts.ready, painted, logo?.decode().catch(() => {})]), wait(2500)])]);
prepare();
// Browsers keep a page silent until the first click or key press, so that click opens the wall.
if (soundOn && audio?.state === 'suspended') { const gate = $('#gate'); gate.showModal(); await new Promise(r => { gate.onclose = r; }); }
if (location.hash) jump(location.hash);
openWall();
