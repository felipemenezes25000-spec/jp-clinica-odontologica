// geometry.mjs
var { PI, sin, cos, exp, abs, min, max, pow, sqrt } = Math;
var clip = (x) => max(0, min(1, x));
var smooth = (x) => clip(x) ** 2 * (3 - 2 * clip(x));
var bell = (x) => exp(-x * x);
var TAU = PI * 2;
function dentalModel() {
  const data = [],
    indices = [];
  function lathe(part, material, segments, rings) {
    const start = data.length / 10;
    let points = [],
      faces = [],
      info = [];
    for (let j = 0; j < rings.length; j++) {
      const row = rings[j];
      for (let i = 0; i < segments; i++) {
        const a = (TAU * i) / segments;
        const [r, h, ao = 1, gr = 0] = typeof row == "function" ? row(a) : row;
        points.push(r * sin(a), h, r * cos(a));
        info.push(part, material, ao, gr);
        let c = j * segments + i,
          n = j * segments + ((i + 1) % segments);
        if (j) faces.push(c - segments, n - segments, c, n - segments, n, c);
      }
    }
    const normals = new Float32Array(points.length);
    for (let i = 0; i < faces.length; i += 3) {
      const a = faces[i] * 3,
        b = faces[i + 1] * 3,
        c = faces[i + 2] * 3;
      let ax = points[b] - points[a],
        ay = points[b + 1] - points[a + 1],
        az = points[b + 2] - points[a + 2];
      let bx = points[c] - points[a],
        by = points[c + 1] - points[a + 1],
        bz = points[c + 2] - points[a + 2];
      let x = ay * bz - az * by,
        y = az * bx - ax * bz,
        z = ax * by - ay * bx;
      for (let j = i; j < i + 3; j++) {
        let q = faces[j] * 3;
        normals[q] += x;
        normals[q + 1] += y;
        normals[q + 2] += z;
      }
    }
    for (let i = 0; i < normals.length; i += 3) {
      let inverse =
        1 /
        (Math.sqrt(
          normals[i] * normals[i] +
            normals[i + 1] * normals[i + 1] +
            normals[i + 2] * normals[i + 2],
        ) || 1);
      normals[i] *= inverse;
      normals[i + 1] *= inverse;
      normals[i + 2] *= inverse;
    }
    for (let n = 0, i = 0, k = 0; n < points.length / 3; n++, i += 3, k += 4)
      data.push(
        points[i],
        points[i + 1],
        points[i + 2],
        normals[i],
        normals[i + 1],
        normals[i + 2],
        info[k],
        info[k + 1],
        info[k + 2],
        info[k + 3],
      );
    for (let v of faces) indices.push(v + start);
  }
  const cusp = (x, z) => {
    let lobes =
      0.229 * bell((x - 0.47) / 0.46) * bell((z - 0.47) / 0.45) +
      0.186 * bell((x + 0.49) / 0.5) * bell((z - 0.48) / 0.49) +
      0.25 * bell((x + 0.49) / 0.43) * bell((z + 0.45) / 0.47) +
      0.213 * bell((x - 0.44) / 0.46) * bell((z + 0.47) / 0.44);
    let g1 =
      bell((z + 0.04 * sin(9 * x) + 0.015 * sin(17 * x) - 0.05 * x) / 0.056) * bell(x / 0.65);
    let g2 = bell((x - 0.06 * sin(8 * z) + 0.12 * z) / 0.065) * bell(z / 0.57);
    const groove = g1 + g2 - 0.9 * g1 * g2;
    const valley =
      bell((z + 0.05 * sin(9 * x)) / 0.18) * bell(x / 0.77) +
      0.9 * bell((x + 0.09 * z) / 0.17) * bell(z / 0.79);
    return [lobes - 0.037 * valley - 0.032 * groove, 0.08 * valley + 0.11 * groove];
  };
  const enamel = [];
  for (let [r, y, ao] of [
    [1e-3, 0.91, 0.42],
    [0.29, 0.91, 0.46],
    [0.32, 0.88, 0.54],
    [0.41, 0.1, 0.75],
    [0.419, 0.038, 0.81],
    [0.441, 3e-3, 0.86],
    [0.462, 0, 0.92],
    [0.489, 1e-3, 0.99],
    [0.52, 0.016, 1],
  ])
    enamel.push([r, y, ao]);
  const keys = [
    [0.489, 0],
    [0.52, 0.016],
    [0.592, 0.074],
    [0.72, 0.217],
    [0.91, 0.524],
    [1.018, 0.871],
    [1.027, 1.07],
    [0.988, 1.27],
    [0.895, 1.426],
    [0.752, 1.493],
    [0.554, 1.485],
    [0.301, 1.408],
    [1e-3, 1.382],
    [-0.2, 1.382],
  ];
  for (let j = 1; j < keys.length - 2; j++) {
    for (let k = 1; k <= 8; k++) {
      const u = k / 8;
      const val = (n) => {
        const a = keys[j - 1][n],
          b = keys[j][n],
          c = keys[j + 1][n],
          d = keys[j + 2][n];
        return (
          0.5 *
          (2 * b +
            (-a + c) * u +
            (2 * a - 5 * b + 4 * c - d) * u * u +
            (-a + 3 * b - 3 * c + d) * u * u * u)
        );
      };
      let r = val(0),
        h = val(1);
      enamel.push((a) => {
        let x = sin(a),
          z = cos(a);
        const k2 = smooth((h - 0.04) / 1.29);
        const aspect =
          1 +
          0.041 * cos(2 * a + 0.215) -
          0.044 * cos(4 * a - 0.04) +
          0.013 * sin(3 * a + 1.24) +
          0.019 * cos(5 * a + 0.8);
        const irregular =
          -0.028 * bell(sin(a - 0.075 * cos(h * 3)) / 0.096) -
          0.02 * bell(cos(a + 0.16 * h) / 0.15) +
          2e-3 * cos(a * 14 + 0.96 * sin(h * 4)) +
          2e-3 * cos(a * 9 - 0.55 * h);
        const rad = r * (1 + (aspect - 1) * smooth(h / 0.72) + irregular * k2);
        let [surface, grad] = cusp(rad * x, rad * z);
        let high = h + smooth((h - 1) / 0.47) * surface + 0.027 * rad * k2 * sin(a + 0.71);
        return [rad, high, 1 - grad * smooth((h - 1.22) / 0.22), k2];
      });
    }
  }
  lathe(2, 0, 114, enamel);
  lathe(1, 1, 88, [
    [1e-4, -0.327, 0.35],
    [0.223, -0.327, 0.62],
    [0.231, -0.308, 0.84],
    [0.231, -0.182, 0.96],
    [0.27, -0.158, 0.75],
    [0.28, -0.142, 0.86],
    [0.307, -0.05, 0.83],
    [0.35, -9e-3, 0.91],
    [0.402, 2e-3, 0.84],
    [0.416, 8e-3, 0.91],
    [0.42, 0.025],
    [0.426, 0.076],
    [0.453, 0.136],
    [0.506, 0.203],
    [0.527, 0.218],
    [0.539, 0.248],
    [0.539, 0.292],
    [0.534, 0.308],
    [0.516, 0.317],
    [0.466, 0.32, 0.9],
    [0.438, 0.329, 0.77],
    [0.415, 0.35, 0.84],
    [0.399, 0.372, 0.94],
    [0.393, 0.397],
    [0.35, 1.012],
    [0.344, 1.023],
    [0.322, 1.037],
    [0.195, 1.037, 0.95],
    [0.188, 1.03, 0.75],
    [0.18, 1.02, 0.7],
    [0.18, 0.721, 0.39],
    [1e-3, 0.721, 0.31],
  ]);
  lathe(1, 2, 72, [
    [0.23, -0.2, 0.6],
    [0.248, -0.187, 0.72],
    [0.248, -0.161, 0.77],
    [0.23, -0.153, 0.7],
  ]);
  const rim = [
    [0.465, -0.365],
    [0.49, -0.334],
    [0.492, -0.293],
  ];
  for (let j = 0; j < 3; j++) {
    let h = -0.291 + j * 0.054;
    rim.push(
      [0.485, h, 0.9],
      [0.485, h + 0.014, 0.68],
      [0.5, h + 0.022, 0.9],
      [0.5, h + 0.04],
      [0.492, h + 0.053, 0.9],
    );
  }
  rim.push(
    [0.5, -0.105],
    [0.505, -0.067],
    [0.505, -0.034],
    [0.501, -0.023],
    [0.485, -9e-3],
    [0.465, 0],
    [0.38, 0],
    [0.344, -2e-3, 0.83],
    [0.33, -0.019, 0.81],
    [0.308, -0.071, 0.65],
    [0.29, -0.105, 0.5],
    [0.29, -0.32, 0.23],
    [1e-3, -0.32, 0.16],
  );
  lathe(0, 1, 88, rim);
  const fixture = [
    [1e-4, -2.933, 0.69],
    [0.194, -2.933, 0.8],
    [0.218, -2.925, 0.89],
    [0.24, -2.905, 0.96],
    [0.269, -2.861],
  ];
  for (let j = 0; j <= 240; j++) {
    let h = -2.85 + (2.55 * j) / 240,
      t = (h + 2.85) / 2.55;
    fixture.push((a) => {
      let phase = (t * 11.4 + a / TAU) % 1;
      let ridge = smooth((phase - 0.07) / 0.53) * smooth((0.96 - phase) / 0.274);
      let end = smooth(t / 0.146) * smooth((1 - t) / 0.123);
      let cut = smooth((0.35 - t) / 0.2) * bell(sin(1.5 * a + 0.52 * h) / 0.395);
      const depth = 0.307 + 0.151 * (1 - pow(1 - t, 2.25)) - 0.028 * (1 - smooth(t / 0.128));
      let r = depth + 0.108 * ridge * end + 0.012 * smooth(t) - cut * (0.053 + 0.098 * ridge);
      return [r, h, (1 - 0.19 * cut) * (1 - (1 - ridge) * 0.27 * end), t];
    });
  }
  lathe(0, 2, 79, fixture);
  return { vertices: new Float32Array(data), indices: new Uint16Array(indices) };
}

