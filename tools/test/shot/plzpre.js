module.exports = (w, fs, G) => {
  w.eval(fs.readFileSync(G + 'props/props.js', 'utf8'));
  const OBJS = [[3,2,'box'],[20,2,'box'],[3,11,'box'],[20,11,'box'],[7,4,'ice'],[16,4,'ice'],[7,9,'ice'],[16,9,'ice'],[11,2,'ice'],[12,11,'ice']].map(([x,z,k],i) => ({ i, k, x, z, hp: 3, up: 1 }));
  w.__oxPlazaUrl = 'https://x.test';
  w.AoxPlaza = { connect: o => { const P = { ok: false, objs: OBJS, id: 'me' }; w.__pz = { P, o, OBJS };
    setTimeout(() => { P.ok = true; o.on.status && o.on.status('open'); o.on.welcome(P.id, [], OBJS.map(q => Object.assign({}, q))); (w.__pzOthers || []).forEach(a => o.on.add(...a)); }, 50);
    Object.assign(P, { move() {}, setMe() {}, emo() {}, act() {}, chat(t) { o.on.chatMine(t); }, announceRoom() {}, removeRoom() {}, close() {} }); return P; } };
};
