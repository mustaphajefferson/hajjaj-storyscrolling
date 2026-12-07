/* =========================================================
   Kaléidoscope WebGL plein écran (fond du site)
   kaleido.set({ zoom, segments, spin, hue, offset }) pour le piloter.
   ========================================================= */
const kaleido = (() => {
  const canvas = document.getElementById("kaleido");
  const gl = canvas.getContext("webgl", { antialias: false, premultipliedAlpha: false });
  const state = { zoom: 1.2, segments: 10, spin: 0, speed: 1, hue: 0, offsetX: 0, offsetY: 0, pulse: 0, dark: 0.12, boost: 0 };
  if (!gl) return { state, setTexture() {}, render() {} };

  const vs = `attribute vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }`;
  const fs = `
    precision highp float;
    uniform sampler2D tex; uniform vec2 res; uniform float t, zoom, segs, spin, hue, pulse, dark, boost; uniform vec2 off;
    vec3 hueShift(vec3 c, float a){
      const vec3 k = vec3(0.57735);
      float ca = cos(a);
      return c * ca + cross(k, c) * sin(a) + k * dot(k, c) * (1.0 - ca);
    }
    void main(){
      vec2 uv = (gl_FragCoord.xy - .5 * res) / res.y;
      float r = length(uv);
      float a = atan(uv.y, uv.x) + spin;
      float seg = 6.2831853 / segs;
      a = mod(a, seg); a = abs(a - seg * .5);
      float rr = r * zoom * (1. + boost * 2.5) * (1. + .06 * sin(r * 6. - t * 2.)) * (1. - .04 * pulse);
      vec2 q = vec2(cos(a), sin(a)) * rr + off + vec2(t * .015, t * .01);
      vec3 col = texture2D(tex, fract(q)).rgb;
      col = hueShift(col, hue);
      col *= 1. - dark - .35 * smoothstep(.2, 1.1, r) * dark * 4.;
      gl_FragColor = vec4(col, 1.);
    }`;
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); return s; };
  const prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(prog); gl.useProgram(prog);
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, "p"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = {}; ["tex", "res", "t", "zoom", "segs", "spin", "hue", "off", "pulse", "dark", "boost"].forEach((n) => (U[n] = gl.getUniformLocation(prog, n)));

  const texture = gl.createTexture();
  function setTexture(img) {
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }
  function resize() {
    const d = Math.min(devicePixelRatio, 1.5);
    canvas.width = innerWidth * d; canvas.height = innerHeight * d;
    gl.viewport(0, 0, canvas.width, canvas.height);
  }
  addEventListener("resize", resize); resize();

  let t = 0;
  function render(dt) {
    t += dt * state.speed;
    gl.uniform1i(U.tex, 0);
    gl.uniform2f(U.res, canvas.width, canvas.height);
    gl.uniform1f(U.t, t); gl.uniform1f(U.zoom, state.zoom); gl.uniform1f(U.segs, Math.round(state.segments));
    gl.uniform1f(U.spin, state.spin + t * 0.04 + state.boost * 2.); gl.uniform1f(U.hue, state.hue);
    gl.uniform2f(U.off, state.offsetX, state.offsetY); gl.uniform1f(U.pulse, state.pulse); gl.uniform1f(U.dark, state.dark * (1. - state.boost)); gl.uniform1f(U.boost, state.boost);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  return { state, setTexture, render };
})();
