# Magnitude

Download [Magnitude.html](./Magnitude.html) and open it in a browser with WebGL 2.
The page includes Three.js and all four textures, so it works offline without a server.

Start at the Milky Way. Scroll up to see a galaxy cluster, or scroll down through
the Solar System to Melbourne, a walk through Carlton Gardens, and into the
walker's eye. Keep going to explore cells, DNA, a carbon atom and quarks.
On a touchscreen, swipe up to zoom in and down to zoom out.

The camera stays fixed. The 13 scenes use approximate scales and illustrative
models rather than a geographically or physically exact simulation.

## Rebuild

With Node.js and npm installed, run these commands from the repository root:

```sh
npm ci
npm run build
```

Edit `page.html` and the JavaScript sources, then rebuild `Magnitude.html`.
The WebP artwork is already included; `artwork.cpp` is only needed to regenerate it.

## Credits

- [Three.js](https://threejs.org/) is distributed under the MIT license, included in the HTML.
- Earth: NASA Earth Observatory, Blue Marble, via [three-globe](https://github.com/vasturiano/three-globe/blob/master/example/img/earth-blue-marble.jpg).
- Clouds: [Three.js planet textures](https://github.com/mrdoob/three.js/blob/dev/examples/textures/planets/earth_clouds_1024.png).
