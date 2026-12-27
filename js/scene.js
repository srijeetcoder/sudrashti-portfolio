// The desk scene. Three stops: far (whole desk), desk (computer), monitor (desktop in use).
const setStage = s => { document.body.dataset.stage = s; OS.inert = s !== 'monitor'; if (s === 'monitor') spy(); };

function fullDesktop(on, home) {
  // Small screens: show the desktop edge to edge, because on the monitor it would be too small to read.
  $('full').classList.toggle('on', on);
  if (on) { $('full').append(OS); $('w-portfolio').classList.add('max'); }
  else { home.append(OS); $('w-portfolio').classList.remove('max'); }
}

function startSky() {
  const c = $('sky'), gl = c.getContext('webgl', {antialias: false});
  if (!gl) return () => {};
  const frag = `precision highp float;
  uniform vec2 res, mouse; uniform float t, push;
  float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
  float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
  float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*noise(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return v;}
  float cloud(vec2 p){
    vec2 mid=vec2(.8-.5*res.x/max(res.y,res.x*.62),0.); // keeps the big cloud centred on narrow screens
    vec2 q=(p+mid)*vec2(1.5,2.3)+vec2(t*.035,0.);
    float d=fbm(q+.35*fbm(q*2.+t*.03));
    vec2 m=p-mouse; return d-push*.34*exp(-dot(m,m)*16.);}
  float b2(vec2 a){a=floor(a);return fract(a.x/2.+a.y*a.y*.75);}
  float bayer(vec2 a){return b2(a*.25)*.0625+b2(a*.5)*.25+b2(a);}
  void main(){
    vec2 p=gl_FragCoord.xy/max(res.y,res.x*.62); float h=gl_FragCoord.y/res.y;
    float d=cloud(p), body=smoothstep(.45,.6,d);
    float lit=clamp(.62+(d-cloud(p+vec2(.05,.09)))*3.2,0.,1.);
    float v=mix(mix(.62,0.,h),.45+lit*.75,body);
    v=mix(1.,v,smoothstep(.02,.42,h+(d-.5)*.25))*3.;   // the desk stands on a white cloud
    float k=clamp(floor(v+bayer(gl_FragCoord.xy)),0.,3.);
    vec3 col=k<.5?vec3(1.,.44,.68):k<1.5?vec3(1.,.62,.79):k<2.5?vec3(1.,.83,.91):vec3(1.);
    gl_FragColor=vec4(col,1.);}`;
  const pr = gl.createProgram();
  [[gl.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'], [gl.FRAGMENT_SHADER, frag]].forEach(([k, s]) => {
    const sh = gl.createShader(k); gl.shaderSource(sh, s); gl.compileShader(sh); gl.attachShader(pr, sh);
  });
  gl.bindAttribLocation(pr, 0, 'p'); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return () => {};
  gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const u = Object.fromEntries(['res', 'mouse', 't', 'push'].map(n => [n, gl.getUniformLocation(pr, n)]));
  const m = {x: .5, y: .5, tx: .5, ty: .5, p: 0, tp: 0};
  addEventListener('pointermove', e => {
    const s = Math.max(innerHeight, innerWidth * .62);
    m.tx = e.clientX / s; m.ty = (innerHeight - e.clientY) / s; m.tp = 1;
  });
  document.documentElement.addEventListener('pointerleave', () => { m.tp = 0; });
  return time => {
    const cell = innerWidth < 700 ? 3 : 4, w = Math.ceil(innerWidth / cell), h = Math.ceil(innerHeight / cell);
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; gl.viewport(0, 0, w, h); }
    m.x += (m.tx - m.x) * .1; m.y += (m.ty - m.y) * .1; m.p += (m.tp - m.p) * .05;
    gl.uniform2f(u.res, w, h); gl.uniform2f(u.mouse, m.x, m.y); gl.uniform1f(u.t, 40 + time); gl.uniform1f(u.push, m.p);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}

