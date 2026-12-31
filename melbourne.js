// Batch the buildings, street furniture and foliage by geometry.
function scenery(parent) {
  const batches = new Map();
  const dummy = new THREE.Object3D();
  function put(shape, color, x, y, z, w, h, d, angle = 0) {
    dummy.position.set(x, y, z);
    dummy.scale.set(w, h, d);
    dummy.rotation.y = angle;
    dummy.updateMatrix();
    if (!batches.has(shape)) batches.set(shape, []);
    batches.get(shape).push([dummy.matrix.clone(), new THREE.Color(color)]);
  }
  function finish() {
    for (const [shape, items] of batches) {
      const batch = new THREE.InstancedMesh(shape, lit(0xffffff, {flatShading: true}), items.length);
      items.forEach(([matrix, color], i) => {
        batch.setMatrixAt(i, matrix);
        batch.setColorAt(i, color);
      });
      parent.add(batch);
    }
  }
  return {put, finish};
}
const crown = new THREE.DodecahedronGeometry(1);
const trunk = new THREE.CylinderGeometry(.75, 1, 1, 8);
const leaves = [0x57974d, 0x889f3c, 0x9db849, 0x357c50, 0x47955a, 0xb1bd48];
function melbourne() {
  const {scene, root} = stage(0xb0d9ed);
  light(scene, 0xfff5e8, 0x92c3e8, 1.75);
  const city = group(root);
  city.rotation.set(.72, -.32, 0);
  const {put, finish} = scenery(city);
  put(box, 0x768489, 0, -.031, 0, 9, .06, 9);
  const river = x => .55 + sin(3 * x + .9) * .105 - .09 * x;
  const park = vec(-.34, .016, -.42);
  for (let i = -19; i <= 19; i++) for (let j = -18; j <= 18; j++) {
    const x = i * .171, z = j * .138;
    if (Math.abs(z - river(x)) < .136) continue;
    const gardens = Math.abs(x - park.x) < .2 && Math.abs(z - park.z) < .2;
    const green = gardens || random() < .104 || (x > .42 && z > .84);
    put(box, green ? 0x82af58 : 0xc7c8bb, x, .002, z, .154, .006, .122);
    if (green) {
      put(box, 0xe4cDA5, x, .006, z, .179, .002, .009, -.58);
      for (let n = 0; n < 25; n++) {
        const w = range(.004, .015);
        put(crown, choose(leaves), x + range(-.07, .07), w, z + range(-.053,.053), w,w*1.24,w);
      }
    } else {
      for (let k = 0; k < 4; k++) {
        const a = x + (k % 2 - .5) * .074, b = z + (k < 2 ? -.03 : .03);
        const highrise = exp(-(a * a * 2.8 + b * b * 5));
        const h = .012 + pow(random(), 2.8) * (.079 + highrise * .432);
        const tint = choose([0xb7c6ca, 0xb69376, 0xb0a197, 0xd1d3cc, 0x949daa, 0x586c81]);
        put(box, h > .16 ? 0x365574 : tint, a, h/2, b, .057,h,.047);
        put(box, 0xeae2d7, a, h, b, .057,.005,.047);
        if (h < .073) continue;
        put(box, tint, a-.01, h+.006, b, .018,.012,.02);
        for (let y = .019; y < h; y += .013) {
          put(box, h > .16 ? 0x84afce : 0x5b7287, a, y, b, .058,.004,.048);
        }
      }
    }
  }
  for (let i = -215; i < 215; i++) {
    const x = i * .016, z = river(x);
    put(box, 0x28899c, x, .002, z, .018,.005,.174);
    for (const sign of [-1, 1]) {
      put(box, 0xe1cba1, x, .006, z + sign * .092, .018,.007,.015);
      put(crown, choose(leaves), x, .008, z + sign * .106, .009,.012,.009);
    }
    if (i % 23 === 0) {
      put(box, 0xdcd8cc, x, .023, z, .039,.01,.31);
      put(box, 0x6b757a, x, .029, z, .028,.003,.31);
    }
  }
  // Gold crown and offset spire of Eureka Tower, on the Southbank.
  put(box, 0x2e4962, -.11, .224, .78, .066,.448,.062);
  put(box, 0xdabb68, -.11, .461, .78, .066,.071,.062);
  put(box, 0xc84734, -.081, .435, .813, .004,.154,.003);
  put(box, 0xeff3f6, -.134, .269, .781, .026,.538,.04);
  finish();
  const focus = park.applyEuler(city.rotation);
  return {scene, update(t, p) {
    frame(root, pow(p < 5 ? 1.5 : 19, p - 5), focus, smooth(5, 5.45, p));
  }};
}

