function sky(scene) {
  const colors = [0x99bfff, 0xfaf8ff, 0xbca8ff, 0xffd7b0, 0x9bcbff];
  const field = group(scene, 0, 0, -90);
  particles(field, 8400, () => [
    range(-2.6, 2.6), range(-1.2, 1.2), range(-2, 2), choose(colors),
    range(1.1, 3.5), .014 + pow(random(), 5) * .62,
  ]);
  particles(field, 128, () => [
    range(-2.45, 2.45), range(-1.2, 1.2), 3, choose(colors),
    range(18, 53), range(.55, 2.7),
  ], 1, true);
  glow(field, 0x38275c, 3.3, .17, -.96, -.23);
  glow(field, 0x25345c, 4, .13, 1.1, .36);
  return field;
}
function galaxies() {
  const {scene, root} = stage(0x02030b);
  const stars = sky(scene);
  const swarm = group(root);
  const galaxy = group(root);
  const disk = group(galaxy);
  const spiral = mesh(disk, plane, basic(0xb6bcff, {map: textures.spiral, ...additive}), 0, 0, 0, 2, 2);
  spiral.material.color.multiplyScalar(2.12);
  const rim = mesh(disk, plane, basic(0x6339ae, {map: textures.spiral, ...additive}), 0, 0, -.016, 2.14, 2.14);
  rim.rotation.z = .09;
  glow(galaxy, 0xffaf72, .58, .68);
  glow(galaxy, 0xffe6ac, .22, 1.7);
  const palette = [0xffd9bd, 0xadc6ff, 0xc6bcff, 0x92baff, 0xffffff, 0xab97ff];
  function sampleStar(spark) {
    const r = .018 + pow(random(), 1.32) * .91;
    const a = 3.95 * Math.log(r + .113) + .26 + Math.floor(random() * 4) * PI / 2
      + normal() * (random() < .23 ? 2 : .55);
    const z = normal() * (.054 + .072 * exp(-r * 6));
    const c = r < .174 ? choose([0xffcc93, 0xffdec6, 0xfff7db]) : choose(palette);
    return [cos(a) * r, sin(a) * r, z, c, spark ? range(8, 32) : range(.9, 2.85),
      (spark ? range(.7, 3) : .048 + pow(random(), 4) * 1.4) * pow(1 - r, 1.45)];
  }
  const dust = particles(disk, 83500, () => sampleStar(false));
  const sparks = particles(disk, 1650, () => sampleStar(true), 1, true);
  const core = particles(galaxy, 9500, () => [
    normal() * .22, normal() * .105, normal() * .14,
    choose([0xffbe7c, 0xffe6cd, 0xffd784]), range(1, 2.2), range(.09, .75),
  ]);
  for (let i = 0; i < 134; i++) {
    const a = i * 2.4, r = .29 + .145 * sqrt(i);
    const w = (.036 + .28 * pow(random(), 3)) * (i < 12 ? 1.35 : 1);
    const mini = group(swarm, cos(a) * r, sin(a) * r * .79, range(-.7, .7));
    mini.rotation.order = 'ZXY';
    mini.rotation.z = range(0, TAU);
    mini.rotation.x = range(-1.38, 1.38);
    const tint = choose([0xacb6ff, 0xffdfb5, 0xf5c2fa, 0xabaaff, 0xe0f0ff]);
    const m = basic(tint, {map: textures.spiral, ...additive});
    m.color.multiplyScalar(range(1.1, 3.9));
    if (i % 4 === 0) {
      mesh(mini, plane, basic(tint, {map:textures.glow, ...additive}), 0, 0, 0, w, w*.69);
    } else {
      mesh(mini, plane, m, 0, 0, 0, w, w);
    }
    glow(mini, tint, w * .46, .93);
  }
  const target = vec();
  return {scene, update(t, p) {
    const cluster = Math.min(1, p), zoom = Math.max(0, p - 1);
    const radius = Math.min(1.64, aspect * 1.04) * pow(.092, 1 - cluster);
    const scale = pow(12, zoom);
    galaxy.scale.setScalar(radius);
    galaxy.rotation.order = 'ZXY';
    galaxy.rotation.z = .328 + .024 * sin(.11 * t);
    galaxy.rotation.x = (1.014 + .035 * sin(.083 * t)) * (1 - .6 * smooth(.05, .85, zoom));
    disk.rotation.z = -.12 + t * .023;
    target.set(.32, -.135, 0).applyEuler(disk.rotation).applyEuler(galaxy.rotation).multiplyScalar(radius);
    frame(root, scale, target, smooth(0, .64, zoom), portraitOffset());
    swarm.scale.setScalar(pow(10, cluster));
    swarm.visible = cluster < .95;
    swarm.rotation.z = t * .009;
    stars.scale.setScalar(.95 + p * .05);
    for (const cloud of [dust, sparks, core]) {
      cloud.material.uniforms.zoom.value = (.6 + .4 * cluster) * sqrt(scale * fit(1.42));
      cloud.material.uniforms.strength.value = (.05 + .95 * pow(cluster, 3)) * fit(1.33);
    }
  }};
}

