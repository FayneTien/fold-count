// One award in the hand: it folds itself (a film whose lower half is its transparency, put together by WebGL),
// then turns under the finger (24 views, 15° apart). The sharp pictures stand in when it lies still.
import { art, stillness } from './shared.js?v=6c16';
import { inPaper } from './papers.js?v=6c16';

const VERTEX = 'attribute vec2 p;varying vec2 u;void main(){u=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
const FRAGMENT = `precision mediump float;varying vec2 u;uniform sampler2D t;void main(){
  float y=clamp(u.y,.002,.998)*.5;vec3 c=texture2D(t,vec2(u.x,.5+y)).rgb;float a=texture2D(t,vec2(u.x,y)).r;
  vec2 e=smoothstep(vec2(0.),vec2(.025),u)*smoothstep(vec2(0.),vec2(.025),1.-u);float k=e.x*e.y;a*=smoothstep(.015,.09,a);
  gl_FragColor=vec4(min(c,vec3(a))*k,a*k);}`;
/** Draws such a film's picture, with its transparency, on the canvas; null without WebGL. */
export function blend(canvas) {
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true }); if (!gl) return null;
  const p = gl.createProgram();
  for (const [kind, code] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) { const s = gl.createShader(kind); gl.shaderSource(s, code); gl.compileShader(s); gl.attachShader(p, s); }
  gl.linkProgram(p); gl.useProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const at = gl.getAttribLocation(p, 'p'); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.clearColor(0, 0, 0, 0);
  return picture => { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, picture); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
}
const CELL = 380, COLUMNS = 6, VIEWS = 24;

export class Paper {
  constructor(el, { onAngle } = {}) {
    this.el = el; this.onAngle = onAngle; this.angle = 0; this.run = 0;
    el.innerHTML = '<canvas class="film" width="600" height="600"></canvas><img class="front" alt="" draggable="false" decoding="sync"><img class="back" alt="" draggable="false"><canvas class="spin" width="760" height="760"></canvas>';
    [this.film, this.front, this.back, this.spin] = el.children;
    let hold = null;
    el.addEventListener('pointerdown', e => { if (e.button || this.playing) return; this.still(); hold = { x: e.clientX, a: this.angle, t: e.timeStamp, v: 0 }; cancelAnimationFrame(this.glide); this.sprite(); el.setPointerCapture(e.pointerId); });
    el.addEventListener('pointermove', e => { if (!hold) return; const a = hold.a + (e.clientX - hold.x) * 200 / el.offsetWidth; hold.v = (a - this.angle) / Math.max(1, e.timeStamp - hold.t); hold.t = e.timeStamp; this.turn(a); });
    const drop = () => { if (!hold) return; const aim = this.angle + hold.v * 160; hold = null; this.settle(Math.round(aim / 180) * 180); };
    el.addEventListener('pointerup', drop); el.addEventListener('pointercancel', drop);
  }
  only(...on) { for (const k of this.el.children) k.classList.toggle('on', on.includes(k)); }

