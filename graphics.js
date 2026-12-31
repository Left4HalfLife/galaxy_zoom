const {sin, cos, PI, exp, pow, sqrt} = Math;
const TAU = 2 * PI;
const {clamp, lerp} = THREE.MathUtils;
const smooth = (a, b, x) => THREE.MathUtils.smoothstep(x, a, b);
const vec = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const $ = selector => document.querySelector(selector);
const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, .01, 500);
camera.position.z = 150;
let renderer, aspect, pixels;
const textures = {};
const plane = new THREE.PlaneGeometry();
const sphere = new THREE.SphereGeometry(1, 48, 32);
const box = new THREE.BoxGeometry();
const additive = {transparent: true, depthWrite: false, blending: THREE.AdditiveBlending};
const clock = {value: 0};
const pixelScale = {value: 1};
let seed = 72825;
function random() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
}
const range = (a, b) => lerp(a, b, random());
const choose = items => items[Math.floor(random() * items.length)];
const normal = () => random() + random() + random() - 1.5;
const basic = (color, options) => new THREE.MeshBasicMaterial({color, ...options});
const lit = (color, options) => new THREE.MeshStandardMaterial({color, ...options});
function add(parent, object, x = 0, y = 0, z = 0) {
  object.position.set(x, y, z);
  parent.add(object);
  return object;
}
const group = (p, ...coords) => add(p, new THREE.Group(), ...coords);
function mesh(parent, geometry, material, x, y, z, w = 1, h = w, d = w) {
  const item = add(parent, new THREE.Mesh(geometry, material), x, y, z);
  item.scale.set(w, h, d);
  return item;
}
function light(scene, sky = 0xe0ebff, ground = 0x526082, intensity = 1) {
  add(scene, new THREE.HemisphereLight(sky, ground, intensity));
  return add(scene, new THREE.DirectionalLight(0xffefd9, 2.3), -4, 6, 3);
}
function canvasTexture(w, h, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext('2d'), w, h);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}
function loadGlow() {
  textures.glow = canvasTexture(256, 256, ctx => {
    const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
    for (const [r, value] of [[0,1],[.085,.72],[.2,.36],[.4,.124],[.65,.035],[1,0]]) {
      g.addColorStop(r, `rgba(255,255,255,${value})`);
    }
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
  });
}
function glow(parent, color, width, alpha, x = 0, y = 0, z = 0) {
  const material = new THREE.SpriteMaterial({map: textures.glow, color, opacity: alpha, ...additive});
  const sprite = add(parent, new THREE.Sprite(material), x, y, z);
  sprite.scale.set(width, width, 1);
  return sprite;
}
function line(parent, vertices, color, opacity = 1, loop = false) {
  const geometry = new THREE.BufferGeometry().setFromPoints(vertices);
  const material = new THREE.LineBasicMaterial({color, transparent: true, opacity, depthWrite: false});
  return add(parent, loop ? new THREE.LineLoop(geometry, material) : new THREE.Line(geometry, material));
}
function circle(parent, radius, color, opacity) {
  return line(parent, Array.from({length: 180}, (_, i) =>
    vec(cos(i * TAU / 180) * radius, sin(i * TAU / 180) * radius)), color, opacity, true);
}
function tube(parent, vertices, radius, material, segments = 64) {
  return mesh(parent, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(vertices), segments, radius, 8), material);
}

// Point sizes are specified in pixels at a 900px viewport height, independent of world scale.
function particles(parent, count, sample, strength = 1, spikes = false) {
  const xyz = [], rgb = [], sizes = [];
  for (let i = 0; i < count; i++) {
    const [x, y, z, color, size, intensity] = sample(i);
    xyz.push(x, y, z);
    const c = new THREE.Color(color).multiplyScalar(intensity);
    rgb.push(c.r, c.g, c.b);
    sizes.push(size);
  }
  const geo = new THREE.BufferGeometry();
  for (const [name, values, n] of [['position', xyz, 3], ['tint', rgb, 3], ['size', sizes, 1]]) {
    geo.setAttribute(name, new THREE.Float32BufferAttribute(values, n));
  }
  const mat = new THREE.ShaderMaterial({
    ...additive,
    uniforms: {clock, pixelScale, strength: {value: strength}, zoom: {value: 1}},
    vertexShader: `
      attribute vec3 tint;
      attribute float size;
      uniform float clock, pixelScale, strength, zoom;
      varying vec3 vColor;
      void main() {
        float flicker = .91 + .09 * sin(clock * 1.47 + position.y * 319. + size * 45.);
        vColor = tint * flicker * strength;
        gl_PointSize = max(1.25, size * pixelScale * zoom);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      varying vec3 vColor;
      void main() {
        vec2 uv = abs(gl_PointCoord * 2. - 1.);
        float d = dot(uv,uv);
        float a = ${spikes ? `exp(-d*550.) + .13*exp(-d*42.) + .02*exp(-d*4.)
          + .25*exp(-min(uv.x,uv.y)*115.)*exp(-sqrt(d)*4.5)` : `exp(-d*4.5)`};
        gl_FragColor = vec4(vColor, a);
      }`,
  });
  return add(parent, new THREE.Points(geo, mat));
}

// Scale the world around the next subject, never the camera or its field of view.
function frame(root, scale, focus = vec(), tracking = 1, y = 0) {
  root.scale.setScalar(scale);
  root.position.copy(focus).multiplyScalar(-scale * tracking);
  root.position.y += y;
}
function stage(background = 0x030510) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(background);
  return {scene, root: group(scene)};
}
const fit = (width = 1) => Math.min(1, aspect / width);
const portraitOffset = () => .1 * (1 - smooth(.6, 1, aspect));
