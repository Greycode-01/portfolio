/* Grey Creatives — homepage-only behaviour: instrument grid + section hotkeys */
(function(){
"use strict";
var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
window.GC = window.GC || {};
GC.sections = [['home','home.html'],['work','work.tsx'],['services','services.jsx'],['stack','stack.json'],['brand','brand.css'],['logos','logos.svg'],['video','reel.mp4'],['contact','contact.json']];

/* ---------- hero: a grid of squares you can play ---------- */
var hero = document.getElementById('home');
var field = hero && hero.querySelector('.hero-field');
if(!field || reduce){ return; }
var cv = document.createElement('canvas'); cv.className = 'hero-cells'; cv.setAttribute('aria-hidden', 'true');
field.appendChild(cv);
var c = cv.getContext('2d');
var CELL = 56, dpr = Math.min(window.devicePixelRatio || 1, 1.5);
var W = 0, H = 0, cols = 0, rows = 0, heat = null, hue = null, ripples = [], raf = 0, visible = true, lastT = 0;

function size(){
  W = hero.clientWidth; H = hero.clientHeight;
  cols = Math.ceil(W / CELL); rows = Math.ceil(H / CELL);
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  heat = new Float32Array(cols * rows); hue = new Uint8Array(cols * rows);
}
size();
var rt; window.addEventListener('resize', function(){ clearTimeout(rt); rt = setTimeout(size, 150); }, { passive:true });

function kick(){ if(!raf && visible){ lastT = performance.now(); raf = requestAnimationFrame(draw); } }
function poke(col, row, v, green){
  if(col < 0 || row < 0 || col >= cols || row >= rows) return;
  var i = row * cols + col;
  if(heat[i] < v){ heat[i] = v; hue[i] = green ? 1 : 0; }
}
function draw(now){
  raf = 0;
  var dt = Math.min(64, now - lastT); lastT = now;
  c.clearRect(0, 0, W, H);
  var alive = ripples.length > 0;
  for(var r = ripples.length - 1; r >= 0; r--){
    var rp = ripples[r], age = (now - rp.t0) / 1000, rad = age * 620;
    if(age > 1.3){ ripples.splice(r, 1); continue; }
    var cx0 = Math.max(0, Math.floor((rp.x - rad - CELL) / CELL)), cx1 = Math.min(cols - 1, Math.ceil((rp.x + rad + CELL) / CELL));
    var cy0 = Math.max(0, Math.floor((rp.y - rad - CELL) / CELL)), cy1 = Math.min(rows - 1, Math.ceil((rp.y + rad + CELL) / CELL));
    for(var y = cy0; y <= cy1; y++){ for(var x = cx0; x <= cx1; x++){
      var dx = (x + 0.5) * CELL - rp.x, dy = (y + 0.5) * CELL - rp.y, d = Math.sqrt(dx * dx + dy * dy);
      if(Math.abs(d - rad) < CELL * 0.9){ poke(x, y, 0.9 * (1 - age / 1.3), rp.green); }
    } }
  }
  var k = Math.pow(0.9, dt / 16);
  for(var i = 0, n = cols * rows; i < n; i++){
    var h = heat[i]; if(h < 0.02){ heat[i] = 0; continue; }
    alive = true;
    var x2 = (i % cols) * CELL, y2 = ((i / cols) | 0) * CELL;
    c.fillStyle = hue[i] ? 'rgba(57,255,138,' + (h * 0.38).toFixed(3) + ')' : 'rgba(232,170,20,' + (h * 0.5).toFixed(3) + ')';
    c.fillRect(x2 + 1, y2 + 1, CELL - 1, CELL - 1);
    heat[i] = h * k;
  }
  if(alive){ raf = requestAnimationFrame(draw); }
}

var rect = null;
function local(e){ rect = hero.getBoundingClientRect(); return { x:e.clientX - rect.left, y:e.clientY - rect.top }; }
function isUi(t){ return t.closest && t.closest('a, button, input, textarea, label, .code-window, .hero-eyebrow, h1, .lede, .hero-side, .hero-stage, .hero-hint'); }
var lastCell = -1;
hero.addEventListener('pointermove', function(e){
  if(e.pointerType !== 'mouse') return;
  var p = local(e), col = Math.floor(p.x / CELL), row = Math.floor(p.y / CELL), id = row * 1000 + col;
  if(id === lastCell) return; lastCell = id;
  poke(col, row, 1, Math.random() < 0.2); kick();
}, { passive:true });
hero.addEventListener('pointerdown', function(e){
  if(isUi(e.target)) return;
  var p = local(e), col = Math.floor(p.x / CELL);
  ripples.push({ x:p.x, y:p.y, t0:performance.now(), green:Math.random() < 0.4 });
  if(window.GC){ GC.sfx('note', Math.floor(col / Math.max(1, cols) * 15)); }
  kick();
}, { passive:true });
if('IntersectionObserver' in window){
  new IntersectionObserver(function(es){ visible = es[0].isIntersecting; if(!visible && raf){ cancelAnimationFrame(raf); raf = 0; } else if(visible){ kick(); } }).observe(hero);
}
})();

