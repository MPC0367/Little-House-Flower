/* The website's opening, drawn live from the shop's own logo.
   Everything on screen is cut from the finished artwork (scripts/logo/trace-logo.mjs), so the last frame IS the logo:
   the flowers grow out from the foot of the stem, the letters rise behind them, and the butterfly flies in, lands
   behind the H exactly where the logo has it, opens and closes its wings and is still. Nothing is drawn twice,
   erased or covered up.
   - Homepage only; a link to any other page opens at once. The first homepage visit of a browser session gets the
     whole opening (about 5 s), and so does every reload, on any page of the shop; never in an order or its tracking.
   - A tap, a key, a scroll or the Skip button ends it at once (keys and scrolling count after 0.6 s: the reload itself moves them). Reduced motion: no opening at all.
   - No WebGL2, no graphics chip, or artwork that does not arrive in time: the page simply opens.
   - A device that cannot keep up is never made to wait: the page opens as soon as the flight falls behind, and
     always within LIMIT_MS. */
(function(){
'use strict';
const ART='/Little-House-Flower/media/opening/',WAIT_MS=2500,LIMIT_MS={full:7000,short:3200},LAG_MS=700,W=700,H=500;
const local=['127.0.0.1','localhost','[::1]'].includes(location.hostname);
const forced=local&&new URLSearchParams(location.search).get('intro');
const tr=(th,en)=>LHF.i18n?.lang==='th'?th:en;
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,t)=>a+(b-a)*t,rad=Math.PI/180;
const ease=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};

