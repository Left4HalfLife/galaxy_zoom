import {readFileSync, writeFileSync} from 'node:fs';

const read = name => readFileSync(name, 'utf8');
const url = (type, data) => `data:${type};base64,${Buffer.from(data).toString('base64')}`;
const three = 'node_modules/three/';
const runtime = read(three + 'build/three.module.min.js').replaceAll('./three.core.min.js', 'three-core');
const imports = {
  'three-core': url('text/javascript', read(three + 'build/three.core.min.js')),
  three: url('text/javascript', runtime),
};
const images = Object.fromEntries(['spiral.webp', 'earth.jpg', 'clouds.png', 'eye.webp'].map(file => {
  const [name, extension] = file.split('.');
  return [name, url('image/' + (extension === 'jpg' ? 'jpeg' : extension), readFileSync(file))];
}));
const script = ['graphics.js', 'space.js', 'melbourne.js', 'micro.js', 'main.js'].map(read).join('\n');
const page = read('page.html')
  .replace('<!-- LICENSE -->', () => `<!-- ${read(three + 'LICENSE')} -->`)
  .replace('/* IMPORTS */', () => JSON.stringify({imports}))
  .replace('/* IMAGES */', () => JSON.stringify(images))
  .replace('/* SCRIPT */', () => script);
writeFileSync('Magnitude.html', page);
