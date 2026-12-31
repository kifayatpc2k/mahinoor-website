import{a as e,i as t,o as n}from"./index-Cpyi512Q.js";import{i as r,n as i,t as a}from"./tideglass-pin-gate-BM7aHoC1.js";var o=n(e(),1),s=Object.freeze({glassSize:100,glassTint:`#438d78`,sandColor:`#e6d4ad`,sunlight:100,speed:100}),c=[{key:`glassSize`,label:`Glass size`,min:65,max:135,editorCategory:`layout`},{key:`sunlight`,label:`Sunlight strength`,min:0,max:160,hint:`Adjust the traveling crest highlight and the refracted light in the shallows.`},{key:`speed`,label:`Drift speed`,min:0,max:200,hint:`Zero holds the incoming swells and sunlight. The pointer still stirs the water.`}].map(e=>Object.freeze({...e,type:`range`,unit:`%`,step:1,numberInput:!0})),l=[{key:`glassTint`,label:`Glass tint`},{key:`sandColor`,label:`Sand color`}].map(e=>Object.freeze({...e,type:`color`,editorCategory:`colors`}));function u(e){let t={...s};if(!e||typeof e!=`object`||Array.isArray(e))return t;for(let{key:n,min:r,max:i}of c){let a=e[n];if(typeof a!=`number`&&!(typeof a==`string`&&a.trim()))continue;let o=Number(a);Number.isFinite(o)&&(t[n]=Math.max(r,Math.min(i,Math.round(o))))}for(let{key:n}of l)typeof e[n]==`string`&&/^#[0-9a-f]{6}$/i.test(e[n])&&(t[n]=e[n].toLowerCase());return t}var d=Object.freeze({schemaVersion:1,templateId:`tideglass`,title:`Tideglass`,defaults:s,normalize:u,toRuntimeOptions:u,presets:Object.freeze([]),actions:Object.freeze([]),groups:Object.freeze([{id:`layout`,title:`Size & layout`,level:`simple`,fields:[c[0]]},{id:`colors`,title:`Colors`,level:`simple`,fields:l},{id:`water`,title:`Water & light`,level:`simple`,fields:c.slice(1)}])}),f=.405,p=.94,m=1.39,h=.64,g=16.75,_=1.34,v=Math.PI*2,y=e=>Math.max(0,Math.min(1,e));function b(e,t,n){let r=y((n-e)/(t-e));return r*r*(3-2*r)}var x=4.85,S={shoalFrom:3.5,shoalRate:.14,nearStart:.9,nearFull:3.4,farFull:9.5,farEnd:16.2,primary:.3,secondary:.085,chop:.03},C=4/(3*Math.PI);function w(e,t,n){let r=Math.max(0,S.shoalFrom-t),i=t-S.shoalRate*r*r,a=b(S.nearStart,S.nearFull,t)*(1-b(S.farFull,S.farEnd,t));if(a<=0)return 0;let o=v*n,s=.34*Math.sin(.43*e-.7)+.07*e,c=.5+.5*Math.cos(v*(i-s)/x+o),l=S.primary*(.78+.22*Math.sin(.31*e+1.3+Math.sin(o))),u=S.secondary*Math.sin(v*(.94*i+.34*e)/2.9+o+1.7),d=S.chop*Math.sin(v*(.9*i-.45*e)/1.37+2*o+.4);return a*(l*(c*Math.sqrt(c)-C)+u+d)}var T=`
float swellHeight(vec2 p, float phase) {
  float shoal = max(0., ${S.shoalFrom.toFixed(2)} - p.y);
  float run = p.y - ${S.shoalRate.toFixed(3)} * shoal * shoal;
  float envelope = smoothstep(${S.nearStart.toFixed(2)}, ${S.nearFull.toFixed(2)}, p.y)
    * (1. - smoothstep(${S.farFull.toFixed(2)}, ${S.farEnd.toFixed(2)}, p.y));
  if (envelope <= 0.) return 0.;
  float t = 6.28318530718 * phase;
  float bend = .34 * sin(.43 * p.x - .7) + .07 * p.x;
  float crest = .5 + .5 * cos(6.28318530718 * (run - bend) / ${x.toFixed(2)} + t);
  float primary = ${S.primary.toFixed(3)} * (.78 + .22 * sin(.31 * p.x + 1.3 + sin(t)));
  float secondary = ${S.secondary.toFixed(3)} * sin(6.28318530718 * (.94 * run + .34 * p.x) / 2.9 + t + 1.7);
  float chop = ${S.chop.toFixed(3)} * sin(6.28318530718 * (.9 * run - .45 * p.x) / 1.37 + 2. * t + .4);
  return envelope * (primary * (crest * sqrt(crest) - ${C.toFixed(6)}) + secondary + chop);
}`;function E(e){return b(.01,.3,e)}function D(e,t,n,r,i){return r?.active?(r.sample(e,t,i),i.level+w(e,t,n)*E(i.h)):w(e,t,n)}function ee(e,t,n,r){let i=(t-f)/p;if(!(i>0))return null;let a=(e-.5)*n/p,o=m/i;for(let e=0;e<3;e++)o=(m-w(a*o,o,r))/i;return o>=.85&&o<=14.1?{x:a*o,z:o}:null}var te=[{wide:[.285,.8],tall:[.5,.7],half:[.8,.59],crown:.21,turn:-.1,label:0,outline:[[-.95,-.35],[-.6,-.9],[.1,-1],[.8,-.75],[1,-.1],[.75,.7],[.05,1],[-.7,.8]]},{wide:[.505,.755],tall:[.57,.765],half:[.88,.65],crown:.25,turn:.06,label:1,outline:[[-1,-.1],[-.7,-.8],[-.05,-1],[.65,-.85],[1,-.25],[.9,.55],[.3,1],[-.5,.95],[-.95,.5]]},{wide:[.738,.79],tall:[.44,.845],half:[.82,.59],crown:.22,turn:.12,label:2,outline:[[-.9,-.6],[-.2,-1],[.6,-.9],[1,-.3],[.85,.5],[.3,1],[-.5,.9],[-1,.2]]},{wide:[.1,.965],tall:[.04,.955],half:[1,.55],crown:.3,turn:.2,label:-1,outline:[[-1,-.3],[-.5,-.95],[.3,-1],[.95,-.5],[1,.3],[.4,1],[-.4,.9],[-.95,.4]]},{wide:[.915,.935],tall:[.97,.93],half:[.9,.5],crown:.28,turn:-.25,label:-1,outline:[[-.85,-.7],[0,-1],[.8,-.8],[1,0],[.7,.8],[-.1,1],[-.8,.7],[-1,-.05]]}],O=(e,t,n)=>e+(t-e)*n,k=e=>Math.max(0,Math.min(1,e));function A(e,t){let n=e;for(let e=0;e<t;e++){let e=[];for(let t=0;t<n.length;t++){let[r,i]=n[t],[a,o]=n[(t+1)%n.length];e.push([.75*r+.25*a,.75*i+.25*o],[.25*r+.75*a,.25*i+.75*o])}n=e}return n}var j=128,M=2.4;function N(e){let t=A(e.outline,3),n=t.map(([e,n],r)=>{let[i,a]=t[(r+1)%t.length];return{x:e,y:n,dx:i-e,dy:a-n,length2:(i-e)**2+(a-n)**2}}),r=new Float32Array(16384);for(let e=0;e<j;e++){let t=(e/127-.5)*M;for(let i=0;i<j;i++){let a=(i/127-.5)*M,o=1/0,s=!1;for(let e of n){let n=a-e.x,r=t-e.y,i=k((n*e.dx+r*e.dy)/e.length2);o=Math.min(o,(n-i*e.dx)**2+(r-i*e.dy)**2),e.y>t!=e.y+e.dy>t&&n<r*e.dx/e.dy&&(s=!s)}r[e*j+i]=Math.sqrt(o)*(s?-1:1)}}return r}var ne;function P(e,t,n){let r=k(t/M+.5)*127,i=k(n/M+.5)*127,a=Math.min(126,Math.floor(r)),o=Math.min(126,Math.floor(i)),s=o*j+a;return O(O(e[s],e[s+1],r-a),O(e[s+j],e[s+j+1],r-a),i-o)}var re=.3;function F(e,t,n,r){let i=n-e.x,a=r-e.z,o=(i*e.cos+a*e.sin)/e.a,s=(a*e.cos-i*e.sin)/e.b;if(Math.abs(o)>1.15||Math.abs(s)>1.15)return 0;let c=k(-P(t,o,s)/re);if(c<=0)return 0;let l=Math.sqrt(1-(1-c)**2),u=1+.035*Math.sin(2.7*o+1.9*e.turn)*Math.cos(2.1*s-.6)*c;return e.crown*l*u}function ie(e,t){let n=b(.68,1.48,e),r=O(.5,1,n)*(t/100);return te.map(i=>{let a=O(i.tall[0],i.wide[0],n),o=O(i.tall[1],i.wide[1],n),s=i.crown*Math.sqrt(t/100)*O(.8,1,n),c=p*(m+h-.5*s)/(o-f);return{x:(a-.5)*e*c/p,z:c,a:i.half[0]*r,b:i.half[1]*r,cos:Math.cos(i.turn),sin:Math.sin(i.turn),turn:i.turn,crown:s,label:i.label}})}var I=Object.freeze({width:512,height:128,across:.84,along:.7});function L(e,t){e.width=I.width,e.height=3*I.height;let n=e.getContext(`2d`,{willReadFrequently:!0});if(!n)return null;n.clearRect(0,0,e.width,e.height),n.fillStyle=`#fff`,n.textAlign=`center`,n.textBaseline=`alphabetic`;for(let e=0;e<3;e++){let r=String(t[e]??``).trim().slice(0,14),i=70;n.font=`600 ${i}px "Helvetica Neue", Helvetica, Arial, sans-serif`;let a=r?n.measureText(r):null,o=a?.width??0,s=I.width-36;o>s&&(i*=s/o,n.font=`600 ${i}px "Helvetica Neue", Helvetica, Arial, sans-serif`,a=n.measureText(r));let c=(e+.5)*I.height;if(a){let e=a.actualBoundingBoxLeft??o/2,t=a.actualBoundingBoxRight??o/2,l=a.actualBoundingBoxAscent??i*.7,u=a.actualBoundingBoxDescent??i*.2,d=I.width/2+(e-t)/2,f=c+(l-u)/2;n.fillText(r,d,f,s)}}return n}var R=1024,z=512;function B(e,t,n=[],r=null){ne||=te.map(N);let i=ie(e,t.glassSize),a=1,o=1/0,s=0;for(let e of i){let t=1.2*Math.hypot(e.a,e.b);a=Math.max(a,Math.abs(e.x)+t),o=Math.min(o,e.z-t),s=Math.max(s,e.z+t)}o=Math.max(.3,o);let c=new Float32Array(R*z),l=2*a/R,u=(s-o)/z;for(let e=0;e<i.length;e++){let t=i[e],n=1.2*Math.hypot(t.a,t.b),r=Math.max(1,Math.floor((t.x-n+a)/l)),s=Math.min(1023,Math.ceil((t.x+n+a)/l)),d=Math.max(1,Math.floor((t.z-n-o)/u)),f=Math.min(511,Math.ceil((t.z+n-o)/u));for(let n=d;n<f;n++){let i=o+(n+.5)*u;for(let o=r;o<s;o++){let r=F(t,ne[e],-a+(o+.5)*l,i);r>c[n*R+o]&&(c[n*R+o]=r)}}}let d=r?L(r,n):null;return{aspect:e,stones:i,bed:{data:c,width:R,height:z,x0:-a,z0:o,x1:a,z1:s},labels:d?r:null,labelPixels:null,relief(e,t){let n=0;for(let r=0;r<i.length;r++)n=Math.max(n,F(i[r],ne[r],e,t));return n}}}function V(e){return[1,3,5].map(t=>parseInt(e.slice(t,t+2),16)/255)}var H=256,U=Math.PI*2,W;function ae(){if(W)return W;let e=90217,t=()=>(e=Math.imul(e,1664525)+1013904223>>>0,e/4294967296),n=[];for(let e=0;e<26;e++){let e=Math.round((t()-.5)*22),r=Math.round(3+t()*17)*(t()<.5?-1:1),i=Math.hypot(e,r);n.push({kx:e,ky:r,amount:1/i**1.15,shift:U*t()})}let r=[];for(let e=0;e<10;e++){let e=Math.round((t()-.5)*8),n=Math.round((t()-.5)*8);r.push({kx:e,ky:n,amount:1/(1+Math.hypot(e,n)),shift:U*t()})}let i=Array.from({length:121},()=>[t(),t()]),a=new Float32Array(H*H),o=new Float32Array(H*H),s=new Uint8Array(H*H*4),c=0,l=0;for(let e of r)l+=e.amount;for(let e=0;e<H;e++)for(let t=0;t<H;t++){let u=e*H+t,d=(t+.5)/H,f=(e+.5)/H,p=0,m=0;for(let e of n){let t=e.amount*Math.cos(U*(e.kx*d+e.ky*f)+e.shift);p+=e.kx*t,m+=e.ky*t}a[u]=p,o[u]=m,c=Math.max(c,Math.abs(p),Math.abs(m));let h=Math.floor(d*11),g=Math.floor(f*11),_=9,v=9;for(let e=-1;e<=1;e++)for(let t=-1;t<=1;t++){let n=(h+t+11)%11,[r,a]=i[(g+e+11)%11*11+n],o=Math.hypot((h+t+r)/11-d,(g+e+a)/11-f)*11;o<_?(v=_,_=o):o<v&&(v=o)}let y=1-Math.min(1,(v-_)/.22);s[4*u+2]=Math.round(255*y*y);let b=0;for(let e of r)b+=e.amount*Math.sin(U*(e.kx*d+e.ky*f)+e.shift);s[4*u+3]=Math.round(255*Math.max(0,Math.min(1,.5+.85*b/l)))}for(let e=0;e<H*H;e++)s[4*e]=Math.round(127.5+127.5*a[e]/c),s[4*e+1]=Math.round(127.5+127.5*o[e]/c);return W={width:H,height:H,data:s},W}function oe(e,t,n){let{data:r}=ae(),i=e*H-.5,a=t*H-.5,o=Math.floor(i),s=Math.floor(a),c=i-o,l=a-s,u=4*((s&255)*H+(o&255)),d=4*((s&255)*H+(o+1&255)),f=4*((s+1&255)*H+(o&255)),p=4*((s+1&255)*H+(o+1&255));for(let e=0;e<4;e++){let t=r[u+e]+(r[d+e]-r[u+e])*c,i=r[f+e]+(r[p+e]-r[f+e])*c;n[e]=(t+(i-t)*l)/255}return n}var se=9.81,ce=.028,G=.55,le=g,K=.8,ue=_-.06-K,de=2.6,fe=.85,pe=24,me=2.3,he=.5,ge=1.02,q=(e,t,n)=>Math.max(t,Math.min(n,e));function J(e,t,n){let r=q((n-e)/(t-e),0,1);return r*r*(3-2*r)}function _e(e,t,n,r,i,a,o,s){let c=Math.max(0,n-Math.max(0,t)),l=Math.max(0,r+Math.min(0,t)),u=.5*(c+l),d=.95+.17*Math.abs(e)/Math.max(.0225,u*u),f=q((e+a*u*i+o*Math.min(1,u/.14))/(1+s*d),-4.5*u,4.5*u);return f>0&&c===0||f<0&&l===0?0:f}function ve(e){return e<K?e:K+ue*(1-Math.exp((K-e)/ue))}function ye(e,t,n,r,i){let a=e[t]+r*(e[t+1]-e[t]);return a+i*(e[t+n]+r*(e[t+n+1]-e[t+n])-a)}var be=class{constructor(e,t){this.aspect=e,this.near=G,this.extent=Math.max(4,8.7*e+1.2),this.cols=q(Math.ceil(2*this.extent/.16),71,205),this.rows=65,this.dx=2*this.extent/(this.cols-1),this.dz=(le-G)/(this.rows-1);let n=1/(Math.sqrt(se*3.4)*Math.hypot(1/this.dx,1/this.dz));this.maxStep=Math.min(1/60,.9*(Math.hypot(n,ce)-ce));let r=this.rows*this.cols;if(this.bed=new Float32Array(r),this.bedX=new Float32Array(r),this.bedZ=new Float32Array(r),this.rest=new Float32Array(r).fill(h),this.bedPeak=0,t){for(let e=0;e<this.rows;e++)for(let n=0;n<this.cols;n++){let r=e*this.cols+n;this.bed[r]=t(n*this.dx-this.extent,G+e*this.dz),this.rest[r]=h-this.bed[r],this.bedPeak=Math.max(this.bedPeak,this.bed[r])}this.gradients(this.bed,this.bedX,this.bedZ)}this.depth=this.rest.slice(),this.restVolume=this.rest.reduce((e,t)=>e+t,0),this.normalX=new Float32Array(r),this.normalZ=new Float32Array(r),this.pressure=new Float32Array(r),this.shear=new Float32Array(r),this.axis=new Float32Array(this.rows),this.axisSpeed=new Float32Array(this.rows),this.width=new Float32Array(this.rows),this.wind=new Float32Array(this.rows),this.head=new Float32Array(r),this.fluxX=new Float32Array(r),this.fluxZ=new Float32Array(r),this.velocityX=new Float32Array(r),this.velocityZ=new Float32Array(r),this.advectedX=new Float32Array(r),this.advectedZ=new Float32Array(r),this.available=new Float32Array(r),this.foam=new Float32Array(r),this.nextFoam=new Float32Array(r),this.wetness=new Float32Array(r).fill(1),this.foamPeak=0,this.target=null,this.active=!1,this.strength=0,this.reach=0,this.time=0,this.sweep=0}aim(e){this.active||(this.slope=e.x/e.z,this.focus=e.z,this.reach=.65,this.newGust=!0),this.target=e,this.active=!0}release(){this.target=null}updatePressure(e,t){let n=this.target,r=t?1:1-Math.exp(-10*e);if(n){let i=q(Math.abs(n.x-this.slope*n.z)*1.5,0,1);this.sweep+=(i-this.sweep)*(t?1:1-Math.exp(-5*e)),this.slope+=(n.x/n.z-this.slope)*r,this.focus+=(n.z-this.focus)*r}this.strength+=(+!!n-this.strength)*(t?1:1-Math.exp(-(n?6.2:4.2)*e)),this.reach=t?le:Math.min(le,this.reach+6.7*e);let{cols:i,rows:a,dx:o,dz:s,focus:c,slope:l,pressure:u}=this,d=q(this.aspect*(.58+.049*c),.62,1.75);u.fill(0),this.shear.fill(0);for(let n=0;n<a;n++){let r=G+n*s,a=(1-J(this.reach*.63,this.reach+.2,Math.abs(r-c)))*(1-J(c+3.9,c+8.6,r))*(1-J(13.4,le,r)),f=l*(.72*r+.28*c)+.19*d*(Math.sin(r*.73+l)-Math.sin(c*.73+l));if(t||this.newGust)this.axis[n]=f,this.axisSpeed[n]=0;else{let t=13/(1+.4*Math.abs(r-c)),i=this.axis[n]-f,a=this.axisSpeed[n]+t*i,o=Math.exp(-t*e),s=f+(i+a*e)*o,l=q(s-this.axis[n],-2.6*e,de*e);this.axisSpeed[n]=Math.abs(s-this.axis[n])>de*e?l/e:(this.axisSpeed[n]-t*a*e)*o,this.axis[n]+=l}let p=this.axis[n],m=2.45*this.time-.79*Math.abs(r-c),h=d*(.99+.067*Math.sin(.9*r+l)+.1*Math.sin(m)),g=.96+.15*Math.sin(m-.7),_=this.strength*a*(g+.2*this.sweep);if(this.width[n]=h,this.wind[n]=_,_<1e-4)continue;let v=Math.max(0,Math.floor((p+this.extent-3.6*h)/o)),y=Math.min(i-1,Math.ceil((p+this.extent+3.6*h)/o)),b=.075*Math.sin(.77*r+1.38*this.time)+.09*q(this.axisSpeed[n]/3,-1,1);for(let e=v;e<=y;e++){let t=e*o-this.extent-p,r=Math.sign(t),a=Math.abs(t)/(h*(1+r*b)),s=Math.max(0,1-((a-1.42)/.75)**2);u[n*i+e]=_*(me*(1-J(.18,1.23,a))-he*s*s),this.shear[n*i+e]=r*ge*_*J(0,.78,a)*(1-J(1.42,2.5,a))}}this.newGust=!1}transportMomentum(e,t){let{cols:n,rows:r,depth:i,fluxX:a,fluxZ:o,velocityX:s,velocityZ:c,advectedX:l,advectedZ:u}=this;l.fill(0),u.fill(0);for(let e=0;e<r;e++)for(let t=0,r=e*n;t<n;t++,r++){let l=.5/Math.max(.09,i[r]);s[r]=q((a[r]+(t?a[r-1]:0))*l,-4.5,4.5),c[r]=q((o[r]+(e?o[r-n]:0))*l,-4.5,4.5)}for(let r=0;r<i.length;r++){if(a[r]){let t=a[r]*e,n=t>0?r:r+1,i=t*s[n],o=t*c[n];l[r]-=i,l[r+1]+=i,u[r]-=o,u[r+1]+=o}if(o[r]){let e=o[r]*t,i=e>0?r:r+n,a=e*s[i],d=e*c[i];l[r]-=a,l[r+n]+=a,u[r]-=d,u[r+n]+=d}}}step(e){let{cols:t,rows:n,depth:r,rest:i,bed:a,head:o,fluxX:s,fluxZ:c,available:l,pressure:u}=this,d=1/this.dx,f=1/this.dz,p=e*d,m=e*f;for(let e=0;e<n;e++)for(let n=0,a=e*t;n<t;n++,a++){let l=((n?s[a-1]:0)-s[a])*d+((e?c[a-t]:0)-c[a])*f;o[a]=r[a]-i[a]+u[a]+ce*l}this.transportMomentum(p,m);for(let i=0;i<n;i++)for(let u=0,d=i*t;u<t;u++,d++){if(u+1<t){let t=d+1,n=e*.5*(this.shear[d]+this.shear[t]);s[d]=_e(s[d]+.5*(this.advectedX[d]+this.advectedX[t]),a[t]-a[d],r[d],r[t],o[d]-o[t],p*se,n,e)}if(i+1<n){let n=d+t;c[d]=_e(c[d]+.5*(this.advectedZ[d]+this.advectedZ[n]),a[n]-a[d],r[d],r[n],o[d]-o[n],m*se,0,e)}let f=p*(Math.max(0,s[d])-Math.min(0,u?s[d-1]:0))+m*(Math.max(0,c[d])-Math.min(0,i?c[d-t]:0));l[d]=f>r[d]?r[d]/f:1}for(let e=0;e<r.length;e++){let n=s[e],r=c[e];n&&(s[e]*=l[n>0?e:e+1]),r&&(c[e]*=l[r>0?e:e+t])}let h=0,g=0;for(let e=0;e<n;e++)for(let n=0,a=e*t;n<t;n++,a++)r[a]=Math.max(0,r[a]+p*((n?s[a-1]:0)-s[a])+m*((e?c[a-t]:0)-c[a])),h=Math.max(h,Math.abs(r[a]-i[a])),g=Math.max(g,Math.abs(s[a]),Math.abs(c[a]));return Math.max(h,g*.65)}spill(e){let{cols:t,rows:n,depth:r,bed:i,head:a,foam:o}=this,s=!1;for(let t=0;t<r.length;t++){let n=i[t]+r[t]-h-fe;a[t]=n>0?Math.min(r[t],Math.min(1,pe*e)*n):0,n>0&&(s=!0)}if(s)for(let e=1;e<n-1;e++)for(let n=1,i=e*t+1;n<t-1;n++,i++){let e=a[i];e&&(r[i]-=e,r[i-1]+=.25*e,r[i+1]+=.25*e,r[i-t]+=.25*e,r[i+t]+=.25*e,o[i]=Math.min(1,o[i]+4*e))}}gradients(e,t,n){let{cols:r,rows:i}=this;for(let a=0;a<i;a++)for(let o=0,s=a*r;o<r;o++,s++)t[s]=o>0&&o<r-1?(e[s+1]-e[s-1])/(2*this.dx):0,n[s]=a>0&&a<i-1?(e[s+r]-e[s-r])/(2*this.dz):0}updateNormals(){for(let e=0;e<this.depth.length;e++)this.head[e]=this.depth[e]-this.rest[e];this.gradients(this.head,this.normalX,this.normalZ)}transportFoam(e,t=!1){let{cols:n,rows:r,dx:i,dz:a,depth:o,fluxX:s,fluxZ:c,shear:l,foam:u,nextFoam:d}=this,f=Math.exp(-.98*e),p=Math.exp(-.7*e),m=0;for(let h=0;h<r;h++)for(let g=0,_=h*n;g<n;g++,_++){let v=o[_];if(v>.025?this.wetness[_]=1:this.wetness[_]=t?J(0,.025,v):Math.max(J(0,.025,v),this.wetness[_]*p),v<.012){d[_]=0;continue}let y=g?s[_-1]:0,b=h?c[_-n]:0,x=Math.abs(this.normalX[_])+.35*Math.abs(this.normalZ[_]),S=Math.abs(l[_]),C=(y-s[_])/i+(b-c[_])/a,w=.5/Math.max(.13,v),T=(s[_]+y)*w,E=(c[_]+b)*w,D=S+Math.abs(T)+Math.abs(E),ee=S*J(.16,.73,v-this.rest[_])*(.3+.7*J(.1,1.15,Math.abs(T)+Math.abs(E)+Math.max(0,C)))*(.6+.4*J(.11,1.1,x)),te=J(.15,1.05,x)*(1-J(.14,.62,v))*J(.03,.32,D),O=J(.07,.52,T*this.bedX[_]+E*this.bedZ[_])*(1-J(.16,.46,v)),k=(3.2*ee+2.4*te+1.65*J(.24,1.55,C)+3.6*O)*J(.012,.08,v),A;if(t)A=k/(k+.98);else{let t=q(T+.94*l[_],-4,4),o=q(E,-3,3),s=q(g-t*e/i,0,n-1.001),c=q(h-o*e/a,0,r-1.001),d=Math.floor(s),p=Math.floor(c),m=p*n+d,v=s-d,y=c-p,b=u[m]+v*(u[m+1]-u[m]),x=f*(b+(u[m+n]+v*(u[m+n+1]-u[m+n])-b)*y);A=x+(1-x)*Math.min(1,e*k)}d[_]=A,m=Math.max(m,A)}this.foam=d,this.nextFoam=u,this.foamPeak=m}splash(e,t,n){let r=(e+this.extent)/this.dx,i=(t-G)/this.dz,a=Math.floor(r),o=Math.floor(i);if(!(a<0||a+1>=this.cols||o<0||o+1>=this.rows))for(let e=o;e<=o+1;e++)for(let t=a;t<=a+1;t++){let a=e*this.cols+t;if(this.depth[a]<.03)continue;let o=(1-Math.abs(r-t))*(1-Math.abs(i-e));this.foam[a]+=(1-this.foam[a])*n*o,this.foamPeak=Math.max(this.foamPeak,this.foam[a])}}advance(e){if(!this.active||e<=0)return;let t=Math.min(e,.12);this.time+=t,this.updatePressure(t,!1);let n=Math.ceil(t/this.maxStep),r=0;for(let e=0;e<n;e++)r=this.step(t/n);if(this.spill(t),!this.target&&this.strength<.003&&r<.07){if(r<.005&&this.foamPeak<.018){this.reset();return}let e=Math.exp(-1.75*t);for(let t=0;t<this.depth.length;t++)this.depth[t]=this.rest[t]+(this.depth[t]-this.rest[t])*e,this.fluxX[t]*=e,this.fluxZ[t]*=e}this.updateNormals(),this.transportFoam(t)}settleStill(){if(!this.target){this.reset();return}this.updatePressure(0,!0);let e=0,t=2*h;for(let n=0;n<15;n++){let n=(e+t)*.5,r=0;for(let e=0;e<this.depth.length;e++)r+=Math.max(0,n-this.pressure[e]-this.bed[e]);r<this.restVolume?e=n:t=n}let n=(e+t)*.5;for(let e=0;e<this.depth.length;e++)this.depth[e]=Math.max(0,n-this.pressure[e]-this.bed[e]);this.fluxX.fill(0),this.fluxZ.fill(0),this.updateNormals(),this.transportFoam(0,!0)}reset(){this.depth.set(this.rest),this.wetness.fill(1),this.normalX.fill(0),this.normalZ.fill(0),this.foam.fill(0),this.foamPeak=0,this.fluxX.fill(0),this.fluxZ.fill(0),this.target=null,this.active=!1,this.strength=0,this.reach=0,this.time=0,this.sweep=0}emitter(e){let t=q(Math.round((e-G)/this.dz),0,this.rows-1);return{axis:this.axis[t],width:this.width[t],wind:this.wind[t]}}bedAt(e,t){let n=(e+this.extent)/this.dx,r=(t-G)/this.dz;if(n<0||r<0||n>=this.cols-1||r>=this.rows-1)return 0;let i=Math.floor(n),a=Math.floor(r);return ye(this.bed,a*this.cols+i,this.cols,n-i,r-a)}sample(e,t,n){n.dx=0,n.dz=0,n.foam=0,n.wetness=1;let r=(e+this.extent)/this.dx,i=(t-G)/this.dz;if(!this.active||r<0||i<0||r>=this.cols-1||i>=this.rows-1){n.bed=r<0||i<0||r>=this.cols-1||i>=this.rows-1?0:this.bedAt(e,t),n.h=h-n.bed,n.level=0;return}let a=Math.floor(r),o=Math.floor(i),s=r-a,c=i-o,l=a+o*this.cols;n.bed=ye(this.bed,l,this.cols,s,c),n.h=ye(this.depth,l,this.cols,s,c),n.level=n.bed+n.h-h,n.dx=ye(this.normalX,l,this.cols,s,c),n.dz=ye(this.normalZ,l,this.cols,s,c),n.foam=ye(this.foam,l,this.cols,s,c),n.wetness=ye(this.wetness,l,this.cols,s,c)}pack(e,t){let{cols:n,rows:r,depth:i,bed:a,foam:o,wetness:s,fluxX:c,fluxZ:l,shear:u,wind:d}=this;for(let f=0,p=0;f<r;f++)for(let r=0;r<n;r++,p++){let m=i[p],g=4*p;e[g]=ve(a[p]+m-h),e[g+1]=m,e[g+2]=o[p],e[g+3]=s[p];let _=.5/Math.max(.13,m);t[g]=m<.012?0:q((c[p]+(r?c[p-1]:0))*_+.6*u[p],-4,4),t[g+1]=m<.012?0:q((l[p]+(f?l[p-n]:0))*_,-4,4),t[g+2]=Math.min(1,Math.abs(u[p])+.35*d[f]*(m>.05)),t[g+3]=0}}disturbed(e){let{cols:t,rows:n,depth:r,rest:i,wetness:a,foam:o}=this,s=t,c=-1,l=n,u=-1;for(let e=0,d=0;e<n;e++)for(let n=0;n<t;n++,d++)(Math.abs(r[d]-i[d])>.02||a[d]<.995||o[d]>.02)&&(n<s&&(s=n),n>c&&(c=n),e<l&&(l=e),e>u&&(u=e));return c<0?!1:(e[0]=(s-1.5)*this.dx-this.extent,e[1]=G+(l-1.5)*this.dz,e[2]=(c+1.5)*this.dx-this.extent,e[3]=G+(u+1.5)*this.dz,!0)}},xe=380,Se=(e,t,n)=>Math.max(t,Math.min(n,e)),Ce=class{constructor(){this.drops=[],this.sample={},this.carry=0,this.seed=16427,this.side=1}random(){return this.seed=Math.imul(this.seed,1664525)+1013904223>>>0,this.seed/4294967296}emit(e,t){this.side=-this.side;let n=Math.min(5.8,e.reach*.83),r=this.random()<.3,i=r?1.67+1.18*this.random():1.12+.55*this.random(),a=e.focus,o,s=-1/0;for(let c=0;c<3;c++){let c=Se(e.focus+(this.random()+this.random()-1)*n,2.15,13),l=e.emitter(c),u=(D(l.axis+this.side*l.width*i,c,t,e,this.sample)-m)/c+(r?.18:.08)*this.random();u>s&&(s=u,a=c,o=l)}if(o.wind<.12)return;let c=2+Math.floor(4*this.random());for(let n=0;n<c&&this.drops.length<xe;n++){let n=a+(this.random()-.5)*.18,s=o.axis+this.side*o.width*(i+(this.random()-.5)*.15),c=D(s,n,t,e,this.sample);if(this.sample.h<.16)continue;let l=this.random(),u=Se(this.side*this.sample.dx,0,2.5)*o.wind;this.drops.push({x:s,y:c+.025,z:n,vx:this.side*(1.25+1.7*o.wind+1.05*this.random()),vy:(r?.62:1.45)+1.65*this.random()+.55*o.wind+.82*u,vz:(this.random()-.57)*1.1,windX:this.side*(3.45+2.2*o.wind+.75*this.random()),updraft:u,size:.007+.012*this.random()+.009*l,age:0,life:.53+.64*this.random(),mist:l})}}advance(e,t,n){let r=Math.min(e,.12);if(r<=0)return;if(t.target){let e=.8+.24*Math.sin(t.time*4.5);for(this.carry+=r*t.strength*(77+32*t.sweep)*e;this.carry>=1;)this.carry--,this.emit(t,n)}else this.carry=0;let i=0;for(let e of this.drops){if(e.age+=r,e.age>=e.life)continue;let a=1.55+3.15*e.mist,o=(1-Math.exp(-a*r))/a,s=e.updraft*Math.exp(-e.age*6)-9.81/a;if(e.x+=e.windX*r+(e.vx-e.windX)*o,e.y+=s*r+(e.vy-s)*o,e.z+=e.vz*o,e.vx+=(e.windX-e.vx)*a*o,e.vy+=(s-e.vy)*a*o,e.vz*=1-a*o,e.y<=D(e.x,e.z,n,t,this.sample)){t.splash(e.x,e.z,Math.min(.42,e.size*(5+3*Math.abs(e.vy))));continue}this.drops[i++]=e}this.drops.length=i}clear(){this.drops.length=0,this.carry=0}},we=`#version 300 es
precision highp float;
in vec3 position;
in vec3 velocity;
in vec3 drop;
uniform vec2 pixels;
uniform vec4 bayRect;
uniform sampler2D surfaceMap;
out vec2 uv;
out vec2 material;
vec2 project(vec3 p) {
  return vec2(.5 + ${p} * p.x * pixels.y / (p.z * pixels.x), ${f} + ${p} * (${m} - p.y) / p.z);
}
void main() {
  uv = vec2((gl_VertexID & 1) == 0 ? -1. : 1., (gl_VertexID & 2) == 0 ? -1. : 1.);
  // A drop behind a nearer bank is hidden by it.
  float seen = 1.;
  for (int i = 0; i < 4; i++) {
    float along = .3 + .2 * float(i);
    vec2 ground = position.xz * along;
    float level = textureLod(surfaceMap, (ground - bayRect.xy) * bayRect.zw, 0.).r;
    if (level > ${m} + (position.y - ${m}) * along + .03) seen = 0.;
  }
  material = vec2(drop.y, drop.z * seen);
  vec2 head = project(position);
  vec2 stroke = (head - project(position - velocity * mix(.02, .075, drop.y * drop.y))) * pixels;
  float lengthPx = length(stroke);
  vec2 axis = lengthPx > .01 ? stroke / lengthPx : vec2(1., 0.);
  float scale = pixels.y / 540.;
  // The finest drops hang as a veil; heavier ones fly as short streaks.
  float veil = smoothstep(.6, 1., drop.y);
  float radius = clamp(drop.x * pixels.y * ${p} / position.z, .7 * scale, 3.2 * scale) * mix(1., 3.4, veil);
  float halfLength = radius + min(20. * scale, lengthPx * .46);
  vec2 offset = axis * halfLength * uv.x + vec2(-axis.y, axis.x) * radius * uv.y;
  vec2 point = head + offset / pixels;
  gl_Position = vec4(2. * point.x - 1., 1. - 2. * point.y, 0., 1.);
}`,Te=`#version 300 es
precision mediump float;
in vec2 uv;
in vec2 material;
uniform float sunlight;
out vec4 color;
void main() {
  float r = dot(uv, uv);
  if (r >= 1.) discard;
  float veil = smoothstep(.6, 1., material.x);
  float edge = (1. - smoothstep(mix(.2, 0., veil), 1., r)) * (.6 + .4 * smoothstep(-1., .65, uv.x));
  float glint = .35 + .65 * smoothstep(-.58, .72, uv.x - .55 * uv.y);
  vec3 water = mix(vec3(.62, .84, .86), vec3(1., .96, .86), glint * clamp(.4 + .5 * sunlight, 0., 1.));
  color = vec4(water, edge * material.y * mix(.9, .2, veil));
}`;function Ee(e){let t=e.createProgram(),n=e.createVertexArray(),r=e.createBuffer(),i=[],a=new Float32Array(xe*9);function o(){for(let t of i)e.deleteShader(t);e.deleteVertexArray(n),e.deleteBuffer(r),e.deleteProgram(t)}try{for(let[n,r]of[[e.VERTEX_SHADER,we],[e.FRAGMENT_SHADER,Te]]){let a=e.createShader(n);i.push(a),e.shaderSource(a,r),e.compileShader(a),e.attachShader(t,a)}if(e.linkProgram(t),!e.getProgramParameter(t,e.LINK_STATUS))throw Error(e.getProgramInfoLog(t)||i.map(t=>e.getShaderInfoLog(t)).join(`
`));e.bindVertexArray(n),e.bindBuffer(e.ARRAY_BUFFER,r),e.bufferData(e.ARRAY_BUFFER,a.byteLength,e.DYNAMIC_DRAW);for(let[n,r]of[`position`,`velocity`,`drop`].entries()){let i=e.getAttribLocation(t,r);e.enableVertexAttribArray(i),e.vertexAttribPointer(i,3,e.FLOAT,!1,36,12*n),e.vertexAttribDivisor(i,1)}e.bindVertexArray(null);let s=e.getUniformLocation(t,`pixels`),c=e.getUniformLocation(t,`bayRect`),l=e.getUniformLocation(t,`sunlight`),u=e.getUniformLocation(t,`surfaceMap`);return{draw(i,o,d){let f=i?.drops.length||0;if(!f)return;let p=0;for(let e of i.drops)a[p++]=e.x,a[p++]=e.y,a[p++]=e.z,a[p++]=e.vx,a[p++]=e.vy,a[p++]=e.vz,a[p++]=e.size,a[p++]=e.mist,a[p++]=Math.min(1,e.age*19,(e.life-e.age)*5.2);e.useProgram(t),e.bindVertexArray(n),e.bindBuffer(e.ARRAY_BUFFER,r),e.bufferSubData(e.ARRAY_BUFFER,0,a,0,f*9),e.uniform2f(s,e.drawingBufferWidth,e.drawingBufferHeight),e.uniform4f(c,-o.extent-.5*o.dx,o.near-.5*o.dz,1/(o.cols*o.dx),1/(o.rows*o.dz)),e.uniform1f(l,d),e.uniform1i(u,0),e.enable(e.BLEND),e.blendFunc(e.SRC_ALPHA,e.ONE_MINUS_SRC_ALPHA),e.drawArraysInstanced(e.TRIANGLE_STRIP,0,4,f),e.disable(e.BLEND),e.bindVertexArray(null)},dispose:o}}catch(t){throw e.bindVertexArray(null),o(),t}}var De=.3;function Oe(e){let t=.19999999999999996*e/p,n=(f-De)/p,r=Math.hypot(t,n,1);return[t/r,n/r,1/r]}var Y=e=>Number(e).toFixed(5),X=e=>`vec3(${e.map(Y).join(`, `)})`,Z=Object.freeze({absorb:[.4,.075,.11],body:[.008,.14,.16],sun:[1,.62,.3],dome:[.58,.64,.7],horizon:[.96,.62,.38],middle:[.2,.4,.56],zenith:[.035,.13,.27],haze:[.86,.6,.42],chalk:[.8,.84,.8],frost:[.7,.82,.78]}),ke=`#version 300 es
void main() {
  vec2 corner = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(corner * 2. - 1., 0., 1.);
}`,Ae=`#version 300 es
precision highp float;
precision highp sampler2D;
uniform vec2 pixels;
uniform float aspect;
uniform float phase;
uniform float flow;
uniform float sunlight;
uniform float parted;
uniform vec3 sunDir;
uniform vec3 glassTint;
uniform vec3 sandTint;
uniform vec4 zone;
uniform vec4 bayRect;
uniform vec4 bedRect;
uniform vec2 bayCells;
uniform sampler2D surfaceMap;
uniform sampler2D flowMap;
uniform sampler2D bedMap;
uniform sampler2D noiseMap;
uniform sampler2D labelMap;
uniform vec4 stones[5];
uniform vec4 stoneTurn[5];
out vec4 color;

const float EYE = ${Y(m)};
const float FOCAL = ${Y(p)};
const float HORIZON = ${Y(f)};
const float DEPTH = ${Y(h)};
const float FAR = ${Y(g)};
const float CEILING = ${Y(_)};
const float TAU = 6.28318530718;
const vec3 ABSORB = ${X(Z.absorb)};
const vec3 BODY = ${X(Z.body)};
const vec3 SUN = ${X(Z.sun)};
const vec3 DOME = ${X(Z.dome)};
${T}

vec3 skyAt(vec3 d) {
  float up = clamp(d.y, 0., 1.);
  vec3 horizon = ${X(Z.horizon)}, middle = ${X(Z.middle)}, zenith = ${X(Z.zenith)};
  vec3 c = mix(horizon, middle, smoothstep(0., .36, up));
  c = mix(c, zenith, smoothstep(.3, 1., up));
  float toSun = max(dot(d, sunDir), 0.);
  c += SUN * (.1 * pow(toSun, 10.) + .55 * pow(toSun, 300.)) * (.35 + .65 * sunlight);
  return c;
}
float sunDisc(vec3 d) {
  return smoothstep(.99982, .9999, dot(d, sunDir));
}

float reliefAt(vec2 p) {
  return texture(bedMap, (p - bedRect.xy) * bedRect.zw).r;
}
// The bay is solved on a coarse grid. A plain lookup is enough to find a
// crossing; a cubic blend of its cells gives the smooth surface that is drawn.
vec4 bayCoarse(vec2 p) {
  return texture(surfaceMap, (p - bayRect.xy) * bayRect.zw);
}
vec4 bayAt(vec2 p) {
  vec2 st = (p - bayRect.xy) * bayRect.zw * bayCells - .5;
  vec2 cell = floor(st), t = st - cell;
  vec2 w0 = (1. - t) * (1. - t) * (1. - t) / 6., w1 = (4. - 6. * t * t + 3. * t * t * t) / 6.;
  vec2 w3 = t * t * t / 6., w2 = 1. - w0 - w1 - w3;
  vec2 g0 = w0 + w1, g1 = w2 + w3;
  vec2 a = (cell + w1 / g0 - .5) / bayCells, b = (cell + w3 / g1 + 1.5) / bayCells;
  return (texture(surfaceMap, vec2(a.x, a.y)) * g0.x + texture(surfaceMap, vec2(b.x, a.y)) * g1.x) * g0.y
    + (texture(surfaceMap, vec2(a.x, b.y)) * g0.x + texture(surfaceMap, vec2(b.x, b.y)) * g1.x) * g1.y;
}
// The sand shelves away beyond the bay.
float sandAt(vec2 p) {
  return -DEPTH - .2 * max(0., p.y - 13.6);
}
float carry(float depth) {
  return smoothstep(.01, .3, depth);
}
float waterLevel(vec2 p) {
  vec4 s = bayAt(p);
  return s.r + swellHeight(p, phase) * carry(s.g);
}
// The first thing a descending ray meets: water where it stands, otherwise glass or sand.
float topOf(vec4 s, vec2 p, out float depth) {
  float bed = sandAt(p) + reliefAt(p);
  float top = s.r + swellHeight(p, phase) * carry(s.g);
  depth = s.g > .012 ? max(0., top - bed) : 0.;
  return depth > 0. ? top : bed;
}
float topAt(vec2 p, out float depth) {
  return topOf(bayAt(p), p, depth);
}
float topCoarse(vec2 p, out float depth) {
  return topOf(bayCoarse(p), p, depth);
}

// Light focused by the ruffled surface onto the bed.
float caustic(vec2 p) {
  vec2 q = mod(p * 1.15, TAU) - 250., i = q;
  float c = 1.;
  for (int n = 0; n < 3; n++) {
    float t = TAU * phase * (n == 0 ? -2. : n == 1 ? -1. : 1.) + float(n) * 1.7;
    i = q + vec2(cos(t - i.x) + sin(t + i.y), sin(t - i.y) + cos(t + i.x));
    c += 1. / length(vec2(q.x / (sin(i.x + t) / .0052), q.y / (cos(i.y + t) / .0052)));
  }
  c = 1.17 - pow(c / 3., 1.4);
  return pow(abs(c), 8.);
}

// Wind ruffles: two layers of the slope texture, drifting across each other.
vec2 ruffle(vec2 p, float lod) {
  vec2 a = textureLod(noiseMap, p * .31 + phase * vec2(1., -2.), lod).rg - .5;
  vec2 q = vec2(.83 * p.x - .56 * p.y, .56 * p.x + .83 * p.y);
  vec2 b = textureLod(noiseMap, q * .93 + phase * vec2(-2., 3.), lod + 1.6).rg - .5;
  return a + .7 * vec2(.83 * b.x + .56 * b.y, .83 * b.y - .56 * b.x);
}

// Low sun over a raised bank or a slab leaves the floor beyond it in shade.
float sunShade(vec3 q) {
  float shade = 0.;
  for (int i = 1; i <= 5; i++) {
    float s = .09 * float(i * i) + .08 * float(i);
    vec3 p = q + sunDir * s;
    float depth;
    float top = topCoarse(p.xz, depth);
    shade = max(shade, smoothstep(0., .1 + .09 * s, top - p.y));
  }
  return 1. - shade;
}

// The engraved symbol and caption of a menu slab. Returns its coverage and
// the slope of its cut edge.
float engravingAt(vec2 p, float foot, float footAlong, out vec2 bevel, out float piece) {
  bevel = vec2(0.);
  piece = 0.;
  for (int i = 0; i < 5; i++) {
    vec4 stone = stones[i], turn = stoneTurn[i];
    vec2 rel = p - stone.xy;
    vec2 local = vec2(rel.x * turn.x + rel.y * turn.y, rel.y * turn.x - rel.x * turn.y) / stone.zw;
    if (abs(local.x) > 1.15 || abs(local.y) > 1.15) continue;
    piece = float(i);
    if (turn.w < 0.) return 0.;
    vec2 cell = vec2(local.x / ${Y(2*I.across)} + .5, .5 - local.y / ${Y(2*I.along)});
    if (cell.x <= 0. || cell.x >= 1. || cell.y <= 0. || cell.y >= 1.) return 0.;
    vec2 texel = vec2(${Y(2*I.across)} * stone.z / ${Y(I.width)}, ${Y(2*I.along)} * stone.w / ${Y(I.height)});
    float lod = max(0., log2(max(foot / texel.x, footAlong / texel.y)) - .6);
    vec2 uv = vec2(cell.x, (turn.w + cell.y) / 3.);
    vec2 reach = vec2(1.5 / ${Y(I.width)}, 1.5 / ${Y(3*I.height)}) * exp2(lod);
    float mark = textureLod(labelMap, uv, lod).a;
    vec2 cut = vec2(
      textureLod(labelMap, uv + vec2(reach.x, 0.), lod).a - textureLod(labelMap, uv - vec2(reach.x, 0.), lod).a,
      textureLod(labelMap, uv - vec2(0., reach.y), lod).a - textureLod(labelMap, uv + vec2(0., reach.y), lod).a);
    bevel = vec2(cut.x * turn.x - cut.y * turn.y, cut.x * turn.y + cut.y * turn.x);
    return mark;
  }
  return 0.;
}

// Sand and sea glass. 'cover' is the depth of water above the point; 'wet' is
// how recently an exposed point was under water.
vec3 shadeBed(vec3 q, vec3 rd, float cover, float wet, float foot) {
  bool sunk = cover > 0.;
  float footAlong = foot * max(1., q.z / (EYE + DEPTH));
  float r = reliefAt(q.xz);
  float e = max(.012, 1.5 * foot);
  vec2 rise = vec2(reliefAt(q.xz + vec2(e, 0.)) - reliefAt(q.xz - vec2(e, 0.)),
    reliefAt(q.xz + vec2(0., e)) - reliefAt(q.xz - vec2(0., e))) / (2. * e);
  float glass = smoothstep(.002, .012, r);
  float lod = max(0., log2(330. * sqrt(foot * footAlong)));
  vec4 grain = textureLod(noiseMap, q.xz * 1.3, lod);
  vec4 speck = textureLod(noiseMap, q.xz * 5.7 + .31, lod + 2.1);

  // Sand: ripple marks about a hand apart, fading where they are finer than the pixels.
  float bend = .85 * q.x + .8 * grain.a + 1.1 * sin(.33 * q.x + .7 * q.z);
  float marks = (1. - smoothstep(.16, .7, 36. * footAlong / TAU * 2.)) * (.55 + .9 * grain.a);
  float wave = 36. * (q.z + .16 * sin(bend) + .1 * grain.a);
  vec2 sandSlope = marks * .24 * cos(wave) * vec2(.2 * cos(bend), 1.) + .1 * (speck.rg - .5);
  vec3 sandColor = sandTint * (.84 + .2 * grain.a + .1 * (speck.a - .5)) * (1. + .06 * marks * sin(wave));
  // A slab scours a shallow moat and shades the sand at its foot.
  float beside = max(max(reliefAt(q.xz + vec2(.09, .06)), reliefAt(q.xz + vec2(-.09, .06))),
    max(reliefAt(q.xz + vec2(.06, -.09)), reliefAt(q.xz + vec2(-.06, -.09))));
  float contact = 1. - .34 * (1. - glass) * smoothstep(0., .14, beside - r);
  sandColor *= mix(1., .5, wet * (1. - .35 * float(sunk)));

  // Glass: frosted and pale when dry, clear and dark when wet or under water.
  vec2 bevel;
  float piece;
  float mark = glass > .01 ? engravingAt(q.xz, foot, footAlong, bevel, piece) : 0.;
  vec3 tint = mix(glassTint, glassTint.gbr, .1 * sin(2.1 * piece + .4)) * (.9 + .2 * fract(.37 * piece));
  float wetGlass = sunk ? 1. : smoothstep(.12, .7, wet);
  vec3 clear = tint * (.8 + .2 * grain.a);
  vec3 frost = mix(tint, ${X(Z.frost)}, .36) * (.88 + .2 * speck.a);
  vec3 glassColor = mix(frost, clear, wetGlass);
  // The rim is thin enough to pass light from behind.
  float crown = max(.05, stoneTurn[int(piece)].z);
  float thin = 1. - smoothstep(.0, .8 * crown, r);
  glassColor += tint * thin * (.35 + .55 * sunlight) * mix(.5, 1., wetGlass);
  vec2 glassSlope = rise + mix(.1, .02, wetGlass) * (speck.rg - .5) + (sunk ? 0. : .5) * bevel;

  vec3 N = normalize(vec3(-mix(sandSlope, glassSlope, glass), 1.).xzy);
  vec3 albedo = mix(sandColor, glassColor, glass);
  float shadow = (!sunk && parted > .5) ? sunShade(q) : 1.;
  float toSun = max(dot(N, sunDir), 0.);
  vec3 sunLight = SUN * 3.1 * sunlight;
  vec3 light;
  if (sunk) {
    // Refraction steepens the low sun, and the surface focuses it into moving bands.
    vec3 fade = exp(-ABSORB * cover * 1.3);
    float bands = caustic(q.xz) * (1. - smoothstep(.5, 1.6, 2. * footAlong)) * smoothstep(.02, .3, cover);
    light = (DOME * (.62 + .3 * N.y) + sunLight * (.16 + .5 * toSun) * (.3 + 2.4 * bands)) * fade;
  } else {
    light = DOME * (.5 + .5 * N.y) + sunLight * toSun * shadow;
  }
  vec3 col = albedo * light * contact;

  vec3 R = reflect(rd, N);
  R.y = abs(R.y);
  vec3 mirror = skyAt(R);
  float cutEdge = clamp(2.4 * length(bevel), 0., 1.);
  if (!sunk && mark + cutEdge > .003) {
    // Chalk has settled in the cut. It shows once the water has left the face.
    col *= 1. - .55 * cutEdge * (1. - .7 * mark);
    col = mix(col, ${X(Z.chalk)} * light * mix(1., .8, wetGlass), mark);
  }

  if (!sunk) {
    // A wet surface carries a film that mirrors the sky and the sun.
    float gloss = mix(wet * .92, mix(.12, 1., wetGlass), glass);
    float facing = max(dot(N, -rd), 0.);
    float film = (.03 + .72 * pow(1. - facing, 5.)) * gloss;
    float glint = pow(max(dot(R, sunDir), 0.), mix(30., 520., gloss)) * mix(.4, 9., gloss);
    col = mix(col, mirror, film) + sunLight * glint * shadow * (.25 + .75 * gloss);
  }
  return col;
}

// Follow the refracted ray down to sand or glass, or out through the far side
// of a thin bank. 'path' is the length travelled through water.
vec3 underwater(vec3 P, vec3 T, float depth, float foot, out float path) {
  float stride = clamp(depth * .3, .025, .2);
  float s = 0., before = depth;
  vec3 q = P;
  int found = 0;
  for (int i = 0; i < 10; i++) {
    s += stride;
    q = P + T * s;
    float clearance = q.y - sandAt(q.xz) - reliefAt(q.xz);
    if (clearance <= 0.) {
      s -= stride * clearance / (clearance - before);
      q = P + T * s;
      found = 1;
      break;
    }
    before = clearance;
    if (parted > .5) {
      vec4 here = bayCoarse(q.xz);
      if (here.g < .012 || q.y > here.r + .05) {
        found = 2;
        break;
      }
    }
    stride *= 1.3;
  }
  path = s;
  vec3 body = BODY * (.45 + .55 * sunlight);
  vec3 seen = body;
  if (found == 1) seen = shadeBed(q, T, max(.001, P.y - q.y), 1., foot);
  else if (found == 2) {
    // Out through the far side: a rising ray leaves a thin crest into the sky,
    // a falling one comes out over the wet floor of the channel.
    vec3 floorColor = sandTint * (DOME * .6 + SUN * sunlight * .2) * .55;
    seen = mix(skyAt(normalize(vec3(T.x, .1 + .4 * abs(T.y), T.z))) * .8, floorColor, smoothstep(-.1, .1, -T.y));
  }
  return seen * exp(-ABSORB * s) + body * (1. - exp(-.42 * s));
}

float foamCover(vec2 p, float mass, float lod) {
  float raft = textureLod(noiseMap, p * .23 + .3, lod).a;
  float cells = textureLod(noiseMap, p * .85, lod).b;
  float small = textureLod(noiseMap, p * 2.4 + .37, lod + 1.2).b;
  float supply = mass + .7 * (raft - .5);
  float lace = smoothstep(.2, .5, supply), solid = smoothstep(.46, .86, supply);
  return clamp(lace * (1. - solid) * (.25 + .75 * max(cells, small)) + solid * (.78 + .22 * small), 0., 1.);
}

vec3 shadeWater(vec3 P, vec3 rd, float depth, float foot) {
  vec2 uv = (P.xz - bayRect.xy) * bayRect.zw;
  vec4 state = bayAt(P.xz);
  vec4 drift = texture(flowMap, uv);
  float e = max(.08, 2. * foot);
  vec2 slope = vec2(waterLevel(P.xz + vec2(e, 0.)) - waterLevel(P.xz - vec2(e, 0.)),
    waterLevel(P.xz + vec2(0., e)) - waterLevel(P.xz - vec2(0., e))) / (2. * e);
  float footAlong = foot * max(1., P.z / EYE);
  float lod = max(0., log2(79. * sqrt(foot * footAlong)));
  float wind = drift.b * parted;
  // A thin wedge of water lies along the sand; it has no steep face of its own.
  slope *= mix(1., smoothstep(.015, .2, depth), parted);
  vec2 fine = ruffle(P.xz, lod) * (.2 + .9 * wind) * smoothstep(0., .1, depth);
  vec3 N = normalize(vec3(-(slope.x + fine.x), 1., -(slope.y + fine.y)));
  // A visible point cannot face away from the eye.
  float turned = dot(N, -rd);
  if (turned < .04) N = normalize(N - rd * (.04 - turned));
  float facing = max(dot(N, -rd), 0.);
  // Thin water is too broken by the sand beneath it to hold a clear reflection.
  float fresnel = (.02 + .98 * pow(1. - facing, 5.)) * mix(1., .25 + .75 * smoothstep(.03, .35, depth), parted);
  vec3 R = reflect(rd, N);
  float downward = smoothstep(0., .3, -R.y);
  R.y = abs(R.y);
  // Ripples too fine to see smear the sun's image into a column of glitter.
  float across = R.x * sunDir.z - R.z * sunDir.x, above = R.y - sunDir.y;
  float calm = smoothstep(3., 34., P.z);
  float glitter = exp(-across * across / mix(.006, .0007, calm) - above * above / .035) * step(0., R.z);
  vec3 mirror = skyAt(R) + SUN * sunlight * (mix(1.6, 4.5, calm) * glitter + 22. * pow(max(dot(R, sunDir), 0.), 1100.));
  // A face turned downwards mirrors the wet floor of the channel, not the sky.
  mirror = mix(mirror, sandTint * DOME * .55, downward);
  float path;
  vec3 below = underwater(P, refract(rd, N, .75), depth, foot, path);
  vec3 col = mix(below, mirror, fresnel);
  // Sunlight carried through a raised, thin crest.
  float lift = smoothstep(.06, .55, P.y);
  col += vec3(.03, .46, .36) * lift * pow(max(dot(rd, sunDir), 0.), 3.) * (1. - fresnel) * sunlight;

  // Whitewater: the solver's bubbles ride the current; a fringe forms where thin water runs over sand.
  float mass = state.b * parted;
  float speed = length(drift.rg);
  mass = max(mass, parted * (1. - smoothstep(.0, .04, depth)) * smoothstep(.2, .9, speed) * .5
    * (1. - smoothstep(.002, .02, reliefAt(P.xz))));
  if (mass > .004) {
    float first = fract(.5 * flow), second = fract(.5 * flow + .5);
    float flod = max(0., log2(218. * sqrt(foot * footAlong)));
    float cover = mix(foamCover(P.xz - drift.rg * first * .8, mass, flod),
      foamCover(P.xz - drift.rg * second * .8, mass, flod), abs(2. * first - 1.));
    vec3 froth = vec3(.72, .8, .82) * DOME * 1.5 + SUN * sunlight * (.25 + .9 * max(dot(N, sunDir), 0.));
    col = mix(col, froth, cover);
  }
  return col;
}

void main() {
  vec2 uv = gl_FragCoord.xy / pixels;
  vec3 dir = vec3((uv.x - .5) * aspect / FOCAL, (uv.y - (1. - HORIZON)) / FOCAL, 1.);
  vec3 rd = normalize(dir);
  float drop = -dir.y;
  vec3 col;
  if (drop <= .0001) {
    col = skyAt(rd) + vec3(1., .93, .78) * sunDisc(rd) * 3.;
  } else {
    float z = EYE / drop;
    bool found = false;
    float nearest = 0.;
    if (parted > .5) {
      float from = max(max(.6, (EYE - CEILING) / drop), zone.y);
      float to = min(min((EYE + DEPTH) / drop, FAR + .5), zone.w);
      float xa = dir.x * from, xb = dir.x * to;
      if (from < to && max(xa, xb) > zone.x && min(xa, xb) < zone.z) {
        float depth;
        float growth = pow(to / from, 1. / 48.);
        float lo = from;
        float gap = EYE - drop * lo - topCoarse(vec2(dir.x * lo, lo), depth);
        if (gap > 0.) {
          nearest = to;
          float hi = lo, closest = 1e3, grazed = lo;
          for (int i = 0; i < 48; i++) {
            hi = lo * growth;
            gap = EYE - drop * hi - topCoarse(vec2(dir.x * hi, hi), depth);
            if (gap <= 0. && EYE - drop * hi - topAt(vec2(dir.x * hi, hi), depth) <= 0.) {
              found = true;
              break;
            }
            if (gap < closest) {
              closest = gap;
              grazed = hi;
            }
            lo = hi;
          }
          // A thin crest can pass between two samples. Look again where the ray came closest.
          if (!found && closest < .06 * grazed * (growth - 1.) + .02) {
            lo = grazed / growth;
            float span = (grazed * growth - lo) / 8.;
            for (int i = 0; i < 8; i++) {
              hi = lo + span;
              if (EYE - drop * hi - topAt(vec2(dir.x * hi, hi), depth) <= 0.) {
                found = true;
                break;
              }
              lo = hi;
            }
          }
          if (found) {
            for (int k = 0; k < 6; k++) {
              float mid = .5 * (lo + hi);
              if (EYE - drop * mid - topAt(vec2(dir.x * mid, mid), depth) > 0.) lo = mid;
              else hi = mid;
            }
            z = hi;
          }
        }
      }
    }
    if (!found) {
      // Open water: only the swell stands between the eye and the still surface.
      for (int i = 0; i < 3; i++) z = max(nearest, (EYE - swellHeight(vec2(dir.x * z, z), phase)) / drop);
    }
    vec3 P = vec3(dir.x * z, EYE - drop * z, z);
    float foot = z / (FOCAL * pixels.y);
    float depth;
    float top = topAt(P.xz, depth);
    if (depth > 0.) {
      col = shadeWater(vec3(P.x, top, P.z), rd, depth, foot);
      if (depth < .045 && parted > .5)
        col = mix(shadeBed(vec3(P.x, top - depth, P.z), rd, 0., 1., foot), col, smoothstep(.004, .045, depth));
    } else col = shadeBed(vec3(P.x, top, P.z), rd, 0., bayAt(P.xz).a, foot);
    // Dawn haze gathers towards the horizon.
    col = mix(col, ${X(Z.haze)}, (1. - exp(-.006 * z)) * .6);
  }
  color = vec4(sqrt(min(col, 1.)), 1.);
}`,je=`#version 300 es
precision highp float;
uniform sampler2D picture;
uniform vec2 texel;
out vec4 color;
float luma(vec3 c) {
  return dot(c, vec3(.299, .587, .114));
}
void main() {
  vec2 uv = gl_FragCoord.xy * texel;
  vec3 middle = texture(picture, uv).rgb;
  float nw = luma(texture(picture, uv + vec2(-1., 1.) * texel).rgb), ne = luma(texture(picture, uv + texel).rgb);
  float sw = luma(texture(picture, uv - texel).rgb), se = luma(texture(picture, uv + vec2(1., -1.) * texel).rgb);
  float m = luma(middle);
  float darkest = min(m, min(min(nw, ne), min(sw, se))), brightest = max(m, max(max(nw, ne), max(sw, se)));
  vec2 along = vec2(sw + se - nw - ne, nw + sw - ne - se);
  float shortest = min(abs(along.x), abs(along.y)) + max(.03125 * (nw + ne + sw + se), .0078125);
  along = clamp(along / shortest, -8., 8.) * texel;
  vec3 narrow = .5 * (texture(picture, uv - along / 6.).rgb + texture(picture, uv + along / 6.).rgb);
  vec3 wide = .5 * narrow + .25 * (texture(picture, uv - .5 * along).rgb + texture(picture, uv + .5 * along).rgb);
  float blended = luma(wide);
  color = vec4(blended < darkest || blended > brightest ? narrow : wide, 1.);
}`;function Me(e,t,n){let r=e.createShader(t);return e.shaderSource(r,n),e.compileShader(r),r}function Ne(e){let t=e.getContext(`webgl2`,{alpha:!1,antialias:!1,depth:!1,powerPreference:`low-power`});if(!t)return null;let n=t.createProgram(),r=t.createProgram(),i=t.createFramebuffer(),a=[],o=[],s;function c(){if(!t.isContextLost()){s?.dispose();for(let e of o)t.deleteTexture(e);for(let e of a)t.deleteShader(e);t.deleteFramebuffer(i),t.deleteProgram(n),t.deleteProgram(r)}}try{for(let[e,r]of[[t.VERTEX_SHADER,ke],[t.FRAGMENT_SHADER,Ae]]){let i=Me(t,e,r);a.push(i),t.attachShader(n,i)}if(t.linkProgram(n),!t.getProgramParameter(n,t.LINK_STATUS)){let e=a.map(e=>t.getShaderInfoLog(e)).join(`
`);throw Error(t.getProgramInfoLog(n)||e||`Could not link the water shader.`)}t.useProgram(n);let l=e=>t.getUniformLocation(n,e),u=Object.fromEntries([`pixels`,`aspect`,`phase`,`flow`,`sunlight`,`parted`,`sunDir`,`glassTint`,`sandTint`,`zone`,`bayRect`,`bedRect`,`bayCells`,`stones`,`stoneTurn`].map(e=>[e,l(e)]));function d(e,n,r,i){let a=t.createTexture();return o.push(a),t.activeTexture(t.TEXTURE0+e),t.bindTexture(t.TEXTURE_2D,a),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,r),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MAG_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_S,i),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_T,i),t.uniform1i(l(n),e),a}d(0,`surfaceMap`,t.LINEAR,t.CLAMP_TO_EDGE),d(1,`flowMap`,t.LINEAR,t.CLAMP_TO_EDGE),d(2,`bedMap`,t.LINEAR,t.CLAMP_TO_EDGE),d(3,`noiseMap`,t.LINEAR_MIPMAP_LINEAR,t.REPEAT);let f=ae();t.texImage2D(t.TEXTURE_2D,0,t.RGBA8,f.width,f.height,0,t.RGBA,t.UNSIGNED_BYTE,f.data),t.generateMipmap(t.TEXTURE_2D),d(4,`labelMap`,t.LINEAR_MIPMAP_LINEAR,t.CLAMP_TO_EDGE),t.texImage2D(t.TEXTURE_2D,0,t.RGBA8,1,1,0,t.RGBA,t.UNSIGNED_BYTE,new Uint8Array(4)),t.pixelStorei(t.UNPACK_ALIGNMENT,1),s=Ee(t);for(let[e,n]of[[t.VERTEX_SHADER,ke],[t.FRAGMENT_SHADER,je]]){let i=Me(t,e,n);a.push(i),t.attachShader(r,i)}if(t.linkProgram(r),!t.getProgramParameter(r,t.LINK_STATUS))throw Error(t.getProgramInfoLog(r)||`Could not link the smoothing shader.`);let p=t.createTexture();o.push(p),t.activeTexture(t.TEXTURE5),t.bindTexture(t.TEXTURE_2D,p),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MAG_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_S,t.CLAMP_TO_EDGE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_T,t.CLAMP_TO_EDGE),t.useProgram(r),t.uniform1i(t.getUniformLocation(r,`picture`),5);let m=t.getUniformLocation(r,`texel`);t.useProgram(n);let h=0,_=0;function v(){if(t.bindFramebuffer(t.FRAMEBUFFER,i),(h!==e.width||_!==e.height)&&(h=e.width,_=e.height,t.activeTexture(t.TEXTURE5),t.texImage2D(t.TEXTURE_2D,0,t.RGBA8,h,_,0,t.RGBA,t.UNSIGNED_BYTE,null),t.framebufferTexture2D(t.FRAMEBUFFER,t.COLOR_ATTACHMENT0,t.TEXTURE_2D,p,0),t.checkFramebufferStatus(t.FRAMEBUFFER)!==t.FRAMEBUFFER_COMPLETE))throw Error(`Could not create the picture target.`)}let y=null,b=0,x=0,S,C,w=!1,T=new Float32Array(4),E=new Float32Array(20),D=new Float32Array(20);function ee(e){(e.cols!==b||e.rows!==x)&&(b=e.cols,x=e.rows,S=new Float32Array(b*x*4),C=new Float32Array(b*x*4),w=!1),!(!e.active&&w)&&(e.pack(S,C),t.activeTexture(t.TEXTURE0),t.texImage2D(t.TEXTURE_2D,0,t.RGBA16F,b,x,0,t.RGBA,t.FLOAT,S),t.activeTexture(t.TEXTURE1),t.texImage2D(t.TEXTURE_2D,0,t.RGBA16F,b,x,0,t.RGBA,t.FLOAT,C),w=!e.active)}return{setScene(e){y=e;let{bed:r}=y;t.useProgram(n),t.activeTexture(t.TEXTURE2),t.texImage2D(t.TEXTURE_2D,0,t.R16F,r.width,r.height,0,t.RED,t.FLOAT,r.data),t.uniform4f(u.bedRect,r.x0,r.z0,1/(r.x1-r.x0),1/(r.z1-r.z0)),t.activeTexture(t.TEXTURE4),y.labels?t.texImage2D(t.TEXTURE_2D,0,t.RGBA8,t.RGBA,t.UNSIGNED_BYTE,y.labels):t.texImage2D(t.TEXTURE_2D,0,t.RGBA8,1,1,0,t.RGBA,t.UNSIGNED_BYTE,new Uint8Array(4)),t.generateMipmap(t.TEXTURE_2D),y.stones.forEach((e,t)=>{E.set([e.x,e.z,e.a,e.b],4*t),D.set([e.cos,e.sin,e.crown,e.label],4*t)}),t.uniform4fv(u.stones,E),t.uniform4fv(u.stoneTurn,D),w=!1},cost(n,r,i){let a=new Uint8Array(4);if(!y||!i||e.width<288||e.height<288)return 0;let o=e=>{let o=performance.now();for(let o=0;o<2;o++)this.draw(n,r,i,null,e),t.readPixels(0,0,1,1,t.RGBA,t.UNSIGNED_BYTE,a);return(performance.now()-o)/2};o(96);let s=o(96),c=o(288);return Math.max(0,c-s)/(73728/1e6)},draw(i,a,o,c,l=0){if(!y||!o)return;let d=e.width/e.height;t.useProgram(n),l?t.bindFramebuffer(t.FRAMEBUFFER,null):v(),ee(o);let f=o.active&&o.disturbed(T);l&&(T.set([-o.extent,o.near,o.extent,g]),f=!0),t.viewport(0,0,l||e.width,l||e.height),t.uniform2f(u.pixels,l||e.width,l||e.height),t.uniform1f(u.aspect,d),t.uniform1f(u.phase,i),t.uniform1f(u.flow,o.time),t.uniform1f(u.sunlight,a.sunlight/100),t.uniform1f(u.parted,+!!f),t.uniform3fv(u.sunDir,Oe(d)),t.uniform3fv(u.glassTint,V(a.glassTint).map(e=>e*e)),t.uniform3fv(u.sandTint,V(a.sandColor).map(e=>e*e)),t.uniform4fv(u.zone,T),t.uniform4f(u.bayRect,-o.extent-.5*o.dx,o.near-.5*o.dz,1/(b*o.dx),1/(x*o.dz)),t.uniform2f(u.bayCells,b,x),t.drawArrays(t.TRIANGLES,0,3),!l&&(s.draw(c,o,a.sunlight/100,d),t.bindFramebuffer(t.FRAMEBUFFER,null),t.useProgram(r),t.uniform2f(m,1/e.width,1/e.height),t.drawArrays(t.TRIANGLES,0,3))},dispose:c}}catch(e){throw c(),e}}var Pe=Math.PI*2,Fe=e=>Math.max(0,Math.min(1,e)),Q=(e,t,n)=>e+(t-e)*n;function Ie(e,t,n,r,i,a){let o=Fe(n),s=b(0,.36,o),c=b(.3,1,o),l=Math.max(0,t*i[0]+n*i[1]+r*i[2]),u=(.1*l**10+.55*l**300)*(.35+.65*a);for(let t=0;t<3;t++)e[t]=Q(Q(Z.horizon[t],Z.middle[t],s),Z.zenith[t],c)+Z.sun[t]*u;return e}function Le(e,t,n){let r=(e*1.15%Pe+Pe)%Pe-250,i=(t*1.15%Pe+Pe)%Pe-250,a=r,o=i,s=1;for(let e=0;e<3;e++){let t=Pe*n*(e===0?-2:e===1?-1:1)+e*1.7,c=r+Math.cos(t-a)+Math.sin(t+o),l=i+Math.sin(t-o)+Math.cos(t+a);a=c,o=l,s+=1/Math.hypot(r/(Math.sin(a+t)/.0052),i/(Math.cos(o+t)/.0052))}return Math.abs(1.17-(s/3)**1.4)**8}function Re(e,t,n,r,i){let{width:a,height:o}=e.canvas,s=a/o,c=e.createImageData(a,o),l=c.data,u=Oe(s),d=r.sunlight/100,v=V(r.glassTint).map(e=>e*e),y=V(r.sandColor).map(e=>e*e),x=new Float32Array(4),S=!!(i?.active&&i.disturbed(x)),{bed:C}=t;t.labels&&!t.labelPixels&&(t.labelPixels=t.labels.getContext(`2d`).getImageData(0,0,I.width,3*I.height).data);let T=t.labelPixels,D={},ee=[0,0,0,0],te=[0,0,0,0],O=[0,0,0],k=[0,0,0],A=[0,0,0],j=[0,0,0],M=0;function N(e,t){let n=(e-C.x0)/(C.x1-C.x0)*C.width-.5,r=(t-C.z0)/(C.z1-C.z0)*C.height-.5;if(n<0||r<0||n>=C.width-1||r>=C.height-1)return 0;let i=Math.floor(n),a=Math.floor(r),o=a*C.width+i;return Q(Q(C.data[o],C.data[o+1],n-i),Q(C.data[o+C.width],C.data[o+C.width+1],n-i),r-a)}let ne=e=>-h-.2*Math.max(0,e-13.6);function P(e,t){return S?(i.sample(e,t,D),D.level=ve(D.level)):(D.level=0,D.h=h,D.foam=0,D.wetness=1),D}let re=(e,t)=>{let r=P(e,t);return r.level+w(e,t,n)*E(r.h)};function F(e,t){let r=ne(t)+N(e,t),i=P(e,t),a=i.level+w(e,t,n)*E(i.h);return M=i.h>.012?Math.max(0,a-r):0,M>0?a:r}function ie(e,t,n){let r=0;for(let i=1;i<=3;i++){let a=.2*i*i+.1*i,o=F(e+u[0]*a,n+u[2]*a)-(t+u[1]*a);r=Math.max(r,b(0,.1+.09*a,o))}return 1-r}function L(e,n,r){r.index=0,r.crown=.2;for(let i=0;i<t.stones.length;i++){let a=t.stones[i],o=e-a.x,s=n-a.z,c=(o*a.cos+s*a.sin)/a.a,l=(s*a.cos-o*a.sin)/a.b;if(Math.abs(c)>1.15||Math.abs(l)>1.15)continue;if(r.index=i,r.crown=a.crown,a.label<0||!T)return 0;let u=c/(2*I.across)+.5,d=.5-l/(2*I.along);if(u<=0||u>=1||d<=0||d>=1)return 0;let f=Math.min(I.width-1,Math.floor(u*I.width)),p=Math.min(3*I.height-1,Math.floor((a.label+d)*I.height));return T[4*(p*I.width+f)+3]/255}return 0}let R={index:0,crown:.2};function z(e,t,r,i,a,o,s,c,l,f){let p=c>0,g=f*Math.max(1,i/(m+h)),_=N(t,i),x=Math.max(.012,1.5*f),C=(N(t+x,i)-N(t-x,i))/(2*x),w=(N(t,i+x)-N(t,i-x))/(2*x),T=b(.002,.012,_),E=oe(t*1.3,i*1.3,ee),D=oe(t*5.7+.31,i*5.7+.31,te),k=.85*t+.8*E[3]+1.1*Math.sin(.33*t+.7*i),A=(1-b(.16,.7,36*g/Pe*2))*(.55+.9*E[3]),j=36*(i+.16*Math.sin(k)+.1*E[3]),M=A*.24*Math.cos(j)*.2*Math.cos(k),ne=A*.24*Math.cos(j),P=(.84+.2*E[3]+.1*(D[3]-.5))*(1+.06*A*Math.sin(j))*Q(1,.5,l*(p?.65:1)),re=T>.01?L(t,i,R):0,F=p?1:b(.12,.7,l),I=1-b(0,.8*Math.max(.05,R.crown),_),z=-Q(M,C,T),B=-Q(ne,w,T),V=1/Math.hypot(z,1,B);z*=V,B*=V;let H=V,U=!p&&S?ie(t,r,i):1,W=Math.max(0,z*u[0]+H*u[1]+B*u[2]),ae=p?Le(t,i,n)*(1-b(.5,1.6,2*g))*b(.02,.3,c):0,se=a*z+o*H+s*B,ce=a-2*se*z,G=Math.abs(o-2*se*H),le=s-2*se*B;Ie(O,ce,G,le,u,d);let K=Q(l*.92,Q(.12,1,F),T),ue=Math.max(0,-se),de=p?0:(.03+.72*(1-ue)**5)*K,fe=p?0:Math.max(0,ce*u[0]+G*u[1]+le*u[2])**Q(30,520,K)*Q(.4,9,K)*U*(.25+.75*K),pe=.1*Math.sin(2.1*R.index+.4),me=.9+.2*(.37*R.index%1);for(let t=0;t<3;t++){let n=Q(v[t],v[(t+1)%3],pe)*me,r=n*(.8+.2*E[3]),i=Q(Q(n,Z.frost[t],.36)*(.88+.2*D[3]),r,F)+n*I*(.35+.55*d)*Q(.5,1,F),a=Z.sun[t]*3.1*d,o=p?(Z.dome[t]*(.62+.3*H)+a*(.16+.5*W)*(.3+2.4*ae))*Math.exp(-Z.absorb[t]*c*1.3):Z.dome[t]*(.5+.5*H)+a*W*U,s=Q(y[t]*P,i,T)*o;p||(s=Q(s,Z.chalk[t]*o*Q(1,.8,F),re)),e[t]=Q(s,O[t],de)+a*fe}return e}function B(e,t,r,i,a,o,s,c,l){let f=P(t,i).foam,p=Math.max(.1,2*l),m=(re(t+p,i)-re(t-p,i))/(2*p),h=(re(t,i+p)-re(t,i-p))/(2*p);if(S){let e=b(.015,.2,c);m*=e,h*=e}let g=oe(t*.31+n,i*.31-2*n,ee),_=.2*b(0,.1,c)*(1-b(6,22,i)),v=-(m+_*(g[0]-.5)),x=-(h+_*(g[1]-.5)),C=1/Math.hypot(v,1,x);v*=C,x*=C;let w=C,T=-(v*a+w*o+x*s);T<.04&&(v-=a*(.04-T),w-=o*(.04-T),x-=s*(.04-T),C=1/Math.hypot(v,w,x),v*=C,w*=C,x*=C,T=-(v*a+w*o+x*s));let E=Math.max(0,T),D=(.02+.98*(1-E)**5)*(S?.25+.75*b(.03,.35,c):1),O=a+2*E*v,j=o+2*E*w,M=s+2*E*x,N=b(0,.3,-j);j=Math.abs(j);let ne=O*u[2]-M*u[0],F=j-u[1],ie=b(3,34,i),I=M>0?Math.exp(-ne*ne/Q(.006,7e-4,ie)-F*F/.035):0;Ie(k,O,j,M,u,d);let L=.75,R=1-L*L*(1-E*E),B=L*E-Math.sqrt(Math.max(0,R)),V=L*a+B*v,H=L*o+B*w,U=L*s+B*x,W=Math.min(3.5,c/Math.max(.15,-H)),ae=t+V*W,se=i+U*W;z(A,ae,r-c,se,V,H,U,Math.max(.001,c),1,l);let ce=b(.06,.55,r)*Math.max(0,a*u[0]+o*u[1]+s*u[2])**3*(1-D)*d,G=[.03,.46,.36],le=oe(t*.85,i*.85,te),K=f+.7*(oe(t*.23+.3,i*.23+.3,ee)[3]-.5),ue=b(.2,.5,K),de=b(.46,.86,K),fe=f>.004?Fe(ue*(1-de)*(.25+.75*le[2])+de):0;for(let t=0;t<3;t++){let n=Z.body[t]*(.45+.55*d),r=A[t]*Math.exp(-Z.absorb[t]*W)+n*(1-Math.exp(-.42*W)),i=k[t]+Z.sun[t]*d*Q(1.6,4.5,ie)*I;i=Q(i,y[t]*Z.dome[t]*.55,N);let a=[.72,.8,.82][t]*Z.dome[t]*1.5+Z.sun[t]*d*.3;e[t]=Q(Q(r,i,D)+G[t]*ce,a,fe)}return e}for(let e=0;e<o;e++){let t=(f-(e+.5)/o)/p;for(let r=0;r<a;r++){let i=((r+.5)/a-.5)*s/p,c=Math.hypot(i,t,1),f=i/c,v=t/c,y=1/c,C=-t,T;if(C<=1e-4){T=Ie(j,f,v,y,u,d);let e=b(.99982,.9999,f*u[0]+v*u[1]+y*u[2])*3;T[0]+=e,T[1]+=.93*e,T[2]+=.78*e}else{let e=m/C,t=!1,r=0;if(S){let n=Math.max(.6,(m-_)/C,x[1]),a=Math.min((m+h)/C,g+.5,x[3]),o=i*n,s=i*a;if(n<a&&Math.max(o,s)>x[0]&&Math.min(o,s)<x[2]){let o=(a/n)**(1/40),s=n;if(1.39-C*s-F(i*s,s)>0){r=a;for(let n=0;n<40;n++){let n=s*o;if(1.39-C*n-F(i*n,n)<=0){for(let e=0;e<5;e++){let e=.5*(s+n);1.39-C*e-F(i*e,e)>0?s=e:n=e}e=n,t=!0;break}s=n}}}}if(!t)for(let t=0;t<3;t++)e=Math.max(r,(m-w(i*e,e,n))/C);let a=i*e,s=e/(p*o),c=F(a,e),l=M;T=l>0?B(j,a,c,e,f,v,y,l,s):z(j,a,c,e,f,v,y,0,P(a,e).wetness,s);let u=(1-Math.exp(-.006*e))*.6;for(let e=0;e<3;e++)T[e]=Q(T[e],Z.haze[e],u)}let E=4*(e*a+r);l[E]=255*Math.sqrt(Fe(T[0])),l[E+1]=255*Math.sqrt(Fe(T[1])),l[E+2]=255*Math.sqrt(Fe(T[2])),l[E+3]=255}}e.putImageData(c,0,0)}var ze=15e5,Be=3e5,Ve=18e4,He=9;function Ue(e,t={}){if(e?.nodeType!==1||!e.ownerDocument.defaultView)throw TypeError(`A host element is required.`);let n=e.ownerDocument,r=n.defaultView,i=n.createElement(`div`),a=n.createElement(`canvas`);i.className=`tideglass`,i.setAttribute(`aria-hidden`,`true`),i.append(a),e.append(i);let o=new r.AbortController,{signal:s}=o,c=r.matchMedia(`(prefers-reduced-motion: reduce)`),l=r.matchMedia(`(forced-colors: active)`),d=u(t),f,p,m,h,g=0,_=0,v=0,y=null,b=0,x=!0,S=!1,C=!1,w=null,T=!1,E,D,te,O,k=ze,A=!1,j=new Ce,M=n.createElement(`canvas`);function N(){a.hidden=!0,p||(p=n.createElement(`canvas`),i.append(p),m=p.getContext(`2d`,{alpha:!1}))}function ne(){try{f=Ne(a)}catch{f=null}f?(p?.remove(),p=null,m=null,a.hidden=!1):N()}function P(){if(h){if(f)try{f.draw(v,d,w,j);return}catch{f.dispose(),f=null,N(),z();return}m&&Re(m,h,v,d,w)}}function re(){return!!(h&&x&&!n.hidden&&!C&&!S&&!l.matches)}function F(){return!!(re()&&f&&!c.matches&&(d.speed>0||w?.active))}function ie(e){if(b=0,!re()){y=null;return}if(!f||c.matches){y=null,T&&(w?.settleStill(),j.clear(),T=!1,P());return}if(y!==null){let t=Math.max(0,(e-y)/1e3);v=(v+t*d.speed/800)%1,w?.active&&(w.advance(t),j.advance(t,w,v)),P()}T=!1,y=e,I()}function I(){re()&&(F()||T)?b||=r.requestAnimationFrame(ie):(r.cancelAnimationFrame(b),b=0,y=null)}function L(){E=D=void 0,w?.target&&(w.release(),T=!0,I())}function R(e){if(!re()||e.isPrimary===!1||e.pointerType===`touch`&&!e.buttons)return;let t=i.getBoundingClientRect(),n=(e.clientX-t.left)/t.width,r=(e.clientY-t.top)/t.height;if(!(n>=0&&n<=1&&r>=0&&r<=1)){L();return}if(w?.target&&E===n&&D===r)return;let a=ee(n,r,t.width/t.height,v);if(!a){L();return}E=n,D=r,w.aim(a),T=!0,I()}function z(t=!1){if(C)return;let n=i.getBoundingClientRect();if(g=n.width,_=n.height,p&&!m&&(p.style.backgroundColor=d.sandColor),g>0&&_>0&&(f||m)){let n=Math.min(2,r.devicePixelRatio||1),i=Math.min(n,Math.sqrt((f?k:Ve)/(g*_))),o=f?a:p,s=Math.max(1,Math.round(g*i)),l=Math.max(1,Math.round(_*i));o.width!==s&&(o.width=s),o.height!==l&&(o.height=l);let u=g/_,m=e.getAttribute(`data-tideglass-labels`)??``;if(t||!h||m!==te||O!==d.glassSize||Math.abs(h.aspect-u)>.002){let e=!h||O!==d.glassSize||Math.abs(h.aspect-u)>.002;if(te=m,O=d.glassSize,h=B(u,d,m.split(`|`,3),M),f?.setScene(h),(e||!w)&&(w=new be(u,h.relief),j.clear(),E!==void 0)){let e=ee(E,D,u,v);e&&(w.aim(e),(c.matches||!f)&&w.settleStill())}}if(P(),f&&!A){A=!0;let e=f.cost(v,d,w),t=e>0?Math.max(Be,He/e*1e6):ze;if(t<.9*k){k=t,z();return}P()}}else h=null;I()}ne();let V={signal:s,passive:!0,capture:!0};n.addEventListener(`pointermove`,R,V),n.addEventListener(`pointerdown`,R,V),n.addEventListener(`pointerup`,e=>{e.pointerType!==`mouse`&&L()},V),n.addEventListener(`pointercancel`,L,V),n.addEventListener(`pointerout`,e=>{e.relatedTarget||L()},V),n.addEventListener(`scroll`,L,V),r.addEventListener(`blur`,L,{signal:s}),a.addEventListener(`webglcontextlost`,e=>{e.preventDefault(),f=null,w?.settleStill(),j.clear(),N(),z()},{signal:s}),a.addEventListener(`webglcontextrestored`,()=>{ne(),A=!1,k=ze,z(!0)},{signal:s});let H=r.ResizeObserver&&new r.ResizeObserver(()=>z()),U=new r.MutationObserver(()=>z());U.observe(e,{attributes:!0,attributeFilter:[`data-tideglass-labels`]});let W=r.IntersectionObserver&&new r.IntersectionObserver(([e])=>{x=e.isIntersecting,x||L(),I()});H?.observe(i),W?.observe(i),r.addEventListener(`resize`,()=>z(),{signal:s}),n.addEventListener(`visibilitychange`,()=>{n.hidden&&L(),I()},{signal:s}),c.addEventListener(`change`,()=>{T=!!w,I()},{signal:s}),l.addEventListener(`change`,I,{signal:s}),z();function ae(){return{options:{...d},width:g,height:_,phase:v,paused:S,running:F(),destroyed:C,reducedMotion:c.matches,parting:!!w?.active,sprayCount:j.drops.length,foamPeak:w?.foamPeak??0,renderer:f?`webgl2`:m?`canvas2d`:`ground`}}return{root:i,ready:Promise.resolve(),getState:ae,async update(e={}){if(C)throw Error(`Tideglass has been destroyed.`);return d=u({...d,...e}),z(),ae()},pause(){S=!0,I()},play(){S=!1,I()},destroy(){C||(C=!0,I(),o.abort(),H?.disconnect(),W?.disconnect(),U.disconnect(),f?.dispose(),f=null,h=null,m=null,w=null,j.clear(),i.remove())}}}var We=Object.freeze({}),Ge=(0,o.forwardRef)(function({options:e=We,onReady:t,onError:n,style:r,children:i,dangerouslySetInnerHTML:a,...s},c){if(i!=null||a!=null)throw TypeError(`Place page content in a sibling layer above Tideglass.`);let l=(0,o.useRef)(null),u=(0,o.useRef)(null),d=(0,o.useRef)({options:e,onReady:t,onError:n});d.current={options:e,onReady:t,onError:n};let f=(0,o.useRef)(null);return f.current||=Object.freeze({getState:()=>u.current?.getState(),pause:()=>u.current?.pause(),play:()=>u.current?.play()}),(0,o.useImperativeHandle)(c,()=>f.current,[]),(0,o.useEffect)(()=>{let e=!0,t;try{t=Ue(l.current,d.current.options),u.current=t,t.ready.then(()=>{e&&d.current.onReady?.(f.current)})}catch(e){if(!d.current.onError)throw e;d.current.onError(e)}return()=>{e=!1,t?.destroy(),u.current=null}},[]),(0,o.useEffect)(()=>{let t=!0;return u.current?.update(e).catch(e=>{t&&d.current.onError?.(e)}),()=>{t=!1}},[e]),(0,o.createElement)(`div`,{...s,ref:l,style:{width:`100%`,height:`100%`,...r},"data-delivery-adapter":`react`})}),Ke={mediaProvenance:[],assetId:`tideglass`,assetVersion:`0.1.0-prototype.3`,configurationSchemaVersion:1,values:{glassSize:100,glassTint:`#438d78`,sandColor:`#e6d4ad`,sunlight:100,speed:100}};if(Ke.assetId!==d.templateId||Ke.configurationSchemaVersion!==d.schemaVersion)throw Error(`Settings do not match this asset configuration contract.`);var qe=d.normalize(Ke.values);if(JSON.stringify(qe)!==JSON.stringify(Ke.values))throw Error(`Settings are invalid for this package. Export them again.`);var Je=d.toRuntimeOptions(qe),$=t();function Ye(){let[e,t]=(0,o.useState)(!1),[n,s]=(0,o.useState)(!1),[c,l]=(0,o.useState)(!1),[u,d]=(0,o.useState)(!1),[f,p]=(0,o.useState)(0);if((0,o.useEffect)(()=>{let e=!1;try{e=window.sessionStorage.getItem(i)===`true`}catch{e=!1}s(e),t(!0)},[]),!e)return(0,$.jsx)(`main`,{className:`tideglass-page`,"data-scene-ready":`false`,children:(0,$.jsx)(r,{theme:`tideglass`,visible:!0})});if(!n)return(0,$.jsx)(`main`,{className:`tideglass-page tideglass-page--pin`,"data-scene-ready":`false`,children:(0,$.jsx)(a,{standalone:!0,onSuccess:()=>s(!0)})});function m(){d(!1),l(!1),p(e=>e+1)}return(0,$.jsxs)(`main`,{className:`tideglass-page`,"data-scene-ready":c?`true`:`false`,"data-testid":`tideglass-page`,children:[(0,$.jsx)(Ge,{"data-tideglass-labels":`I|LOVE|YOU`,"aria-hidden":`true`,className:`tideglass-page__water`,onError:()=>{d(!0),l(!1)},onReady:()=>{d(!1),l(!0)},options:Je},f),(0,$.jsx)(`div`,{className:`tideglass-page__veil`,"aria-hidden":`true`}),(0,$.jsxs)(`header`,{className:`tideglass-page__header`,children:[(0,$.jsx)(`p`,{className:`tideglass-page__wordmark`,children:`Mahinoor`}),(0,$.jsx)(`p`,{className:`tideglass-page__edition`,children:`A WORLD OF OUR OWN`})]}),(0,$.jsxs)(`section`,{className:`tideglass-page__intro`,"aria-labelledby":`tideglass-title`,children:[(0,$.jsx)(`p`,{className:`tideglass-page__eyebrow`,children:`A LITTLE SOMETHING, JUST FOR YOU`}),(0,$.jsxs)(`h1`,{id:`tideglass-title`,children:[`Among a thousand words,`,(0,$.jsx)(`br`,{}),`every one led me to you.`]}),(0,$.jsx)(`p`,{className:`tideglass-page__description`,children:`I searched for the right words to describe a feeling that was always bigger than words themselves. And somehow, every sentence found its way back to you.`}),(0,$.jsxs)(`a`,{className:`tideglass-page__invitation`,href:`https://sang-hoon-tere.vercel.app/`,"aria-label":`Step into our little world ↗`,children:[(0,$.jsx)(`span`,{className:`tideglass-page__invitation-wave`,"aria-hidden":`true`,children:`∿`}),(0,$.jsx)(`span`,{children:`Step into our little world ↗`})]}),(0,$.jsx)(`p`,{className:`tideglass-page__invitation-caption`,children:`A little something awaits you.`})]}),(0,$.jsxs)(`footer`,{className:`tideglass-page__footer`,children:[(0,$.jsx)(`span`,{className:`tideglass-page__footer-mark`,"aria-hidden":`true`}),(0,$.jsx)(`p`,{children:`Move across the water or press and drag to part the tide`}),(0,$.jsx)(`p`,{className:`tideglass-page__footer-index`,children:`9 12 25`})]}),u&&(0,$.jsxs)(`section`,{className:`tideglass-scene-error`,role:`alert`,children:[(0,$.jsx)(`p`,{children:`The tide needs another moment to settle.`}),(0,$.jsx)(`button`,{onClick:m,type:`button`,children:`Try again`})]}),(0,$.jsx)(r,{theme:`tideglass`,visible:!c&&!u})]})}var Xe=Ye;export{Xe as component};