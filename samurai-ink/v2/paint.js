// Living ink painting: one painted image + its depth map become a moving shot (WebGL2).
// Depth parallax, drifting mist between the depth layers, local warps for hair, cloth and hands, xuan-paper texture,
// ink-bleed transitions, and a 2D overlay (petals, snow, strokes, captions) that sits in the same ink and paper.
const VS = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p,0,1); }`;
const FS = `#version 300 es
precision highp float; out vec4 o;
uniform sampler2D iA, dA, iB, dB, ov;
uniform vec2 res; uniform float t;
uniform vec4 camA, camB;      // zoom, cx, cy, roll
uniform vec3 parA, parB;      // parallax x, y, dolly
uniform vec4 wpA[6], wdA[6], wpB[6], wdB[6];   // warp: centre xy, radius, freq | dx, dy, phase, mode
uniform vec4 lkA, lkB;        // mist, blur far, ink gain, light angle strength
uniform vec4 tr;              // type, progress, cx, cy
uniform float inv, dark, vig; uniform vec2 shake; uniform vec3 paperCol;
float h21(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=0.,w=.5; for(int i=0;i<5;i++){ a+=w*vn(p); p=p*2.03+17.1; w*=.5; } return a; }
float fiber(vec2 p,float g){ float c=cos(g),s=sin(g); vec2 q=vec2(c*p.x+s*p.y,-s*p.x+c*p.y); return smoothstep(.78,.95,vn(vec2(q.x*.018,q.y*.9))); }
vec3 paper(vec2 p){ float cl=fbm(p*.0028)-.5, c2=fbm(p*.011+3.)-.5, fb=fiber(p,.35)+fiber(p+91.,2.1)*.8+fiber(p*1.7+13.,1.2)*.6, g=vn(p*.9)-.5;
  vec3 c=paperCol*(1.+cl*.06+c2*.03+g*.04); c+=vec3(.018,.016,.012)*fb; c-=vec3(.012,.014,.018)*smoothstep(.65,.9,vn(p*.05+7.)); return c; }
vec3 inkCol(float D){ return mix(vec3(.56,.545,.54), vec3(.052,.046,.044), smoothstep(0.,.88,D)); }
float GL; vec4 samp(sampler2D I, sampler2D Z, vec2 uv, vec4 cam, vec3 par, vec4 wp[6], vec4 wd[6], vec4 lk){
  vec2 q = uv-.5; float cr=cos(cam.w), sr=sin(cam.w), as=res.y/res.x; q.y*=as; q=vec2(cr*q.x-sr*q.y, sr*q.x+cr*q.y); q.y/=as;
  vec2 b = q/cam.x + cam.yz, p=b; float d=.5;
  for(int i=0;i<7;i++){ d=texture(Z,clamp(p,.002,.998)).r; float k=d-.45; p = b + par.xy*k + (b-vec2(.5))*(-par.z)*k; }
  vec2 w=vec2(0.); for(int i=0;i<6;i++){ if(wp[i].z>0.){ vec2 e=(p-wp[i].xy)*vec2(1.,as); float f=exp(-dot(e,e)/(wp[i].z*wp[i].z));
    float s = wd[i].w<.5 ? sin(t*wp[i].w+wd[i].z+dot(e,vec2(9.,7.))) : wd[i].w<1.5 ? sin(t*wp[i].w+wd[i].z) : wd[i].z; w += wd[i].xy*f*s; } }
  p += w;
  vec2 pc=clamp(p,.001,.999); float D;
  float bl = lk.y*smoothstep(.55,.0,d);
  if(bl>.0001){ float a=0.; for(int i=0;i<9;i++){ float g=float(i)*2.4; a+=dot(texture(I,clamp(pc+vec2(cos(g),sin(g)/as)*bl*sqrt(float(i)/9.),.001,.999)).rrr,vec3(.333)); } D=1.-a/9.; }
  else { vec2 px=1./vec2(textureSize(I,0)); float c0=dot(texture(I,pc).rrr,vec3(.333)), n=(dot(texture(I,pc+vec2(px.x,0)).rgb+texture(I,pc-vec2(px.x,0)).rgb+texture(I,pc+vec2(0,px.y)).rgb+texture(I,pc-vec2(0,px.y)).rrr,vec3(.333)))/4.; D=1.-(c0+(c0-n)*.9); }
  vec2 gp=1./vec2(textureSize(I,0)); float g0=texture(I,pc).g, gb=0.; for(int i=0;i<10;i++){ float a=float(i)*2.4; gb+=texture(I,clamp(pc+vec2(cos(a),sin(a)/as)*.055*sqrt((float(i)+.5)/10.),.001,.999)).g; } GL=g0+gb*.045*lk.w;
  D = clamp((D-.03)*lk.z,0.,1.);
  return vec4(D,d,p);
}
vec3 shade(vec4 s, vec4 lk, float seed){
  vec2 wp = s.zw*res; float D=s.x, d=s.y;
  float tooth=smoothstep(.55,.9,vn(wp*.55+3.))*.30; D*=1.-tooth*(1.-D*.7); D*=.94+.12*fbm(wp*.05+seed);          // paper bites into the ink
  float m=fbm(vec2(wp.x*.0022-t*.055,wp.y*.0042+t*.012)+seed), m2=fbm(vec2(wp.x*.005+t*.09,wp.y*.009)+seed*2.);
  float mist=lk.x*smoothstep(.34,.74,m*.7+m2*.3)*(1.-smoothstep(.25,.85,d));
  D*=1.-clamp(mist,0.,.92);
  vec3 pa=paper(wp); vec3 c=pa*mix(vec3(1.),inkCol(D),clamp(D*1.04,0.,1.));
  float g=clamp(GL*(.93+.07*sin(t*7.3+sin(t*3.1)*2.)),0.,1.), L=1.-D; vec3 gold=mix(vec3(.40,.17,.045),mix(vec3(.93,.60,.24),vec3(1.,.90,.68),smoothstep(.55,.98,L)),smoothstep(.05,.62,L)); return mix(c,gold*(.96+.08*vn(wp*.55)),g*.92); }
