// Le strict nécessaire autour de WebGL2.
import { clamp, rng } from './math.js';

export function program(gl, vertex, fragment) {
  const p = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    gl.attachShader(p, s);
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost())
    throw new Error(gl.getProgramInfoLog(p) + gl.getAttachedShaders(p).map(s => gl.getShaderInfoLog(s)).join('\n'));
  const setters = {}, F = gl.FLOAT;
  for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) {
    const { name, type } = gl.getActiveUniform(p, i), at = gl.getUniformLocation(p, name);
    setters[name] = type === F ? v => gl.uniform1f(at, v) : type === gl.FLOAT_VEC2 ? v => gl.uniform2fv(at, v) : type === gl.FLOAT_VEC3 ? v => gl.uniform3fv(at, v)
      : type === gl.FLOAT_VEC4 ? v => gl.uniform4fv(at, v) : type === gl.FLOAT_MAT4 ? v => gl.uniformMatrix4fv(at, false, v) : type === gl.FLOAT_MAT3 ? v => gl.uniformMatrix3fv(at, false, v) : v => gl.uniform1i(at, v);
  }
  return values => { gl.useProgram(p); for (const k in values) setters[k]?.(values[k]); };
}

export function buffer(gl, data, target = gl.ARRAY_BUFFER, usage = gl.STATIC_DRAW) {
  const b = gl.createBuffer();
  gl.bindBuffer(target, b);
  gl.bufferData(target, data, usage);
  return b;
}

export function attribute(gl, at, size, stride, offset, divisor = 0) {
  gl.enableVertexAttribArray(at);
  gl.vertexAttribPointer(at, size, gl.FLOAT, false, stride * 4, offset * 4);
  gl.vertexAttribDivisor(at, divisor);
}

export function vertexArray(gl, setup) {
  const v = gl.createVertexArray();
  gl.bindVertexArray(v);
  setup();
  gl.bindVertexArray(null);
  return v;
}

export function imageTexture(gl, image) {
  const t = gl.createTexture(), aniso = gl.getExtension('EXT_texture_filter_anisotropic');
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8);
  return t;
}

// Bruit répétable : r et g = nuages d'eau, b = grain du papier.
export function noiseTexture(gl) {
  const n = 256, d = new Uint8Array(n * n * 4), rand = rng(5), lattice = f => Float32Array.from({ length: f * f }, rand);
  const octaves = () => [8, 16, 32, 64].map(lattice), red = octaves(), green = octaves(), fine = lattice(128), coarse = lattice(64);
  const value = (l, f, x, y) => {
    const u = x / n * f, v = y / n * f, i = u | 0, j = v | 0, a = u - i, b = v - j, s = a * a * (3 - 2 * a), t = b * b * (3 - 2 * b), i1 = (i + 1) % f, j1 = (j + 1) % f;
    return (l[j * f + i] * (1 - s) + l[j * f + i1] * s) * (1 - t) + (l[j1 * f + i] * (1 - s) + l[j1 * f + i1] * s) * t;
  };
  const cloud = (o, x, y) => clamp((value(o[0], 8, x, y) * .5 + value(o[1], 16, x, y) * .27 + value(o[2], 32, x, y) * .15 + value(o[3], 64, x, y) * .08 - .5) * 1.65 + .5) * 255;
  for (let y = 0, i = 0; y < n; y++) for (let x = 0; x < n; x++, i += 4) {
    d[i] = cloud(red, x, y);
    d[i + 1] = cloud(green, x, y);
    d[i + 2] = (value(fine, 128, x, y) * .5 + value(coarse, 64, x, y) * .3 + rand() * .2) * 255;
    d[i + 3] = 255;
  }
  const t = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, n, n, 0, gl.RGBA, gl.UNSIGNED_BYTE, d);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  return t;
}
