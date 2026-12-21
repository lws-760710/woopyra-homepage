
{
const calmQ = matchMedia('(prefers-reduced-motion: reduce)');
let calm = calmQ.matches;

/* nav */
const nav = document.getElementById('nav'), menu = document.getElementById('menu');
const setMenu = (o, focusBtn) => { nav.classList.toggle('open', o); menu.setAttribute('aria-expanded', o); menu.setAttribute('aria-label', o ? '메뉴 닫기' : '메뉴 열기'); if (!o && focusBtn) menu.focus(); };
menu.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) setMenu(false, true); });
const onScroll = () => nav.classList.toggle('on', scrollY > 30);
addEventListener('scroll', onScroll, {passive:true}); onScroll();


/* reveal */
if (!calm && 'IntersectionObserver' in window) {
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.remove('pre'); e.target.classList.add('in'); io.unobserve(e.target); }
  }), {threshold:.12});
  document.querySelectorAll('.reveal').forEach(el => {
    if (el.getBoundingClientRect().top > innerHeight) { el.classList.add('pre'); io.observe(el); }
  });
}

if (document.getElementById('net')) {
/* hero network: runs only while the hero is visible and the tab is shown */
const cv = document.getElementById('net'), cx = cv.getContext('2d');
let W, H, nodes = [], heroOn = true, raf = 0;
const size = () => {
  const dpr = Math.min(devicePixelRatio || 1, 1.5);
  W = cv.clientWidth; H = cv.clientHeight;
  cv.width = W * dpr; cv.height = H * dpr; cx.setTransform(dpr,0,0,dpr,0,0);
  const n = Math.round(Math.min(W < 700 ? 34 : 64, W * H / 20000));
  nodes = Array.from({length:n}, () => ({x:Math.random()*W, y:Math.random()*H, vx:(Math.random()-.5)*.3, vy:(Math.random()-.5)*.3, r:Math.random()*1.6+.8}));
  draw();
};
function draw() {
  cx.clearRect(0,0,W,H);
  for (let i = 0; i < nodes.length; i++) {
    const a = nodes[i];
    for (let j = i+1; j < nodes.length; j++) {
      const b = nodes[j], d = Math.hypot(a.x-b.x, a.y-b.y);
      if (d < 140) { cx.strokeStyle = `rgba(126,150,255,${(1-d/140)*.26})`; cx.lineWidth = 1; cx.beginPath(); cx.moveTo(a.x,a.y); cx.lineTo(b.x,b.y); cx.stroke(); }
    }
    cx.fillStyle = 'rgba(158,178,255,.85)'; cx.beginPath(); cx.arc(a.x,a.y,a.r,0,7); cx.fill();
  }
}
function tick() {
  raf = 0;
  if (calm || !heroOn || document.hidden) return;
  for (const p of nodes) { p.x += p.vx; p.y += p.vy; if (p.x < 0 || p.x > W) p.vx *= -1; if (p.y < 0 || p.y > H) p.vy *= -1; }
  draw(); raf = requestAnimationFrame(tick);
}
const start = () => { if (!raf && !calm && heroOn && !document.hidden) raf = requestAnimationFrame(tick); };
new ResizeObserver(size).observe(cv);
new IntersectionObserver(es => { heroOn = es[0].isIntersecting; start(); }).observe(cv);
document.addEventListener('visibilitychange', start);
calmQ.addEventListener('change', e => { calm = e.matches; start(); });

}
if (document.getElementById('board')) {
/* game preview: starts only when asked */
const board = document.getElementById('board'), grid = document.getElementById('grid'), playBtn = document.getElementById('gplay');
let mode = 'o', run = 0, timer = null, cells = [];
const sleep = ms => new Promise(r => { timer = setTimeout(r, ms); });
const build = n => { grid.style.gridTemplateColumns = `repeat(${n},1fr)`; grid.innerHTML = ''; cells = [];
  for (let i = 0; i < n*n; i++) { const c = document.createElement('div'); c.className = 'c'; grid.appendChild(c); cells.push(c); } };
const put = (i, col) => { const s = document.createElement('i'); s.className = 'sn ' + col; cells[i].appendChild(s); requestAnimationFrame(() => requestAnimationFrame(() => s.classList.add('in'))); return s; };
const omokSeq = [[7,7,'b'],[7,8,'w'],[6,6,'b'],[8,8,'w'],[5,5,'b'],[4,4,'w'],[8,6,'b'],[6,8,'w'],[9,5,'b'],[5,9,'w'],[6,7,'b'],[10,4,'w'],[8,7,'b'],[9,7,'w'],[5,7,'b'],[4,7,'w'],[6,5,'b'],[7,5,'w'],[7,6,'b'],[6,4,'w'],[9,6,'b'],[5,6,'w'],[10,6,'b']];
function stillOmok(k) { board.classList.remove('rv'); build(15); const S = {}; for (const [r,c,col] of omokSeq.slice(0,k)) { S[r*15+c] = put(r*15+c, col); } return S; }
async function omok(id) {
  board.classList.remove('rv'); build(15); const S = {};
  for (const [r,c,col] of omokSeq) { if (id !== run) return; S[r*15+c] = put(r*15+c, col); await sleep(calm ? 60 : 420); }
  for (const r of [6,7,8,9,10]) S[r*15+6]?.classList.add('win');
}
async function reversi(id) {
  board.classList.add('rv'); build(8);
  const B = Array(64).fill(0), S = {};
  const set = (i,v) => { B[i] = v; S[i] = put(i, v === 1 ? 'b' : 'w'); };
  set(27,2); set(36,2); set(28,1); set(35,1);
  const dirs = [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]];
  const flips = (i,p) => { const r0 = i>>3, c0 = i&7, out = []; if (B[i]) return out;
    for (const [dr,dc] of dirs) { let r = r0+dr, c = c0+dc; const line = [];
      while (r>=0&&r<8&&c>=0&&c<8&&B[r*8+c] === 3-p) { line.push(r*8+c); r+=dr; c+=dc; }
      if (line.length && r>=0&&r<8&&c>=0&&c<8&&B[r*8+c] === p) out.push(...line); }
    return out; };
  let p = 1, pass = 0;
  while (pass < 2 && id === run) {
    const moves = []; for (let i = 0; i < 64; i++) { const f = flips(i,p); if (f.length) moves.push([i,f]); }
    if (!moves.length) { pass++; p = 3-p; continue; } pass = 0;
    moves.sort((a,b) => b[1].length - a[1].length + (Math.random()-.5)*4);
    const [i,f] = moves.find(([i]) => [0,7,56,63].includes(i)) || moves[0];
    set(i,p); for (const j of f) { B[j] = p; S[j].className = 'sn in ' + (p === 1 ? 'b' : 'w'); }
    p = 3-p; await sleep(calm ? 60 : 480);
  }
}
const setPlaying = on => { playBtn.textContent = on ? '■ 멈추기' : '▶ 대국 보기'; };
async function play() { const id = ++run; clearTimeout(timer); setPlaying(true);
  if (mode === 'o') await omok(id); else await reversi(id);
  if (id === run) setPlaying(false); }
