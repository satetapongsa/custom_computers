import * as THREE from 'three';

/* ระบบไฟ: คำนวณสีบนการ์ดจอทั้งหมด หนึ่งโซน = ชุดยูนิฟอร์มเดียวใช้ร่วมกัน */
export const MODES = [
  ['wave', 'คลื่นรุ้ง', 0], ['spin', 'รุ้งหมุน', 0], ['cycle', 'ไล่ทุกสี', 0], ['candy', 'พาสเทล', 0],
  ['static', 'สีเดียวนิ่ง', 1], ['breath', 'หายใจ', 1], ['heart', 'จังหวะหัวใจ', 1], ['stars', 'ดาวระยิบ', 2],
  ['flow', 'ไล่สองสี', 2], ['split', 'แบ่งสองสี', 2], ['meteor', 'ดาวตก', 2], ['scan', 'สแกนเนอร์', 2], ['ripple', 'คลื่นกระเพื่อม', 2],
  ['fire', 'เปลวไฟ', 0], ['ocean', 'มหาสมุทร', 0], ['aurora', 'แสงเหนือ', 0],
].map(([id, name, colors], i) => ({ id, name, colors, i }));
export const modeIndex = (id) => Math.max(0, MODES.findIndex((m) => m.id === id));

export const ZONES = [['fans', 'พัดลม'], ['cooler', 'ชุดระบายความร้อน'], ['ram', 'แรม'], ['gpu', 'การ์ดจอ'], ['board', 'เมนบอร์ด'], ['case', 'เคส'], ['cables', 'สายไฟ'], ['psu', 'พาวเวอร์ซัพพลาย'], ['keyboard', 'คีย์บอร์ด'], ['laptop', 'แป้นโน้ตบุ๊ก'], ['lapbar', 'แถบไฟโน้ตบุ๊ก'], ['desk', 'จอและโต๊ะ'], ['room', 'ห้องและฉาก']].map(([id, name]) => ({ id, name }));

const GLSL = /* glsl */`
uniform float uT, uBright, uPower; uniform int uMode; uniform vec3 uA, uB;
float h11(float n){ return fract(sin(n*91.3458)*47453.5453); }
vec3 hue(float h){ return clamp(abs(fract(h+vec3(0.,2./3.,1./3.))*6.-3.)-1.,0.,1.); }
float vn(float x){ float i=floor(x), f=fract(x); f=f*f*(3.-2.*f); return mix(h11(i),h11(i+1.),f); }
vec3 led(float u, vec3 p){
  float s = p.x*.0021 + p.y*.0016 + p.z*.0008;
  if(uMode==0) return hue(s - uT*.16);
  if(uMode==1) return hue(u - uT*.35 + s*.25);
  if(uMode==2) return hue(uT*.07);
  if(uMode==3) return mix(vec3(1.), hue(s*.8 - uT*.1), .52);
  if(uMode==4) return uA;
  if(uMode==5) return uA*(.06+.94*pow(.5+.5*sin(uT*1.5),1.6));
  if(uMode==6){ float t=fract(uT*.55); return uA*(.08+exp(-60.*pow(t-.12,2.)*4.)+.7*exp(-60.*pow(t-.34,2.)*4.)); }
  if(uMode==7){ float c=floor(u*22.+p.y*.09+p.x*.05); float k=pow(vn(uT*1.3+c*17.7),5.)*1.9; return uB*.12+uA*k; }
  if(uMode==8) return mix(uA,uB,.5+.5*sin((s*1.6-uT*.18)*6.2832));
  if(uMode==9) return mix(uA,uB,smoothstep(.47,.53,fract(u+.0001)));
  if(uMode==10){ float t=fract(u - uT*.45); return uB*.1+uA*pow(t,5.)*1.5; }
  if(uMode==11){ float x=.5+.5*sin(uT*1.4); float d=abs(fract(s*1.1+.5)-x); return uB*.1+uA*exp(-d*d*70.)*1.4; }
  if(uMode==12){ float d=length(p.xy-vec2(-40.,250.))*.012; float w=.5+.5*sin(d*2.4-uT*2.6); return mix(uB*.35,uA,w*w); }
  if(uMode==13){ float f=vn(p.y*.03-uT*3.+u*5.)*.6+vn(p.x*.05+uT*5.+u*11.)*.4; return mix(vec3(.75,.03,0.),vec3(1.,.52,.05),f*f)*(.45+f*.8); }
  if(uMode==14){ float f=.5+.5*sin(p.x*.012+p.y*.006+uT*1.1+sin(p.y*.013-uT*.8)*1.4); return mix(vec3(0.,.07,.85),vec3(0.,.95,.85),f*f); }
  float f=.5+.5*sin(s*7.-uT*.7+sin(uT*.43+u*3.)); float g=.5+.5*sin(s*4.+uT*.38);
  return mix(mix(vec3(0.,1.,.42),vec3(.05,.45,1.),f),vec3(.72,.12,1.),g*.75);
}`;

