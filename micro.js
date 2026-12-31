function eye() {
  const {scene, root} = stage(0x9c6144);
  const cornea = new THREE.ShaderMaterial({
    uniforms: {image: {value: textures.eye}, clock},
    vertexShader: `varying vec2 vUv;
      void main() {
        vUv = (uv-.5)*vec2(25.,12.5);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }`,
    fragmentShader: `uniform sampler2D image;
      uniform float clock;
      varying vec2 vUv;
      void main() {
        vec2 p = vUv;
        float r = length(p);
        p.x -= (.007*sin(clock*1.5)+.004*sin(clock*3.8))*(1.-smoothstep(.33,.55,r));
        p *= 1.+.038*sin(clock*1.24)*(1.-smoothstep(.16,.44,r));
        vec2 coord = p/vec2(5.,2.5);
        float edge = smoothstep(.42,.5,max(abs(coord.x),abs(coord.y)));
        gl_FragColor = texture2D(image,coord+.5,6.*edge);
      }`,
  });
  mesh(root, plane, cornea, 0,0,0, 25,12.5);
  const focus = vec(.304,-.089);
  return {scene, update(t, p) {
    const scale = p < 7 ? lerp(.28, 1, smooth(6.42,6.8,p)) : pow(9, p-7);
    frame(root, scale * Math.max(.69, fit(1.22)), focus, smooth(7,7.66,p), portraitOffset());
  }};
}
function suspension(scene, tint) {
  glow(scene, tint, 3.4, .26, -.16,.08,-8);
  const mote = particles(scene, 950, () => [
    range(-2.6,2.6),range(-1.4,1.4),range(-5,1), tint,range(1.5,6.5), pow(random(),3)*.51,
  ]);
  return t => { mote.position.set(.09*sin(.13*t),.15*cos(t*.16),0); };
}
function cells() {
  const {scene, root} = stage(0x02101f);
  const drift = suspension(scene, 0x39deee);
  light(scene, 0xebcdff, 0x7156a9, 1.4);
  const membrane = new THREE.ShaderMaterial({
    ...additive, uniforms: {clock},
    vertexShader: `varying vec3 n, v;
      uniform float clock;
      void main() {
        n = normalize(normalMatrix*normal);
        v = position;
        float d = .047*sin(5.*v.y+clock*.74)*sin(v.x*6.+v.z*3.)+.022*cos(v.z*8.-clock);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position*(1.+d),1.);
      }`,
    fragmentShader: `varying vec3 n, v;
      void main() {
        float edge = 1.-abs(n.z);
        float shimmer = .5+.5*cos(v.x*48.+sin(v.y*27.)*5.+v.z*28.);
        vec3 c = mix(vec3(.015,.3,.49),vec3(.25,1.,.83),edge);
        gl_FragColor = vec4(c, .11+.045*shimmer+pow(edge,3.)*1.55);
      }`,
  });
  const things = [];
  const organelle = lit(0xed917a);
  const nucleusMaterial = lit(0x8e57d9, {roughness:.34});
  for (let i = 0; i < 20; i++) {
    const a = TAU*i/6.1, r = i===0 ? 0 : i<7 ? 1.04 : 1.76;
    const cell = group(root, r*cos(a), r*sin(a), i===0 ? 0 : range(-1,.18));
    cell.scale.setScalar(i===0 ? .588 : range(.32,.556));
    cell.rotation.z = a;
    mesh(cell, sphere, membrane);
    mesh(cell, sphere, nucleusMaterial, 0,0,0,.34,.312,.32);
    glow(cell, 0xa271ff,1.47,.75,0,0,.4);
    for (let j=0;j<15;j++) {
      const angle = random()*TAU, dist = range(.462,.81);
      const m = mesh(cell, crown, organelle, cos(angle)*dist,sin(angle)*dist,range(-.35,.35), .083,.039,.04);
      m.rotation.z = angle+range(.6,1.71);
    }
    for (let j=0;j<7;j++) {
      const strand = Array.from({length:48}, (_,k) => {
        const a=k*.091+j*.75, d=.38+.017*j+.025*sin(k*1.4+j);
        return vec(cos(a)*d,sin(a)*d,.2+.017*j);
      });
      line(cell,strand,0x82fbec,.54);
    }
    particles(cell, i===0 ? 2400 : 380, () => {
      const a = random()*TAU, d = sqrt(random())*.947;
      return [d*cos(a), d*sin(a), .04+sqrt(1-d*d)*random(),
        choose([0x8ff9ff,0xffaeac,0xbb97ff]), range(1.2,5.5),range(.07,.78)];
    });
    things.push(cell);
  }
  return {scene, update(t, p) {
    drift(t);
    things.forEach((c,i) => {
      c.rotation.z = .093*t + i*2.4;
      c.rotation.y = .3*sin(t*.33+i);
    });
    frame(root, fit(.84) * pow(p<8?4:6,p-8), vec(),1,portraitOffset());
  }};
}
function dna() {
  const {scene, root} = stage(0x060921);
  const drift = suspension(scene, 0x7d87ff);
  light(scene, 0xe9f1ff, 0x7559b5, 1.62);
  const axis = group(root);
  axis.rotation.z = -.55;
  const helix = group(axis);
  const backbone = [lit(0x3bcce6),lit(0xc18cff)];
  const colors = [lit(0xf2a459), lit(0xe45d92), lit(0x9f96ef), lit(0x50bfb3)];
  function at(y, side) {
    const angle = y*4.48+side*PI;
    return vec(.336*cos(angle), y, .336*sin(angle));
  }
  for (const side of [0,1]) {
    const track = Array.from({length:221}, (_, i) => at((i-110)*.03,side));
    tube(helix,track,.019,backbone[side],360);
    for (let j=-23;j<=23;j++) {
      const a = at(j*.14,side);
      mesh(helix,sphere,backbone[side],a.x,a.y,a.z,.049);
      const b = a.clone().multiply(vec(.46,1,.46));
      const bar = mesh(helix,box,colors[((j+24)%2)*2+side],b.x,b.y,b.z,.317,.052,.042);
      bar.rotation.y = -j*.14*4.48;
    }
  }
  return {scene, update(t,p) {
    drift(t);
    helix.rotation.y = t*.46;
    const focus = at(0,0).applyEuler(helix.rotation).applyEuler(axis.rotation);
    frame(root, Math.max(.65,fit(.72))*pow(p<9?4:13,p-9),focus,smooth(9,9.66,p),portraitOffset());
  }};
}

