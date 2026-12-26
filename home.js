const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (id) => document.getElementById(id);
const all = (q, root = document) => [...root.querySelectorAll(q)];
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
const seen = (el, run, threshold = 0.25) => {
  const watch = new IntersectionObserver(([e]) => { if (e.isIntersecting) { watch.disconnect(); run(); } }, { threshold });
  watch.observe(el);
};
// Runs a scene again and again, resting while it is off the screen.
function loop(el, scene) {
  let visible = false;
  new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(el);
  (async () => { for (;;) { if (visible) await scene(); else await sleep(300); } })();
}

all('.reveal').forEach((el) => seen(el, () => el.classList.add('seen'), 0.15));

// Questions open and close smoothly.
all('details.q').forEach((q) => {
  const head = q.querySelector('summary');
  head.addEventListener('click', (e) => {
    if (still) return;
    e.preventDefault();
    const closing = q.classList.contains('open');
    const from = q.offsetHeight;
    q.getAnimations().forEach((a) => a.cancel());
    q.open = true;
    q.classList.toggle('open', !closing);
    const to = closing ? head.offsetHeight + 1 : q.scrollHeight + 1;
    const run = q.animate({ height: [from + 'px', to + 'px'] }, { duration: 340, easing: 'cubic-bezier(.2,.8,.2,1)' });
    run.onfinish = () => (q.open = !closing);
  });
});

// The example bill at the top: heard, added line by line, saved.
const script = [['“बीस किलो चामल”', 'Rice', '20 kg', 3000], ['“two kg sugar”', 'Sugar', '2 kg', 220], ['“एक लिटर तेल”', 'Mustard oil', '1 L', 310]];
const rs = (n) => 'Rs ' + Math.round(n).toLocaleString('en-US');
const row = (l) => `<div class="line"><span>${l[1]}</span><span>${l[2]}</span><span>${l[3].toLocaleString('en-US')}</span></div>`;
function count(el, from, to) {
  const start = performance.now();
  (function step(now) {
    const k = Math.max(0, Math.min(1, (now - start) / 500));
    el.textContent = rs(from + (to - from) * (1 - (1 - k) ** 3));
    if (k < 1) requestAnimationFrame(step);
  })(start);
}
async function type(el, text) { for (let i = 1; i <= text.length; i++) { el.textContent = text.slice(0, i); await sleep(45); } }
async function bill() {
  let total = 0;
  $('rows').innerHTML = ''; $('paper').innerHTML = ''; $('total').textContent = $('ptotal').textContent = rs(0);
  $('receipt').classList.add('off'); $('save').textContent = 'Save bill'; $('save').classList.remove('done');
  await sleep(700);
  for (const l of script) {
    $('phone').classList.add('talking');
    await type($('said'), l[0]);
    await sleep(350);
    $('phone').classList.remove('talking');
    $('rows').insertAdjacentHTML('beforeend', row(l));
    count($('total'), total, (total += l[3]));
    await sleep(900);
  }
  $('said').textContent = 'Tap and say the bill';
  await sleep(500);
  $('save').textContent = 'Saved ✓'; $('save').classList.add('done');
  $('paper').innerHTML = script.map(row).join(''); $('ptotal').textContent = rs(total); $('receipt').classList.remove('off');
  await sleep(4000);
}

// Live dictation: words arrive as they are said, then fall apart into amount, unit and item.
const heard = [['बीस किलो चामल', ['20', 'kg', 'Rice']], ['two kg sugar', ['2', 'kg', 'Sugar']], ['आधा केजी दाल', ['½', 'kg', 'Lentils']]];
async function dictate() {
  for (const [sentence, parts] of heard) {
    $('chips').innerHTML = ''; $('words').textContent = '';
    $('talk').classList.add('talking');
    let so = '';
    for (const word of sentence.split(' ')) { so = (so + ' ' + word).trim(); $('words').textContent = so; await sleep(520); }
    $('talk').classList.remove('talking');
    for (const [i, label] of ['amount', 'unit', 'item'].entries()) {
      $('chips').insertAdjacentHTML('beforeend', `<span><small>${label}</small>${parts[i]}</span>`);
      await sleep(280);
    }
    await sleep(2200);
  }
}

