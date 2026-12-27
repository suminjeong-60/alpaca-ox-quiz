// 스핑크스 고양이를 게임에 더하는 값 모음. game.js 다음에 부르거나 아래 값을 game.js 표에 옮겨 적으면 돼요
(function (W) {
  'use strict';
  const KEY = 'sphinx';
  const SPEC = { url: 'sphinx-game.glb', h: 1.3, g: 'sphinx3d' };
  const GEO = { tagY: 1.52, hat: [1.2, 0.12], head: [0.93, 0.36], mouth: 0.78, top: 1.2, sweatW: 1.8, kickTilt: 0.35,
    // 갈기 때문에 자동으로 재면 모자와 넥타이가 너무 커져서, 잰 값을 미리 적어 둬요(게임이 이 값이 있으면 그대로 써요)
    _hatFit: { y: 1.318, z: 0.09, s: 1.4, hw: 0.29, tilt: 0, earZ: null, earIn: 9, earTop: -9, earOut: 0, earR: 0, zf: 0.38, topAt: () => 1.318 }, _tieFit: { y: 0.55, z: 0.53, s: 1.2, bend: 1.8 } };
  const EYE = { c: '#e8b29b', e: [[0.1467, 0.869, 0.382, 0.096, 0.071, 0, 0.139, 0.12, 0.96], [-0.1467, 0.869, 0.382, 0.096, 0.071, 0, -0.139, 0.12, 0.96]] };
  // 두 발로 우쭐우쭐: 엉덩이를 살랑이고 두 팔은 번갈아, 갈기 달린 머리는 거의 흔들리지 않게
  const GAIT = { off: [0, 0, 0, 0.5], S: 0.22, h: 0.06, C: 4.4, pitch: 0.24, py: 0.1, body(o, s, c, c2, s2) { o.y = 0.035 * (1 - c2) / 2; o.x = 0.016 * c; o.rz = -0.06 * c; o.ry = 0.09 * s; o.rx = 0.03; o.hz = 0.05 * c; o.hy = -0.07 * s; o.hx = 0.02 * s2; o.al = -0.42 * s; o.ar = 0.42 * s; o.ty = 0.35 * s; o.tx = 0.08 * s2; o.t2y = 0.3 * (s * 0.62 - c * 0.78); o.ex = -0.06 - 0.05 * s2; } };
  if (W.OXWalk) W.OXWalk.GAIT[KEY] = GAIT;
  async function install(o) { // o: 게임 안 표들을 넘겨 주면 채워요
    o.MODEL_SPECS[KEY] = { ...SPEC, url: o.url || SPEC.url }; o.SPECIES_GEO[SPEC.g] = GEO; o.EYES[KEY] = EYE;
    if (o.SPECIES && !o.SPECIES[KEY]) o.SPECIES[KEY] = { ...o.SPECIES.cat, n: '스핑크스 고양이', b: 'cat' };
    if (o.load) o.models[KEY] = await o.load(o.MODEL_SPECS[KEY].url, SPEC.h);
  }
  W.OXSphinx = { KEY, SPEC, GEO, EYE, GAIT, install };
})(typeof window !== 'undefined' ? window : globalThis);