void main(){
  vec2 fc=gl_FragCoord.xy; fc.y=res.y-fc.y; fc+=shake; vec2 uv=fc/res;
  vec4 A=samp(iA,dA,uv,camA,parA,wpA,wdA,lkA); vec3 c=shade(A,lkA,1.);
  if(tr.x>.5){ vec4 Bs=samp(iB,dB,uv,camB,parB,wpB,wdB,lkB); vec3 cb=shade(Bs,lkB,4.); float m, band; float as=res.y/res.x;
    if(tr.x<1.5){ vec2 e=(uv-tr.zw)*vec2(1.,as); float dn=length(e)*(.62+fbm(uv*vec2(5.,5.*as)+2.)*.62+fbm(uv*vec2(19.,19.*as))*.16), R=tr.y*2.1; m=1.-smoothstep(R*.90,R+.004,dn); band=exp(-pow((dn-R*.955)/(.02+R*.035),2.))*step(.001,tr.y); }
    else if(tr.x<2.5){ float n=vn(vec2(uv.y*150.,3.))*.13+vn(vec2(uv.y*36.,uv.x*3.))*.16+vn(vec2(uv.y*600.,9.))*.03, x=uv.x+uv.y*.22-.12; float e=tr.y*1.55-.22; m=1.-smoothstep(e-.035,e,x+n-.16); band=exp(-pow((x+n-.16-e+.02)/.045,2.))*.95; }
    else { float n=fbm(uv*vec2(3.,3.*as)+t*.03)*.8+fbm(uv*vec2(14.,14.*as))*.2; m=smoothstep(n-.12,n+.12,tr.y*1.24-.12); band=0.; }
    c=mix(c,cb,m); c*=mix(vec3(1.),inkCol(.95),clamp(band*.8*(1.-smoothstep(.72,1.,tr.y)),0.,1.)); }
  vec4 v=texture(ov,uv); c=c*(1.-v.a)+v.rgb;
  if(inv>.0){ vec3 n=mix(vec3(.045,.042,.042),paperCol*1.02,1.-smoothstep(.08,.75,dot(c,vec3(.34)))); c=mix(c,n,inv); }
  vec2 z=gl_FragCoord.xy/res-.5; c*=1.-vig*dot(z*vec2(1.05,.95),z*vec2(1.05,.95))*1.35; c=mix(c,c*vec3(1.02,.99,.94),.5); c*=1.-dark;
  o=vec4(clamp(c,0.,1.),1.);
}`;
export function makePaint(canvas) {
  const gl = canvas.getContext('webgl2', { preserveDrawingBuffer: true, antialias: false }), W = canvas.width, H = canvas.height;
  const sh = (k, s) => { const x = gl.createShader(k); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr)); gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const l = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
  const U = {}, u = n => U[n] ??= gl.getUniformLocation(pr, n);
  const mk = src => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); if (src) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); return t; };
  const ovT = mk(null); ['iA', 'dA', 'iB', 'dB', 'ov'].forEach((n, i) => gl.uniform1i(u(n), i));
  const bind = (i, t) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); };
  const side = (k, s) => { gl.uniform4f(u('cam' + k), ...s.cam); gl.uniform3f(u('par' + k), ...s.par); gl.uniform4f(u('lk' + k), ...s.lk);
    const a = new Float32Array(24), b = new Float32Array(24); (s.warp || []).slice(0, 6).forEach((w, i) => { a.set([w[0], w[1], w[2], w[3]], i * 4); b.set([w[4], w[5], w[6] || 0, w[7] || 0], i * 4); }); gl.uniform4fv(u('wp' + k), a); gl.uniform4fv(u('wd' + k), b); };
  return { tex: mk, draw(t, A, B, over, o = {}) {
    gl.viewport(0, 0, W, H); bind(0, A.img); bind(1, A.depth); bind(2, (B || A).img); bind(3, (B || A).depth);
    gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, ovT); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, over); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    side('A', A); side('B', B || A); gl.uniform2f(u('res'), W, H); gl.uniform1f(u('t'), t); gl.uniform4f(u('tr'), ...(o.tr || [0, 0, 0, 0])); gl.uniform1f(u('inv'), o.inv || 0); gl.uniform1f(u('dark'), o.dark || 0); gl.uniform1f(u('vig'), o.vig ?? .42);
    gl.uniform2f(u('shake'), ...(o.shake || [0, 0])); gl.uniform3f(u('paperCol'), .925, .86, .765); gl.drawArrays(gl.TRIANGLES, 0, 3);
  } };
}