  /** Shows the award: its picture at once (the small one, which is there already, until the sharp one is), then folding itself as soon as the film can play. */
  async show(id, { fold = true } = {}) {
    const run = ++this.run; this.stop(); this.id = id; this.views = null; this.ready = null; this.set(0);
    const sharp = Object.assign(new Image(), { src: art(inPaper(`still/${id}.webp`)) });
    this.front.src = sharp.complete ? sharp.src : art(inPaper(`grid/${id}.webp`)); this.back.src = art(inPaper(`back/${id}.webp`)); this.only(this.front);
    const clear = sharp.decode().then(() => { if (this.id === id) this.front.src = sharp.src; }).catch(() => { /* the small one will do */ });
    if (!fold || stillness()) return;
    this.waiting = true;
    try { await this.play(run); } catch { /* no film: the picture will do */ }
    if (run !== this.run) return;
    await clear; try { await this.front.decode(); } catch { /* keep the last frame */ }
    if (run !== this.run) return;
    this.playing = this.waiting = false; if (!this.angle) this.only(this.front);
  }
  /** Somebody turns the picture before the film has come: then it doesn't come any more. */
  still() { if (this.waiting) { this.run++; this.stop(); } }
  async play(run) {
    const put = this.put ??= blend(this.film); if (!put) throw 0;
    const file = await (await fetch(art(inPaper(`film/${this.id}.mp4`)))).blob(); if (run !== this.run) return;
    const video = this.video = Object.assign(document.createElement('video'), { muted: true, playsInline: true, preload: 'auto' });
    video.setAttribute('playsinline', ''); video.src = URL.createObjectURL(file);
    await new Promise((done, fail) => { video.oncanplay = done; video.onerror = fail; setTimeout(fail, 8000); video.load(); });   // Safari stops at the first bytes unless told
    if (run !== this.run) return;
    let first = true;
    const draw = () => {
      if (run !== this.run || video !== this.video) return;
      if (video.readyState > 1) {
        put(video); if (first) { first = false; this.playing = true; this.waiting = false; this.only(this.film); }
      }
      if (!video.ended) next();
    };
    const next = () => video.requestVideoFrameCallback && !document.hidden ? video.requestVideoFrameCallback(draw) : requestAnimationFrame(draw);
    next(); await video.play();
    await new Promise(done => { video.onended = done; setTimeout(done, (video.duration + 3) * 1000); });
    draw(); if (video === this.video) { URL.revokeObjectURL(video.src); }
  }
  stop() { cancelAnimationFrame(this.glide); if (this.video) { this.video.pause(); this.video = null; } this.playing = this.waiting = false; }
  close() { this.run++; this.stop(); this.only(); this.id = null; }
  /** Other colors are chosen: the same award on the same side, lying still; it isn't folded again. */
  recolor() {
    if (!this.id) return null;
    const run = ++this.run, side = Math.abs(Math.round(this.angle / 180)) % 2, faces = [this.front, this.back];
    this.stop(); this.views = this.ready = null;
    const urls = ['still', 'back'].map(kind => art(inPaper(`${kind}/${this.id}.webp`))), load = url => Object.assign(new Image(), { src: url }).decode().catch(() => {});
    return [Promise.all(urls.map(load)), () => {
      if (run !== this.run) return null;
      cancelAnimationFrame(this.glide); this.set(side * 180); faces.forEach((f, i) => { f.src = urls[i]; }); this.only(faces[side]);
      return faces[side].decode().catch(() => {});
    }];
  }

  /** The views of the turn, fetched the first time they are wanted. */
  sprite() {
    return this.ready ??= (async () => { const id = this.id, im = new Image(), url = im.src = art(inPaper(`turn/${id}.avif`)); await im.decode(); if (id === this.id && url === art(inPaper(`turn/${id}.avif`))) { this.views = im; if (this.angle % 180) this.turn(this.angle); } })().catch(() => {});
  }
  set(a) { this.angle = a; this.onAngle?.(Math.abs(Math.round(a / 180)) % 2 === 1); }
  turn(a) {
    this.set(a);
    if (!this.views) return;
    const ctx = this.spin.getContext('2d'), size = this.spin.width, x = ((a / 15) % VIEWS + VIEWS) % VIEWS, k = Math.floor(x), t = x - k, rad = Math.PI / 12;
    ctx.clearRect(0, 0, size, size); ctx.imageSmoothingQuality = 'high';
    const draw = (view, alpha) => {
      const own = Math.cos(view * rad), here = Math.cos(x * rad); let wide = Math.abs(own) < .3 || own * here <= 0 ? 1 : here / own; wide = Math.min(1.35, Math.max(.6, wide));
      view %= VIEWS; ctx.globalAlpha = alpha;
      ctx.drawImage(this.views, view % COLUMNS * CELL, Math.floor(view / COLUMNS) * CELL, CELL, CELL, size * (1 - wide) / 2, 0, size * wide, size);
    };
    /* One view, changing over within a small part of the step, so that edges do not double. */
    const mix = Math.min(1, Math.max(0, (t - .38) / .24));
    if (mix < 1) draw(k, 1); if (mix > 0) draw(k + 1, mix);
    ctx.globalAlpha = 1; this.only(this.spin);
  }
  settle(aim) {
    cancelAnimationFrame(this.glide);
    const face = () => { this.set(((aim % 360) + 360) % 360); this.only(this.angle ? this.back : this.front); };
    if (stillness()) { face(); return; }
    let last = performance.now();
    const step = now => { const d = aim - this.angle; if (Math.abs(d) < .4) { face(); return; } this.turn(this.angle + d * (1 - Math.exp(-(now - last) / 130))); last = now; this.glide = requestAnimationFrame(step); };
    this.glide = requestAnimationFrame(step);
  }
  /** The other side, for the button. */
  async flip() { if (this.playing) return; this.still(); await this.sprite(); this.settle(Math.round(this.angle / 180) * 180 + 180); }
}
