// Le paysage peint : WebGL2 sans dépendance. createScene() renvoie null si WebGL2 manque.
import { cross, dot, mix, mul, norm, smooth, sub } from './math.js';
import { FIRST_MAT, LAST_MAT_S, SEASONS, TREE_S, ground, pathX } from './relief.js';
import { attribute, buffer, imageTexture, noiseTexture, program, vertexArray } from './gl.js';
import { BALES, CELLS, plant } from './planting.js';
import { buildTree } from './tree.js';
import { lightAt } from './light.js';
import * as GLSL from './shaders.js';

const { sin, tan, abs, sign, min, max, round, floor, PI } = Math;
const STRIDE = 17, NEAR = .12, FAR = 420;
export const S_START = -7.5, S_END = 101.5;
export const progress = s => (s - S_START) / (S_END - S_START);

export function camera(s, portrait) {
  const u = progress(s), px = pathX(s), end = smooth(.9, 1, u);
  const x = mix(px, -.2, end), eye = mix(mix(portrait ? 4.2 : 4, 2.25, smooth(0, .13, u)), 1.62, end);
  const ahead = min(s + mix(24, 14, smooth(.02, .16, u)), TREE_S), ax = pathX(ahead);
  const toTree = mix(mix(.5, .26, smooth(.02, .14, u)), 1, smooth(.84, 1, u));
  const target = [mix(ax, 0, toTree), mix(ground(ax, ahead) + 1.2, ground(0, TREE_S) + mix(4, 3.3, end), toTree), -mix(ahead, TREE_S, toTree)];
  const fov = portrait ? mix(58, 66, end) : mix(44, 56, max(smooth(.02, .16, u) * .6, end));
  return { u, pos: [x, ground(px, s) + eye, -s], target, fov: fov * PI / 180 };
}

// Direction du regard ; aim = { x, s, weight } tourne la tête vers ce qui compte, sans changer l'inclinaison.
function facing(pos, target, aim) {
  const d = sub(target, pos), flat = Math.hypot(d[0], d[2]), slope = d[1] / flat;
  let x = d[0] / flat, z = d[2] / flat;
  if (aim) {
    const ax = aim.x - pos[0], az = -aim.s - pos[2], l = Math.hypot(ax, az);
    x = mix(x, ax / l, aim.weight); z = mix(z, az / l, aim.weight);
  }
  const l = Math.hypot(x, z);
  return norm([x / l, slope, z / l]);
}

function groundMesh() {
  const NX = 96, NS = 240, v = new Float32Array((NX + 1) * (NS + 1) * 8), index = new Uint32Array(NX * NS * 6), e = .35;
  for (let j = 0, o = 0; j <= NS; j++) for (let i = 0, s = -13 + 176 * (j / NS) ** 1.22; i <= NX; i++, o += 8) {
    const t = i / NX * 2 - 1, x = pathX(s) * (1 - abs(t)) + sign(t) * abs(t) ** 2.05 * 135;
    const n = norm([ground(x - e, s) - ground(x + e, s), 2 * e, ground(x, s + e) - ground(x, s - e)]);
    v.set([x, ground(x, s), -s, ...n, x - pathX(s), s], o);
  }
  for (let j = 0, o = 0; j < NS; j++) for (let i = 0; i < NX; i++, o += 6) {
    const a = j * (NX + 1) + i, c = a + NX + 1;
    index.set([a, a + 1, c, a + 1, c + 1, c], o);
  }
  return { v, index };
}