/* ---- the flight, worked out once in advance -------------------------------------------------------------------- */
const LAND=2.62,STILL=3.42,LEAVE=3.6,END=4.75,STEP=1/240;
// a smooth line through [time, value] marks, level where the marks turn round (no overshoot)
function line(keys){
 const n=keys.length,d=[],m=[];
 for(let i=0;i<n-1;i++)d[i]=(keys[i+1][1]-keys[i][1])/(keys[i+1][0]-keys[i][0]);
 for(let i=0;i<n;i++)m[i]=i===0||i===n-1?0:d[i-1]*d[i]<=0?0:2*d[i-1]*d[i]/(d[i-1]+d[i]);
 return t=>{if(t<=keys[0][0])return keys[0][1];for(let i=0;i<n-1;i++)if(t<keys[i+1][0]){const h=keys[i+1][0]-keys[i][0],s=(t-keys[i][0])/h,s2=s*s,s3=s2*s;return (2*s3-3*s2+1)*keys[i][1]+(s3-2*s2+s)*h*m[i]+(3*s2-2*s3)*keys[i+1][1]+(s3-s2)*h*m[i+1];}return keys[n-1][1];};
}
// a flight path through [time, x, y] marks: keeps its speed through the turns
function route(keys){
 const n=keys.length,v=keys.map((k,i)=>{const a=keys[Math.max(0,i-1)],b=keys[Math.min(n-1,i+1)];return [(b[1]-a[1])/(b[0]-a[0]),(b[2]-a[2])/(b[0]-a[0])];});
 v[n-1]=[0,0];
 return t=>{t=clamp(t,keys[0][0],keys[n-1][0]);let i=0;while(i<n-2&&t>=keys[i+1][0])i++;const h=keys[i+1][0]-keys[i][0],s=(t-keys[i][0])/h,s2=s*s,s3=s2*s;
  return [1,2].map(c=>(2*s3-3*s2+1)*keys[i][c]+(s3-2*s2+s)*h*v[i][c-1]+(3*s2-2*s3)*keys[i+1][c]+(s3-s2)*h*v[i+1][c-1]);};
}
const PERCH=[490.5,130];                               // where the wings meet the body, in the logo
function plan(view){
 const {left,right,top,bottom}=view,low=Math.min(bottom+150,900),far=Math.max(left-140,-330),east=Math.min(664,right-104);
 const inbound=route([[0,far,low],[.42,mix(far,60,.52),mix(low,300,.62)],[.86,96,262],[1.22,300,92],[1.6,520,8],[1.94,east,-18],[2.26,east-44,44],[LAND,PERCH[0],PERCH[1]]]);
 const away=route([[LEAVE+.06,PERCH[0],PERCH[1]],[LEAVE+.34,PERCH[0]-34,PERCH[1]-92],[LEAVE+.7,PERCH[0]-190,-150],[END,PERCH[0]-420,Math.min(top-260,-520)]]);
 const size=line([[0,2.1],[.5,1.72],[1.1,1.42],[1.7,1.2],[2.2,1.06],[LAND,1],[LEAVE+.1,1],[END,1.75]]);
 const yaw=line([[0,196],[.6,176],[1.15,164],[1.5,138],[1.78,92],[2.06,40],[2.35,22],[LAND,17],[3.0,11],[STILL-.06,0],[LEAVE,0],[LEAVE+.3,-24],[END,-46]]);
 const pitch=line([[0,30],[.8,22],[1.3,34],[1.75,16],[2.1,14],[2.42,60],[LAND,50],[2.86,42.4],[LEAVE,42.4],[LEAVE+.3,64],[END,40]]);
 const roll=line([[0,-14],[.7,8],[1.2,-6],[1.7,-30],[2.02,-20],[2.3,4],[LAND,0],[LEAVE,0],[LEAVE+.4,14],[END,20]]);
 const above=line([[0,44],[1.1,38],[1.8,44],[2.3,30],[LAND,15],[3.05,9],[STILL-.04,0],[LEAVE,0],[LEAVE+.35,34],[END,40]]);
 // wing beats: quick bursts with a glide between, as butterflies fly; a flutter to brake, then slow breathing on the perch
 const beats=line([[0,5.4],[.62,5.2],[.8,3.2],[1.02,3.4],[1.2,5.8],[1.62,5.6],[1.8,3.0],[2.0,3.2],[2.14,7],[2.5,7.4],[LAND,6]]);
 const reach=line([[0,54],[.58,54],[.78,10],[.98,12],[1.16,56],[1.6,54],[1.78,13],[1.98,16],[2.12,46],[2.42,42],[LAND-.02,17],[LAND+.1,0]]);
 const middle=line([[0,60],[.6,60],[.78,66],[1,66],[1.2,60],[1.6,60],[1.8,58],[2,60],[2.2,56],[2.45,48],[LAND,30],[2.8,54],[3.02,8],[3.18,24],[STILL-.02,0],[LEAVE,0],[LEAVE+.1,34]]);
 const out={reach:line([[LEAVE+.04,0],[LEAVE+.16,52],[END,56]]),middle:line([[LEAVE,0],[LEAVE+.12,58],[END,60]])};
 const colour=line([[0,1],[LAND+.2,1],[STILL-.04,0],[LEAVE,0],[LEAVE+.24,1]]);
 const count=Math.ceil((END+.1)/STEP),wing=new Float32Array(count),bob=new Float32Array(count),beat=new Float32Array(count);
 let phase=2.2;
 for(let i=0;i<count;i++){const t=i*STEP,leaving=t>LEAVE,a=leaving?out.reach(t):reach(t);
  if(leaving&&t-STEP<=LEAVE)phase=0;phase+=(leaving?6.4:beats(t))*2*Math.PI*STEP;
  // down is quicker than up
  wing[i]=Math.max(0,(leaving?out.middle(t):middle(t))-a*Math.cos(phase+.34*Math.sin(phase)));beat[i]=a/54;bob[i]=Math.sin(phase-.35)*a/54;}
 // the wings are light and soft: they follow the beat rather than jump to it
 for(let r=0;r<2;r++)for(let i=1;i<count;i++)wing[i]=mix(wing[i-1],wing[i],.42);
 const at=(a,t)=>{const i=clamp(t/STEP,0,count-2),j=i|0;return mix(a[j],a[j+1],i-j);};
 const rate=t=>(at(wing,t+.006)-at(wing,t-.006))/.012;
 return t=>{
  const [x,y]=t<=LEAVE?inbound(t):away(t),k=size(t),strength=at(beat,t),lift=at(bob,t);
  const flutter=strength*(t<LAND?1:.9);
  return {x:x+Math.sin(t*9.1)*3*flutter,y:y+lift*13*k*flutter+Math.sin(t*5.3+1)*5*flutter,k,yaw:yaw(t),pitch:pitch(t)-lift*7*flutter,roll:roll(t)+Math.sin(t*7.7)*5*flutter,above:above(t),
   fore:at(wing,t),hind:at(wing,t-.026)*.94,foreRate:clamp(rate(t),-1500,1500),hindRate:clamp(rate(t-.026),-1500,1500),colour:colour(t),
   height:t<=LEAVE?clamp((LAND-t)/1.7):clamp((t-LEAVE)/.6),behind:t>2.12&&t<LEAVE+.12,feel:strength};
 };
}

