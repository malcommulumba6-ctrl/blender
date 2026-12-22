// WebGL2 camera: rays are marched through a picture that has been given relief by its depth map.
import { camera, LOOKS, FX, RATIOS } from './moves.js';
const VS = `#version 300 es
in vec2 a;out vec2 v;void main(){v=a*.5;gl_Position=vec4(a,0,1);}`;
const FS = `#version 300 es
precision highp float;in vec2 v;out vec4 o;
uniform sampler2D img,dep,imgB,depB;uniform vec2 crop,blur,sub;uniform vec3 C,R,lift,gain;
uniform float fa,ia,scale,foc,far,sat,con,grain,glow,vig,soft,fd,time,bars;uniform int fx,view,steps;
vec2 uv(vec2 q){vec2 u=q+crop;u.x/=ia;u=u+.5;u=1.-abs(mod(u,2.)-1.);return vec2(u.x,1.-u.y);}
float h(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float dz(sampler2D D,vec2 q){return 1./mix(1./far,1.,textureLod(D,uv(q),0.).r);}
// Finds where the ray meets the relief. Returns false when it met the side of an object, which the picture never saw.
bool trace(sampler2D D,vec3 r,out vec2 q,out float d){
 float z0=max(.35,C.z+.05),z=z0,pz=z0;
 for(int i=0;i<steps;i++){float k=float(i)/float(steps-1);z=1./mix(1./z0,1./far,k);q=(C.xy+r.xy*(z-C.z))/z;if(z>=dz(D,q)-.0001)break;pz=z;}
 for(int i=0;i<7;i++){float m=(pz+z)*.5;q=(C.xy+r.xy*(m-C.z))/m;if(m>=dz(D,q))z=m;else pz=m;}
 q=(C.xy+r.xy*(z-C.z))/z;d=textureLod(D,uv(q),0.).r;
 if(steps<13)return true;
 float lo=d,hi=d;for(int i=0;i<4;i++){float e=textureLod(D,uv(q+vec2(i==0?1.:i==1?-1.:0.,i==2?1.:i==3?-1.:0.)*.0017),0.).r;lo=min(lo,e);hi=max(hi,e);}
 if(hi-lo<.05)return true;
 // On an edge, try the nearer surface, then the farther one, before giving up.
 for(int i=0;i<2;i++){float t=i==0?hi:lo;z=1./mix(1./far,1.,t);if(z<=C.z+.05)continue;vec2 g=(C.xy+r.xy*(z-C.z))/z;if(abs(textureLod(D,uv(g),0.).r-t)<.03){q=g;d=t;return true;}}
 return false;}
void shade(sampler2D I,vec2 q,float d,out vec3 c,out vec3 b){
 float coc=abs(d-fd)*soft*.03;c=vec3(0);float jit=h(gl_FragCoord.xy+floor(time*24.)*7.);
 if(coc<.0008&&length(blur)<.002)c=texture(I,uv(q)).rgb;
 else{for(int i=0;i<16;i++){float f=(float(i)+jit)/16.,t=float(i)*2.4+jit*6.28;vec2 g=blur*(f-.5)+vec2(cos(t),sin(t))*sqrt(f)*coc;float l=log2(1.+max(coc,length(blur)*.12)*220.);c+=textureLod(I,uv(q+g),l).rgb;}c/=16.;}
 b=textureLod(I,uv(q),5.).rgb*.6+textureLod(I,uv(q),6.5).rgb*.4;}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float fbm(vec2 p){return n(p)*.5+n(p*2.1)*.3+n(p*4.3)*.2;}
void main(){
 vec2 p=vec2(v.x*fa,v.y);
 if(abs(v.y)>.5-bars){o=vec4(0,0,0,1);return;}
 float cr=cos(R.z),sr=sin(R.z);vec2 s=mat2(cr,sr,-sr,cr)*p*scale/foc;
 vec3 r=vec3(s,1.);float a=R.y;r.yz=mat2(cos(a),-sin(a),sin(a),cos(a))*r.yz;a=R.x;r.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*r.xz;
 r/=max(r.z,.2);
 float d;vec2 q;vec3 c,b;
 if(trace(dep,r,q,d))shade(img,q,d,c,b);else{trace(depB,r,q,d);shade(imgB,q,d,c,b);}
 if(view==1){o=vec4(vec3(d)*vec3(1.,.82,.76)+vec3(.1,.03,.05),1);return;}
 c+=max(b-.42,0.)*glow*vec3(1.1,.75,.6);
 float T=time;
 if(fx==1){c*=.82;for(int i=0;i<3;i++){float k=float(i),sc=22.+k*16.;vec2 g=vec2(p.x+p.y*.12,p.y)*vec2(sc,sc*.09);float id=floor(g.x);g.y+=T*(3.4+k*.7)+h(vec2(id,k))*20.;float e=h(vec2(id,floor(g.y)));vec2 f=fract(g);c+=step(.62,e)*smoothstep(.12,0.,abs(f.x-.5))*smoothstep(0.,.5,f.y)*smoothstep(1.,.6,f.y)*(.32-k*.07);}}
 if(fx==2||fx==3){for(int i=0;i<5;i++){float k=float(i),sc=5.+k*4.;vec2 g=p*sc;g.y+=(fx==2?1.:-1.)*T*(1.1+k*.35);g.x+=sin(T*.8+k*2.+g.y*.6)*.5+k*3.7;vec2 id=floor(g),f=fract(g)-.5;float e=h(id+k*17.);vec2 of=(vec2(h(id+3.),h(id+9.))-.5)*.6;float m=length(f-of);
  if(fx==2)c=mix(c,vec3(1),smoothstep(.13,.03,m)*step(.45,e)*.85);else c+=vec3(1.,.42,.12)*(smoothstep(.06,.0,m)*2.+smoothstep(.3,0.,m)*.25)*step(.66,e)*(.6+.4*sin(T*9.+e*40.));}}
 if(fx==4){float g=fbm(q*vec2(3.,6.)+vec2(T*.13,0.));float low=smoothstep(.22,-.42,q.y);c=mix(c,vec3(.86,.85,.88),clamp(low*g*1.5*(1.1-d*.8),0.,.88));}
 if(fx==5){float g=fbm(vec2(p.x*1.2-T*.22,p.y*.7+T*.1));c=1.-(1.-c)*(1.-vec3(1.,.42,.16)*smoothstep(.42,.85,g+abs(v.x)*.5)*.9);}
 float y=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(y),c,sat);c=(c-.5)*con+.5;c=c*gain+lift*(1.-c);
 c*=1.-vig*smoothstep(.25,.85,length(v)*1.15);c+=(h(gl_FragCoord.xy+floor(T*24.)*13.7)-.5)*grain*1.6;
 o=vec4(clamp(c,0.,1.),1);}`;