// Payment: choose digital, show the QR, save, and the bill joins today's list.
const steps = all('#steps li'), panes = all('#stage .pane'), choices = all('.choice span');
function step(n) { steps.forEach((s, i) => s.classList.toggle('on', i === n)); panes.forEach((p, i) => p.classList.toggle('on', i === n)); }
async function payment() {
  choices.forEach((c, i) => c.classList.toggle('on', i === 0));
  step(0); await sleep(1200);
  choices.forEach((c, i) => c.classList.toggle('on', i === 1)); await sleep(1500);
  step(1); await sleep(3200);
  step(2); await sleep(3200);
}
// A made-up pattern that only looks like a QR code; it cannot be scanned.
$('qr').innerHTML = Array.from({ length: 361 }, (_, n) => {
  const x = n % 19, y = Math.floor(n / 19);
  const corner = [[0, 0], [12, 0], [0, 12]].find(([a, b]) => x >= a && x < a + 7 && y >= b && y < b + 7);
  const dark = corner ? Math.max(Math.abs(x - corner[0] - 3), Math.abs(y - corner[1] - 3)) !== 2 : (x * 7 + y * 13 + x * y) % 5 < 2;
  return `<i${dark ? '' : ' class="no"'}></i>`;
}).join('');

// Feature cards: lines pop in, then a scan passes and ticks them.
all('.tile').forEach((tile) => {
  const sheet = tile.querySelector('.sheet');
  all('.kv,.msg', sheet).forEach((el, i) => el.style.setProperty('--i', i));
  if (still) return tile.classList.add('live');
  const scans = !!sheet.querySelector('.scan');
  loop(tile, async () => {
    tile.classList.remove('live'); sheet.className = 'sheet'; void sheet.offsetWidth;
    await sleep(250);
    tile.classList.add('live'); sheet.classList.add('popping');
    await sleep(1600);
    if (scans) { sheet.className = 'sheet scanning'; await sleep(2000); sheet.className = 'sheet ok'; }
    await sleep(3200);
  });
});

if (still) step(2);
else { loop($('phone'), bill); loop($('talk'), dictate); loop($('stage'), payment); }

// The ribbon of color behind the headline, drawn on the graphics card.
const canvas = $('wave');
const gl = canvas.getContext('webgl', { premultipliedAlpha: false });
if (gl) {
  const shader = (kind, src) => { const s = gl.createShader(kind); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const program = gl.createProgram();
  gl.attachShader(program, shader(gl.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'));
  gl.attachShader(program, shader(gl.FRAGMENT_SHADER, `precision highp float;
uniform vec2 size; uniform float t;
void main(){
  vec2 uv = gl_FragCoord.xy / size;
  float bend = .09*sin(uv.y*4.2 + t*.45) + .05*sin(uv.y*9. - t*.7);
  float x = uv.x - (1.02 - uv.y*.3) + bend;
  float width = .14 + .05*sin(uv.y*3. + t*.3);
  float a = smoothstep(width, width - .025, abs(x));
  float k = x/width*.5 + .5 + .18*sin(uv.y*6. + x*14. - t*.8);
  vec3 c = mix(vec3(.66,.76,1.), vec3(.39,.36,1.), smoothstep(.0,.3,k));
  c = mix(c, vec3(.93,.42,.95), smoothstep(.3,.52,k));
  c = mix(c, vec3(1.,.47,.30), smoothstep(.55,.75,k));
  c = mix(c, vec3(1.,.76,.33), smoothstep(.78,1.,k));
  c += .07*sin(x*90. + uv.y*14. - t);
  gl_FragColor = vec4(c, a * smoothstep(.0,.28,uv.y));
}`));
  gl.linkProgram(program); gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const size = gl.getUniformLocation(program, 'size'), time = gl.getUniformLocation(program, 't');
  let visible = true;
  new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(canvas);
  (function draw(ms) {
    if (visible) {
      const w = Math.round(canvas.clientWidth), h = Math.round(canvas.clientHeight);
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
      gl.uniform2f(size, w, h); gl.uniform1f(time, ms / 1000);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    if (!still) requestAnimationFrame(draw);
  })(0);
}