// shaders.mjs
var vertex = `
attribute vec3 pos;
attribute vec3 normal;
attribute vec4 info;
varying vec3 n;
varying vec3 point;
varying vec4 kind;
uniform vec4 state; // spin, explosion, horizontal aspect correction, vertical correction
void main(){
 float e=state.y;
 float part=info.x;
 float lift=mix(-1.14*e,mix(-0.05*e,0.318+1.53*e,step(1.5,part)),step(.5,part));
 vec3 v=pos+vec3(0.,lift+.492*(1.-e)+.185*e,0.);
 float co=cos(state.x),si=sin(state.x);
 float angle=.29+.075*e;
 float a=cos(angle),b=sin(angle);
 float tilt=.3-.11*e;
 float c=cos(tilt),d=sin(tilt);
 float size=.329-.098*e;
 mat3 world=mat3(c,d,0.,-d,c,0.,0.,0.,1.)*mat3(1.,0.,0.,0.,a,b,0.,-b,a)*mat3(co,0.,-si,0.,1.,0.,si,0.,co);
 vec3 p=world*v;
 n=world*normal;
 point=pos;
 kind=info;
 gl_Position=vec4(p.x*size*state.z,p.y*size*state.w,-p.z*.2,1.);
}`;
var fragment = `
precision highp float;
varying vec3 n;
varying vec3 point;
varying vec4 kind;
uniform vec4 state;
float sat(float x){return clamp(x,0.,1.);}
float sq(float x){return x*x;}
float curve(float a,float w){return exp(-sq(a/w));}
float softbox(vec3 v,vec3 center,vec2 size,float softness){
 vec3 b=normalize(center);
 vec3 r=normalize(cross(vec3(0.0,1.0,0.0),b));
 vec3 u=cross(b,r);
 vec2 dist=abs(vec2(dot(v,r),dot(v,u)))-size;
 return step(.0,dot(v,b))*(1.-smoothstep(-softness,softness,max(dist.x,dist.y)));
}
vec3 metal(vec3 v, vec3 N, float rough){
 // Continuous studio dome with warm, neutral and green bounce reflectors.
 float sky=v.y+v.x*.16;
 float az=atan(v.x,v.z);
 float sh=.12+.33*(.5+.5*sky)+.31*curve(sky+.18,.19)+.21*curve(sky-.64,.14);
 sh*=1.-.56*curve(sky-.13,.18);
 sh*=.80+.22*sin(az*4.+.8)+.08*cos(az*8.);
 vec3 k=vec3(.95,.974,1.)*sh;
 k+=vec3(.98,1.,.93)*(.25*curve(sky+.89,.24));
 float boxw=.022+rough*.034;
 k+=vec3(1.,.974,.9)*0.91*softbox(v,vec3(-.81,.43,.44),vec2(.228,.794),boxw);
 k+=vec3(.83,.93,1.)*.9*softbox(v,vec3(.7,.16,.27),vec2(.117,.882),boxw);
 k+=vec3(1.,1.,.98)*.84*softbox(v,vec3(.02,.84,-.54),vec2(.754,.32),boxw);
 k+=vec3(.94,1.,.99)*.52*softbox(v,vec3(.02,-.37,.82),vec2(.075,.47),boxw);
 k+=vec3(1.,.93,.81)*.90*softbox(v,vec3(.87,.08,-.74),vec2(.318,.944),boxw);
 k+=vec3(.87,.97,.99)*.85*softbox(v,vec3(-.88,.08,-.78),vec2(.39,.85),boxw);
 float frc=1.-max(0.,N.z);
 k=mix(k,vec3(.63,.67,.70),rough*.37+.084);
 k+=.18*pow(frc,3.);
 k*=.82+.15*N.y;
 return min(k,vec3(.93))+.128*(1.-exp(-max(k-.93,vec3(.0))*5.));
}
vec3 enamel(vec3 v,vec3 N){
 float high=kind.w;
 float frc=1.-sat(N.z);
 float key=dot(N,normalize(vec3(-.69,.85,.73)));
 float side=dot(N,normalize(vec3(.71,.52,-.52)));
 float back=dot(N,normalize(vec3(-.5,.55,-.7)));
 float shade=.674+.138*key+.048*high+.085*sat(N.z);
 vec3 base=mix(vec3(1.,.905,.791),vec3(.999,.989,.951),high*.97);
 base*=vec3(1.002,.994,.986)*shade;
 base+=vec3(1.,.96,.843)*.445*sat(side);
 base+=vec3(1.,.96,.843)*.25*sat(back);
 base+=vec3(.99,1.,.98)*.087*pow(frc,3.);
 base+=vec3(.09,.126,.121)*sat(-N.x-N.y-.43);
 base+=vec3(1.,.89,.67)*.075*sat(.52-N.y);
 vec3 strip=vec3(.93,.98,1.);
 base+=strip*.057*softbox(v,vec3(-.47,.49,.92),vec2(.52,.58),.17);
 base+=strip*.32*softbox(v,vec3(-.77,.4,.64),vec2(.21,.60),.044);
 base+=strip*.18*softbox(v,vec3(-.18,.73,.89),vec2(.057,.43),.03);
 base+=strip*.21*softbox(v,vec3(.94,.18,.14),vec2(.128,.625),.065);
 base+=strip*.25*softbox(v,vec3(.89,.11,-.53),vec2(.068,.672),.04);
 base+=strip*.23*softbox(v,vec3(-.74,.01,-.64),vec2(.081,.65),.054);
 base+=strip*.28*softbox(v,vec3(-.45,.99,-.24),vec2(.79,.26),.064);
 return min(base,vec3(.953))+.048*(1.-exp(-max(base-.953,vec3(.0))*9.));
}
void main(){
 vec3 N=normalize(n);
 vec3 eye=vec3(0.,0.,-1.);
 vec3 ref=reflect(eye,N);
 vec3 rgb;
 if(kind.y<.5){rgb=enamel(ref,N);}
 else{
  float rough=step(1.5,kind.y);
  rgb=metal(ref,N,rough);
  rgb*=.971+.029*sin(750.*point.y);
  if(kind.x<.5){rgb*=1.-.32*exp(3.*min(0.,point.y))*(1.-state.y);}
  else{rgb*=1.-.28*smoothstep(.20,.45,point.y)*(1.-state.y);}
 }
 gl_FragColor=vec4(rgb*kind.z,1.);
}`;

