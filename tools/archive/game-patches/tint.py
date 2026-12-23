import sys
p=sys.argv[1]; s=open(p,encoding='utf-8').read()
def rep(a,b,cnt=1):
    global s
    assert s.count(a)==cnt, (a[:70], s.count(a)); s=s.replace(a,b)
rep("  const rig = J.asset && J.asset.extras && J.asset.extras.rig",
"""  let tintMap = null; // 1 = 고른 색이 입혀지는 곳, 0 = 눈알처럼 원래 색 그대로
  if (J.images[1]) { try { const b2 = new Blob([bytes(J.images[1].bufferView)], { type: J.images[1].mimeType || 'image/png' }), i2 = new Image(), s2 = URL.createObjectURL(b2); i2.src = s2; await i2.decode(); URL.revokeObjectURL(s2); tintMap = new THREE.Texture(i2); tintMap.flipY = false; tintMap.needsUpdate = true; } catch (e) { tintMap = null; } }
  const rig = J.asset && J.asset.extras && J.asset.extras.rig""")
rep("  return { hi: geos[0], lo: geos[1] || geos[0], tex, rig };","  return { hi: geos[0], lo: geos[1] || geos[0], tex, rig, tintMap };")
rep("  const mat = new THREE.MeshLambertMaterial({ color, map: M.tex, skinning: !!M.rig });",
"""  const mat = new THREE.MeshLambertMaterial({ color, map: M.tex, skinning: !!M.rig });
  if (M.tintMap) tintEyes(mat, M.tintMap);""")
rep("const _lodList = [];", """// 고른 색은 몸에만: 눈알(흰자·눈동자·반짝이)은 tintMap이 0인 곳이라 원래 색 그대로
function tintEyes(mat, tintMap) {
  mat.userData.tintMap = { value: tintMap };
  mat.onBeforeCompile = sh => {
    sh.uniforms.tintMap = mat.userData.tintMap;
    sh.fragmentShader = 'uniform sampler2D tintMap;\\n' + sh.fragmentShader.replace('vec4 diffuseColor = vec4( diffuse, opacity );', 'vec4 diffuseColor = vec4( mix( vec3( 1.0 ), diffuse, texture2D( tintMap, vUv ).r ), opacity );');
  };
  mat.customProgramCacheKey = () => 'tintEyes';
}
const _lodList = [];""")
# eyelids take the body colour too
rep("  const mat = lidMats[sp] || (lidMats[sp] = new THREE.MeshLambertMaterial({ color: E.c }));",
    "  const key = sp + (ms.mat ? ms.mat.color.getHexString() : ''), mat = lidMats[key] || (lidMats[key] = new THREE.MeshLambertMaterial({ color: new THREE.Color(E.c).multiply(ms.mat ? ms.mat.color : new THREE.Color(1, 1, 1)) })); // 눈꺼풀은 몸 색을 따라가요")
open(p,'w',encoding='utf-8').write(s); print('ok')
