// Asset loading: fonts, glTF models, environment.
import { THREE, renderer } from './core.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';

export const A = { models: {}, env: null, fontsReady: false };
const F = '/web2/assets/fonts/';
const FONTS = [
  ['Anton', 'Anton.ttf', {}], ['SairaXC', 'SairaXC-Black.ttf', { weight: '900' }], ['SairaXC', 'SairaXC-Bold.ttf', { weight: '700' }],
  ['Archivo', 'Archivo.ttf', { weight: '100 900', stretch: '62% 125%' }], ['JBM', 'JetBrainsMono.ttf', { weight: '100 800' }],
  ['SpaceMono', 'SpaceMono.ttf', { weight: '400' }], ['SpaceMono', 'SpaceMono-Bold.ttf', { weight: '700' }],
  ['VT323', 'VT323.ttf', {}], ['Silkscreen', 'Silkscreen.ttf', {}], ['DotGothic', 'DotGothic16.ttf', {}], ['Dela', 'DelaGothicOne.ttf', {}],
  ['ZCOOL', 'ZCOOLQingKe.ttf', {}], ['Doto', 'Doto.ttf', { weight: '100 900' }], ['BigShoulders', 'BigShoulders.ttf', { weight: '100 900' }],
  ['Sixtyfour', 'Sixtyfour.ttf', {}], ['Workbench', 'Workbench.ttf', {}], ['Handjet', 'Handjet.ttf', { weight: '100 900' }],
  ['Unbounded', 'Unbounded.ttf', { weight: '200 900' }], ['Michroma', 'Michroma.ttf', {}], ['NotoSC', 'NotoSansSC.ttf', { weight: '100 900' }],
  ['Chakra', 'ChakraPetch-Bold.ttf', { weight: '700' }], ['Tiny5', 'Tiny5.ttf', {}], ['ArchivoBlack', 'ArchivoBlack.ttf', {}], ['Martian', 'MartianMono.ttf', { weight: '100 800', stretch: '75% 112.5%' }],
];

async function loadFonts() {
  await Promise.all(FONTS.map(async ([name, file, desc]) => {
    const ff = new FontFace(name, `url(${F}${file})`, desc);
    await ff.load(); document.fonts.add(ff);
  }));
  // warm glyph caches
  const c = document.createElement('canvas').getContext('2d');
  for (const [name] of FONTS) { c.font = `40px ${name}`; c.fillText('MARATHON マラソン 马拉松 0123', 0, 40); }
  A.fontsReady = true;
}

const loader = new GLTFLoader();
const gl = (url) => new Promise((res, rej) => loader.load(url, res, undefined, rej));

export async function loadAll() {
  const M = '/web2/assets/models/';
  const [_, xbot, soldier, head, helmet, michelle] = await Promise.all([
    loadFonts(), gl(M + 'Xbot.glb'), gl(M + 'Soldier.glb'), gl(M + 'LeePerrySmith/LeePerrySmith.glb'), gl(M + 'SciFiHelmet/SciFiHelmet.gltf'), gl(M + 'Michelle.glb'),
  ]);
  A.models = { xbot, soldier, head, helmet, michelle };
  const pmrem = new THREE.PMREMGenerator(renderer);
  A.env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
}

// Clone a skinned character with its own mixer; returns {root, mixer, actions, meshes}
export function character(name = 'xbot') {
  const src = A.models[name];
  const root = SkeletonUtils.clone(src.scene);
  const mixer = new THREE.AnimationMixer(root);
  const actions = {};
  for (const clip of src.animations) actions[clip.name] = mixer.clipAction(clip);
  const meshes = [];
  root.traverse(o => { if (o.isMesh) { o.frustumCulled = false; o.userData.orig = o.material; meshes.push(o); } });
  return { root, mixer, actions, meshes, clips: src.animations };
}
// Pose a character deterministically: play one clip at time t (seconds)
export function pose(ch, clipName, t, weightMap = null) {
  ch.mixer.stopAllAction();
  if (weightMap) {
    for (const [n, w] of Object.entries(weightMap)) { const a = ch.actions[n]; a.reset(); a.play(); a.setEffectiveWeight(w); }
  } else { const a = ch.actions[clipName]; a.reset(); a.play(); a.setEffectiveWeight(1); }
  ch.mixer.setTime(t);
  ch.root.updateMatrixWorld(true);
}
export { SkeletonUtils };
