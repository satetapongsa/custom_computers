import * as THREE from 'three';
import { ledGLSL, zones } from '../core/led.js';
import { canvas, tex } from '../core/textures.js';

/* ภาพบนจอคอม: วาดด้วยเชดเดอร์จึงคมทุกความละเอียด และใช้สีไฟเดียวกับชุดโต๊ะ */
const HEAD = `varying vec2 v; uniform float uR; ${ledGLSL}
float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); float a=h11(i.x+i.y*57.),b=h11(i.x+1.+i.y*57.),c=h11(i.x+(i.y+1.)*57.),d=h11(i.x+1.+(i.y+1.)*57.); return mix(mix(a,b,f.x),mix(c,d,f.x),f.y); }
float fb(vec2 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*n2(p); p=p*2.03+vec2(7.1,3.7); a*=.5; } return s; }
float star(vec2 p,float k){ vec2 i=floor(p*k),f=fract(p*k)-.5; vec3 h=fract(vec3(i.xyx)*.1031); h+=dot(h,h.yzx+33.33); float r=fract((h.x+h.y)*h.z); return step(.965,r)*smoothstep(.28,.0,length(f+vec2(h11(r*91.)-.5,h11(r*37.)-.5)*.5))*(.4+.6*h11(r*13.)); }`;
const ART = {
  valley: `vec2 p=v; float t=uT*.1; vec3 a=led(.2,vec3(0.)), b=led(.7,vec3(260.,200.,0.)); vec3 c=mix(vec3(.012,.018,.06),mix(a,b,p.x)*.5,pow(1.-p.y,1.7));
    vec2 q=vec2((p.x-.64)*uR,p.y-.56); float s=length(q); c+=star(vec2(p.x*uR,p.y),70.)*smoothstep(.45,.9,p.y); c=mix(c,mix(b,vec3(1.,.9,.7),.35+p.y*.6)*1.15,smoothstep(.172,.169,s)); c+=exp(-s*5.5)*b*.55;
    for(int i=0;i<5;i++){ float f=float(i); float h=.5-f*.095+.15*fb(vec2(p.x*uR*(1.4+f*.9)+t*(.5+f*.5)+f*9.,f*3.)); float m=smoothstep(h+.0025,h-.0025,p.y); c=mix(c,mix(mix(a,b,.5)*(.3-.058*f),mix(a,b,.6)*.42*(1.-f*.16),smoothstep(h-.14,h,p.y)*.5),m); }`,
  space: `vec2 p=vec2(v.x*uR,v.y); vec3 a=led(.2,vec3(0.)), b=led(.7,vec3(260.,200.,0.)); float w=fb(p*2.2+uT*.02); float n=fb(p*2.6+vec2(w*1.7,-w*1.2)); vec3 c=vec3(.004,.006,.018)+a*pow(n,2.6)*1.5+b*pow(w*n*1.9,2.4)*.9; c+=star(p,60.)+star(p+3.1,110.)*.7;
    vec2 q=(p-vec2(uR*.7,.46))/.29; float r=length(q); if(r<1.){ vec3 N=vec3(q,sqrt(1.-r*r)); float l=max(0.,dot(N,normalize(vec3(-.75,.45,.5)))); float g=fb(vec2(q.x*1.2+uT*.02+fb(q*3.)*.5,q.y*5.)); c=mix(mix(vec3(.12,.07,.2),mix(a,vec3(.9,.7,.55),.65),g*1.25),vec3(0.),.0)*(l*1.25+.012)+a*pow(1.-N.z,3.)*l*1.5; } else c+=a*exp(-(r-1.)*9.)*.35*smoothstep(1.,-.6,dot(normalize(q),normalize(vec2(.75,-.45))));
    vec2 k=mat2(.94,.34,-.34,.94)*q; k.y*=4.2; float R=length(k); float ring=smoothstep(1.35,1.42,R)*smoothstep(2.15,2.05,R)*(.35+.65*h11(floor(R*46.))); if(k.y<0.||r>1.) c=mix(c,vec3(.8,.72,.64)*.62,ring*.62);`,
  race: `vec2 p=vec2((v.x-.5)*uR,v.y-.44); vec3 a=led(.2,vec3(0.)), b=led(.7,vec3(260.,200.,0.)); vec3 c;
    if(p.y>0.){ c=mix(b*.5,vec3(.02,.006,.07),smoothstep(0.,.4,p.y)); vec2 q=p-vec2(0.,.17); float s=length(q); float cut=smoothstep(-.12,.12,sin(p.y*120.-uT*.6)+mix(1.5,-.55,smoothstep(.26,.0,p.y))); c=mix(c,mix(b,vec3(1.,.8,.3),smoothstep(.02,.34,p.y))*1.25,smoothstep(.2,.197,s)*cut); c+=b*exp(-s*5.)*.3+star(p,60.)*smoothstep(.1,.4,p.y);
      float h=.018+.085*fb(vec2(p.x*5.+9.,2.))*smoothstep(.12,.5,abs(p.x)); c=mix(c,b*.05,smoothstep(h+.002,h-.002,p.y)); }
    else { float z=.12/(-p.y+.004); float x=p.x*z*7.; vec2 g=vec2(x,z*3.4+uT*3.); vec2 w=fwidth(g); vec2 l=abs(fract(g-.5)-.5)/max(w,vec2(.001)); float k=1.-min(min(l.x,l.y)*.8,1.); float road=smoothstep(1.62,1.58,abs(x)); vec3 f=mix(b*.05,vec3(.012,.012,.02),road); f+=k*(1.-road)*a*.95*exp(-z*.16); f+=smoothstep(.1,.02,abs(abs(x)-1.6))*a*1.4; f+=road*smoothstep(.07,.03,abs(x))*step(.5,fract(g.y*.5))*vec3(1.); c=mix(f,b*.5,1.-exp(-z*.055)); }`,
  flow: `vec2 p=vec2(v.x*uR,v.y); float t=uT*.14; vec3 a=led(v.x*.5,vec3(v.x*300.,v.y*200.,0.)), b=led(.5+v.x*.5,vec3(300.-v.x*200.,v.y*300.,0.)); vec3 c=mix(a,b,v.y)*.05;
    for(int i=0;i<7;i++){ float f=float(i); float y=.5+.26*sin(p.x*(1.1+f*.13)+t*(2.+f*.35)+f*.8)*cos(p.x*.5-t+f*.35)+(f-3.)*.035; float d=p.y-y; float e=smoothstep(.0,.0025,d); c+=mix(a,b,f/6.)*(exp(-abs(d)*(e>.5?46.:7.))*.24+exp(-abs(d)*420.)*.5); }`,
};
const mats = {};
export function shaderScreen(kind) {
  return mats[kind] ||= new THREE.ShaderMaterial({ uniforms: { ...zones.desk.u, uR: { value: 1.78 } }, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `${HEAD} void main(){ ${ART[kind]} gl_FragColor=vec4(c*1.15*uPower,1.); }` });
}
export const isShader = (k) => !!ART[k];