function buildDesk(scene) {
  const T = THREE, V = (x, y, z) => new T.Vector3(x, y, z);
  const mat = (color, roughness = .6) => new T.MeshStandardMaterial({color, roughness});
  const M = {pink: mat('#ff9cc4', .5), deep: mat('#f27fae', .55), dark: mat('#3b1f3a', .7), top: mat('#25238a', .55), white: mat('#fdf6f8', .7),
    steel: mat('#c9bfd0', .4), paper: mat('#ffffff', .9), blue: mat('#1a18a8', .6), leaf: mat('#4fae74', .6), soil: mat('#4b2b33', .9)};
  M.leaf.side = T.DoubleSide;
  const add = (geo, m, x, y, z, parent = scene) => {
    const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; parent.add(o); return o;
  };
  const box = (w, h, d, r = .06) => new T.RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
  const cyl = (a, b, h, n = 32) => new T.CylinderGeometry(a, b, h, n);
  const group = (x, y, z, ry = 0) => { const g = new T.Group(); g.position.set(x, y, z); g.rotation.y = ry; scene.add(g); return g; };
  const Y = 7.4;                                           // desk height; 1 unit is about 10 cm

  // Desk with a drawer unit on the left
  add(box(17, .36, 8, .08), M.top, 0, Y - .18, .4);
  for (const x of [-8, 8]) for (const z of [-3.1, 3.9]) add(box(.5, 7, .5), M.white, x, 3.5, z);
  add(box(5, 3.2, 6.9, .08), M.white, -5.4, 5.4, .4);
  for (const y of [6.2, 4.7]) { add(box(4.6, 1.35, .14), M.white, -5.4, y, 3.88); add(box(1.3, .16, .2), M.blue, -5.4, y + .2, 4); }
  add(box(16, 3, .14), M.white, 0, 5.6, -3.1);

  // Computer case
  add(box(5.4, 1.45, 4.8, .12), M.pink, 0, Y + .73, -.7);
  add(box(1.7, .5, .1, .03), M.deep, 1.5, Y + .82, 1.68);
  add(box(1.4, .08, .1, .02), M.dark, 1.5, Y + .88, 1.72);
  add(cyl(.12, .12, .1), M.white, -2.2, Y + .9, 1.72).rotation.x = Math.PI / 2;
  for (let i = 0; i < 5; i++) add(box(1.3, .05, .06, .02), M.deep, -.9, Y + .55 + i * .14, 1.7);
  add(cyl(1.3, 1.6, .35), M.deep, 0, Y + 1.6, -.6);

  // Monitor: frame with an opening, tapered back
  const my = Y + 4.05, mz = 1.35;                          // centre and front of the monitor
  const W = 5.3, H = 4.5, sw = 4.24, sh = 3.18, sy = .2;   // outside, and the 4:3 screen
  const round = (p, w, h, r, y = 0) => {
    p.moveTo(-w / 2 + r, -h / 2 + y); p.lineTo(w / 2 - r, -h / 2 + y); p.quadraticCurveTo(w / 2, -h / 2 + y, w / 2, -h / 2 + r + y);
    p.lineTo(w / 2, h / 2 - r + y); p.quadraticCurveTo(w / 2, h / 2 + y, w / 2 - r, h / 2 + y); p.lineTo(-w / 2 + r, h / 2 + y);
    p.quadraticCurveTo(-w / 2, h / 2 + y, -w / 2, h / 2 - r + y); p.lineTo(-w / 2, -h / 2 + r + y); p.quadraticCurveTo(-w / 2, -h / 2 + y, -w / 2 + r, -h / 2 + y);
    return p;
  };
  const ring = (w, h, r, iw, ih, ir, y, depth, bevel) => {
    const s = round(new T.Shape(), w, h, r, bevel ? 0 : y); s.holes.push(round(new T.Path(), iw, ih, ir, y));
    return new T.ExtrudeGeometry(s, {depth, bevelEnabled: bevel, bevelSize: .06, bevelThickness: .06, bevelSegments: 3, curveSegments: 8});
  };
  add(ring(W - .12, H - .12, .22, sw + .4, sh + .4, .12, sy, .7, true), M.pink, 0, my, mz - .7);
  add(ring(sw + .5, sh + .5, .1, sw, sh, .04, sy, .3, false), M.dark, 0, my, mz - .48);
  const back = box(W - .3, H - .3, 3, .2), bp = back.attributes.position;
  for (let i = 0; i < bp.count; i++) { const k = T.MathUtils.lerp(.72, 1, (bp.getZ(i) + 1.5) / 3); bp.setXY(i, bp.getX(i) * k, bp.getY(i) * k); }
  back.computeVertexNormals();
  add(back, M.pink, 0, my, mz - 2.2);
  add(cyl(.07, .07, .06), M.white, 2.2, my - 1.92, mz + .08).rotation.x = Math.PI / 2;
  // The screen is a clear hole in the 3D canvas; the real desktop shows through from behind it.
  const screen = V(0, my + sy, mz - .3);
  const hole = new T.Mesh(new T.PlaneGeometry(sw, sh), new T.MeshBasicMaterial({color: 0, opacity: 0, blending: T.NoBlending}));
  hole.position.copy(screen); scene.add(hole);

  // Keyboard
  const kb = group(-.2, Y, 3.1); kb.rotation.x = .05;
  add(box(5.6, .26, 1.9, .08), M.pink, 0, .17, 0, kb);
  const keys = [];
  for (let r = 0; r < 5; r++) for (let c = 0; c < 15; c++) if (!(r === 4 && c > 3 && c < 9)) keys.push([-2.5 + c * .3 + (c > 11 ? .28 : 0) + (c <= 11 ? (r % 2) * .05 : 0), -.68 + r * .34]);
  const caps = new T.InstancedMesh(box(.25, .16, .28, .04), M.white, keys.length), o = new T.Object3D();
  keys.forEach(([x, z], i) => { o.position.set(x, .36, z); o.updateMatrix(); caps.setMatrixAt(i, o.matrix); });
  caps.castShadow = caps.receiveShadow = true; kb.add(caps);
  add(box(1.4, .16, .28, .04), M.deep, -.55, .36, .68, kb);
  // Mouse and cables
  const mouse = add(new T.SphereGeometry(.5, 32, 20), M.pink, 3.5, Y + .1, 3.1); mouse.scale.set(.8, .55, 1.15);
  const wire = pts => add(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 40, .05, 8), M.deep, 0, 0, 0);
  wire([V(3.5, Y + .15, 2.6), V(3.4, Y + .06, 1.6), V(3.8, Y + .06, .4), V(2.6, Y + .1, -1.4)]);
  wire([V(-2.6, Y + .2, 2.3), V(-3.1, Y + .06, 1.4), V(-3.1, Y + .06, 0), V(-2.5, Y + .1, -1.6)]);

  // Papers, and a pink and white record leaning behind them
  const stack = group(-4.9, Y, .9, .22);
  for (let i = 0; i < 5; i++) add(box(2.1, .17, 2.7, .02), M.paper, Math.sin(i * 7) * .06, .1 + i * .18, Math.cos(i * 5) * .06, stack).rotation.y = Math.sin(i * 4) * .06;
  add(box(1.9, .02, 2.5, .01), M.paper, -4.9, Y + .02, 3.2).rotation.y = .5;
  const lp = group(-6, Y + 1.72, -1.6, .3); lp.rotation.x = -.2;
  add(box(1.7, 3.4, .1, .02), M.deep, -.85, 0, 0, lp); add(box(1.7, 3.4, .1, .02), M.paper, .85, 0, 0, lp);
  const disc = add(cyl(1.55, 1.55, .05, 64), M.blue, 1.15, .05, -.1, lp); disc.rotation.x = Math.PI / 2;

  // Binders, mug, plant
  for (const [x, m, r] of [[4.3, M.blue, .12], [4.95, M.white, .06], [5.6, M.deep, .1]]) {
    const b = group(x, Y + 1.5, -1.2, r);
    add(box(.55, 3, 2.5, .05), m, 0, 0, 0, b); add(box(.34, .8, .03, .01), m === M.white ? M.deep : M.paper, 0, .6, 1.26, b);
  }
  const mug = group(5.3, Y, 2.2, -.5);
  add(new T.LatheGeometry([[0, .02], [.5, .02], [.56, .08], [.56, 1.15], [.52, 1.18], [.48, 1.14], [.48, .16], [0, .14]].map(p => new T.Vector2(...p)), 40), M.white, 0, 0, 0, mug);
  add(new T.TorusGeometry(.32, .08, 12, 28), M.white, .62, .6, 0, mug);
  add(cyl(.48, .48, .02), M.soil, 0, .98, 0, mug);
  const plant = group(9.9, 0, -2.6);
  add(cyl(1.25, .95, 2.3), M.pink, 0, 1.15, 0, plant); add(cyl(1.12, 1.12, .1), M.soil, 0, 2.28, 0, plant);
  for (let i = 0; i < 13; i++) {
    const L = 6 + (i % 4) * 1.1, g = new T.PlaneGeometry(1.5, 1, 4, 14), p = g.attributes.position, bend = .55 + (i % 3) * .28;
    for (let k = 0; k < p.count; k++) {
      const t = p.getY(k) + .5, w = Math.sin(Math.PI * Math.min(1, .06 + t * .94) ** 1.5), x = p.getX(k) * w;
      p.setXYZ(k, x, L * (t - .3 * bend * t * t * t), L * bend * t * t * .75 + Math.abs(x) * .3);
    }
    g.computeVertexNormals(); add(g, M.leaf, 0, 2.2, 0, plant).rotation.y = i * 2.4;
  }

  // Chair
  const ch = group(5.6, 0, 7.4, -2.5);
  add(box(4.2, .8, 4, .35), M.white, 0, 4.5, 0, ch);
  const cb = add(box(3.8, 3.9, .7, .33), M.white, 0, 7.7, -2.1, ch); cb.rotation.x = -.12;
  add(box(.5, 3.4, .25, .1), M.steel, 0, 5.4, -2.35, ch).rotation.x = -.1;
  add(cyl(.2, .2, 3.2), M.steel, 0, 2.7, 0, ch);
  for (let i = 0; i < 5; i++) {
    const a = i * Math.PI * .4, leg = add(box(2.2, .22, .34, .08), M.steel, Math.cos(a) * 1.1, 1, -Math.sin(a) * 1.1, ch); leg.rotation.y = a;
    add(new T.SphereGeometry(.34, 20, 14), M.blue, Math.cos(a) * 2.1, .36, -Math.sin(a) * 2.1, ch);
  }

  // Shadow on the cloud
  const floor = new T.Mesh(new T.PlaneGeometry(90, 90), new T.ShadowMaterial({color: '#b0256b', opacity: .28}));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

  // Steam
  const sc = document.createElement('canvas'); sc.width = sc.height = 64;
  const g = sc.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  const steam = [0, 1, 2, 3].map(() => {
    const s = new T.Sprite(new T.SpriteMaterial({map: new T.CanvasTexture(sc), transparent: true, depthWrite: false})); scene.add(s); return s;
  });
  const puff = time => steam.forEach((s, i) => {
    const k = (time * .22 + i / 4) % 1;
    s.position.set(5.3 + Math.sin(k * 5 + i) * .16, Y + 1.2 + k * 1.7, 2.2); s.scale.setScalar(.4 + k * .8); s.material.opacity = Math.sin(k * Math.PI) * .7;
  });
  return {screen, sw, sh, puff};
}