export function createScene(canvas, { atlas, mat, walk, quality = 1, debug = false }) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: debug });
  if (!gl) return null;

  const draw = {
    sky: program(gl, GLSL.QUAD_V, GLSL.SKY_F), ground: program(gl, GLSL.GROUND_V, GLSL.GROUND_F), sprite: program(gl, GLSL.SPRITE_V, GLSL.SPRITE_F),
    trunk: program(gl, GLSL.TRUNK_V, GLSL.TRUNK_F), post: program(gl, GLSL.QUAD_V, GLSL.POST_F),
  };
  const solid = (v, index) => ({ count: index.length, vao: vertexArray(gl, () => { buffer(gl, v); attribute(gl, 0, 3, 8, 0); attribute(gl, 1, 3, 8, 3); attribute(gl, 2, 2, 8, 6); buffer(gl, index, gl.ELEMENT_ARRAY_BUFFER); }) });
  const quad = vertexArray(gl, () => { buffer(gl, new Float32Array([-1, -1, 3, -1, -1, 3])); attribute(gl, 0, 2, 2, 0); });
  const mesh = groundMesh(), land = solid(mesh.v, mesh.index), tree = buildTree(), trunk = solid(tree.verts, tree.index);
  const { list, drift } = plant(tree, quality), depths = list.map(e => e.s);
  const pack = rows => { const d = new Float32Array(rows.length * STRIDE); rows.forEach((r, i) => d.set(r, i * STRIDE)); return d; };
  const plants = buffer(gl, pack(list.map(e => e.data))), drifting = buffer(gl, pack(drift)), moving = gl.createBuffer();
  const corners = buffer(gl, new Float32Array([-.5, 0, .5, 0, -.5, 1, .5, 1]));
  const spriteVao = vertexArray(gl, () => { gl.bindBuffer(gl.ARRAY_BUFFER, corners); attribute(gl, 0, 2, 2, 0); });
  const tex = { noise: noiseTexture(gl), atlas: imageTexture(gl, atlas), mat: imageTexture(gl, mat), walk: imageTexture(gl, walk) };

  let W = 0, H = 0, wanted = null, frame, color, depth, last = null;
  function target(w, h) {
    gl.deleteFramebuffer(frame ?? null); gl.deleteTexture(color ?? null); gl.deleteRenderbuffer(depth ?? null);
    color = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, color);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const k of ['MIN_FILTER', 'MAG_FILTER']) gl.texParameteri(gl.TEXTURE_2D, gl['TEXTURE_' + k], gl.LINEAR);
    for (const k of ['WRAP_S', 'WRAP_T']) gl.texParameteri(gl.TEXTURE_2D, gl['TEXTURE_' + k], gl.CLAMP_TO_EDGE);
    depth = gl.createRenderbuffer();
    gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
    frame = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, color, 0);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
  }

  function lens(v) {
    const portrait = W / H < .8, cam = camera(v.s, portrait), pt = v.pointer ?? [0, 0], asp = W / H, sh = [...(v.shift ?? [0, 0])];
    const pos = [cam.pos[0] + pt[0] * .28, cam.pos[1] + pt[1] * .12 + (v.breath ?? 0) * .035, cam.pos[2]];
    const F = facing(pos, cam.target, v.aim), R = norm(cross(F, [0, 1, 0])), U = cross(R, F), f = (v.zoom ?? 1) / tan(cam.fov / 2);
    if (v.foot) { // le regard descend jusqu'à ce que le sujet pose les pieds à cette hauteur de l'écran (0 en haut, 1 en bas)
      const d = sub([v.aim.x, ground(v.aim.x, v.aim.s), -v.aim.s], pos);
      sh[1] = mix(sh[1], 1 - 2 * v.foot.y - dot(U, d) * f / dot(F, d), v.foot.weight);
    }
    const view = new Float32Array([R[0], U[0], -F[0], 0, R[1], U[1], -F[1], 0, R[2], U[2], -F[2], 0, -dot(R, pos), -dot(U, pos), dot(F, pos), 1]);
    const proj = new Float32Array([f / asp, 0, 0, 0, 0, f, 0, 0, -sh[0], -sh[1], (FAR + NEAR) / (NEAR - FAR), -1, 0, 0, 2 * FAR * NEAR / (NEAR - FAR), 0]);
    return { ...cam, pos, F, R, U, f, asp, sh, vp: mul(proj, view) };
  }

  const bindSprites = (buf, offset = 0) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    [[1, 3, 0], [2, 2, 3], [3, 4, 5], [4, 4, 9], [5, 4, 13]].forEach(([at, size, o]) => attribute(gl, at, size, STRIDE, offset + o, 1));
  };
  const drawStatic = (texture, buf, from, to) => {
    if (to <= from) return;
    bindSprites(buf, from * STRIDE);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, to - from);
  };
  const drawMoving = (texture, rows) => {
    if (!rows.length || !texture) return;
    gl.bindBuffer(gl.ARRAY_BUFFER, moving);
    gl.bufferData(gl.ARRAY_BUFFER, pack(rows), gl.DYNAMIC_DRAW);
    bindSprites(moving);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, rows.length);
  };

  function storks(v, u) {
    const t = v.time * .045;
    return [0, 1, 2].map(i => {
      const a = t + i * .55, flap = sin(v.time * .35 + i * 2) > .55 && sin(v.time * 7 + i) > 0 ? 1 : 0;
      return [mix(-34, 30, (t * .35 + i * .09 + .35) % 1) + i * 3, tree.baseY + mix(21, 15, u) + sin(a * 3) * 1.4 + i * 1.7, -(v.s + mix(78, 52, u) + i * 4), 3.4, 3.4, ...CELLS.fly[flap], 0, 0, -99, 3, 1, 1, 1, .95];
    });
  }
  // une personne : { tex, uv, s, dx, w, h, foot, alpha, wash }
  const person = p => { const x = pathX(p.s) + (p.dx ?? 0); return [x, ground(x, p.s) - p.foot * p.h, -p.s, p.w, p.h, ...p.uv, 0, 0, p.wash ?? 1, 4, 1, 1, 1, p.alpha ?? 1]; };

  const scene = {
    count: list.length + drift.length,
    addTexture(name, image) { tex[name] = imageTexture(gl, image); },
    resize(w, h) { wanted = [max(2, round(w)), max(2, round(h))]; },   // changer de taille vide la toile : on attend le prochain dessin
    // position à l'écran, en fraction de la fenêtre (0..1 depuis le haut gauche)
    project(p) {
      if (!last) return null;
      const m = last.vp, c = [0, 1, 3].map(r => m[r] * p[0] + m[4 + r] * p[1] + m[8 + r] * p[2] + m[12 + r]);
      return c[2] > 0 ? [c[0] / c[2] / 2 + .5, .5 - c[1] / c[2] / 2] : null;
    },
    hook: tree.hooks[0],
    draw(v) {
      if (gl.isContextLost() || !wanted) return;
      if (wanted[0] !== W || wanted[1] !== H) { [W, H] = wanted; canvas.width = W; canvas.height = H; target(W, H); }
      const L = last = lens(v), u = L.u, D = v.light ?? lightAt(u), sunD = norm([sin(D.az + .5) * .8, .55 + D.el, -.62]);
      const shared = {
        uN: 0, uMist: D.mist, uLight: D.light, uShade: D.shade, uWhite: D.white, uTime: v.time, uCamS: v.s, uCam: L.pos, uVP: L.vp, uR: L.R, uU: L.U, uSunD: sunD,
        uFront: v.s + mix(70, 80, smooth(0, .5, u)) + smooth(.35, .7, u) * 70,
      };
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex.noise);
      gl.bindFramebuffer(gl.FRAMEBUFFER, frame); gl.viewport(0, 0, W, H);
      gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT);

      draw.sky({ ...shared, uB: new Float32Array([...L.R, ...L.U, ...L.F.map(x => -x)]), uProj: [L.asp / L.f, 1 / L.f, -L.sh[0], -L.sh[1]], uTop: D.top, uMid: D.mid, uLow: D.low, uSunC: D.sun, uR1: D.r1, uR2: D.r2, uR3: D.r3, uSun: [Math.atan2(L.F[0], -L.F[2]) + (v.sunX ?? .2), D.el], uSunR: v.sunR ?? 1 });
      gl.bindVertexArray(quad); gl.drawArrays(gl.TRIANGLES, 0, 3);

      gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tex.mat);
      const walker = v.people?.[0], shade = v.people?.reduce((a, p) => max(a, (p.alpha ?? 1) * (p.wash ?? 1)), 0) ?? 0, unrolled = mix(FIRST_MAT[0] + .1, FIRST_MAT[1] + 1.4, v.unroll ?? 1);
      draw.ground({ ...shared, uMat: 1, uUnroll: unrolled, uLeft: v.left ?? 1, uLastMat: [pathX(LAST_MAT_S), LAST_MAT_S], uSeason: [SEASONS.autumn, SEASONS.winter, SEASONS.spring], uWalk: walker ? [pathX(walker.s) + (walker.dx ?? 0), walker.s, shade] : [0, -99, 0] });
      gl.bindVertexArray(land.vao); gl.drawElements(gl.TRIANGLES, land.count, gl.UNSIGNED_INT, 0);
      draw.trunk(shared);
      gl.bindVertexArray(trunk.vao); gl.drawElements(gl.TRIANGLES, trunk.count, gl.UNSIGNED_INT, 0);

      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
      draw.sprite({ ...shared, uA: 1, uBloom: mix(.62, 1.05, smooth(.1, .8, u)) + (v.bloom ?? 0), uBreath: v.breath ?? 0, uGrow: [mix(46, 48, u), mix(24, 26, u)], uFall: v.fall ?? [0, 0, 0] });
      gl.bindVertexArray(spriteVao);
      // du plus loin au plus près : ce qui bouge passe derrière les plantes qui sont devant
      let from = 0;
      for (const { s, tex: name, row } of things(v, unrolled)) {
        const next = depths.findIndex(d => d < s), to = next < 0 ? list.length : next;
        drawStatic(tex.atlas, plants, from, to);
        drawMoving(tex[name], [row]);
        from = to;
      }
      drawStatic(tex.atlas, plants, from, list.length);
      drawStatic(tex.atlas, drifting, 0, drift.length);

      gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindTexture(gl.TEXTURE_2D, color);
      draw.post({ uN: 0, uS: 1, uRes: [W, H], uUnit: v.unit ?? 1, uCut: v.cut ?? [1, 0, -1], uAmt: v.amt ?? 0, uReveal: v.reveal ?? 1, uAsp: L.asp, uEdge: v.edge ?? 0 });
      gl.bindVertexArray(quad); gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
  function things(v, unrolled) {
    const all = [...(tex.extras ? BALES : []), ...(v.people ?? [])].map(p => ({ s: p.s, tex: p.tex, row: person(p) }));
    if (v.charm) all.push(charm(v.charm));
    if ((v.unroll ?? 1) < 1) all.push(roll(unrolled, v.unroll));
    return all.sort((a, b) => b.s - a.s);
  }
  // la martenitsa que la visiteuse a nouée : devant toutes les fleurs, elle doit se voir
  function charm(size) {
    const [x, y, z] = tree.hooks[0], look = tex.extras ? [1.7 * size, 1.7 * size, .5, .5, .75, .75] : [.95 * size, 1.9 * size, ...CELLS.charm];
    return { s: -Infinity, tex: tex.extras ? 'extras' : 'atlas', row: [x, y + .1, z + .5, ...look, .2, .3, 0, 5, 1, 1, 1, 1] };
  }
  // le tapis encore roulé, qui rétrécit en se déroulant
  function roll(at, t) {
    const s = min(at, FIRST_MAT[1]), h = mix(.62, .1, t);
    return { s, tex: 'atlas', row: [pathX(s), ground(pathX(s), s) - .02, -s, 2.06, h, ...CELLS.roll, 0, 0, 1 - smooth(.86, 1, t), 4, 1, 1, 1, 1] };
  }
  return scene;
}