/* จอแสดงสเปกเครื่องที่กำลังจัด */
export function specTexture(asp, lines, a, b) {
  const W = 2048, H = Math.round(W / asp), [c, x] = canvas(W, H), k = H / 1152, wide = asp > 2;
  const bg = x.createLinearGradient(0, 0, W, H); bg.addColorStop(0, '#0b0d13'); bg.addColorStop(1, '#141824'); x.fillStyle = bg; x.fillRect(0, 0, W, H);
  x.globalAlpha = 0.14; x.fillStyle = a; for (let i = 0; i < 5; i++) { x.beginPath(); x.moveTo(W - 90 * k * (i * 1.7 + 1), 0); x.lineTo(W - 90 * k * (i * 1.7 + 0.2), 0); x.lineTo(W - 90 * k * (i * 1.7 + 5.2), H); x.lineTo(W - 90 * k * (i * 1.7 + 6), H); x.fill(); } x.globalAlpha = 1;
  const f = (w, p) => { x.font = `${w} ${p * k}px "Chakra Petch","IBM Plex Sans Thai",sans-serif`; }; x.textBaseline = 'middle';
  x.fillStyle = '#ffffff'; f(700, 82); x.fillText('สเปกเครื่องนี้', 96 * k, 120 * k); x.fillStyle = a; x.fillRect(96 * k, 188 * k, 150 * k, 10 * k); x.fillStyle = b; x.fillRect(256 * k, 188 * k, 46 * k, 10 * k);
  const col = wide ? 2 : 1, per = Math.ceil(lines.length / col), cw = (W - 192 * k) / col, rh = Math.min(100, 860 / per);
  lines.forEach(([l, t], i) => { const X = 96 * k + Math.floor(i / per) * cw, Y = (282 + (i % per) * rh) * k; x.fillStyle = '#97a0b4'; f(500, 38); x.fillText(l, X, Y); x.fillStyle = '#f2f4f8'; f(600, 42); const m = cw - 270 * k; while (x.measureText(t).width > m && t.length > 4) t = t.slice(0, -2) + '…'; x.fillText(t, X + 230 * k, Y); });
  return tex(c, { aniso: 16 });
}
export function imageTexture(img, asp) { const W = 2048, H = Math.round(W / asp), [c, x] = canvas(W, H), k = Math.max(W / img.width, H / img.height); x.drawImage(img, (W - img.width * k) / 2, (H - img.height * k) / 2, img.width * k, img.height * k); return tex(c, { aniso: 16 }); }