/* ---- drawing ---------------------------------------------------------------------------------------------------- */
const HEAD='#version 300 es\nprecision highp float;';
const LOGO_V=HEAD+'in vec2 p;uniform vec4 box;out vec2 q;void main(){q=p;gl_Position=vec4(box.xy+p*box.zw,0.,1.);}';
const LOGO_F=HEAD+`in vec2 q;out vec4 o;uniform sampler2D ink,grow;uniform float t,fade;
const vec3 brown=vec3(.169,.082,.055),rose=vec3(.70,.13,.20);
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float ease(float a,float b,float x){float s=clamp((x-a)/(b-a),0.,1.);return s*s*(3.-2.*s);}
void main(){
 vec2 P=q*vec2(700.,500.);
 // flowers: ink climbs from the foot of the stem; the outer blooms nod in the butterfly's wake
 float far=texture(grow,q,2.).r;
 float gust=ease(.45,.95,t)*(1.-ease(1.3,2.5,t));
 float free=smoothstep(12.,46.,abs(P.x-222.)-16.)*step(P.x,335.)*smoothstep(.1,.55,far);
 vec2 n=vec2(sin(t*8.5-far*5.),.5*cos(t*7.1-far*4.))*gust*free*vec2(5.,3.2)/vec2(700.,500.);
 vec2 u=q+n;vec4 g=texture(grow,u);float wob=(noise(P*.11)-.5)*.03;
 float front=mix(-.03,1.06,1.-pow(1.-clamp((t-.06)/2.05,0.,1.),1.35));
 float age=front-g.r-wob;
 float line=texture(ink,u).g*smoothstep(0.,.022,age);
 vec3 lineC=mix(rose,brown,max(smoothstep(.03,.34,age),ease(2.3,3.1,t)));
 // a wash of colour floods each petal just behind the line, then dries away
 float dry=1.-ease(2.55,3.3,t);vec4 soft=texture(grow,u,1.2);
 float flood=smoothstep(.03,.17,front-soft.r-(noise(P*.05)-.5)*.08)*dry;
 float petal=smoothstep(.25,.9,soft.g)*flood,leaf=smoothstep(.25,.9,soft.b)*flood;
 float grain=.82+.36*noise(P*.035+3.)-.1*noise(P*.4);
 vec3 petalC=mix(vec3(.975,.80,.80),vec3(.90,.47,.50),clamp(noise(P*.028)*1.1-.08,0.,1.));
 vec4 c=vec4(petalC,1.)*petal*.86*grain;c+=vec4(.66,.70,.55,1.)*leaf*.55*grain*(1.-c.a);c=min(c,vec4(1.));
 // letters: the foot sweeps out of the stem, then L and H rise like ink drawn up by the paper
 float o_,start,len;
 if(P.y>335.){o_=(P.x-281.)/102.;start=.42;len=.7;}
 else if(P.x<275.){float e=clamp((P.x-222.)/18.,-1.,1.);o_=(318.-P.y)/142.-.018*e*e;start=.56;len=.72;}
 else if(P.x>371.&&P.x<453.&&P.y>170.&&P.y<260.){o_=.52+(P.x-371.)/82.*.2;start=.92;len=.9;}   // the bar of the H runs out of the left stem to meet the right one
 else{float s=P.x<410.?353.:473.,e=clamp((P.x-s)/15.,-1.,1.);o_=(322.-P.y)/205.-.018*e*e;start=P.x<410.?.92:1.08;len=.9;}
 float rise=mix(-.06,1.4,ease(0.,1.,(t-start)/(len*1.18))),lead=rise-o_-(noise(P*.045)-.5)*.05;
 float letter=texture(ink,q).r*smoothstep(0.,.022,lead);
 vec3 letterC=mix(rose,brown,smoothstep(.0,.24,lead));
 // name: each letter settles into place, left to right
 float w=clamp((t-1.72-P.x/700.*.62)/.62,0.,1.);w=1.-pow(1.-w,3.);
 float name=P.y>425.?texture(ink,q-vec2(0.,(1.-w)*11./500.)).b*w:0.;
 c=mix(c,vec4(lineC,1.),line);c=mix(c,vec4(letterC,1.),letter);c=mix(c,vec4(brown,1.),name);
 o=c*fade;
}`;
const FLY_V=HEAD+`in vec2 p;uniform vec4 tile,place;uniform vec2 atlas,foot,at,view;uniform mat3 turn;uniform float k,flap,bend,side,kind,splay;out vec2 uv;out vec3 lit;out float span;
const vec2 A=vec2(.7385,.6743);                        // along the body, head to tail, as the logo has it
void main(){
 vec2 P=tile.xy+p*tile.zw;uv=(place.xy+p*tile.zw)/atlas;vec2 r=P-foot;float X=-dot(r,A),Y=dot(r,vec2(A.y,-A.x));
 vec3 L=vec3(X,Y,0.),N=vec3(0.,0.,side);span=clamp(Y/105.,0.,1.);
 vec2 s;
 if(kind<.5){ // a wing: hinged on the body, curving along its length as the air resists it
  float a=flap+bend*X/210.,c=bend/105.,y=max(Y,0.),b=a+c*y;
  float cy=abs(c)<1e-4?y*cos(a):(sin(b)-sin(a))/c,cz=abs(c)<1e-4?y*sin(a):(cos(a)-cos(b))/c;
  L=vec3(X,cy+min(Y,0.),cz*side);N=vec3(0.,-side*sin(b),cos(b));if(side<0.)N=vec3(0.,sin(b),-cos(b))*-1.;
  vec3 q=turn*L;float z=1./(1.-q.z*k/1500.);s=q.xy*k*z;
 }else if(kind<1.5){ // the body: always round, so its width faces the viewer
  vec3 c=turn*vec3(X,0.,0.),d=turn*vec3(1.,0.,0.),u=turn*vec3(0.,1.,0.);vec2 e=normalize(d.xy+vec2(1e-4,0.)),w=vec2(-e.y,e.x);w*=dot(w,u.xy)<0.?-1.:1.;
  s=(c.xy+w*Y)*k;
 }else{ // antennae: spread a little to each side of the head
  float y=Y+13.4;L=vec3(X,y*cos(splay)-13.4,y*sin(splay)*side);vec3 q=turn*L;s=q.xy*k;
 }
 lit=normalize(turn*N);
 vec2 pos=(at+vec2(s.x,-s.y))/view;gl_Position=vec4(pos.x*2.-1.,1.-pos.y*2.,0.,1.);
}`;
const FLY_F=HEAD+`in vec2 uv;in vec3 lit;in float span;out vec4 o;uniform sampler2D art;uniform float colour,kind,flat_,near,fade;uniform vec3 paper;
void main(){
 // a wing seen almost side-on: keep its picture sharp, or a blurred copy smears a line past its edge, and let the last sliver go
 vec2 gx=dFdx(uv),gy=dFdy(uv);float thin=kind<.5?abs(gx.x*gy.y-gx.y*gy.x)/max(max(dot(gx,gx),dot(gy,gy)),1e-12):1.,keep=min(1.,4.5*thin);
 vec4 a=textureGrad(art,uv,gx*keep,gy*keep)*smoothstep(.04,.16,thin);float ink=a.r,fill=a.g,edge=a.b;
 if(flat_>.5){o=vec4(0.,0.,0.,max(fill,ink));return;}
 vec3 brown=vec3(.169,.082,.055),c;
 if(kind<.5){
  float rim=1.-smoothstep(.5,.98,edge);
  vec3 wash=mix(vec3(.90,.33,.38),vec3(.985,.68,.645),smoothstep(.02,.55,span));wash=mix(wash,vec3(.995,.86,.80),smoothstep(.5,.95,span)*(1.-rim));
  wash=mix(wash,vec3(.68,.15,.23),rim*.52);
  // light from above: the upper face glows, the turned-away face lets a little light through
  float up=dot(normalize(lit),normalize(vec3(-.25,.62,.74)));float shade=.84+.20*abs(up)+.06*max(up,0.);float sheen=pow(max(abs(up),0.),9.)*.10;
  wash=wash*mix(shade,shade*.93,1.-near)+sheen;
  c=mix(paper,wash,colour);c=mix(c,mix(brown,vec3(.24,.06,.07),colour*.6),ink);
 }else if(kind<1.5){
  float round_=smoothstep(.35,1.,edge);vec3 fur=mix(vec3(.12,.055,.04),vec3(.36,.20,.14),round_*.8);fur*=.88+.12*sin(uv.x*460.+uv.y*300.);
  c=mix(mix(paper,brown,ink),fur,colour);
 }else c=brown;
 float alpha=max(fill,ink);o=vec4(min(c,vec3(1.)),1.)*alpha*fade;
}`;
const SHADE_F=HEAD+`in vec2 q;out vec4 o;uniform sampler2D art;uniform float soft,strength;
void main(){float s=0.;for(int i=0;i<24;i++){float a=float(i)*2.39996,r=sqrt((float(i)+.5)/24.);s+=texture(art,q+vec2(cos(a),sin(a))*r*soft,soft*22.).a;}o=vec4(.17,.08,.055,1.)*s/24.*strength;}`;
const TILES={atlas:[220,216],fore:[[480,8,90,130],[0,0]],hind:[[482,96,126,84],[92,0]],body:[[458,114,72,70],[92,86]],antA:[[426,64,48,72],[166,86]],antB:[[408,80,66,56],[92,158]]};
const PAPER=[247/255,246/255,244/255];

