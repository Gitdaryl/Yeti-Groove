// Homepage hero. Scroll winds the Yeti's camera crank (49 stills in /media/hero-scrub);
// the mouse turns his head at the same time. The head is not separate footage: a shader
// bends the picture like a 3D shape. On touch screens he looks around by himself.
// Reduced motion, save-data or no WebGL: this file does nothing and the page keeps its looping video.
(function () {
  'use strict';
  // Measured from the stills: head centre x, y (in 1920x1080 pixels), size, tilt in degrees.
  var HEAD = [[990.0, 240.0, 1.0, 0.0], [990.2, 240.5, 1.0021, -0.0], [990.4, 241.0, 1.0039, -0.01], [990.5, 241.5, 1.0065, 0.009], [990.6, 242.0, 1.0091, 0.017], [991.0, 242.3, 1.0119, 0.039], [991.2, 242.5, 1.0147, 0.04], [991.4, 242.7, 1.018, 0.041], [991.6, 242.9, 1.0209, 0.048], [991.7, 242.9, 1.0237, 0.04], [991.9, 242.9, 1.0266, 0.05], [991.8, 242.9, 1.0295, 0.021], [991.7, 242.9, 1.0326, 0.009], [991.7, 242.9, 1.0357, 0.002], [991.6, 243.0, 1.0386, 0.011], [991.4, 243.1, 1.0421, -0.001], [991.3, 243.2, 1.0452, -0.011], [991.0, 243.3, 1.0484, -0.011], [990.8, 243.4, 1.0515, -0.022], [990.4, 243.6, 1.0549, -0.039], [990.0, 243.8, 1.0583, -0.044], [989.7, 243.9, 1.062, -0.066], [989.4, 243.9, 1.0653, -0.086], [989.3, 244.0, 1.0692, -0.117], [989.1, 243.9, 1.073, -0.148], [989.1, 243.9, 1.0764, -0.173], [989.0, 243.9, 1.0799, -0.191], [988.8, 243.9, 1.0836, -0.189], [988.6, 243.9, 1.0869, -0.183], [988.2, 244.0, 1.0907, -0.141], [987.9, 244.1, 1.0936, -0.136], [987.5, 244.4, 1.0976, -0.126], [987.1, 244.6, 1.101, -0.149], [987.0, 244.6, 1.1046, -0.159], [987.0, 244.7, 1.1088, -0.074], [987.4, 244.6, 1.1123, -0.068], [987.9, 244.5, 1.1162, -0.075], [988.7, 244.2, 1.1209, -0.054], [989.3, 244.0, 1.1239, -0.04], [989.7, 244.0, 1.1285, -0.133], [990.1, 244.0, 1.1324, -0.124], [990.2, 244.2, 1.1373, -0.12], [990.2, 244.5, 1.1417, -0.109], [989.9, 244.8, 1.1465, -0.148], [989.6, 245.3, 1.1518, -0.171], [989.3, 245.8, 1.1573, -0.176], [988.9, 246.3, 1.1626, -0.176], [988.6, 246.7, 1.1686, -0.218], [988.3, 247.2, 1.1732, -0.245]];
  // How far the crank has really turned at each still, 0 to 1. Keeps the winding even.
  var WIND = [0.0, 0.0127, 0.023, 0.0367, 0.0457, 0.056, 0.0632, 0.0732, 0.0784, 0.0827, 0.0852, 0.0876, 0.09, 0.0925, 0.0949, 0.1021, 0.1081, 0.1206, 0.1313, 0.1495, 0.1651, 0.1865, 0.206, 0.2315, 0.2544, 0.2822, 0.3044, 0.3304, 0.3519, 0.3749, 0.3933, 0.4163, 0.4407, 0.4821, 0.5268, 0.582, 0.6334, 0.6896, 0.738, 0.7865, 0.8239, 0.8603, 0.8889, 0.9147, 0.9337, 0.9514, 0.9649, 0.983, 1.0];
  var MAX_YAW = 0.34, MAX_PITCH = 0.21; // about 19 and 12 degrees

  var VERT = 'attribute vec2 a;varying vec2 v;void main(){v=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0.,1.);}';
  var FRAG = `
precision highp float;
uniform sampler2D tex;
uniform vec2 view;      // canvas size
uniform vec4 fit;       // image size on canvas (xy), offset (zw)
uniform vec4 head;      // centre x,y in 1920x1080 pixels, size, tilt
uniform vec2 turn;      // yaw, pitch in radians
varying vec2 v;

float blob(vec2 p, vec2 c, vec2 s){ p=(p-c)/s; return exp(-dot(p,p)); }

// How far each part of the head sits toward the viewer, in pixels.
// Zero at the outline, so the sky, shoulders and film reels never move.
float depth(vec2 p){
  // p is relative to the head centre: +x right, +y down
  float ry = p.y<0. ? 176. : 228.;              // cap above, beard below
  float rx = p.y<0. ? 126. : mix(126.,98.,smoothstep(0.,200.,p.y));
  vec2 q = p/vec2(rx,ry);
  float r2 = dot(q,q);
  if(r2>=1.) return 0.;
  float e = 1.-r2;
  float z = 112.*e*mix(e,1.,.62);               // gentle at the rim, so fur never folds or ripples
  z += smoothstep(0.,.5,e)*( 26.*blob(p,vec2(6.,72.),vec2(60.,44.))    // muzzle
             + 14.*blob(p,vec2(8.,34.),vec2(28.,22.))    // nose
             + 8.*blob(p,vec2(14.,3.),vec2(92.,30.)) ); // glasses
  return z*mix(1.,.55,smoothstep(110.,205.,p.y));        // beard follows less
}

void main(){
  vec2 px = v*view;
  vec2 uv = (px-fit.zw)/fit.xy;
  vec2 img = uv*vec2(1920.,1080.);
  float a = radians(head.w), ca=cos(a), sa=sin(a);
  vec2 d = (img-head.xy)/head.z;
  vec2 p = vec2(ca*d.x+sa*d.y, -sa*d.x+ca*d.y);
  vec2 s = p;
  vec2 k = sin(turn);
  for(int i=0;i<14;i++){ s = mix(s, p - depth(s)*k, .7); }   // find which source pixel lands here
  vec2 o = vec2(ca*s.x-sa*s.y, sa*s.x+ca*s.y)*head.z + head.xy;
  vec3 col = texture2D(tex, o/vec2(1920.,1080.)).rgb;
  gl_FragColor = vec4(col,1.);
}
`;

  var wrap = document.getElementById('heroScrub');
  var canvas = document.getElementById('heroCanvas');
  if (!wrap || !canvas) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (navigator.connection && navigator.connection.saveData) return;

  var hero = wrap.querySelector('.hero');
  var video = wrap.querySelector('.hero-video');
  var inner = wrap.querySelector('.hero-inner');
  var hint = wrap.querySelector('.hero-hint');
  var shade = wrap.querySelector('.hero-shade');
  var nav = document.querySelector('.ygn');
  var N = HEAD.length;
  var dir = '/media/hero-scrub/' + (matchMedia('(max-width: 768px)').matches ? 'small/' : '');
  var gl, u, imgs = [], shown = -1, dirty = true, fit = [1, 1, 0, 0], stopped = false;

  function setupGL() {
    gl = canvas.getContext('webgl', { antialias: false });
    if (!gl) return false;
    var prog = gl.createProgram();
    [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]].forEach(function (s) {
      var o = gl.createShader(s[0]);
      gl.shaderSource(o, s[1]); gl.compileShader(o); gl.attachShader(prog, o);
    });
    gl.bindAttribLocation(prog, 0, 'a');
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return false;
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    u = {};
    ['view', 'fit', 'head', 'turn'].forEach(function (n) { u[n] = gl.getUniformLocation(prog, n); });
    shown = -1; dirty = true;
    return true;
  }
  if (!setupGL()) return;

  function resize() {
    var r = Math.min(window.devicePixelRatio || 1, 1.5);
    var w = Math.round(hero.clientWidth * r), h = Math.round(hero.clientHeight * r);
    var bar = nav ? nav.offsetHeight * r : 0;       // the picture starts under the nav bar
    canvas.width = w; canvas.height = h;
    gl.viewport(0, 0, w, h);
    var s = Math.max(w / 1920, (h - bar) / 1080), iw = 1920 * s, ih = 1080 * s;
    // Tall screens centre his face; wide ones centre the scene. Spare height is cut from the bottom.
    var x = w > h ? (w - iw) / 2 : Math.min(0, Math.max(w - iw, w / 2 - 0.516 * iw));
    fit = [iw, ih, x, bar + (h - bar - ih) * 0.2];
    dirty = true;
  }

  // ── Where he looks ──
  var target = [0, 0], cur = [0, 0], lastMove = -Infinity;
  var touch = matchMedia('(hover: none)').matches;
  function aim(e) {
    var b = hero.getBoundingClientRect(), r = canvas.width / b.width, h = HEAD[Math.max(shown, 0)];
    var hx = (fit[2] + h[0] / 1920 * fit[0]) / r + b.left;
    var hy = (fit[3] + h[1] / 1080 * fit[1]) / r + b.top;
    target[0] = Math.tanh((e.clientX - hx) / (b.width * 0.42) * 1.25) * MAX_YAW;
    target[1] = Math.tanh((e.clientY - hy) / (b.height * 0.55) * 1.1) * MAX_PITCH;
    lastMove = performance.now();
  }
  addEventListener('pointermove', aim, { passive: true });
  addEventListener('pointerdown', aim, { passive: true });

  // ── Where the crank is ──
  function progress() {
    var total = wrap.offsetHeight - window.innerHeight;
    return total <= 0 ? 1 : Math.min(1, Math.max(0, -wrap.getBoundingClientRect().top / total));
  }
  function ready(i) { return imgs[i] && imgs[i].complete && imgs[i].naturalWidth; }
  function frameFor(p) {
    var w = Math.min(1, p / 0.74), i = 0;
    while (i < N - 1 && WIND[i + 1] <= w + 1e-6) i++;
    while (i > 0 && !ready(i)) i--;
    return i;
  }

  var prev = performance.now();
  function tick(now) {
    if (stopped) return;
    requestAnimationFrame(tick);
    var dt = Math.min(0.05, (now - prev) / 1000); prev = now;
    if (wrap.getBoundingClientRect().bottom < 0 || gl.isContextLost()) return;

    var p = progress();
    if (lastMove === -Infinity || (touch && now - lastMove > 4000)) {
      var t = now / 1000;
      target[0] = Math.sin(t * 0.55) * 0.2 + Math.sin(t * 0.23) * 0.08;
      target[1] = Math.sin(t * 0.4 + 1) * 0.07;
    }
    var ease = 1 - Math.exp(-dt * 6.5);             // a heavy head: eases, never snaps
    for (var k = 0; k < 2; k++) {
      var step = (target[k] - cur[k]) * ease;
      if (Math.abs(step) > 1e-5) { cur[k] += step; dirty = true; }
    }
    var f = frameFor(p);
    if (ready(f) && f !== shown) {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, imgs[f]);
      shown = f; dirty = true;
    }
    if (dirty && shown >= 0) {
      gl.uniform2f(u.view, canvas.width, canvas.height);
      gl.uniform4fv(u.fit, fit);
      gl.uniform4fv(u.head, HEAD[shown]);
      gl.uniform2f(u.turn, cur[0], cur[1]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      dirty = false;
    }
    var a = Math.min(1, Math.max(0, (p - 0.7) / 0.18));  // words arrive once the crank is done
    inner.style.opacity = a;
    inner.style.transform = 'translateY(' + (1 - a) * 24 + 'px)';
    inner.style.pointerEvents = a < 0.3 ? 'none' : '';
    if (shade) shade.style.opacity = a;
    if (hint) hint.style.opacity = Math.max(0, 0.85 - p * 4);
  }

  // Tabbing to a hero button brings the words into view.
  inner.addEventListener('focusin', function () {
    if (progress() < 0.9) scrollTo({ top: wrap.offsetTop + wrap.offsetHeight - innerHeight, behavior: 'instant' });
  });
  canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); });
  canvas.addEventListener('webglcontextrestored', function () { if (setupGL()) resize(); });
  addEventListener('resize', resize);

  function load(i) {
    var m = imgs[i] = new Image();
    m.src = dir + 'frame_' + String(i + 1).padStart(3, '0') + '.webp';
    return m;
  }

  // Take the full height now, before anything loads, so links like /#reel land in the right place.
  var clip = video && video.getAttribute('src');
  wrap.classList.add('scrub-active');
  if (video) { video.pause(); video.removeAttribute('src'); video.load(); }
  resize();
  var first = load(0);
  first.onload = function () { for (var i = 1; i < N; i++) load(i); };
  first.onerror = function () {                     // no stills: put the looping video back
    stopped = true;
    wrap.classList.remove('scrub-active');
    [inner, shade, hint].forEach(function (n) { if (n) n.removeAttribute('style'); });
    if (video && clip) { video.src = clip; video.play().catch(function () {}); }
  };
  requestAnimationFrame(tick);
})();