/* hero work strip: free sideways scroll (trackpad, touch, or hold and drag with the mouse) */
(function(){
  var tr=document.getElementById('hsTrack');
  if(!tr) return;
  var down=false, moved=false, sx=0, sl=0, lastX=0, lastT=0, vel=0, raf=0;
  function stop(){ if(raf){ cancelAnimationFrame(raf); raf=0; } }
  function glide(){
    vel *= 0.94; tr.scrollLeft -= vel;
    if(Math.abs(vel) > 0.4){ raf = requestAnimationFrame(glide); } else { raf = 0; }
  }
  tr.addEventListener('pointerdown', function(e){
    if(e.pointerType !== 'mouse' || e.button !== 0) return;
    stop(); down = true; moved = false; sx = e.clientX; sl = tr.scrollLeft; lastX = e.clientX; lastT = performance.now(); vel = 0;
  });
  window.addEventListener('pointermove', function(e){
    if(!down) return;
    var dx = e.clientX - sx;
    if(!moved && Math.abs(dx) > 5){ moved = true; tr.classList.add('dragging'); }
    if(!moved) return;
    tr.scrollLeft = sl - dx;
    var now = performance.now(), dt = Math.max(1, now - lastT);
    vel = (e.clientX - lastX) / dt * 16; lastX = e.clientX; lastT = now;
  });
  function up(){
    if(!down) return; down = false; tr.classList.remove('dragging');
    if(moved && Math.abs(vel) > 1){ raf = requestAnimationFrame(glide); }
  }
  window.addEventListener('pointerup', up);
  window.addEventListener('pointercancel', up);
  tr.addEventListener('click', function(e){ if(moved){ e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
  tr.addEventListener('dragstart', function(e){ e.preventDefault(); });
  tr.addEventListener('wheel', stop, { passive:true });

  /* slow drift: the strip moves by itself, stops while someone touches it, and carries on after a pause */
  var wrap = tr.parentNode, drift = !reduce2(), SPEED = 26, dir = 1, pos = tr.scrollLeft, held = 0, resumeAt = 0, last = 0, visible = true, running = false;
  function reduce2(){ return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; }
  function hold(ms){ held = 1; resumeAt = performance.now() + (ms || 0); }
  function sync(){ pos = tr.scrollLeft; }
  function frame(t){
    running = false;
    if(!drift) return;
    var dt = last ? Math.min(64, t - last) : 16; last = t;
    if(visible && !document.hidden && !down && !raf && (!held || t >= resumeAt)){
      if(held){ held = 0; sync(); }
      var max = tr.scrollWidth - tr.clientWidth;
      pos += dir * SPEED * dt / 1000;
      if(pos >= max){ pos = max; dir = -1; } else if(pos <= 0){ pos = 0; dir = 1; }
      tr.scrollLeft = pos;
    } else { last = 0; }
    start();
  }
  function start(){ if(!running && drift){ running = true; requestAnimationFrame(frame); } }
  wrap.addEventListener('pointerenter', function(e){ if(e.pointerType === 'mouse'){ hold(1e12); } });
  wrap.addEventListener('pointerleave', function(e){ if(e.pointerType === 'mouse'){ hold(1800); } });
  wrap.addEventListener('touchstart', function(){ hold(1e12); }, { passive:true });
  wrap.addEventListener('touchend', function(){ hold(2500); }, { passive:true });
  wrap.addEventListener('touchcancel', function(){ hold(2500); }, { passive:true });
  wrap.addEventListener('wheel', function(){ hold(2500); }, { passive:true });
  wrap.addEventListener('focusin', function(){ hold(1e12); });
  wrap.addEventListener('focusout', function(){ hold(1800); });
  window.addEventListener('pointerup', function(){ if(held && !wrap.matches(':hover')){ hold(1800); } });
  if('IntersectionObserver' in window){ new IntersectionObserver(function(en){ visible = en[0].isIntersecting; if(visible){ sync(); last = 0; start(); } }, { threshold:0.15 }).observe(wrap); }
  document.addEventListener('visibilitychange', function(){ if(!document.hidden){ sync(); last = 0; start(); } });
  tr.addEventListener('pointerdown', function(){ stop(); });
  tr.addEventListener('scroll', function(){ if(Math.abs(tr.scrollLeft - pos) > 2){ pos = tr.scrollLeft; } }, { passive:true });
  start();

  /* arc: cards follow a circle, so the one in the middle sits high, bigger and upright,
     and the ones further out sink and lean away like the top of a wheel */
  var cards = Array.prototype.slice.call(tr.querySelectorAll('.hs-card')), ticking = false;
  function arc(){
    ticking = false;
    var r = tr.getBoundingClientRect(), W = r.width, mid = r.left + W / 2, R = W * 1.25;
    cards.forEach(function(c){
      var b = c.getBoundingClientRect(), cw = c.offsetWidth;
      var dx = (b.left + b.width / 2) - mid;              /* distance to the middle, scale-free enough */
      var x = Math.max(-R * 0.95, Math.min(R * 0.95, dx));
      var drop = R - Math.sqrt(R * R - x * x);
      var rot = Math.asin(x / R) * 180 / Math.PI * 0.3;
      var near = Math.max(0, 1 - Math.abs(dx) / (cw * 0.95));
      var sc = 1 + 0.22 * near;
      c.style.transform = 'translateY(' + drop.toFixed(1) + 'px) rotate(' + rot.toFixed(2) + 'deg) scale(' + sc.toFixed(3) + ')';
      c.style.zIndex = String(Math.round(near * 10));
    });
  }
  function queue(){ if(!ticking){ ticking = true; requestAnimationFrame(arc); } }
  tr.addEventListener('scroll', queue, { passive:true });
  window.addEventListener('resize', function(){ place(); queue(); });
  /* start with the second card in the middle, as before */
  function place(){ if(!tr.dataset.placed){ var step = cards[0].offsetWidth + (parseFloat(getComputedStyle(tr).columnGap) || 0); tr.scrollLeft = step; tr.dataset.placed = '1'; } }
  place(); arc();
  window.addEventListener('load', function(){ queue(); });
})();