function painter(canvas,art){
 const gl=canvas.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:true,powerPreference:'low-power',failIfMajorPerformanceCaveat:true});if(!gl)return null;   // no graphics chip: no opening
 const program=(v,f)=>{const p=gl.createProgram();for(const [k,s] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const h=gl.createShader(k);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(h));gl.attachShader(p,h);}
  gl.bindAttribLocation(p,0,'p');gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));const u={};for(let i=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS)-1;i>=0;i--){const n=gl.getActiveUniform(p,i).name;u[n]=gl.getUniformLocation(p,n);}return {p,u};};
 const logo=program(LOGO_V,LOGO_F),fly=program(FLY_V,FLY_F),shade=program(LOGO_V,SHADE_F);
 const texture=(img,edge)=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);return t;};
 const ink=texture(art.ink),grow=texture(art.growth),wings=texture(art.butterfly);
 // one grid does for every part
 const G=22,pts=[],idx=[];for(let y=0;y<=G;y++)for(let x=0;x<=G;x++)pts.push(x/G,y/G);for(let y=0;y<G;y++)for(let x=0;x<G;x++){const i=y*(G+1)+x;idx.push(i,i+1,i+G+1,i+1,i+G+2,i+G+1);}
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(pts),gl.STATIC_DRAW);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(idx),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
 const draw=()=>gl.drawElements(gl.TRIANGLES,idx.length,gl.UNSIGNED_SHORT,0);
 const SH=256,cast=gl.createTexture(),frame=gl.createFramebuffer();gl.bindTexture(gl.TEXTURE_2D,cast);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,SH,SH,0,gl.RGBA,gl.UNSIGNED_BYTE,null);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
 gl.bindFramebuffer(gl.FRAMEBUFFER,frame);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,cast,0);gl.bindFramebuffer(gl.FRAMEBUFFER,null);
 gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
 let vw=1,vh=1,scale=1,ox=0,oy=0,flight=null;
 const bind=(unit,t)=>{gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,t);};
 function measure(){
  const dpr=Math.min(devicePixelRatio||1,2);vw=canvas.clientWidth||innerWidth;vh=canvas.clientHeight||innerHeight;
  const w=Math.round(vw*dpr),h=Math.round(vh*dpr);if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
  const wide=Math.min(vw*.8,vh*.86,600);scale=wide/W;ox=(vw-wide)/2-wide*.012;oy=(vh-H*scale)/2-vh*.015;
  flight=plan({left:-ox/scale,right:(vw-ox)/scale,top:-oy/scale,bottom:(vh-oy)/scale});
 }
 function turning(f){
  // local (forward, up, side) -> screen (right, up, towards the viewer)
  const y=f.yaw*rad,p=f.pitch*rad,r=f.roll*rad,e=f.above*rad,cr=Math.cos(r),sr=Math.sin(r),cp=Math.cos(p),sp=Math.sin(p),cy=Math.cos(y),sy=Math.sin(y),ce=Math.cos(e),se=Math.sin(e);
  const one=v=>{const Y=v[1]*cr-v[2]*sr,Z=v[1]*sr+v[2]*cr,L=v[0]*cp-Y*sp,U=v[0]*sp+Y*cp,L2=L*cy+Z*sy,Z2=-L*sy+Z*cy;return [-L2,U*ce-Z2*se,U*se+Z2*ce];};
  return [one([1,0,0]),one([0,1,0]),one([0,0,1])];
 }
 function insect(f,at,k,view,flat,fade){
  const m=turning(f),u=fly.u;gl.useProgram(fly.p);bind(0,wings);gl.uniform1i(u.art,0);gl.uniformMatrix3fv(u.turn,false,m.flat());gl.uniform2fv(u.atlas,TILES.atlas);gl.uniform2fv(u.foot,PERCH);gl.uniform2fv(u.at,at);gl.uniform2fv(u.view,view);gl.uniform1f(u.k,k);gl.uniform1f(u.colour,f.colour);gl.uniform1f(u.flat_,flat?1:0);gl.uniform1f(u.fade,fade);gl.uniform3fv(u.paper,PAPER);
  const part=(name,kind,side,flap=0,rate=0,near=1,splay=0)=>{const [t,p]=TILES[name];gl.uniform4f(u.tile,...t);gl.uniform4f(u.place,p[0],p[1],0,0);gl.uniform1f(u.kind,kind);gl.uniform1f(u.side,side);gl.uniform1f(u.flap,flap*rad);gl.uniform1f(u.bend,clamp(-rate*(name==='fore'?.030:.024),-46,46)*rad);gl.uniform1f(u.near,near);gl.uniform1f(u.splay,splay);draw();};
  const nearSide=m[2][2]>=0?1:-1,spread=(clamp(f.above/30)*.62+f.feel*.05)+Math.abs(f.yaw%180)/90*.0;
  const pair=(side,near)=>{part('hind',0,side,f.hind,f.hindRate,near);part('fore',0,side,f.fore,f.foreRate,near);};
  pair(-nearSide,0);part('antA',2,-nearSide,0,0,1,spread);part('body',1,1);part('antB',2,nearSide,0,0,1,spread);pair(nearSide,1);
 }
 function render(t,opt={}){
  if(!flight)measure();
  const f=flight(t),at=[ox+f.x*scale,oy+f.y*scale],k=f.k*scale,logoFade=opt.logoFade??1,flyFade=opt.flyFade??1;
  const casting=f.height>.01&&t<LAND&&!opt.flat;
  if(casting){gl.bindFramebuffer(gl.FRAMEBUFFER,frame);gl.viewport(0,0,SH,SH);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);insect(f,[180,180],1,[360,360],true,1);gl.bindFramebuffer(gl.FRAMEBUFFER,null);bind(0,cast);gl.generateMipmap(gl.TEXTURE_2D);}
  gl.viewport(0,0,canvas.width,canvas.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
  const page=()=>{if(logoFade<=0)return;gl.useProgram(logo.p);bind(0,ink);bind(1,grow);gl.uniform1i(logo.u.ink,0);gl.uniform1i(logo.u.grow,1);gl.uniform1f(logo.u.t,t);gl.uniform1f(logo.u.fade,logoFade);gl.uniform4f(logo.u.box,ox/vw*2-1,1-oy/vh*2,W*scale/vw*2,-H*scale/vh*2);draw();
   if(casting){const h=f.height,r=360*k/2,cx=at[0]+(16+70*h)*scale,cy=at[1]+(22+150*h)*scale;gl.useProgram(shade.p);bind(0,cast);gl.uniform1i(shade.u.art,0);gl.uniform1f(shade.u.soft,.02+.075*h);gl.uniform1f(shade.u.strength,mix(.2,.09,h)*ease(0,.12,h));gl.uniform4f(shade.u.box,(cx-r)/vw*2-1,1-(cy+r)/vh*2,r*2/vw*2,r*2/vh*2);draw();}};
  if(f.behind){insect(f,at,k,[vw,vh],false,flyFade);page();}else{page();insect(f,at,k,[vw,vh],false,flyFade);}
 }
 return {measure,render,lost:()=>gl.isContextLost(),free(){gl.getExtension('WEBGL_lose_context')?.loseContext();}};
}

