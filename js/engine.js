/* PhysLab 3D — өз WebGL2 қозғалтқышы (сыртқы кітапханасыз, офлайн жұмыс істейді).
   Y жоғары, бірлік = метр. Көлеңке картасы, PCF, тұман, жиек тегістеу. */
(function (G) {
  'use strict';
  const PL = (G.PL = G.PL || {});

  /* ---------- векторлар мен матрицалар ---------- */
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const len = (a) => Math.hypot(a[0], a[1], a[2]);
  const norm = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  PL.V = { sub, add, mul, dot, cross, len, norm };

  const Mat = {
    mul(a, b) {
      const o = new Float32Array(16);
      for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
        let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k];
        o[c * 4 + r] = s;
      }
      return o;
    },
    persp(fovy, asp, n, f) {
      const t = 1 / Math.tan(fovy / 2), o = new Float32Array(16);
      o[0] = t / asp; o[5] = t; o[10] = (f + n) / (n - f); o[11] = -1; o[14] = 2 * f * n / (n - f);
      return o;
    },
    ortho(l, r, b, t, n, f) {
      const o = new Float32Array(16);
      o[0] = 2 / (r - l); o[5] = 2 / (t - b); o[10] = -2 / (f - n);
      o[12] = -(r + l) / (r - l); o[13] = -(t + b) / (t - b); o[14] = -(f + n) / (f - n); o[15] = 1;
      return o;
    },
    lookAt(e, c, u) {
      const z = norm(sub(e, c)), x = norm(cross(u, z)), y = cross(z, x), o = new Float32Array(16);
      o[0] = x[0]; o[4] = x[1]; o[8] = x[2];
      o[1] = y[0]; o[5] = y[1]; o[9] = y[2];
      o[2] = z[0]; o[6] = z[1]; o[10] = z[2];
      o[12] = -dot(x, e); o[13] = -dot(y, e); o[14] = -dot(z, e); o[15] = 1;
      return o;
    },
    /* R: 3x3 (бағанмен, 9 элемент) */
    trs(p, R, s) {
      const o = new Float32Array(16);
      o[0] = R[0] * s[0]; o[1] = R[1] * s[0]; o[2] = R[2] * s[0];
      o[4] = R[3] * s[1]; o[5] = R[4] * s[1]; o[6] = R[5] * s[1];
      o[8] = R[6] * s[2]; o[9] = R[7] * s[2]; o[10] = R[8] * s[2];
      o[12] = p[0]; o[13] = p[1]; o[14] = p[2]; o[15] = 1;
      return o;
    },
    normalMat(m) {
      const a = m[0], b = m[1], c = m[2], d = m[4], e = m[5], f = m[6], g = m[8], h = m[9], i = m[10];
      const C00 = e * i - h * f, C01 = -(b * i - h * c), C02 = b * f - e * c;
      const C10 = -(d * i - g * f), C11 = a * i - g * c, C12 = -(a * f - d * c);
      const C20 = d * h - g * e, C21 = -(a * h - g * b), C22 = a * e - d * b;
      const det = (a * C00 + d * C01 + g * C02) || 1;
      return new Float32Array([C00, C10, C20, C01, C11, C21, C02, C12, C22].map((v) => v / det));
    },
  };
  PL.Mat = Mat;

  /* Эйлер (Rz*Ry*Rx) -> 3x3 */
  function rotEuler(x, y, z) {
    const cx = Math.cos(x), sx = Math.sin(x), cy = Math.cos(y), sy = Math.sin(y), cz = Math.cos(z), sz = Math.sin(z);
    return [
      cz * cy, sz * cy, -sy,
      cz * sy * sx - sz * cx, sz * sy * sx + cz * cx, cy * sx,
      cz * sy * cx + sz * sx, sz * sy * cx - cz * sx, cy * cx,
    ];
  }
  /* Y осін dir бағытына бұратын 3x3 */
  function rotYto(dir) {
    const y = norm(dir);
    const ref = Math.abs(y[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
    const x = norm(cross(y, ref)), z = cross(x, y);
    return [x[0], x[1], x[2], y[0], y[1], y[2], z[0], z[1], z[2]];
  }
  PL.rotEuler = rotEuler; PL.rotYto = rotYto;

  /* sRGB hex -> сызықтық */
  PL.rgb = function (hex) {
    const n = parseInt(hex.replace('#', ''), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.pow(v / 255, 2.2));
  };

  /* ---------- геометрия ---------- */
  const Geo = {};
  Geo.box = function (w, h, d) {
    const x = w / 2, y = h / 2, z = d / 2, pos = [], nor = [], idx = [];
    const faces = [
      [[1, 0, 0], [[x, -y, -z], [x, y, -z], [x, y, z], [x, -y, z]]],
      [[-1, 0, 0], [[-x, -y, z], [-x, y, z], [-x, y, -z], [-x, -y, -z]]],
      [[0, 1, 0], [[-x, y, -z], [-x, y, z], [x, y, z], [x, y, -z]]],
      [[0, -1, 0], [[-x, -y, z], [-x, -y, -z], [x, -y, -z], [x, -y, z]]],
      [[0, 0, 1], [[-x, -y, z], [x, -y, z], [x, y, z], [-x, y, z]]],
      [[0, 0, -1], [[x, -y, -z], [-x, -y, -z], [-x, y, -z], [x, y, -z]]],
    ];
    faces.forEach(([n, vs], f) => {
      vs.forEach((v) => { pos.push(...v); nor.push(...n); });
      const o = f * 4; idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
    });
    return { pos: new Float32Array(pos), nor: new Float32Array(nor), idx: new Uint32Array(idx) };
  };
  Geo.sphere = function (r, seg = 32, rings = 20) {
    const pos = [], nor = [], idx = [];
    for (let i = 0; i <= rings; i++) {
      const v = i / rings, th = v * Math.PI;
      for (let j = 0; j <= seg; j++) {
        const u = j / seg, ph = u * Math.PI * 2;
        const nx = Math.sin(th) * Math.cos(ph), ny = Math.cos(th), nz = Math.sin(th) * Math.sin(ph);
        pos.push(nx * r, ny * r, nz * r); nor.push(nx, ny, nz);
      }
    }
    for (let i = 0; i < rings; i++) for (let j = 0; j < seg; j++) {
      const a = i * (seg + 1) + j, b = a + seg + 1;
      idx.push(a, a + 1, b, a + 1, b + 1, b);
    }
    return { pos: new Float32Array(pos), nor: new Float32Array(nor), idx: new Uint32Array(idx) };
  };
  /* Y бойымен, ортасы 0-де. rTop, rBot — радиустар */
  Geo.cylinder = function (rTop, rBot, h, seg = 32, caps = true) {
    const pos = [], nor = [], idx = [], slope = (rBot - rTop) / h;
    for (let j = 0; j <= seg; j++) {
      const a = (j / seg) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      const n = norm([c, slope, s]);
      pos.push(c * rTop, h / 2, s * rTop); nor.push(...n);
      pos.push(c * rBot, -h / 2, s * rBot); nor.push(...n);
    }
    for (let j = 0; j < seg; j++) { const a = j * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    if (caps) {
      [[h / 2, rTop, 1], [-h / 2, rBot, -1]].forEach(([y, r, ny]) => {
        if (r <= 0) return;
        const c0 = pos.length / 3; pos.push(0, y, 0); nor.push(0, ny, 0);
        for (let j = 0; j <= seg; j++) {
          const a = (j / seg) * Math.PI * 2; pos.push(Math.cos(a) * r, y, Math.sin(a) * r); nor.push(0, ny, 0);
        }
        for (let j = 0; j < seg; j++) idx.push(c0, c0 + 1 + j, c0 + 2 + j);
      });
    }
    return { pos: new Float32Array(pos), nor: new Float32Array(nor), idx: new Uint32Array(idx) };
  };
  Geo.plane = function (w, d) {
    return {
      pos: new Float32Array([-w / 2, 0, -d / 2, -w / 2, 0, d / 2, w / 2, 0, d / 2, w / 2, 0, -d / 2]),
      nor: new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0]), idx: new Uint32Array([0, 1, 2, 0, 2, 3]),
    };
  };
  Geo.torus = function (R, r, seg = 40, tseg = 16) {
    const pos = [], nor = [], idx = [];
    for (let i = 0; i <= seg; i++) for (let j = 0; j <= tseg; j++) {
      const u = (i / seg) * Math.PI * 2, v = (j / tseg) * Math.PI * 2;
      const cx = Math.cos(u), sx = Math.sin(u), cv = Math.cos(v), sv = Math.sin(v);
      pos.push((R + r * cv) * cx, r * sv, (R + r * cv) * sx); nor.push(cv * cx, sv, cv * sx);
    }
    for (let i = 0; i < seg; i++) for (let j = 0; j < tseg; j++) {
      const a = i * (tseg + 1) + j, b = a + tseg + 1; idx.push(a, b, a + 1, a + 1, b, b + 1);
    }
    return { pos: new Float32Array(pos), nor: new Float32Array(nor), idx: new Uint32Array(idx) };
  };
  /* Дөңес көпбұрышты (CCW, XY жазықтығы) z бойымен созу, ортасы z=0 */
  Geo.prism = function (poly, depth) {
    const pos = [], nor = [], idx = [], z = depth / 2, n = poly.length;
    for (let i = 0; i < n; i++) {
      const a = poly[i], b = poly[(i + 1) % n], e = [b[0] - a[0], b[1] - a[1]];
      const l = Math.hypot(e[0], e[1]) || 1, nn = [e[1] / l, -e[0] / l, 0], o = pos.length / 3;
      pos.push(a[0], a[1], -z, b[0], b[1], -z, b[0], b[1], z, a[0], a[1], z);
      for (let k = 0; k < 4; k++) nor.push(...nn);
      idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
    }
    [[z, 1], [-z, -1]].forEach(([zz, nz]) => {
      const o = pos.length / 3;
      poly.forEach((p) => { pos.push(p[0], p[1], zz); nor.push(0, 0, nz); });
      for (let i = 1; i < n - 1; i++) idx.push(o, o + i, o + i + 1);
    });
    return { pos: new Float32Array(pos), nor: new Float32Array(nor), idx: new Uint32Array(idx) };
  };
  /* Нүктелер тізбегі бойымен түтік */
  Geo.tube = function (pts, r, seg = 8) {
    const n = pts.length, pos = [], nor = [], idx = [];
    if (n < 2) return { pos: new Float32Array(0), nor: new Float32Array(0), idx: new Uint32Array(0) };
    const T = pts.map((_, i) => norm(sub(pts[Math.min(i + 1, n - 1)], pts[Math.max(i - 1, 0)])));
    const up = Math.abs(T[0][1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    let N = norm(cross(up, T[0]));
    for (let i = 0; i < n; i++) {
      if (i > 0) N = norm(sub(N, mul(T[i], dot(N, T[i]))));
      const B = cross(T[i], N), rr = typeof r === 'function' ? r(i / (n - 1)) : r;
      for (let j = 0; j <= seg; j++) {
        const a = (j / seg) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
        const nx = [N[0] * c + B[0] * s, N[1] * c + B[1] * s, N[2] * c + B[2] * s];
        pos.push(pts[i][0] + nx[0] * rr, pts[i][1] + nx[1] * rr, pts[i][2] + nx[2] * rr); nor.push(...nx);
      }
    }
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < seg; j++) {
      const a = i * (seg + 1) + j, b = a + seg + 1; idx.push(a, b, a + 1, a + 1, b, b + 1);
    }
    return { pos: new Float32Array(pos), nor: new Float32Array(nor), idx: new Uint32Array(idx) };
  };
  PL.Geo = Geo;

  /* ---------- шейдерлер ---------- */
  const VS = `#version 300 es
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNor; layout(location=2) in vec3 aCol;
uniform mat4 uModel, uVP, uLightVP; uniform mat3 uNM; uniform float uNOff;
out vec3 vN, vW, vC; out vec4 vL;
void main(){ vC=aCol; vec4 w=uModel*vec4(aPos,1.0); vW=w.xyz; vN=normalize(uNM*aNor); vL=uLightVP*vec4(w.xyz+vN*uNOff,1.0); gl_Position=uVP*w; }`;
  const FS = `#version 300 es
precision highp float; precision highp sampler2DShadow;
in vec3 vN, vW, vC; in vec4 vL;
uniform float uVC, uEmisVC; uniform vec3 uCam, uLightDir, uColor, uEmis, uFog; uniform float uSpec, uShin, uAlpha, uGrid, uFogK, uTexel, uShadowOn, uExp;
uniform sampler2DShadow uShadow;
out vec4 o;
float shadow(){
  vec3 p=vL.xyz/vL.w*0.5+0.5;
  if(p.z>1.0||p.x<0.0||p.x>1.0||p.y<0.0||p.y>1.0) return 1.0;
  float s=0.0;
  for(int i=-2;i<=2;i++) for(int j=-2;j<=2;j++) s+=texture(uShadow, vec3(p.xy+vec2(float(i),float(j))*uTexel*1.3, p.z-0.0012));
  return s/25.0;
}
vec3 aces(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14),0.0,1.0); }
void main(){
  vec3 N=normalize(vN), V=normalize(uCam-vW), L=normalize(uLightDir);
  float ndl=max(dot(N,L),0.0);
  float sh = uShadowOn>0.5 ? mix(1.0, shadow(), 0.72) : 1.0;
  vec3 base=uVC>0.5?vC:uColor;
  if(uGrid>0.0){
    vec2 q=vW.xz/uGrid; vec2 g=abs(fract(q-0.5)-0.5)/fwidth(q); float l1=1.0-min(min(g.x,g.y),1.0);
    vec2 q5=q/5.0; vec2 g5=abs(fract(q5-0.5)-0.5)/fwidth(q5); float l5=1.0-min(min(g5.x,g5.y),1.0);
    base=mix(base,base*0.80,l1*0.40); base=mix(base,base*0.58,l5*0.55);
  }
  vec3 hemi=mix(vec3(0.36,0.34,0.32), vec3(0.74,0.80,0.90), N.y*0.5+0.5);
  vec3 H=normalize(L+V);
  float spec=pow(max(dot(N,H),0.0),uShin)*uSpec*ndl*sh;
  float fres=pow(1.0-max(dot(N,V),0.0),4.0)*0.18*uSpec;
  vec3 sun=vec3(1.0,0.94,0.84)*2.0;
  vec3 col=base*(hemi*1.0+sun*ndl*sh)+vec3(1.0,0.97,0.9)*spec*1.4+fres*vec3(0.55,0.68,0.9)*0.7+uEmis+(uVC>0.5?vC*uEmisVC:vec3(0.0));
  col=pow(aces(col*uExp),vec3(1.0/2.2));
  float d=length(uCam-vW); float fog=1.0-exp(-pow(d*uFogK,2.0));
  col=mix(col,uFog,fog);
  o=vec4(col,uAlpha);
}`;
  const VS_SH = `#version 300 es
layout(location=0) in vec3 aPos; uniform mat4 uModel, uLightVP; void main(){ gl_Position=uLightVP*uModel*vec4(aPos,1.0); }`;
  const FS_SH = `#version 300 es
precision mediump float; out vec4 o; void main(){ o=vec4(1.0); }`;
  const VS_SKY = `#version 300 es
void main(){ vec2 p=vec2(float((gl_VertexID<<1)&2), float(gl_VertexID&2)); gl_Position=vec4(p*2.0-1.0,0.999,1.0); }`;
  const FS_SKY = `#version 300 es
precision highp float; uniform vec3 uTop, uBot; uniform vec2 uRes; out vec4 o;
void main(){ float t=clamp(gl_FragCoord.y/uRes.y,0.0,1.0); vec3 c=mix(uBot,uTop,pow(t,0.85)); float n=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453); o=vec4(c+(n-0.5)/255.0,1.0); }`;

  function compile(gl, vs, fs) {
    const mk = (t, src) => {
      const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
        const m = gl.getShaderInfoLog(s); (G.__plErrors = G.__plErrors || []).push(m); throw new Error('Shader: ' + m);
      }
      return s;
    };
    const p = gl.createProgram();
    gl.attachShader(p, mk(gl.VERTEX_SHADER, vs)); gl.attachShader(p, mk(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('Link: ' + gl.getProgramInfoLog(p));
    const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const nm = gl.getActiveUniform(p, i).name; u[nm] = gl.getUniformLocation(p, nm); }
    return { p, u };
  }

  /* ---------- нысан ---------- */
  class Obj {
    constructor(mesh, o = {}) {
      this.mesh = mesh; this.pos = [0, 0, 0]; this.euler = [0, 0, 0]; this.R = null; this.scale = [1, 1, 1];
      this.color = o.color || [0.8, 0.8, 0.8]; this.spec = o.spec != null ? o.spec : 0.3; this.shin = o.shin || 32;
      this.emis = o.emis || [0, 0, 0]; this.vcEmis = o.vcEmis || 0; this.alpha = o.alpha != null ? o.alpha : 1;
      this.shadow = o.shadow != null ? o.shadow : true; this.grid = o.grid || 0; this.visible = true;
      if (o.pos) this.pos = o.pos.slice(); if (o.scale) this.scale = o.scale.slice();
    }
    matrix() { return Mat.trs(this.pos, this.R || rotEuler(...this.euler), this.scale); }
  }

  /* ---------- қозғалтқыш ---------- */
  class Engine {
    constructor(canvas, opts = {}) {
      this.canvas = canvas;
      const gl = (this.gl = canvas.getContext('webgl2', { antialias: true, alpha: false, preserveDrawingBuffer: true }));
      if (!gl) throw new Error('WebGL2 қолжетімсіз');
      this.main = compile(gl, VS, FS); this.shp = compile(gl, VS_SH, FS_SH); this.sky = compile(gl, VS_SKY, FS_SKY);
      this.objs = []; this.labels = []; this.onFrame = null; this.time = 0; this.frames = 0;
      this.skyTop = opts.skyTop || [0.36, 0.55, 0.82]; this.skyBot = opts.skyBot || [0.78, 0.86, 0.95];
      this.fogK = opts.fogK != null ? opts.fogK : 0.006; this.dim = 1; this.skyTop0 = this.skyTop; this.skyBot0 = this.skyBot;
      this.lightDir = norm(opts.lightDir || [0.55, 0.85, 0.45]);
      this.shadowCenter = [0, 0, 0]; this.shadowRadius = opts.shadowRadius || 14;
      this.cam = { target: [0, 1, 0], dist: 10, yaw: 0.35, pitch: 0.28 };
      this.goal = { target: [0, 1, 0], dist: 10, yaw: 0.35, pitch: 0.28 };
      this.fov = 0.8; this.minDist = 1; this.maxDist = 400; this.pitchMin = -0.05; this.pitchMax = 1.45;
      this.vao0 = gl.createVertexArray();
      // көлеңке картасы
      const S = (this.shSize = 2048);
      this.shTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.shTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, S, S, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
      this.shFB = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.shFB);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.shTex, 0);
      gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      this._input(); this._last = 0; this._raf = null;
      this._ro = new ResizeObserver(() => this.resize()); this._ro.observe(canvas.parentElement || canvas); this.resize();
    }
    mesh(geo, dynamic = false) {
      const gl = this.gl, m = { vao: gl.createVertexArray(), vb: gl.createBuffer(), nb: gl.createBuffer(), cb: gl.createBuffer(), ib: gl.createBuffer(), count: 0, dynamic, hasCol: false };
      gl.bindVertexArray(m.vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, m.vb); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, m.nb); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.ib); gl.bindVertexArray(null);
      this.updateMesh(m, geo); return m;
    }
    updateMesh(m, geo) {
      const gl = this.gl, use = m.dynamic ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW;
      gl.bindVertexArray(m.vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, m.vb); gl.bufferData(gl.ARRAY_BUFFER, geo.pos, use);
      gl.bindBuffer(gl.ARRAY_BUFFER, m.nb); gl.bufferData(gl.ARRAY_BUFFER, geo.nor, use);
      if (geo.col) { gl.bindBuffer(gl.ARRAY_BUFFER, m.cb); gl.bufferData(gl.ARRAY_BUFFER, geo.col, use); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 3, gl.FLOAT, false, 0, 0); m.hasCol = true; } else { gl.disableVertexAttribArray(2); m.hasCol = false; }
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, geo.idx, use);
      m.count = geo.idx.length; gl.bindVertexArray(null);
    }
    add(mesh, o) { const ob = new Obj(mesh, o); this.objs.push(ob); return ob; }
    remove(ob) { const i = this.objs.indexOf(ob); if (i >= 0) this.objs.splice(i, 1); }
    label(text, pos, cls = '') {
      const el = document.createElement('div'); el.className = 'lbl ' + cls; el.innerHTML = text;
      (this.canvas.parentElement.querySelector('.overlay') || this.canvas.parentElement).appendChild(el);
      const l = { el, pos: pos || [0, 0, 0], visible: true, set(t) { if (l._t !== t) { el.innerHTML = t; l._t = t; } } };
      this.labels.push(l); return l;
    }
    flyTo(target, dist, yaw, pitch) {
      const g = this.goal; if (target) g.target = target.slice(); if (dist != null) g.dist = dist;
      if (yaw != null) g.yaw = yaw; if (pitch != null) g.pitch = pitch;
    }
    snapCamera() { Object.assign(this.cam, { target: this.goal.target.slice(), dist: this.goal.dist, yaw: this.goal.yaw, pitch: this.goal.pitch }); }
    resize() {
      const c = this.canvas, p = c.parentElement || c, dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(2, Math.floor(p.clientWidth * dpr)), h = Math.max(2, Math.floor(p.clientHeight * dpr));
      if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
      this.cssW = p.clientWidth; this.cssH = p.clientHeight;
    }
    _input() {
      const c = this.canvas, ptrs = new Map(); let pinch = 0;
      c.style.touchAction = 'none';
      c.addEventListener('pointerdown', (e) => { c.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, [e.clientX, e.clientY]); if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); } });
      const up = (e) => { ptrs.delete(e.pointerId); };
      c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
      c.addEventListener('pointermove', (e) => {
        if (!ptrs.has(e.pointerId)) return;
        const p = ptrs.get(e.pointerId), dx = e.clientX - p[0], dy = e.clientY - p[1]; ptrs.set(e.pointerId, [e.clientX, e.clientY]);
        const g = this.goal;
        if (ptrs.size === 1) {
          if (e.buttons & 2 || e.shiftKey) { // жылжыту
            const k = g.dist * 0.0016, yaw = g.yaw, r = [Math.cos(yaw), 0, -Math.sin(yaw)];
            g.target = [g.target[0] - r[0] * dx * k, g.target[1] + dy * k, g.target[2] - r[2] * dx * k];
          } else { g.yaw -= dx * 0.006; g.pitch = Math.max(this.pitchMin, Math.min(this.pitchMax, g.pitch + dy * 0.006)); }
        } else if (ptrs.size === 2) {
          const [a, b] = [...ptrs.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
          if (pinch) g.dist = Math.max(this.minDist, Math.min(this.maxDist, g.dist * (pinch / d))); pinch = d;
        }
      });
      c.addEventListener('wheel', (e) => { e.preventDefault(); const g = this.goal; g.dist = Math.max(this.minDist, Math.min(this.maxDist, g.dist * Math.exp(e.deltaY * 0.001))); }, { passive: false });
      c.addEventListener('contextmenu', (e) => e.preventDefault());
    }
    project(p) {
      const m = this.vp; if (!m) return null;
      const x = m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], y = m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13];
      const w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15];
      if (w <= 0) return null;
      return [(x / w * 0.5 + 0.5) * this.cssW, (1 - (y / w * 0.5 + 0.5)) * this.cssH];
    }
    start() {
      const loop = (t) => {
        const dt = Math.min(0.05, ((t - this._last) / 1000) || 0.016); this._last = t;
        this.time += dt; this.step(dt); this._raf = requestAnimationFrame(loop);
      };
      this._raf = requestAnimationFrame((t) => { this._last = t; loop(t); });
    }
    stop() { cancelAnimationFrame(this._raf); }
    step(dt) { if (this.onFrame) this.onFrame(dt, this); this.render(dt); this.frames++; }
    render(dt) {
      const gl = this.gl; this.resize();
      const k = 1 - Math.exp(-(dt || 0.016) * 7), c = this.cam, g = this.goal;
      for (let i = 0; i < 3; i++) c.target[i] += (g.target[i] - c.target[i]) * k;
      c.dist += (g.dist - c.dist) * k; c.yaw += (g.yaw - c.yaw) * k; c.pitch += (g.pitch - c.pitch) * k;
      const cp = Math.cos(c.pitch), eye = [c.target[0] + c.dist * cp * Math.sin(c.yaw), c.target[1] + c.dist * Math.sin(c.pitch), c.target[2] + c.dist * cp * Math.cos(c.yaw)];
      const W = this.canvas.width, H = this.canvas.height;
      const proj = Mat.persp(this.fov, W / H, Math.max(0.05, c.dist * 0.02), c.dist * 40 + 200), view = Mat.lookAt(eye, c.target, [0, 1, 0]);
      this.vp = Mat.mul(proj, view); this.eye = eye;
      const R = this.shadowRadius, sc = this.shadowCenter, Lp = add(sc, mul(this.lightDir, R * 2));
      const lvp = Mat.mul(Mat.ortho(-R, R, -R, R, 0.1, R * 4.5), Mat.lookAt(Lp, sc, [0, 1, 0]));
      // көлеңке өту
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.shFB); gl.viewport(0, 0, this.shSize, this.shSize);
      gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND);
      gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(2, 4);
      gl.useProgram(this.shp.p); gl.uniformMatrix4fv(this.shp.u.uLightVP, false, lvp);
      for (const o of this.objs) { if (!o.visible || !o.shadow || o.alpha < 0.5 || !o.mesh.count) continue; gl.uniformMatrix4fv(this.shp.u.uModel, false, o.matrix()); gl.bindVertexArray(o.mesh.vao); gl.drawElements(gl.TRIANGLES, o.mesh.count, gl.UNSIGNED_INT, 0); }
      gl.disable(gl.POLYGON_OFFSET_FILL);
      // негізгі өту
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H);
      gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT); // әр кадрда тереңдікті тазалау (preserveDrawingBuffer тереңдікті де сақтайды)
      gl.disable(gl.DEPTH_TEST); gl.useProgram(this.sky.p);
      const dk = G.PL && G.PL.Theme && G.PL.Theme.get() === 'dark' ? 0.66 : 1; this.dim += (dk - this.dim) * 0.15; const sT = this.skyTop.map((v) => v * this.dim), sB = this.skyBot.map((v) => v * this.dim); this.fogCol = sB; this.expo = 0.52 + 0.48 * ((this.dim - 0.66) / 0.34);
      gl.uniform3fv(this.sky.u.uTop, sT); gl.uniform3fv(this.sky.u.uBot, sB); gl.uniform2f(this.sky.u.uRes, W, H);
      gl.bindVertexArray(this.vao0); gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
      const u = this.main.u; gl.useProgram(this.main.p);
      gl.uniformMatrix4fv(u.uVP, false, this.vp); gl.uniformMatrix4fv(u.uLightVP, false, lvp);
      gl.uniform3fv(u.uCam, eye); gl.uniform3fv(u.uLightDir, this.lightDir); gl.uniform3fv(u.uFog, this.fogCol); gl.uniform1f(u.uExp, this.expo);
      gl.uniform1f(u.uFogK, this.fogK); gl.uniform1f(u.uTexel, 1 / this.shSize); gl.uniform1f(u.uNOff, (2 * this.shadowRadius / this.shSize) * 2.2); gl.uniform1i(u.uShadow, 0);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.shTex);
      const draw = (o) => {
        const m = o.matrix();
        gl.uniformMatrix4fv(u.uModel, false, m); gl.uniformMatrix3fv(u.uNM, false, Mat.normalMat(m));
        gl.uniform3fv(u.uColor, o.color); gl.uniform3fv(u.uEmis, o.emis); gl.uniform1f(u.uSpec, o.spec); gl.uniform1f(u.uShin, o.shin);
        gl.uniform1f(u.uVC, o.mesh.hasCol ? 1 : 0); gl.uniform1f(u.uEmisVC, o.vcEmis); gl.uniform1f(u.uAlpha, o.alpha); gl.uniform1f(u.uGrid, o.grid); gl.uniform1f(u.uShadowOn, 1);
        gl.bindVertexArray(o.mesh.vao); gl.drawElements(gl.TRIANGLES, o.mesh.count, gl.UNSIGNED_INT, 0);
      };
      gl.disable(gl.BLEND); gl.depthMask(true);
      for (const o of this.objs) if (o.visible && o.alpha >= 1 && o.mesh.count) draw(o);
      gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
      const tr = this.objs.filter((o) => o.visible && o.alpha < 1 && o.mesh.count);
      tr.sort((a, b) => len(sub(b.pos, eye)) - len(sub(a.pos, eye)));
      for (const o of tr) draw(o);
      gl.depthMask(true); gl.disable(gl.BLEND);
      // белгілер
      for (const l of this.labels) {
        const p = l.visible ? this.project(l.pos) : null;
        if (!p) { l.el.style.display = 'none'; continue; }
        l.el.style.display = 'block'; l.el.style.transform = `translate(${p[0].toFixed(1)}px,${p[1].toFixed(1)}px) translate(-50%,-100%)`;
      }
    }
  }
  PL.Engine = Engine;
})(typeof window !== 'undefined' ? window : globalThis);