const shared = { uPc: { value: new THREE.Matrix4() } };
export const zones = {};
for (const { id } of ZONES) zones[id] = {
  t: 0, speed: 1, cur: 1,
  u: { uT: { value: 0 }, uBright: { value: 1 }, uPower: { value: 1 }, uMode: { value: 0 }, uA: { value: new THREE.Color('#00d5ff') }, uB: { value: new THREE.Color('#ff2bd6') }, uPc: shared.uPc },
};
/* กรอบโต๊ะบนระนาบพื้น ใช้ตัดเงาและแสงฟุ้งไม่ให้ล้นขอบโต๊ะ (x0, z0, x1, z1 หน่วยฉาก) */
export const clips = { pc: { value: new THREE.Vector4(-999, -999, 999, 999) }, desk: { value: new THREE.Vector4(-999, -999, 999, 999) } };
const cache = new Map();

/* kind: strip แถบกระจายแสง | blade ใบพัดเรืองแสง | haze แสงฟุ้งบนพื้นผิว */
export function ledMat(zone, kind = 'strip', opt = {}) {
  const key = zone + kind + JSON.stringify({ ...opt, map: opt.map?.uuid });
  if (cache.has(key)) return cache.get(key);
  const gain = opt.gain ?? { strip: 1.55, blade: 0.5, haze: 0.8 }[kind];
  const add = kind === 'haze';
  const m = new THREE.ShaderMaterial({
    uniforms: { ...zones[zone].u, uGain: { value: gain }, uMap: { value: opt.map || null }, ...(opt.clip ? { uClip: clips[opt.clip] } : {}) },
    defines: { ...(opt.clip ? { CLIP: '' } : {}), ...(opt.map ? { MAP: '' } : {}), [kind.toUpperCase()]: '' },
    vertexShader: `attribute float aLed; varying float vU; varying vec3 vP, vN, vV; varying vec2 vUv, vW; uniform mat4 uPc;
      void main(){ vec4 w=vec4(position,1.); vec3 nn=normal;
      #ifdef USE_INSTANCING
        w=instanceMatrix*w; nn=mat3(instanceMatrix)*nn;
      #endif
        w=modelMatrix*w; vW=w.xz; vP=(uPc*w).xyz; vU=aLed; vUv=uv; vec4 mv=viewMatrix*w; vV=-mv.xyz; vN=normalize(mat3(viewMatrix)*mat3(modelMatrix)*nn); gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `precision highp float; varying float vU; varying vec3 vP, vN, vV; varying vec2 vUv, vW; uniform vec4 uClip; uniform float uGain; uniform sampler2D uMap; ${GLSL}
      void main(){
      #ifdef CLIP
        if(vW.x<uClip.x||vW.x>uClip.z||vW.y<uClip.y||vW.y>uClip.w) discard;
      #endif
      #ifdef HAZE
        vec3 q=vP*.1;
      #else
        vec3 q=vP;
      #endif
        vec3 c=led(vU,q)*uBright*uPower; float nv=abs(dot(normalize(vN),normalize(vV))); float a=1.;
      #ifdef STRIP
        float l=dot(c,vec3(.3,.5,.2)); vec3 off=vec3(.10+.10*nv);
        c = c*(.62+.38*nv)*uGain + vec3(l)*.16*uGain*nv + off*(1.-min(1.,uPower*uBright))*.9;
      #endif
      #ifdef BLADE
        vec3 base=vec3(.2)*(.35+.65*nv); float fall=mix(1.25,.55,vUv.x);
        c = base*.35 + c*uGain*fall*(.55+.6*(1.-nv)) ; a=.93;
      #endif
      #ifdef HAZE
        c*=uGain;
      #endif
      #ifdef MAP
        float k=texture2D(uMap,vUv).a;
        #ifdef HAZE
          c*=k;
        #else
          a*=k; if(a<.02) discard;
        #endif
      #endif
        gl_FragColor=vec4(c,a); }`,
    transparent: add || !!opt.map, depthWrite: !add && !opt.map, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, side: opt.double || kind === 'blade' ? THREE.DoubleSide : THREE.FrontSide,
    polygonOffset: !!opt.map, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  });
  m.userData.led = true;
  if (opt.map || add) m.userData.order = add ? 3 : 2;
  cache.set(key, m);
  return m;
}

export function setZone(id, z) {
  const Z = zones[id];
  Z.u.uMode.value = modeIndex(z.mode); Z.u.uA.value.set(z.a); Z.u.uB.value.set(z.b);
  Z.u.uBright.value = z.on === false ? 0 : z.bright; Z.speed = z.speed;
}
export function tickLeds(dt, power, pcMatrixInv) {
  shared.uPc.value.copy(pcMatrixInv);
  for (const id in zones) {
    const Z = zones[id];
    Z.t += dt * Z.speed; Z.u.uT.value = Z.t;
    Z.u.uPower.value = id === 'room' ? 1 : power;
  }
}

/* คู่แฝดของเชดเดอร์ฝั่งซีพียู ใช้ป้อนสีให้ดวงไฟจริงในฉาก */
const hueC = (h, out) => { const f = (o) => Math.min(1, Math.max(0, Math.abs((((h + o) % 1 + 1) % 1) * 6 - 3) - 1)); return out.setRGB(f(0), f(2 / 3), f(1 / 3)); };
const tmpB = new THREE.Color();
export function sampleZone(id, x, y, out) {
  const Z = zones[id], t = Z.t, u = Z.u, A = u.uA.value, B = u.uB.value, s = x * 0.0021 + y * 0.0016;
  switch (u.uMode.value) {
    case 0: hueC(s - t * 0.16, out); break;
    case 1: hueC(-t * 0.35 + s * 0.25, out).lerp(tmpB.setRGB(0.6, 0.6, 0.6), 0.35); break;
    case 2: hueC(t * 0.07, out); break;
    case 3: hueC(s * 0.8 - t * 0.1, out).lerp(tmpB.setRGB(1, 1, 1), 0.48); break;
    case 5: out.copy(A).multiplyScalar(0.06 + 0.94 * Math.pow(0.5 + 0.5 * Math.sin(t * 1.5), 1.6)); break;
    case 6: { const f = ((t * 0.55) % 1 + 1) % 1; out.copy(A).multiplyScalar(0.08 + Math.exp(-240 * (f - 0.12) ** 2) + 0.7 * Math.exp(-240 * (f - 0.34) ** 2)); break; }
    case 8: out.copy(A).lerp(B, 0.5 + 0.5 * Math.sin((s * 1.6 - t * 0.18) * 6.2832)); break;
    case 9: case 12: out.copy(A).lerp(B, 0.5); break;
    case 7: case 10: case 11: out.copy(A).multiplyScalar(0.5).add(tmpB.copy(B).multiplyScalar(0.12)); break;
    case 13: out.setRGB(1, 0.24 + 0.1 * Math.sin(t * 7 + x), 0.03).multiplyScalar(0.8 + 0.15 * Math.sin(t * 11 + y)); break;
    case 14: { const f = 0.5 + 0.5 * Math.sin(x * 0.012 + y * 0.006 + t * 1.1); out.setRGB(0, 0.07 + 0.88 * f * f, 0.85); break; }
    case 15: { const f = 0.5 + 0.5 * Math.sin(s * 7 - t * 0.7); out.setRGB(0.05 * f, 1 - 0.55 * f, 0.42 + 0.58 * f).lerp(tmpB.setRGB(0.72, 0.12, 1), 0.37 * (1 + Math.sin(s * 4 + t * 0.38))); break; }
    default: out.copy(A);
  }
  return out.multiplyScalar(u.uBright.value * u.uPower.value);
}
export const ledGLSL = GLSL, ledPc = shared.uPc;