/* ลายแผ่นรองเมาส์ */
export function padTexture(art, a, b, w, d, brand, rng) {
  const W = w > 600 ? 2048 : 1024, H = Math.round(W * d / w), k = W / w, [c, x] = canvas(W, H), r = rng(11); x.fillStyle = a; x.fillRect(0, 0, W, H); x.strokeStyle = b; x.fillStyle = b; x.lineCap = 'round';
  if (art === 'topo') { x.lineWidth = 0.7 * k; const h = (u, v) => Math.sin(u * 0.013 + 1) * Math.cos(v * 0.017) + 0.6 * Math.sin(u * 0.021 + v * 0.014 + 2) + 0.35 * Math.cos(u * 0.034 - v * 0.029); const S = 6; x.globalAlpha = 0.75; for (let L = -1.6; L <= 1.7; L += 0.2) { x.beginPath(); for (let j = 0; j < d; j += S) for (let i = 0; i < w; i += S) { const q = [[i, j], [i + S, j], [i + S, j + S], [i, j + S]], v = q.map(([u, t]) => h(u, t) - L), p = []; for (let e = 0; e < 4; e++) { const f = (e + 1) % 4; if (v[e] * v[f] < 0) { const t = v[e] / (v[e] - v[f]); p.push([(q[e][0] + (q[f][0] - q[e][0]) * t) * k, (q[e][1] + (q[f][1] - q[e][1]) * t) * k]); } } if (p.length >= 2) { x.moveTo(...p[0]); x.lineTo(...p[1]); } } x.stroke(); } }
  if (art === 'wave') { const R = 34 * k; x.lineWidth = 1.5 * k; for (let j = 0; j * R / 2 < H + R * 2; j++) for (let i = -1; i * R * 2 < W + R * 2; i++) { const cx = i * R * 2 + (j % 2) * R, cy = j * R / 2; x.fillStyle = a; x.beginPath(); x.arc(cx, cy, R, 0, 7); x.fill(); x.globalAlpha = 0.72; for (const q of [0.96, 0.68, 0.4]) { x.beginPath(); x.arc(cx, cy, R * q, Math.PI, Math.PI * 2); x.stroke(); } x.globalAlpha = 1; } }
  if (art === 'grid') { x.globalAlpha = 0.5; x.lineWidth = 0.8 * k; for (let i = 0; i <= w; i += 25) { x.beginPath(); x.moveTo(i * k, 0); x.lineTo(i * k, H); x.stroke(); } for (let j = 0; j <= d; j += 25) { x.beginPath(); x.moveTo(0, j * k); x.lineTo(W, j * k); x.stroke(); } x.globalAlpha = 0.9; for (let i = 0; i <= w; i += 100) for (let j = 0; j <= d; j += 100) { x.fillRect((i - 4) * k, (j - 0.7) * k, 8 * k, 1.4 * k); x.fillRect((i - 0.7) * k, (j - 4) * k, 1.4 * k, 8 * k); } }
  if (art === 'slash') { for (let i = 0; i < 16; i++) { const X = W * (0.45 + 0.04 * i), t = (3 + r() * 16) * k; x.globalAlpha = 0.18 + r() * 0.6; x.beginPath(); x.moveTo(X, H); x.lineTo(X + H * 0.6, 0); x.lineTo(X + H * 0.6 + t, 0); x.lineTo(X + t, H); x.fill(); } }
  if (art === 'stripe') { x.globalAlpha = 0.95; x.fillRect(W - 58 * k, 0, 10 * k, H); x.fillRect(W - 42 * k, 0, 3 * k, H); x.globalAlpha = 0.1; for (let j = 0; j < d; j += 9) x.fillRect(0, j * k, W, 1.4 * k); }
  if (art === 'brush') { for (let i = 0; i < 260; i++) { const y = H * 0.62 + (r() - 0.5) * 120 * k, q = 1 - Math.abs(y - H * 0.62) / (62 * k); x.globalAlpha = 0.1 + Math.max(0, q) * 0.5 * r(); x.lineWidth = (0.5 + r() * 2.4) * k; const x0 = W * (0.5 + r() * 0.12), x1 = W * (0.8 + r() * 0.18); x.beginPath(); x.moveTo(x0, y + 30 * k); x.quadraticCurveTo((x0 + x1) / 2, y - 10 * k, x1, y - 46 * k * r()); x.stroke(); } }
  if (art === 'sakura') { x.strokeStyle = '#6d4350'; const br = (X, Y, A, l, t) => { if (l < 9 * k) return; const nx = X + Math.cos(A) * l, ny = Y + Math.sin(A) * l; x.lineWidth = t; x.beginPath(); x.moveTo(X, Y); x.lineTo(nx, ny); x.stroke(); br(nx, ny, A - 0.2 - r() * 0.4, l * 0.76, t * 0.72); br(nx, ny, A + 0.15 + r() * 0.45, l * 0.68, t * 0.66); }; br(W, H * 0.95, -2.7, 92 * k, 8 * k); for (let i = 0; i < 150; i++) { const X = W * (1 - Math.pow(r(), 1.5) * 0.95), Y = H * r(), s = (3 + r() * 6) * k, A = r() * 6; x.globalAlpha = 0.45 + r() * 0.5; x.fillStyle = r() < 0.5 ? b : '#ffffff'; for (let q = 0; q < 5; q++) { x.beginPath(); x.ellipse(X + Math.cos(A + q * 1.257) * s, Y + Math.sin(A + q * 1.257) * s, s, s * 0.62, A + q * 1.257, 0, 7); x.fill(); } } }
  if (art === 'leather' || art === 'felt') { const n = art === 'felt' ? 26000 : 9000; for (let i = 0; i < n; i++) { x.globalAlpha = r() * (art === 'felt' ? 0.3 : 0.1); x.fillStyle = x.strokeStyle = r() < 0.5 ? b : '#000'; const X = r() * W, Y = r() * H; if (art === 'felt') { x.lineWidth = 0.35 * k; x.beginPath(); x.moveTo(X, Y); x.lineTo(X + (r() - 0.5) * 9 * k, Y + (r() - 0.5) * 9 * k); x.stroke(); } else { x.beginPath(); x.arc(X, Y, (0.5 + r()) * k, 0, 7); x.fill(); } } if (art === 'leather') { x.globalAlpha = 0.9; x.strokeStyle = b; x.lineWidth = 0.9 * k; x.setLineDash([4 * k, 3 * k]); x.strokeRect(8 * k, 8 * k, W - 16 * k, H - 16 * k); x.setLineDash([]); } }
  // เส้นใยผ้าบางๆ และตรายี่ห้อมุมขวาล่าง
  x.globalAlpha = 0.05; x.fillStyle = '#fff'; for (let j = 0; j < H; j += 3) x.fillRect(0, j, W, 1); x.fillStyle = '#000'; for (let i = 0; i < W; i += 3) x.fillRect(i, 0, 1, H);
  if (brand) { x.globalAlpha = 0.95; x.fillStyle = b; x.textAlign = 'right'; x.textBaseline = 'alphabetic'; x.font = `600 ${15 * k}px "Chakra Petch",sans-serif`; x.fillText(brand.toUpperCase(), W - (art === 'stripe' ? 72 : 20) * k, H - 18 * k); }
  return tex(c, { aniso: 16 });
}