const nucleons = [
  [0,.22,.208], [.262,.129,.113], [.24,-.16,.095], [0,-.273,.15], [-.263,-.123,.131], [-.23,.16,.14],
  [.02,.254,-.148], [.21,.05,-.204], [.188,-.212,-.173], [-.112,-.251,-.176], [-.266,.04,-.125], [0,0,.282],
];
function carbon(parent, scale) {
  const cluster = group(parent);
  cluster.scale.setScalar(scale);
  const red = lit(0xff5a71, {roughness:.31}), blue = lit(0x8276ed, {roughness:.33});
  nucleons.forEach(([x,y,z],i) => {
    const proton = i % 2 === 1;
    mesh(cluster, sphere, proton ? red : blue,x,y,z,.168);
    glow(cluster, proton ? 0xff4085 : 0x6869ff,.7,.3,x,y,z+.12);
  });
  return cluster;
}
function atom() {
  const {scene, root} = stage(0x020416);
  const drift = suspension(scene,0x7560ec);
  light(scene,0xffffff,0x8c8adb,1.3);
  const center = carbon(root,.325);
  glow(root,0xd46fff,.97,.48);
  const electrons = [];
  for (let i=0;i<3;i++) {
    const orbit = group(root);
    orbit.rotation.order = 'ZXY';
    orbit.rotation.x = 1.145;
    const r = i===0?.415:.82;
    circle(orbit,r,0x8aceff,.62);
    particles(orbit,2700,() => {
      const a = random()*TAU, d = r+.062*normal();
      return [cos(a)*d,sin(a)*d,.065*normal(),0x61bcff,range(1.5,4.8),range(.026,.219)];
    });
    for (let j=0;j<2;j++) {
      const electron = group(orbit);
      mesh(electron,sphere,basic(0xffffff),0,0,0,.018);
      glow(electron,0x49cbff,.24,2.8);
      electrons.push({electron,orbit,r,i,j});
    }
  }
  return {scene, update(t,p) {
    drift(t);
    center.rotation.set(.24*sin(.8*t),.68*sin(t*.59),0);
    for (const {electron,orbit,r,i,j} of electrons) {
      orbit.rotation.z = .25 + i*PI/3+.085*t;
      const a = t*(i===0?1.76:1.09)+i*1.3+j*PI;
      electron.position.set(cos(a)*r,sin(a)*r,0);
    }
    frame(root, fit(1.02)*pow(p<10?5:4,p-10),vec(),1,portraitOffset());
  }};
}
function nucleus() {
  const {scene, root} = stage(0x07041a);
  const drift = suspension(scene,0xa360ff);
  light(scene,0xffffff,0x9870e2,1.4);
  const cluster = carbon(root,1.26);
  glow(root,0x9339ff,2.25,.4);
  return {scene, update(t,p) {
    drift(t);
    const z = smooth(11,11.6,p);
    cluster.rotation.set(.24*sin(.8*t)*(1-z),.68*sin(t*.59),0);
    const focus = vec(0,0,.282*1.26).applyEuler(cluster.rotation);
    frame(root, fit(.86)*pow(4,p-11),focus,z,portraitOffset());
  }};
}
function quarks() {
  const {scene, root} = stage(0x030312);
  const drift = suspension(scene,0x7138c7);
  const colors = [0x30deff,0xff5275,0xa1ff90];
  const nodes = colors.map(c => {
    const node = group(root);
    mesh(node,sphere,basic(0xfeffff),0,0,0,.048);
    glow(node,c,.49,2.6);
    glow(node,c,1.15,.53);
    particles(node,530,() => [normal()*.17,normal()*.17,normal()*.17,c,range(2,5),random()]);
    return node;
  });
  const strands = Array.from({length:21}, (_,i) =>
    line(root, Array.from({length:100},()=>vec()),colors[i%3],.49));
  for (const strand of strands) strand.frustumCulled = false;
  return {scene, update(t,p) {
    drift(t);
    nodes.forEach((node,i)=>{
      const a = t*.26+i*TAU/3, r=.44+.063*sin(t*2.3+i);
      node.position.set(cos(a)*r,sin(a)*r,.15*sin(2*a));
      node.rotation.y = t*.7;
    });
    const v = vec();
    strands.forEach(({geometry},j) => {
      const a = nodes[j%3].position, b = nodes[(j+1)%3].position;
      const pos = geometry.attributes.position;
      for (let i=0;i<pos.count;i++) {
        const f = i/(pos.count-1), phase=j*4+t*3+f*TAU*(3+j%4), w=.079*sin(f*PI);
        v.lerpVectors(a,b,f);
        pos.setXYZ(i,v.x+w*sin(phase),v.y+w*cos(phase),v.z+w*sin(2*phase));
      }
      pos.needsUpdate = true;
    });
    frame(root, fit(.89)*pow(4,p-12),vec(),1,portraitOffset());
  }};
}
