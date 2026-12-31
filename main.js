const scales = [
  ['Galaxy cluster', 'Intergalactic', '10 million light-years', 23, galaxies],
  ['Milky Way', 'Galactic', '100,000 light-years', 21, galaxies],
  ['Solar System', 'Stellar', '60 astronomical units', 13, solarSystem],
  ['Earth', 'Planetary', '12,742 kilometers', 7, globe],
  ['Australia', 'Continental', '4,000 kilometers', 6, globe],
  ['Melbourne', 'Urban', '10 kilometers', 4, melbourne],
  ['Carlton Gardens', 'Human', '10 meters', 1, gardens],
  ['Human eye', 'Anatomical', '24 millimeters', -2, eye],
  ['Iris cells', 'Cellular', '20 micrometers', -5, cells],
  ['DNA', 'Molecular', '2 nanometers', -9, dna],
  ['Carbon atom', 'Atomic', '150 picometers · 6 electrons', -10, atom],
  ['Carbon nucleus', 'Nuclear', '5 femtometers', -15, nucleus],
  ['Quarks', 'Subatomic', 'Inside a proton · under 1 attometer', -18, quarks],
];
const last = scales.length - 1;
const pad = number => String(number).padStart(2, '0');
const cache = new Map();
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
let target = 1, position = 1, current = -1, exponent, previousTime = 0;
const frames = [0, 1].map(() => new THREE.WebGLRenderTarget(1, 1, {
  colorSpace: THREE.SRGBColorSpace, samples: 0,
}));
const dissolve = new THREE.ShaderMaterial({
  uniforms: {
    outer: {value: frames[0].texture}, inner: {value: frames[1].texture},
    ratio: {value: 1}, progress: {value: 0}, surface: {value: false},
  },
  vertexShader: `varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = vec4(position.xy*2.,0.,1.);
    }`,
  fragmentShader: `varying vec2 vUv;
    uniform sampler2D outer, inner;
    uniform float progress, ratio;
    uniform bool surface;
    void main() {
      float d = length((vUv-.5)*vec2(ratio,1.));
      float fade = smoothstep(0., 1., progress + 1.8*progress*(1.-progress)*(.51-min(1.,d)));
      if (surface) {
        float radius = mix(-.37, .5*length(vec2(ratio,1.))+.37, progress);
        fade = smoothstep(d-.37,d+.37,radius);
      }
      vec3 a = texture2D(outer,vUv).rgb;
      vec3 b = texture2D(inner,vUv).rgb;
      gl_FragColor = vec4(mix(a,b,fade),1.);
      #include <colorspace_fragment>
    }`,
  depthTest: false, depthWrite: false,
});
const composite = new THREE.Scene();
mesh(composite, plane, dissolve);

function resize() {
  const width = innerWidth, height = innerHeight;
  aspect = width / height;
  pixels = Math.min(devicePixelRatio, 2, sqrt(2600000 / (width * height)));
  camera.left = -aspect;
  camera.right = aspect;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(pixels);
  renderer.setSize(width, height, false);
  pixelScale.value = Math.max(.75, height * pixels / 900);
  dissolve.uniforms.ratio.value = aspect;
  for (const frame of frames) frame.setSize(renderer.domElement.width, renderer.domElement.height);
}
function hud(i, f) {
  const nearest = Math.round(position);
  if (nearest !== current) {
    current = nearest;
    const [title, domain, distance] = scales[current];
    $('#index').textContent = pad(current + 1);
    $('h1').textContent = title;
    $('#domain').textContent = domain + ' scale';
    $('#distance').textContent = distance;
  }
  const power = Math.round(lerp(scales[i][3], scales[i + 1][3], f));
  if (power !== exponent) {
    exponent = power;
    $('#power').innerHTML = `10<sup>${String(power).replace('-', '−')}</sup> m`;
  }
  $('.marker').style.top = `${100 * position / last}%`;
  $('.shade').style.setProperty('--shade', smooth(3.3, 4, position) * (1 - smooth(7, 8, position)));
}
function input() {
  const zoom = amount => { target = clamp(target + amount, 0, last); };
  window.addEventListener('wheel', event => {
    event.preventDefault();
    $('#hint').textContent = 'Scroll to zoom';
    const unit = event.deltaMode === 1 ? 17 : event.deltaMode === 2 ? 600 : 1;
    zoom(clamp(event.deltaY * unit, -900, 900) / 600);
  }, {passive: false});
  let touchY;
  window.addEventListener('touchstart', e => {
    touchY = e.touches[0].clientY;
    $('#hint').textContent = 'Swipe to zoom';
  }, {passive: true});
  window.addEventListener('touchmove', e => {
    e.preventDefault();
    const next = e.touches[0].clientY;
    zoom((touchY - next) / (innerHeight * .43));
    touchY = next;
  }, {passive: false});
  if (matchMedia('(pointer: coarse)').matches) $('#hint').textContent = 'Swipe to zoom';
  window.addEventListener('resize', resize);
}
function draw(factory, slot) {
  if (!cache.has(factory)) {
    seed = 5729 + scales.findIndex(s => s[4] === factory);
    cache.set(factory, factory());
  }
  const layer = cache.get(factory);
  layer.update(clock.value, position);
  renderer.setRenderTarget(frames[slot]);
  renderer.render(layer.scene, camera);
}
function animate(now) {
  const elapsed = Math.min(.1, (now - previousTime) / 1000);
  previousTime = now;
  if (!reduced) clock.value += elapsed;
  const delta = target - position;
  if (Math.abs(delta) < .0005) position = target;
  else position += clamp(delta * (1 - exp(-elapsed * 9)), -elapsed * 2.7, elapsed * 2.7);
  const i = Math.min(last - 1, Math.floor(position)), f = position - i;
  const a = scales[i][4], b = scales[i + 1][4];
  const mix = a === b ? 0 : i === 6 ? smooth(.42,.75,f) : smooth(.15,.86,f);
  hud(i, f);
  draw(mix === 1 ? b : a, 0);
  if (mix > 0 && mix < 1) draw(b, 1);
  dissolve.uniforms.progress.value = mix === 1 ? 0 : mix;
  dissolve.uniforms.surface.value = i >= 4 && i <= 7;
  renderer.setRenderTarget(null);
  renderer.render(composite, camera);
  requestAnimationFrame(animate);
}
async function start() {
  renderer = new THREE.WebGLRenderer({canvas: $('canvas'), powerPreference: 'high-performance'});
  resize();
  loadGlow();
  const loader = new THREE.TextureLoader();
  await Promise.all(Object.entries(sources).map(async ([key, url]) => {
    const map = await loader.loadAsync(url);
    map.colorSpace = THREE.SRGBColorSpace;
    textures[key] = map;
  }));
  for (let i = 0; i <= last * 4; i++) {
    const tick = document.createElement('i');
    if (i % 4 === 0) tick.className = 'major';
    $('#ticks').append(tick);
  }
  $('#total').textContent = ` / ${pad(scales.length)}`;
  input();
  requestAnimationFrame(animate);
}
start().catch(error => {
  console.error(error);
  $('main').hidden = true;
  $('canvas').hidden = true;
  $('#error').hidden = false;
  $('#error').textContent = 'The simulation could not start. Open the complete page in a browser with WebGL 2 and hardware acceleration enabled.';
});
