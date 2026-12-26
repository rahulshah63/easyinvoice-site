const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (id) => document.getElementById(id);

addEventListener('scroll', () => $('top').classList.toggle('stuck', scrollY > 8), { passive: true });

// Sections fade up and their little charts fill once they come into view.
const watch = new IntersectionObserver((all) => all.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('seen'); watch.unobserve(e.target); } }), { threshold: 0.15 });
document.querySelectorAll('.reveal').forEach((el) => watch.observe(el));

// The example bill: heard, added line by line, saved.
const script = [['“बीस किलो चामल”', 'Rice', '20 kg', 3000], ['“two kg sugar”', 'Sugar', '2 kg', 220], ['“एक लिटर तेल”', 'Mustard oil', '1 L', 310]];
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
const rs = (n) => 'Rs ' + Math.round(n).toLocaleString('en-US');
const row = (l) => `<div class="line"><span>${l[1]}</span><span>${l[2]}</span><span>${l[3].toLocaleString('en-US')}</span></div>`;
function count(from, to) {
  const start = performance.now();
  (function step(now) {
    const k = Math.min(1, (now - start) / 500);
    $('total').textContent = rs(from + (to - from) * (1 - (1 - k) ** 3));
    if (k < 1) requestAnimationFrame(step);
  })(start);
}
function finish(total) { $('paper').innerHTML = script.map(row).join(''); $('ptotal').textContent = rs(total); $('receipt').classList.add('on'); }
async function play() {
  for (;;) {
    let total = 0;
    $('rows').innerHTML = ''; $('total').textContent = rs(0); $('receipt').classList.remove('on');
    $('save').textContent = 'Save bill'; $('save').classList.remove('done');
    await sleep(700);
    for (const l of script) {
      $('phone').classList.add('talking');
      for (let i = 1; i <= l[0].length; i++) { $('said').textContent = l[0].slice(0, i); await sleep(45); }
      await sleep(350);
      $('phone').classList.remove('talking');
      $('rows').insertAdjacentHTML('beforeend', row(l));
      count(total, (total += l[3]));
      await sleep(900);
    }
    $('said').textContent = 'Tap and say the bill';
    await sleep(600);
    $('save').textContent = 'Saved ✓'; $('save').classList.add('done');
    finish(total);
    await sleep(4500);
  }
}
if (still) { $('rows').innerHTML = script.map(row).join(''); $('total').textContent = rs(3530); finish(3530); } else play();

// The ribbon of color behind the headline, drawn on the graphics card.
const canvas = $('wave');
const gl = canvas.getContext('webgl', { premultipliedAlpha: false });
if (gl) {
  const shader = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const program = gl.createProgram();
  gl.attachShader(program, shader(gl.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'));
  gl.attachShader(program, shader(gl.FRAGMENT_SHADER, `precision highp float;
uniform vec2 size; uniform float t;
void main(){
  vec2 uv = gl_FragCoord.xy / size;
  float bend = .09*sin(uv.y*4.2 + t*.45) + .05*sin(uv.y*9. - t*.7);
  float x = uv.x - (1.02 - uv.y*.3) + bend;              // a diagonal band on the right
  float width = .14 + .05*sin(uv.y*3. + t*.3);
  float a = smoothstep(width, width - .025, abs(x));
  float k = x/width*.5 + .5 + .18*sin(uv.y*6. + x*14. - t*.8);
  vec3 c = mix(vec3(.66,.76,1.), vec3(.39,.36,1.), smoothstep(.0,.3,k));
  c = mix(c, vec3(.93,.42,.95), smoothstep(.3,.52,k));
  c = mix(c, vec3(1.,.47,.30), smoothstep(.55,.75,k));
  c = mix(c, vec3(1.,.76,.33), smoothstep(.78,1.,k));
  c += .07*sin(x*90. + uv.y*14. - t);                      // fine silk lines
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
