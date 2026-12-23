// OX 소품 3D 모델 읽기 (three.js r128, 다른 라이브러리 없이). 쓰는 법은 같은 폴더의 README.md
(function () {
  'use strict';
  const T = window.THREE, protos = {}, waits = {};
  const cfg = { base: 'props/' }; // glb가 있는 폴더(게임 주소 기준)
  async function bytes(name) {
    const u = cfg.base + name + '.glb';
    try { const r = await fetch(u); if (r.ok) return await r.arrayBuffer(); } catch (e) {}
    const r = await fetch(u.replace(/\.glb$/, '.b64.txt')); if (!r.ok) throw new Error('prop ' + name + ' ' + r.status); // .glb를 못 올리는 곳에서는 글자로 바꾼 파일
    const s = atob((await r.text()).trim()), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b.buffer;
  }
  async function parse(buf) {
    const dv = new DataView(buf); if (dv.getUint32(0, true) !== 0x46546C67) throw new Error('not glb');
    const jl = dv.getUint32(12, true), J = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, jl))), bo = 28 + jl, BV = J.bufferViews;
    const acc = i => {
      const a = J.accessors[i], v = BV[a.bufferView], C = { 5120: Int8Array, 5123: Uint16Array, 5126: Float32Array }[a.componentType], n = { SCALAR: 1, VEC2: 2, VEC3: 3 }[a.type], st = (v.byteStride || n * C.BYTES_PER_ELEMENT) / C.BYTES_PER_ELEMENT, o = bo + (v.byteOffset || 0);
      const src = new C(buf.slice(o, o + v.byteLength)); if (st === n) return new T.BufferAttribute(src, n, !!a.normalized);
      const out = new C(a.count * n); for (let k = 0; k < a.count; k++) for (let j = 0; j < n; j++) out[k * n + j] = src[k * st + j]; return new T.BufferAttribute(out, n, !!a.normalized);
    };
    const iv = BV[J.images[0].bufferView], o = bo + (iv.byteOffset || 0), img = new Image(), url = URL.createObjectURL(new Blob([buf.slice(o, o + iv.byteLength)], { type: J.images[0].mimeType }));
    img.src = url; await img.decode(); URL.revokeObjectURL(url);
    const tex = new T.Texture(img); tex.flipY = false; tex.anisotropy = 4; tex.needsUpdate = true;
    const mats = J.materials.map(m => {
      const x = m.extras || {}, e = x.emissive || 0, p = { map: tex, emissiveMap: tex, emissive: new T.Color(e, e, e), color: new T.Color(1, 1, 1).multiplyScalar(x.gain || 1) };
      if (x.opacity != null && x.opacity < 1) { p.transparent = true; p.opacity = x.opacity; p.depthWrite = !!x.depthWrite; }
      if (x.double) p.side = T.DoubleSide;
      let M; if (x.flat) { delete p.emissive; delete p.emissiveMap; M = new T.MeshBasicMaterial(p); } else if (x.spec) { p.specular = new T.Color(x.spec, x.spec, x.spec); p.shininess = x.shine || 30; M = new T.MeshPhongMaterial(p); } else M = new T.MeshLambertMaterial(p);
      M.name = m.name; return M;
    });
    const geos = J.meshes.map(m => m.primitives.map(pr => {
      const g = new T.BufferGeometry(); g.setAttribute('position', acc(pr.attributes.POSITION)); g.setAttribute('normal', acc(pr.attributes.NORMAL)); g.setAttribute('uv', acc(pr.attributes.TEXCOORD_0)); g.setIndex(acc(pr.indices)); g.computeBoundingSphere(); g.computeBoundingBox(); return { g, m: mats[pr.material] };
    }));
    return { J, geos, mats, tex, info: (J.asset && J.asset.extras) || {} };
  }
  function load(name) { return waits[name] || (waits[name] = bytes(name).then(parse).then(p => (protos[name] = p)).catch(e => { delete waits[name]; throw e; })); }
  function make(name) { // 아직 안 읽혔으면 null → 그동안은 예전 도형을 그대로 쓰면 돼요
    const P = protos[name]; if (!P) { load(name).catch(() => {}); return null; }
    const g = new T.Group(), nodes = {}, objs = P.J.nodes.map(n => {
      const o = new T.Group(); o.name = n.name; if (n.translation) o.position.fromArray(n.translation);
      let inner = o; if (n.rotation) { o.quaternion.fromArray(n.rotation); inner = new T.Group(); o.add(inner); } // 기본 방향은 바깥, 움직임은 안쪽
      nodes[n.name] = inner; if (n.mesh != null) for (const { g: ge, m } of P.geos[n.mesh]) inner.add(new T.Mesh(ge, m)); return { o, inner };
    });
    P.J.nodes.forEach((n, i) => (n.children || []).forEach(c => objs[i].inner.add(objs[c].o)));
    P.J.scenes[0].nodes.forEach(i => g.add(objs[i].o)); g.userData.prop = name; return { g, nodes, info: P.info };
  }
  function geo(name, node) { const P = protos[name]; if (!P) { load(name).catch(() => {}); return null; } const i = node ? P.J.nodes.findIndex(n => n.name === node) : P.J.nodes.findIndex(n => n.mesh != null); return i < 0 ? null : P.geos[P.J.nodes[i].mesh]; } // InstancedMesh용 [{g: 모양, m: 재료}]
  function clawOpen(p, t) { const a = p.info.closeAngle || 1.18; for (const n of p.info.arms) p.nodes[n].rotation.x = a * (1 - t); } // t: 0 오므림, 1 활짝
  window.OXProps = { cfg, load, make, geo, clawOpen, get ready() { return Object.keys(protos); } };
})();