export const distance = (near, relief) => 1 / ((1 - near) / (1 + 2.2 * relief) + near);

export class Engine {
  constructor(canvas = document.createElement('canvas')) {
    this.canvas = canvas;
    const gl = this.gl = canvas.getContext('webgl2', { preserveDrawingBuffer: true, antialias: false, alpha: false });
    if (!gl) throw new Error('This browser has no WebGL2, which the camera engine needs.');
    const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
    const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS)); gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; this.u[n] = gl.getUniformLocation(p, n); }
    ['img', 'dep', 'imgB', 'depB'].forEach((k, i) => gl.uniform1i(this.u[k], i)); this.tex = new Map();
  }
  upload(source, flat) {
    let t = this.tex.get(source); if (t) return t;
    const gl = this.gl; t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    if (flat) { gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, source); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); }
    else { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); }
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
    this.tex.set(source, t);
    if (this.tex.size > 40) { const [k, old] = this.tex.entries().next().value; gl.deleteTexture(old); this.tex.delete(k); }
    return t;
  }
  // frame: { color, depth, near } plus optional { plate, plateDepth }; near is the subject's depth, 0..1
  draw(shot, frame, p, w, h, depthView = false) {
    const { gl, u, canvas } = this, [rw, rh] = RATIOS[shot.ratio] || [16, 9];
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    gl.viewport(0, 0, w, h);
    gl.activeTexture(gl.TEXTURE0); [frame.color, frame.depth, frame.plate || frame.color, frame.plateDepth || frame.depth].map((x, i) => this.upload(x, i % 2)).forEach((x, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, x); });
    const fa = rw / rh, ia = frame.color.width / frame.color.height, scale = Math.min(1, ia / fa) / 1.08;
    const [sx, sy] = shot.sub, far = 1 + 2.2 * shot.relief, z0 = distance(frame.near, shot.relief), c = camera(shot, p, z0);
    // Centre the crop on the subject as far as the picture allows, then aim the camera at what is left.
    const lim = (half, full) => Math.max(0, full / 2 - half), X = (sx - .5) * ia, Y = .5 - sy, cl = (x, m) => Math.max(-m, Math.min(m, x));
    const cx = cl(X, lim(fa * scale / 2, ia)), cy = cl(Y, lim(scale / 2, 1));
    const zoomed = 1 - 1 / Math.max(1, c.f), dolly = c.z / z0, rx = X - cx, ry = Y - cy;
    // Zooms and dollies drift toward an off-centre subject instead of the middle of the frame.
    const look = LOOKS.find(l => l.id === shot.look) || LOOKS[0], f1 = (k, x) => gl.uniform1f(u[k], x), aim = Math.min(.95, zoomed + dolly);
    gl.uniform2f(u.crop, cx, cy); gl.uniform2f(u.blur, c.bx, c.by);
    const Cx = c.x + rx * z0 * dolly, Cy = c.y + ry * z0 * dolly;
    gl.uniform3f(u.C, Cx, Cy, c.z);
    // Enough steps that a ray never skips more than about three picture pixels, and few when the camera barely moves.
    const travel = (Math.hypot(Cx, Cy) + Math.abs(c.z) * .9) * (1 / Math.max(.35, c.z + .05) - 1 / far);
    gl.uniform1i(u.steps, Math.max(12, Math.min(140, Math.ceil(travel * 330))));
    gl.uniform3f(u.R, c.yaw - Math.atan(rx) * (aim - dolly > 0 ? aim - dolly : 0), c.pitch - Math.atan(ry) * (aim - dolly > 0 ? aim - dolly : 0), c.roll);
    gl.uniform3fv(u.lift, look.lift); gl.uniform3fv(u.gain, look.gain);
    f1('fa', fa); f1('ia', ia); f1('scale', scale); f1('foc', c.f); f1('far', far);
    for (const k of ['sat', 'con', 'glow', 'vig']) f1(k, look[k]);
    f1('grain', look.grain); f1('soft', shot.soft + c.soft); f1('fd', frame.near * (1 - c.rack)); f1('time', p * shot.dur + .01);
    f1('bars', shot.bars && fa < 2.3 && fa > 1 ? .5 - fa / 2.39 / 2 : 0);
    gl.uniform1i(u.fx, Math.max(0, FX.findIndex(f => f.id === shot.fx))); gl.uniform1i(u.view, depthView ? 1 : 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3); return canvas;
  }
}
export function size(ratio, short) { const [a, b] = RATIOS[ratio] || [16, 9], e = x => Math.round(x / 2) * 2; return a >= b ? [e(short * a / b), short] : [short, e(short * b / a)]; }