function walker(parent) {
  const person = group(parent);
  const skin = lit(0xd89567), hair = lit(0x38201e), shoes = lit(0xfcf6e2);
  const blue = lit(0x2852ae), navy = lit(0x162340), denim = lit(0x314163);
  const orange = lit(0xe67629), white = lit(0xfff5dc);
  const oval = (p, m, ...coords) => mesh(p, sphere, m, ...coords);
  const body = group(person, 0, .46);
  oval(body, blue, 0, .164, 0, .132,.219,.091);
  oval(body, white, 0, .194, .017, .066,.162,.08);
  oval(body, orange, 0, .18, -.09, .144,.177,.073);
  oval(body, skin, 0, .345, 0, .046,.064,.043);
  const head = group(body, 0, .445);
  oval(head, skin, 0, 0, 0, .105,.122,.106);
  oval(head, hair, 0, .045, -.026, .114,.119,.106);
  for (let i = 0; i < 9; i++) {
    const x = (i-4)*.021;
    oval(head, hair, x,.106-.035*(x/.091)**2,.04, .042,.045-.12*x,.059);
  }
  oval(head, skin, 0, -.016,.103,.016,.021,.019);
  oval(head, hair, 0,-.066,.008,.086,.063,.082);
  oval(head, skin, 0,-.046,.03,.079,.055,.068);
  oval(head, hair, 0,-.059,.096,.033,.005,.004);
  const arms = [], legs = [];
  for (const side of [-1,1]) {
    oval(head, skin, side*.102, -.012,0,.019,.027,.022);
    const x = side*.043;
    oval(head, white, x,.012,.096,.021,.011,.006);
    oval(head, lit(0x277685), x,.012,.102,.0098,.0105,.003);
    oval(head, navy, x,.012,.105,.005,.006,.002);
    oval(head, hair, x,.035,.092,.028,.006,.007).rotation.z = -side*.08;
    oval(body, orange, side*.091,.257,.057,.014,.092,.015);
    const arm = group(body, side*.133,.289);
    oval(arm, blue, 0,-.125,0,.046,.173,.047);
    oval(arm, skin, 0,-.295,.018,.034,.052,.032);
    arms.push(arm);
    const leg = group(body, side*.063,.014);
    oval(leg, denim, 0,-.1,0,.064,.16,.067);
    const knee = group(leg, 0,-.215);
    oval(knee, navy, 0,-.103,0,.052,.148,.055);
    oval(knee, shoes, 0,-.225,.024,.056,.038,.088);
    legs.push({leg,knee});
  }
  return {person, move(t, follow) {
    const a = t * TAU / 11.2, stride = a * 10;
    person.position.set(.55 * fit(.77) * sin(a) * (1-follow), 0, .31*cos(a)*(1-follow));
    person.rotation.y = (1-follow) * (1.11*cos(a) - .37 * sin(a));
    body.rotation.z = .026 * cos(stride) * (1-follow);
    let height = 0;
    arms.forEach((arm, i) => {
      const phase = stride + i * PI;
      arm.rotation.x = .42 * sin(phase) * (1-follow) - .11;
      const hip = -.43 * sin(phase) * (1-follow);
      const bend = .6 * Math.max(0,cos(phase)) * (1-follow);
      legs[i].leg.rotation.x = hip;
      legs[i].knee.rotation.x = bend;
      // Keep the supporting shoe on the path throughout the stride.
      const ankle = hip + bend;
      height = Math.max(height, .215*cos(hip) + .225*cos(ankle) + .024*sin(ankle)
        + Math.hypot(.038*cos(ankle), .088*sin(ankle)) - .014);
    });
    body.position.y = height;
    head.updateMatrix();
    body.updateMatrix();
    person.updateMatrix();
    return vec(.043,.012,.105).applyMatrix4(head.matrix).applyMatrix4(body.matrix).applyMatrix4(person.matrix);
  }};
}