// mount.mjs
function hardware(canvas, gl) {
  const program = gl.createProgram();
  function compile(type, code) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, code);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  compile(gl.VERTEX_SHADER, vertex);
  compile(gl.FRAGMENT_SHADER, fragment);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  let { vertices, indices } = dentalModel();
  const vb = gl.createBuffer(),
    eb = gl.createBuffer(),
    count = indices.length;
  gl.bindBuffer(gl.ARRAY_BUFFER, vb);
  gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, eb);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
  for (let [name, qty, offset] of [
    ["pos", 3, 0],
    ["normal", 3, 12],
    ["info", 4, 24],
  ]) {
    let loc = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, qty, gl.FLOAT, false, 40, offset);
  }
  const state = gl.getUniformLocation(program, "state");
  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.CULL_FACE);
  gl.clearColor(0, 0, 0, 0);
  return {
    draw(turn, progress, w, h) {
      gl.viewport(0, 0, w, h);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      const size = Math.min(h, w * 2.05);
      gl.uniform4f(state, turn, progress, size / w, size / h);
      gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0);
    },
    release() {
      gl.deleteBuffer(vb);
      gl.deleteBuffer(eb);
      gl.deleteProgram(program);
    },
  };
}
function software(canvas, ready) {
  const img = new Image(),
    ctx = canvas.getContext("2d");
  img.onload = ready;
  img.src = new URL("./implant-fallback.webp", import.meta.url).href;
  return {
    draw(turn, p, w, h) {
      if (!img.naturalWidth || !ctx) return;
      const i = ((Math.round(((turn - 0.53) * 18) / Math.PI) % 36) + 36) % 36;
      const size = (0.329 - 0.098 * p) * Math.min(h, 2.05 * w) * 0.5;
      const scale = size / 120;
      ctx.clearRect(0, 0, w, h);
      function part(y, top, height) {
        const d2 = (y + 0.492 - 0.307 * p) * size * Math.cos(0.365);
        const x = w / 2 - d2 * Math.sin(0.19),
          cy = h / 2 - d2 * Math.cos(0.19);
        ctx.drawImage(
          img,
          (i % 6) * 288,
          Math.floor(i / 6) * 900 + top,
          288,
          height,
          x - 144 * scale,
          cy - height * 0.5 * scale,
          288 * scale,
          height * scale,
        );
      }
      part(-1.46 - 1.14 * p, 0, 392);
      const d = (0.492 - 1.447 * p) * size * Math.cos(0.365);
      ctx.save();
      ctx.translate(w * 0.5 - d * Math.sin(0.19), h * 0.5 - d * Math.cos(0.19));
      ctx.rotate(-0.19);
      ctx.beginPath();
      ctx.moveTo(-size, -3 * size);
      ctx.lineTo(-size, 0);
      ctx.ellipse(0, 0, size * 0.422, size * 0.147, 0, Math.PI, 0, true);
      ctx.lineTo(size, 0);
      ctx.lineTo(size, -3 * size);
      ctx.closePath();
      ctx.clip();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      part(0.395 - 0.05 * p, 392, 200);
      ctx.restore();
      part(0.815 + 0.318 + 1.53 * p, 592, 308);
    },
    release() {
      img.onload = null;
    },
  };
}
function mount(canvas) {
  let active = true,
    visible = true,
    lost = false,
    frame = 0,
    last = 0;
  let rotating = true,
    desired = 0,
    p = 0,
    turn = 0.53,
    drag = null,
    stillUntil = 0,
    width = 0,
    height = 0;
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const events = new AbortController();
  const listen = (obj, key, cb) => obj.addEventListener(key, cb, { signal: events.signal });
  const oldTouch = canvas.style.touchAction;
  canvas.style.touchAction = "pan-y pinch-zoom";
  const gl = canvas.getContext("webgl", {
    alpha: true,
    antialias: true,
    powerPreference: "low-power",
    premultipliedAlpha: true,
  });
  let engine = gl ? hardware(canvas, gl) : software(canvas, invalidate);
  const running = () => active && visible && !document.hidden && !lost;
  function invalidate() {
    if (running() && !frame) frame = requestAnimationFrame(draw);
  }
  function draw(t) {
    frame = 0;
    if (!running()) return;
    const elapsed = Math.min(0.048, Math.max(0, (t - last) / 1e3)) || 1 / 60;
    if (!motion.matches && drag === null && t > stillUntil && gl && rotating) {
      if (last && t - last < 30 && Math.abs(desired - p) < 1e-3) {
        invalidate();
        return;
      }
      turn += elapsed * 0.208;
    }
    last = t;
    if (motion.matches || Math.abs(p - desired) < 8e-4) p = desired;
    else p += (desired - p) * (1 - Math.exp(-elapsed * 8));
    if (width && height) engine.draw(turn, p, width, height);
    if (!motion.matches && ((gl && rotating && drag === null) || p !== desired)) invalidate();
  }
  function resize() {
    let w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    const dpr = Math.min(2, devicePixelRatio || 1, 1240 / Math.max(w, h));
    width = Math.round(w * dpr);
    height = Math.round(h * dpr);
    if (width !== canvas.width || height !== canvas.height) {
      canvas.width = width;
      canvas.height = height;
    }
    invalidate();
  }
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(canvas);
  const io = new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting;
      if (visible) {
        last = 0;
        invalidate();
      }
    },
    { threshold: 0 },
  );
  io.observe(canvas);
  listen(document, "visibilitychange", () => {
    last = 0;
    invalidate();
  });
  listen(motion, "change", invalidate);
  listen(canvas, "webglcontextlost", (e) => {
    e.preventDefault();
    lost = true;
  });
  listen(canvas, "webglcontextrestored", () => {
    engine = hardware(canvas, gl);
    lost = false;
    invalidate();
  });
  listen(canvas, "pointerdown", (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    drag = { x: e.clientX, angle: turn, id: e.pointerId };
  });
  listen(canvas, "pointermove", (e) => {
    if (e.pointerId !== drag?.id) return;
    turn = drag.angle + (e.clientX - drag.x) * 0.015;
    invalidate();
  });
  listen(canvas, "keydown", (e) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    turn += ((e.key === "ArrowLeft" ? -1 : 1) * Math.PI) / 6;
    stillUntil = performance.now() + 3200;
    invalidate();
  });
  function end(e) {
    if (drag?.id !== e.pointerId) return;
    drag = null;
    stillUntil = performance.now() + 1800;
    invalidate();
  }
  for (let name of ["pointerup", "pointercancel", "lostpointercapture"]) listen(canvas, name, end);
  resize();
  return {
    canRotate: !!gl,
    play(v) {
      rotating = v;
      invalidate();
    },
    setProgress(value) {
      if (!active || !Number.isFinite(value)) return;
      desired = Math.max(0, Math.min(value, 1));
      invalidate();
    },
    destroy() {
      if (!active) return;
      active = false;
      events.abort();
      cancelAnimationFrame(frame);
      io.disconnect();
      resizeObserver.disconnect();
      canvas.style.touchAction = oldTouch;
      engine.release();
    },
  };
}
export { mount };
