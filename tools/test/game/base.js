const { JSDOM } = require('jsdom');
const fs = require('fs');
const G = process.env.G || (require('path').resolve(__dirname, '../../..') + '/');
let html = fs.readFileSync(G + 'index.html', 'utf8').replace(/<script src="https:[^"]+"><\/script>/g, '').replace(/<script src="(game|desk)\.js[^"]*"><\/script>/g, '');
const dom = new JSDOM(html, { runScripts: 'outside-only', pretendToBeVisual: true, url: 'https://example.test/' });
const w = dom.window, d = w.document;
const errs = [];
w.addEventListener('error', e => errs.push(e.message));
w.requestAnimationFrame = () => 0;
w.matchMedia = q => ({ matches: false, addEventListener() {} });
const ctx = new Proxy({}, { get: (t, k) => k === 'measureText' ? () => ({ width: 10 }) : (typeof k === 'string' ? (t[k] ?? (() => {})) : undefined), set: (t, k, v) => (t[k] = v, true) });
w.HTMLCanvasElement.prototype.getContext = function () { return ctx; };
const Q = JSON.parse(fs.readFileSync(G + 'questions.json', 'utf8'));
w.fetch = async (u) => { u = String(u).split('?')[0]; if (u.endsWith('questions.json')) return { ok: true, json: async () => Q }; const f = G + u.split('/').pop(); if (!fs.existsSync(f)) return { ok: false, status: 404 }; const b = fs.readFileSync(f); return { ok: true, headers: { get: () => b.length }, arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.length), json: async () => JSON.parse(b) }; };
w.TextDecoder = TextDecoder; w.TextEncoder = TextEncoder; w.Image.prototype.decode = async function () {}; w.URL.createObjectURL = () => 'blob:x'; w.URL.revokeObjectURL = () => {};
w.eval(fs.readFileSync(require.resolve('three/build/three.min.js'), 'utf8'));
w.eval(`THREE.WebGLRenderer = class { constructor(){ this.domElement = document.createElement('canvas'); this.shadowMap = {}; this.capabilities = {}; } setPixelRatio(){} setSize(){} render(){} setClearColor(){} getPixelRatio(){return 1} };`);
try { w.eval(fs.readFileSync(G + 'game.js', 'utf8')); } catch (e) { errs.push('eval ' + e.message); }
module.exports = { w, d, errs };