/* ---- the cover ---------------------------------------------------------------------------------------------------- */
function artwork(){
 const early=window.LHF_OPENING_ART||{},one=name=>{const img=early[name]||new Image();if(!img.src)img.src=ART+name+'.webp';return img.decode().then(()=>img);};
 return Promise.all(['ink','growth','butterfly'].map(one)).then(([ink,growth,butterfly])=>({ink,growth,butterfly}));
}
/* in full on every load of the home page, and on every reload of any page of the shop (Pawin, 30 December 2026). Never in
   the middle of an order or its tracking: there a reload is somebody in a hurry. index.html asks the same question. */
const reloaded=()=>{try{return performance.getEntriesByType('navigation')[0]?.type==='reload';}catch{return false;}};
const BUSY=/^\/(order|track|account|admin)(\/|$)/;
const uncover=()=>document.documentElement.classList.remove('lhf-opening');
let running=null,lastReport=null;
function safeFallback(){
 const main=document.querySelector('#main');if(!main||main.children.length)return;const e=(tag,c,text)=>{const n=document.createElement(tag);if(c)n.className=c;if(text)n.textContent=text;return n;};
 const box=e('section','lhf-opening-error'),retry=e('button','',tr('ลองอีกครั้ง','Try again')),line=e('a','','LINE @littlehouseflower');retry.type='button';retry.onclick=()=>location.reload();line.href='https://lin.ee/2RYsFwz';
 box.append(e('h1','','Little House Flower'),e('p','',tr('หน้าเว็บยังโหลดไม่เสร็จ ลองอีกครั้ง หรือทักร้านทาง LINE ได้เลยค่ะ','The page did not finish loading. Please try again, or message the shop on LINE.')),retry,line);main.append(box);
}
function start({mode}={}){
 if(running)return running;
 setTimeout(safeFallback,8000);
 const path=LHF.router.parse(location.hash).path,plays=path==='/'||(reloaded()&&!BUSY.test(path));
 if(!mode){if(matchMedia('(prefers-reduced-motion: reduce)').matches||!plays){uncover();return null;}mode='full';}
 const cover=document.createElement('div'),canvas=document.createElement('canvas'),skip=document.createElement('button');
 cover.className='lhf-cover';cover.setAttribute('role','dialog');cover.setAttribute('aria-modal','true');cover.setAttribute('aria-label','Little House Flower');cover.tabIndex=-1;
 canvas.setAttribute('aria-hidden','true');skip.type='button';skip.className='lhf-cover-skip';skip.textContent=tr('ข้าม','Skip');cover.append(canvas,skip);
 const others=[...document.body.children].map(el=>[el,el.inert]);others.forEach(([el])=>{el.inert=true;});document.body.append(cover);cover.focus({preventScroll:true});uncover();
 const state=running={mode,reason:null,startDelay:null,frames:0,worst:0};
 let brush=null,over=false,leaving=null,begun=null,raf=0,last=0,wait=0,lag=0;
 const from=mode==='short'?STILL:0,t0=performance.now();
 function release(){others.forEach(([el,was])=>{if(el.isConnected)el.inert=was;});cover.classList.add('is-leaving');cover.removeAttribute('aria-modal');cover.removeAttribute('role');cover.setAttribute('aria-hidden','true');skip.remove();events(false);}
 function done(){if(over)return;over=true;cancelAnimationFrame(raf);clearTimeout(wait);clearTimeout(limit);if(leaving===null)release();cover.remove();brush?.free();running=null;state.elapsed=performance.now()-t0;lastReport=state;document.dispatchEvent(new CustomEvent('lhf:intro-dismissed',{detail:state}));}
 function leave(reason){if(over||leaving!==null)return;state.reason=reason;leaving=performance.now();release();if(!brush||reason!=='finished'){cover.classList.add('is-skipped');setTimeout(done,260);}}
 /* the key, the wheel or the finger that reloaded the page is often still moving: it must not end what it started */
 const quit=e=>{if(performance.now()-t0<600&&(e.type!=='pointerdown')&&e.key!=='Escape')return;if(e.type==='keydown'&&(e.repeat||/^F\d+$/.test(e.key)||e.key==='Tab'||e.key==='Shift'||e.metaKey||e.ctrlKey||e.altKey))return;if(e.type==='keydown')e.preventDefault();leave('skipped');};
 const resized=()=>brush?.measure();
 function events(on){const f=on?'addEventListener':'removeEventListener';for(const n of ['pointerdown','keydown','wheel','touchmove'])window[f](n,quit,{passive:n!=='keydown'});window[f]('resize',resized);}
 events(true);
 function tick(now){
  if(over)return;
  if(document.hidden){last=0;raf=requestAnimationFrame(tick);return;}
  if(begun===null){begun=0;state.startDelay=now-t0;last=now;}
  const real=last?now-last:0,step=Math.min(real,50);last=now;begun+=step/1000;lag+=real-step;if(lag>LAG_MS&&leaving===null)return leave('slow');state.frames++;state.worst=Math.max(state.worst,step);   // a slow frame delays the flight, it never makes it jump
  const t=from+begun;
  if(t>=LEAVE&&leaving===null)leave('finished');
  if(brush.lost()){leave('context-lost');return done();}
  brush.render(t,{logoFade:1-ease(LEAVE+.1,LEAVE+.5,t),flyFade:1-ease(END-.3,END,t)});
  if(t>=END)return done();
  raf=requestAnimationFrame(tick);
 }
 wait=setTimeout(()=>{if(!brush)leave('art-late');},WAIT_MS);
 const limit=setTimeout(()=>{if(leaving===null)leave('too-long');else done();},LIMIT_MS[mode]);
 artwork().then(art=>{if(over||leaving!==null)return;const s=performance.now();brush=painter(canvas,art);if(!brush)return leave('no-webgl');clearTimeout(wait);if(performance.now()-s>LAG_MS)return leave('slow');brush.measure();raf=requestAnimationFrame(tick);}).catch(error=>{state.error=String(error?.message||error);if(local)console.warn('opening',error);leave('art-failed');});
 return state;
}
LHF.localIntro=()=>start(forced==='full'||forced==='short'||forced==='1'?{mode:forced==='short'?'short':'full'}:{});
// local inspection only: replay it, or draw a single moment of it on a canvas
LHF.logoIntro={LAND,STILL,LEAVE,END,artwork,painter,ease,replay:(mode='full')=>local?start({mode}):null,get report(){return lastReport;},get state(){return running;}};
})();