function solarSystem() {
  const {scene, root} = stage();
  sky(scene);
  light(scene, 0xffedd5, 0x8b98bc, .67).intensity = .72;
  add(root, new THREE.PointLight(0xffefc8, 2.65, 0, 0));
  const sun = mesh(root, sphere, basic(0xffefb5), 0, 0, 0, .115);
  glow(root, 0xff8f27, .97, 1.9, 0, 0, -.15);
  glow(root, 0xffc365, .53, .85, 0, 0, .15);
  const orbits = group(root);
  orbits.rotation.order = 'ZXY';
  orbits.rotation.z = .245;
  orbits.rotation.x = 1.065;
  const planets = [
    [.21, .012, 0xbaaca7, 3.1], [.302, .023, 0xffc079, 1.45],
    [.41, .028, 0xffffff, -.5], [.54, .019, 0xc06743, -2.4],
    [.79, .073, 0xdeb187, 2.55], [.99, .062, 0xeacda1, .42],
    [1.19, .042, 0x84dfe1, -2], [1.39, .038, 0x4b83ff, .86],
  ].map(([radius, size, color, phase], i) => {
    circle(orbits, radius, 0xbacbff, .3);
    const body = group(orbits);
    const planet = mesh(body, sphere, lit(color, i === 2 ? {map: textures.earth} : {}), 0, 0, 0, size);
    planet.rotation.x = -.97;
    if (i === 2) glow(body, 0x4c9bff, .154, .48);
    if (i === 4) {
      planet.material.map = canvasTexture(256, 128, ctx => {
        for (let y = 0; y < 128; y++) {
          ctx.fillStyle = `hsl(30 60% ${77 + 11 * sin(y * .29) + range(-5, 5)}%)`;
          ctx.fillRect(0, y, 256, 1);
        }
      });
    }
    if (i === 5) {
      for (let j = 0; j < 12; j++) circle(body, .079 + .003 * j, 0xfce5bf, j === 7 ? .07 : .67);
    }
    return {body, radius, phase};
  });
  particles(orbits, 2400, () => {
    const a = random() * TAU, r = .646 + normal() * .057;
    return [r * cos(a), r * sin(a), normal() * .024, 0xdccacc, range(1, 2.5), range(.05, .61)];
  });
  const focus = vec();
  return {scene, update(t, p) {
    planets.forEach(({body, radius, phase}) => {
      const a = phase + t * .038 / pow(radius, 1.39);
      body.position.set(radius * cos(a), radius * sin(a), 0);
    });
    sun.scale.setScalar(.115 + sin(t * 1.8) * .002);
    focus.copy(planets[2].body.position).applyEuler(orbits.rotation);
    const z = Math.max(0, p - 2);
    frame(root, fit(1.46) * pow(p < 2 ? 10 : 23, p - 2), focus, smooth(0, .55, z), portraitOffset());
  }};
}

function globe() {
  const {scene, root} = stage(0x01030b);
  sky(scene);
  const surface = new THREE.SphereGeometry(1, 144, 96);
  const planet = group(root);
  const sun = light(scene, 0xc3e6ff, 0x89b7ed, .43);
  const land = mesh(planet, surface, lit(0xffffff, {map: textures.earth}));
  const clouds = mesh(planet, surface, basic(0xffffff, {
    map: textures.clouds, transparent: true, opacity: .58, depthWrite: false,
  }), 0, 0, 0, 1.006);
  const atmosphere = new THREE.ShaderMaterial({
    ...additive,
    vertexShader: `varying float rim;
      void main() {
        rim = 1. - max(0., (normalMatrix * normal).z / length(normalMatrix * normal));
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }`,
    fragmentShader: `varying float rim;
      void main() {gl_FragColor = vec4(.12,.48,1.,.76*pow(rim,3.));}`,
  });
  mesh(root, surface, atmosphere, 0, 0, 0, 1.009);
  glow(root, 0x2e7cff, 2.84, 1.05, 0, 0, -1.1);
  const radians = PI / 180;
  const point = vec(0, 0, 1).applyAxisAngle(vec(1, 0, 0), 37.81 * radians)
    .applyAxisAngle(vec(0, 1, 0), (144.96 + 90) * radians);
  const pin = group(scene);
  mesh(pin, sphere, basic(0xffffff), 0, 0, 0, .009);
  const pulse = circle(pin, .031, 0xffffff, 1);
  glow(pin, 0xe5c5ff, .1, .65);
  const label = canvasTexture(320, 72, ctx => {
    ctx.fillStyle = '#09091bcc';
    ctx.fillRect(0, 0, 320, 72);
    ctx.font = 'bold 38px monospace';
    ctx.fillStyle = 'white';
    ctx.fillText('MELBOURNE', 52, 50);
  });
  mesh(pin, plane, basic(0xffffff, {map: label, transparent: true}), 0, -.085, 0, .31, .07);
  return {scene, update(t, p) {
    const a = smooth(3, 4, p), z = Math.max(0, p - 4);
    const towardCity = smooth(4, 4.68, p);
    const lon = lerp(114 + 8 * sin(t * .057), 134, a);
    const lat = lerp(-9, -27, a);
    planet.rotation.order = 'XYZ';
    planet.rotation.set(lat * radians, -(lon + 90) * radians, 0);
    clouds.rotation.y = t * .004;
    clouds.material.opacity = .63 - .44 * a;
    land.material.emissive.setRGB(.002, .006, .014);
    sun.position.set(-5, 4, 2.1 + a * 6);
    sun.intensity = 3.2;
    const focus = point.clone().applyEuler(planet.rotation);
    const size = p < 3 ? .725 * pow(21, p - 3) : .725 * pow(3.32, p - 3) * pow(3.4, z);
    frame(root, size * fit(.93), focus, towardCity, portraitOffset());
    pin.visible = p > 3.57 && p < 4.49;
    pin.position.copy(focus).multiplyScalar(root.scale.x * 1.012).add(root.position);
    pin.position.z += .05;
    pin.scale.setScalar(smooth(3.57, 3.88, p) * (1 - smooth(4.21, 4.49, p)));
    pulse.scale.setScalar(.35 + t % 1.3);
    pulse.material.opacity = 1 - t % 1.3 / 1.3;
  }};
}