function gardens() {
  const {scene, root} = stage(0x98d6ef);
  light(scene, 0xfff4dd, 0x8dc4d8, 1.62);
  const park = group(root);
  const {put, finish} = scenery(park);
  const skyMap = canvasTexture(8, 256, ctx => {
    const g = ctx.createLinearGradient(0,0,0,256);
    g.addColorStop(0,'#58b3ef'); g.addColorStop(.55,'#fff7ce'); g.addColorStop(1,'#fbc987');
    ctx.fillStyle = g;
    ctx.fillRect(0,0,8,256);
  });
  mesh(scene, plane, basic(0xffffff, {map: skyMap}), 0, .34,-99, 10,2);
  for (let i = -38; i <= 38; i++) {
    const h = range(.16, .51), x = i*.084;
    put(box, choose([0x93aecc,0x7993b0,0xa0b4bf]),x,h/2,-4,.081,h,.12);
    put(box, 0x7993b0,x,h,-4,.051,.034,.05);
    for (let y=.03;y<h;y+=.032) {
      put(box, 0xb4cfde,x,y,-3.937,.067,.014,.01);
    }
  }
  for (let j=0;j<125;j++) {
    put(crown, choose([0x63956a,0x74a67a,0x84af62]),range(-3,3),.063,-3.56,.155,range(.1,.224),.128);
  }
  put(box, 0x8ab853, 0,-.03,1,12,.05,10);
  put(box, 0xd4b488, 0,-.008,0,10,.016,1.46);
  for (let i=0;i<84;i++) put(box, 0xd4b488, 0,-.008,-.75-i*.034,.76-i*.005,.016,.036);
  for (let i=0;i<640;i++) {
    put(crown,choose([0xc7a076,0xdcbf98,0xbfa77f]),range(-2.5,2.5),.001,range(-.71,.71),range(.004,.022),.002,.012);
  }
  for (let i = 0; i < 2200; i++) {
    const x = range(-3,3), z=range(-3,3);
    if (Math.abs(z)<.77 || (z<0 && Math.abs(x)<.42)) continue;
    put(crown, choose(leaves), x,0,z, .032,range(.017,.095),.02);
    if (i%7 === 0) put(crown, choose([0xfffbd3,0xffb641,0xff8c6e]), x,.06,z,.016,.018,.017);
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 13; i++) {
      const x = side * (i < 2 ? 1.36 : range(.56, 3.4));
      const z = i === 0 ? 1.18 : range(-3.4,-1.26);
      const h = i === 0 ? 1.67 : range(1.05, 1.54);
      put(trunk, 0x67442a, x,h*.44,z, .062,h*.93,.062);
      put(crown, 0x50863d, x,.001,z+.08,Math.min(.41, Math.abs(x)-.4),.008,.21);
      for (let n=0;n<18;n++) {
        const w=range(.16,.36);
        put(crown, choose(leaves), x+normal()*.45,h+normal()*.33,z+normal()*.38,w,w*1.06,w);
      }
    }
    const x = side*.965;
    for (let j=0;j<4;j++) {
      put(box, 0xaa572c, x,.25+.052*j,-1.03,.63,.044,.028);
      put(box, 0x9e4f29, x,.201,-1+j*.046,.63,.038,.042);
    }
    for (const a of [-.24,.24]) put(box, 0x25393d,x+a,.117,-.94,.037,.23,.154);
    put(trunk, 0x193541, side*.56,.487,-1.36,.021,.974,.021);
    put(trunk, 0x193541, side*.56,.09,-1.36,.04,.18,.04);
    put(crown, 0xfff6d0, side*.56,1.04,-1.36,.071,.091,.071);
    put(trunk, 0x27454c, side*.56,1.12,-1.36,.087,.041,.087);
    glow(park, 0xffe7a5,.38,.43,side*.56,1.045,-1.3);
  }
  finish();
  const man = walker(park);
  const shadow = mesh(park, sphere, basic(0x4a2b25, {transparent:true, opacity:.32}), 0,.005,0, .26,.004,.113);
  const motes = particles(park, 110, () => [
    range(-2,2), range(.03,1.8), range(-1.5,1.2), 0xfff8b0,range(2,6),range(.3,1.2),
  ]);
  return {scene, update(t, p) {
    const z = Math.max(0, p-6);
    const follow = smooth(0,.48,z);
    const descent = 1 - smooth(5.36,6,p);
    park.rotation.set(.19 + .53*descent, -.32*descent, 0);
    const eye = man.move(t, follow);
    shadow.position.set(man.person.position.x+.1,.005,man.person.position.z);
    motes.position.set(.085*sin(t),.06*cos(t),0);
    const focus = vec(0,.441,0).lerp(eye, follow).applyEuler(park.rotation);
    const scale = lerp(1.28 * Math.max(.68, fit(1.18)),1.28,follow);
    const zoom = p < 6 ? pow(4, p-6) : 1 + 38 * Math.tanh((pow(255,z)-1)/38);
    frame(root, scale * zoom, focus, 1, portraitOffset());
  }};
}