const stop = () => { run++; clearTimeout(timer); setPlaying(false); };
playBtn.addEventListener('click', () => playBtn.textContent.startsWith('■') ? stop() : play());
document.querySelectorAll('.gctl [data-g]').forEach(b => b.addEventListener('click', () => {
  document.querySelectorAll('.gctl [data-g]').forEach(x => x.setAttribute('aria-pressed', x === b));
  mode = b.dataset.g; stop(); if (mode === 'o') stillOmok(11); else { board.classList.add('rv'); build(8); [[27,'w'],[36,'w'],[28,'b'],[35,'b']].forEach(([i,c]) => put(i,c)); }
}));
new IntersectionObserver(es => { if (!es[0].isIntersecting) stop(); }).observe(board);
stillOmok(11);
}
}

/* desktop: scale the page body so each page fits one screen */
(() => {
  const q = matchMedia('(min-width: 861px) and (min-height: 560px)');
  const fit = () => {
    document.querySelectorAll('main > .band > .wrap, main > .hero > .wrap').forEach(w => {
      w.style.zoom = ''; w.style.width = ''; w.style.maxWidth = ''; w.parentElement.style.overflowY = '';
      if (!q.matches) return;
      const box = w.parentElement, cs = getComputedStyle(box);
      const avail = box.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
      const base = w.getBoundingClientRect().width;
      let z = 1;
      for (let k = 0; k < 5; k++) {
        const need = w.getBoundingClientRect().height;
        if (need <= avail + 1) break;
        z = Math.max(.6, z * avail / need - .01);
        w.style.zoom = z.toFixed(3); w.style.maxWidth = 'none'; w.style.width = (base / z).toFixed(0) + 'px';
        if (z <= .6) break;
      }
      if (w.getBoundingClientRect().height > avail + 1) w.parentElement.style.overflowY = 'auto';
    });
  };
  addEventListener('load', fit); addEventListener('resize', fit); q.addEventListener('change', fit);
  if (document.fonts) document.fonts.ready.then(fit);
  fit();
})();