function startScene() {
  const T = THREE, drawSky = startSky();
  const gl = new T.WebGLRenderer({antialias: true, alpha: true});
  gl.setPixelRatio(Math.min(devicePixelRatio, 2));
  gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap;
  $('webgl').append(gl.domElement);
  const css = new T.CSS3DRenderer(); $('css3d').append(css.domElement);

  const scene = new T.Scene(), paper = new T.Scene(), cam = new T.PerspectiveCamera(35, 1, .5, 200);
  const pm = new T.PMREMGenerator(gl); scene.environment = pm.fromScene(new T.RoomEnvironment(), .04).texture; scene.environmentIntensity = .55; pm.dispose();
  scene.add(new T.HemisphereLight('#ffffff', '#ff9cc4', .75));
  const sun = new T.DirectionalLight('#fff4f6', 1.75);
  sun.position.set(-9, 24, 15); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 6; sun.shadow.normalBias = .04;
  Object.assign(sun.shadow.camera, {left: -17, right: 17, top: 17, bottom: -17, near: 1, far: 60}); scene.add(sun);
  const desk = buildDesk(scene);

  const slot = document.createElement('div'); slot.style.cssText = 'width:1200px;height:900px'; slot.append(OS);
  const sheet = new T.CSS3DObject(slot); sheet.position.copy(desk.screen); sheet.scale.setScalar(desk.sw / 1200); paper.add(sheet);
  slot.style.pointerEvents = 'none';

  // Camera stops, sized to the window
  const half = Math.tan(T.MathUtils.degToRad(17.5)), pos = new T.Vector3(), look = new T.Vector3();
  const ptr = {x: 0, y: 0, sx: 0, sy: 0};
  const fit = (w, h) => Math.max(h / 2 / half, w / 2 / half / cam.aspect);
  const STOPS = {
    far(t) {
      const a = -.55 + (still ? 0 : Math.sin(t * .16) * .3), wide = cam.aspect > 1, d = wide ? fit(27, 27) : fit(24, 30);
      pos.set(Math.sin(a) * d, d * .36 + 5, Math.cos(a) * d); look.set(.6, wide ? 9.2 : 7.6, 0);
    },
    desk() {
      const d = fit(8.6, 9.4);
      pos.set(ptr.sx * 1.4, 12.6 - ptr.sy * .7, d + 1.2); look.set(ptr.sx * .2, cam.aspect > 1 ? 10.15 : 10.6, 0);
    },
    monitor() {
      const d = fit(desk.sw * 1.05, desk.sh * 1.05);
      pos.copy(desk.screen); pos.z += d; look.copy(desk.screen);
    },
  };
  const tooSmall = () => Math.min(innerWidth / 1.05 / 1200, innerHeight / 1.05 / 900) < .72;

  let stage = 'far', time = 0, last = 0, raf = 0, k = 1, dirty = 2;
  const from = {p: new T.Vector3(), l: new T.Vector3()}, now = {p: new T.Vector3(), l: new T.Vector3()};
  const go = s => {
    if (s === stage) return;
    if ($('full').classList.contains('on')) fullDesktop(false, slot);
    from.p.copy(now.p); from.l.copy(now.l); k = still ? 1 : 0; dirty = 2;
    stage = s; setStage(s === 'monitor' ? 'moving' : s);
    wake();
  };
  const arrive = () => {
    if (stage !== 'monitor' || document.body.dataset.stage === 'monitor') return;
    if (tooSmall()) fullDesktop(true);
    setStage('monitor');
  };
  const frame = ms => {
    raf = 0;
    const dt = Math.min((ms - last) / 1000, .1); last = ms; if (!still) time += dt;
    if (k < 1) k = Math.min(1, k + dt / (stage === 'monitor' ? 1.5 : 2));
    const e = k * k * k * (k * (k * 6 - 15) + 10);
    ptr.sx += (ptr.x - ptr.sx) * .05; ptr.sy += (ptr.y - ptr.sy) * .05;
    STOPS[stage](time);
    now.p.lerpVectors(from.p, pos, e); now.l.lerpVectors(from.l, look, e);
    cam.position.copy(now.p); cam.lookAt(now.l); cam.updateMatrixWorld();
    if (!still) desk.puff(time); drawSky(time);
    gl.render(scene, cam); css.render(paper, cam);
    gl.shadowMap.autoUpdate = false;                       // nothing that casts a shadow moves
    if (k === 1) arrive();
    if (dirty > 0) dirty--;
    // At the monitor nothing moves, so stop drawing and leave the browser free for the desktop.
    const rest = k === 1 && (stage === 'monitor' || (still && Math.abs(ptr.x - ptr.sx) < .01));
    if (!rest || dirty > 0) wake();
  };
  const wake = () => { if (!raf) raf = requestAnimationFrame(frame); };
  const size = () => {
    cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix();
    gl.setSize(innerWidth, innerHeight); css.setSize(innerWidth, innerHeight);
    if (document.body.dataset.stage === 'monitor' && tooSmall() !== $('full').classList.contains('on')) fullDesktop(tooSmall(), slot);
    dirty = 2; wake();
  };
  addEventListener('resize', size);
  if (!still) addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { ptr.x = e.clientX / innerWidth * 2 - 1; ptr.y = e.clientY / innerHeight * 2 - 1; } });
  document.addEventListener('click', e => {
    if (e.target.closest('#exit')) return go('desk');
    if (stage === 'far') go('desk'); else if (stage === 'desk' && k > .5) go('monitor');
  });
  addEventListener('keydown', e => { if (e.key === 'Escape') go(stage === 'monitor' ? 'desk' : 'far'); });
  from.p.set(-20, 30, 60); from.l.set(0, 9, 0);
  setStage('far'); size();
}

try { startScene(); } catch (err) {
  // No 3D support: go straight to the desktop.
  console.warn('3D scene unavailable, showing the desktop instead.', err);
  fullDesktop(true); setStage('monitor'); $('exit').hidden = true;
}
