// All dimensions in millimetres. The phone is a visual reference, not a fit model.
function OrbitViewer(){
 'use strict';
 const $=s=>document.querySelector(s);
 const viewer=$('#viewer'),box=$('#canvas-box'),still=$('#hero-img'),settings=$('#model-settings');
 const toggles=$('#view-tags'),wire=$('#wire'),screen=$('#glass');
 const command=k=>viewer.querySelector('[data-cam="'+k+'"]');
 const hint=s=>$('#view-hint span').textContent=s;
 const modes={mount:'磁吸',single:'单机',parts:'拆解'};
 const staticViews=['hero','side','flat'];
 const reduced=matchMedia('(prefers-reduced-motion:reduce)');
 let mode='mount',api,failed=false,pointOfReturn,dragStart;
 function openSettings(open){
   settings.hidden=!open;
   command('settings').setAttribute('aria-expanded',String(open));
 }
 function expand(open){
   openSettings(false);
   const b=command('full'),title=open?'退出全屏':'全屏查看';
   if(open)pointOfReturn=b;
   viewer.classList.toggle('expanded',open);
   document.documentElement.classList.toggle('model-open',open);
   b.setAttribute('aria-label',title);b.title=title;
   b.querySelector('i').innerHTML=open?'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round"><path d="M5 5l14 14M19 5 5 19"/></svg>':UI.icon('full');
   for(const el of document.querySelectorAll('body>header,body>footer,main>section:not(.intro),.hero-copy'))el.inert=open;
   (open?b:pointOfReturn||b).focus({preventScroll:true});
   api?.resize();
 }
 document.addEventListener('keydown',e=>{
   if(e.key!=='Escape')return;
   if(!settings.hidden){openSettings(false);command('settings').focus({preventScroll:true});}
   else if(viewer.classList.contains('expanded'))expand(false);
 });
 document.addEventListener('pointerdown',e=>{
   if(!settings.hidden&&!settings.contains(e.target)&&!command('settings').contains(e.target))openSettings(false);
 });
 command('settings').onclick=()=>openSettings(settings.hidden);
 command('full').onclick=()=>expand(!viewer.classList.contains('expanded'));
 command('reset').onclick=()=>{openSettings(false);api?.reset();};
 command('in').onclick=()=>api?.zoom(1.16);
 command('out').onclick=()=>api?.zoom(1/1.16);
 wire.onchange=screen.onchange=()=>api?.display();
 function choose(key){
   if(!modes[key])return;
   mode=key;
   wire.disabled=mode!=='mount';
   for(const b of toggles.children)b.setAttribute('aria-pressed',String(b.dataset.view===mode));
   if(failed){
     still.src='assets/'+key+'.webp';
     still.alt=key==='side'?'银色手机与背屏的侧面':key==='flat'?'背屏的正面':'银色手机与背屏概念图';
   }else api?.reset();
 }
 toggles.onclick=e=>choose(e.target.closest('button')?.dataset.view);
 function stepStatic(direction){
   if(!failed)return;
   const at=Math.max(0,staticViews.indexOf(mode));
   choose(staticViews[(at+direction+staticViews.length)%staticViews.length]);
   hint('可左右拖动，也可选择视角');
 }
 still.addEventListener('dragstart',e=>e.preventDefault());
 still.addEventListener('pointerdown',e=>{
   if(!failed)return;
   dragStart=e.clientX;
   still.setPointerCapture?.(e.pointerId);
 });
 still.addEventListener('pointerup',e=>{
   if(!failed||dragStart==null)return;
   const distance=e.clientX-dragStart;
   dragStart=null;
   if(Math.abs(distance)>34)stepStatic(distance<0?1:-1);
 });
 still.addEventListener('keydown',e=>{
   if(!failed||!['ArrowLeft','ArrowRight'].includes(e.key))return;
   e.preventDefault();
   stepStatic(e.key==='ArrowRight'?1:-1);
 });
 function fallback(){
   if(failed)return;
   failed=true;
   api?.stop();api=null;
   viewer.classList.remove('live');viewer.classList.add('static');
   box.querySelector('canvas')?.remove();
   openSettings(false);
   command('settings').hidden=command('reset').hidden=true;
   still.tabIndex=0;
   still.setAttribute('aria-label','银色手机与磁吸背屏静态预览，可用左右方向键切换视角');
   for(const [i,key] of ['hero','flat','side'].entries()){
     const b=toggles.children[i];
     b.dataset.view=key;b.textContent=modes[key]=['背面','正面','侧面'][i];
   }
   choose('hero');
   hint('可左右拖动，也可选择视角');
 }
 // Use the bundled renderer only. A real product render stays visible until the first frame.
 function getEngine(){
   if(window.THREE)return Promise.resolve();
   return new Promise((ok,fail)=>{
     const s=document.createElement('script');s.src='assets/three.min.js';
     s.onload=ok;s.onerror=fail;document.head.appendChild(s);
   });
 }
 async function start(){
   await getEngine();
   const T=window.THREE;
   const renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});
   const canvas=renderer.domElement;
   canvas.setAttribute('aria-label','拖动或用方向键旋转模型，双击复位');canvas.tabIndex=0;
   canvas.setAttribute('role','img');box.appendChild(canvas);
   canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback();});
   renderer.setClearColor(0xffffff,0);
   const scene=new T.Scene(),camera=new T.PerspectiveCamera(20,1,4,1600);
   camera.position.z=520;
   const root=new T.Group();scene.add(root);
   const groups=Array.from({length:5},()=>{const g=new T.Group();root.add(g);return g;});
   const [phone,pad,shell,glass,link]=groups;
   const cover=new T.TextureLoader().load('assets/screen.png',()=>redraw(),undefined,()=>fallback());
   cover.anisotropy=Math.min(6,renderer.capabilities.getMaxAnisotropy());
   // One shared lighting program. Broad studio panels, dark flags and thin strip lights
   // move over the rounded metal edges as the object rotates. All palettes are sRGB.
   const vertexShader=`
   varying vec3 n; varying vec3 pos; varying vec2 coord;
   void main(){
     vec4 v=modelViewMatrix*vec4(position,1.);
     n=normalMatrix*normal;pos=v.xyz;coord=uv;
     gl_Position=projectionMatrix*v;
   }`;
   const fragmentShader=`
   varying vec3 n;varying vec3 pos;varying vec2 coord;
   uniform vec3 tint;uniform float gloss,metal,printed,kind;uniform sampler2D tex;
   float soft(float d,float w,float b){return 1.-smoothstep(w,w+b,abs(d));}
   vec3 studio(vec3 r,float b){
     float upper=smoothstep(-.75,.95,r.y);
     float band=dot(r,vec3(.91,.24,-.33));
     float flag=soft(band+.43,.105,b+.035)*(.72-.22*r.y);
     float stripe=soft(band-.26,.13,b+.06);
     float bar=soft(dot(r,vec3(-.75,.24,.61))-.52,.045,.014+b);
     float top=soft(r.y-.82,.06,b+.045);
     float rim=soft(r.y+.75,.035,b+.03);
     vec3 base=mix(vec3(.23,.21,.20),vec3(.93,.97,1.),upper);
     base*=1.-flag;
     base+=vec3(.66,.68,.72)*stripe+vec3(.99,.96,.92)*bar+top*1.1+rim*.54;
     return base;
   }
   void main(){
     vec3 N=normalize(n),V=normalize(-pos),R=reflect(-V,N);
     float edge=1.-clamp(dot(N,V),0.,1.);
     float key=max(0.,dot(N,normalize(vec3(-.62,.88,.67))));
     float fill=max(0.,dot(N,normalize(vec3(1.,-.17,.55))));
     vec3 env=studio(R,.012+.32*(1.-gloss));
     float diff=.615+.25*key+.123*fill+.065*N.y;
     vec3 base=tint;
     float a=1.;
     if(printed>.5){vec4 ink=texture2D(tex,coord);base*=ink.rgb;a=ink.a;}
     vec3 col=base*diff;
     col=mix(col,base*(.285+env*.53)*(.94+.075*N.y),metal);
     col+=env*(gloss*.046+pow(edge,3.)*.24);
     // Roll specular highlights into white instead of clipping the silver sidewalls.
     vec3 peak=max(vec3(0.),col-.83);
     col=min(vec3(.83),col)+peak/(1.+5.*peak);
     if(kind==1.)col=base*(.892+.028*key)+env*(.012+pow(edge,3.)*.19);
     if(kind==2.)col=base*(.79+.13*key)+env*(.008+.23*edge*edge)+vec3(.018,.026,.034)*soft(R.x+R.y*.21-.74,.02,.17);
     if(kind==3.)col=base;
     if(kind==4.)col+=vec3(.009*sin(coord.y*1390.))*(1.-edge);
     if(kind==5.){
       float light=clamp(.53+.34*N.y-.18*N.x,0.,1.);
       float shine=smoothstep(.0,.85,R.y)*(.91-.53*coord.x-.24*coord.y);
       col*=.81+.085*light+.105*shine;
       // Anodised satin finish with restrained, stable surface grain.
       col+=(fract(52.982*fract(dot(coord*1890.,vec2(.06711,.00584))))-.5)*.014;
     }
     gl_FragColor=vec4(col,a);
   }`;
   const mats=new Map();
   function paint(color,metal=0,gloss=.1,kind=0,map=null){
     const id=[color,metal,gloss,kind,map?.id].join('/');
     if(mats.has(id))return mats.get(id);
     const value=x=>({value:x});
     const mat=new T.ShaderMaterial({vertexShader,fragmentShader,
       uniforms:{tint:value(new T.Color(color).convertLinearToSRGB()),metal:value(metal),gloss:value(gloss),
                 kind:value(kind),printed:value(map?1:0),tex:value(map)},
       transparent:kind===3,depthWrite:kind!==3
     });
     mats.set(id,mat);return mat;
   }
   function texture(w,h,draw){
     const el=document.createElement('canvas');el.width=w;el.height=h;
     draw(el.getContext('2d'),w,h);
     const tex=new T.CanvasTexture(el);
     tex.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());return tex;
   }
   function attach(group,geo,mat,x,y,z){
     const obj=new T.Mesh(geo,mat);obj.position.set(x,y,z);group.add(obj);return obj;
   }
   // Loft rounded cross sections with a tangent-continuous bevel. Independent cap
   // vertices keep the back glass planar without faceting the curved shoulders.
   const shapes=new Map();
   function shape(w,h,r,d,b,round){
     const id=[w,h,r,d,b,round].join();
     if(shapes.has(id))return shapes.get(id);
     const P=[],uv=[],ix=[],rings=[],steps=round?20:12;
     const bevel=Math.min(b,d*.495,r*.99),k=round?2/2.43:1;
     const pow=v=>Math.sign(v)*Math.pow(Math.abs(v),k);
     function row(inset,z){
       let start=P.length/3;
       for(let j=0;j<4;j++){
         const cx=(j===0||j===3?1:-1)*(w/2-r),cy=(j<2?1:-1)*(h/2-r);
         for(let u=0;u<=steps;u++){
           const theta=(j+u/steps)*Math.PI/2;
           const x=cx+(r-inset)*pow(Math.cos(theta)),y=cy+(r-inset)*pow(Math.sin(theta));
           P.push(x,y,z);uv.push(.5+x/w,.5+y/h);
         }
       }
       return start;
     }
     const npts=4*(steps+1);
     for(const s of [-1,1]){
       const cap=row(bevel,s*d/2),c=P.length/3;
       P.push(0,0,s*d/2);uv.push(.5,.5);
       for(let i=0;i<npts;i++){
         const a=cap+i,f=cap+(i+1)%npts;
         if(s<0)ix.push(c,f,a);else ix.push(c,a,f);
       }
       const divs=bevel>.8?9:bevel>.05?4:1;
       for(let m=0;m<=divs;m++){
         const t=(s<0?divs-m:m)*Math.PI/(2*divs);
         rings.push(row(bevel*(1-Math.cos(t)),s*(d/2-bevel+bevel*Math.sin(t))));
       }
     }
     for(let j=1;j<rings.length;j++)for(let i=0;i<npts;i++){
       const a=rings[j-1]+i,b=rings[j-1]+(i+1)%npts;
       ix.push(a,b,b+npts,a,b+npts,a+npts);
     }
     const geo=new T.BufferGeometry();
     geo.setAttribute('position',new T.Float32BufferAttribute(P,3));
     geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
     geo.setIndex(ix);geo.computeVertexNormals();
     shapes.set(id,geo);return geo;
   }
   const slab=(parent,material,x,y,z,w,h,d,r,b=.05,smooth=false)=>
     attach(parent,shape(w,h,Math.min(r,w*.4999,h*.4999),d,b,smooth),material,x,y,z);
   function disc(parent,mat,x,y,z,r,d=.08,bevel=.035){
     return slab(parent,mat,x,y,z,2*r,2*r,d,r,bevel);
   }
   function shade(parent,x,y,z,w,h,radius,blur,opacity,oy=0){
     const pad=blur*2.3;
     const tex=texture(384,Math.round(384*(h+pad*2)/(w+pad*2)),(c,W,H)=>{
       const s=W/(w+pad*2);
       c.shadowColor='rgba(20,18,19,'+opacity+')';c.shadowBlur=s*blur;c.shadowOffsetY=(oy*s)+H*2;
       c.fillStyle='#000';c.beginPath();
       c.roundRect(s*pad,s*pad-H*2,s*w,s*h,Math.min(radius,w/2,h/2)*s);
       c.fill();
     });
     return attach(parent,new T.PlaneGeometry(w+2*pad,h+2*pad),paint('#fff',0,0,3,tex),x,y,z);
   }
   const silver=paint('#ced0d2',.47,.32,5),rim=paint('#e1e1e3',.86,.9),darkMetal=paint('#51545a',.87,.88);
   const porcelain=paint('#f8f1e8',.045,.19,4),ivory=paint('#f3ebe1',.04,.24);
   const graphite=paint('#121316',.41,.17),black=paint('#04050a',0,.03),seam=paint('#838483',.25,.23);
   // Silver aluminium chassis, raised camera plateau and ceramic back.
   slab(phone,silver,0,0,-4.42,78,163.4,8.63,13.5,2.12,true);
   slab(phone,paint('#d7d9dc',.21,.14),0,-21.32,-.06,72.8,115.2,.14,11.7,.05,true);
   shade(phone,0,59.8,.075,72.4,38.4,11.2,1.52,.38,.6);
   slab(phone,silver,0,59.8,1.37,73.5,39.4,3.06,11.4,1.28,true);
   function radial(stops){
     return texture(384,384,(c,w,h)=>{
       const g=c.createRadialGradient(192,192,0,192,192,192);
       for(const [t,s] of stops)g.addColorStop(t,s);
       c.fillStyle=g;c.fillRect(0,0,w,h);
     });
   }
   // Composite optical coatings underneath a reflective sapphire cover.
   function optic(offset){
     const tex=texture(512,512,(c,w,h)=>{
       c.translate(256,256);
       const grad=c.createRadialGradient(0,0,0,0,0,256);
       for(const [k,v] of [[0,'#020407'],[.16,'#051724'],[.26,'#101e28'],[.29,'#080c13'],[.38,'#111219'],[.41,'#202027'],[.43,'#090b10'],[.49,'#15161c'],[.56,'#090a0f'],[.86,'#07090d'],[.99,'#17191f']])grad.addColorStop(k,v);
       c.fillStyle=grad;c.fillRect(-256,-256,w,h);
       c.rotate(offset);
       function sparkle(x,y,width,height,color,angle){
         c.save();c.translate(x,y);c.rotate(angle);c.scale(width,height);
         const g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,color);g.addColorStop(1,'rgba(0,35,95,0)');
         c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
       }
       sparkle(-20,-34,48,21,'#7ed6f6',-.54);
       sparkle(21,45,54,24,'#3aafb2',-.45);
       sparkle(-9,-9,14,12,'#d5f3fc',0);
       sparkle(43,-16,14,8,'#4c69aa',.64);
       for(let j=0;j<9;j++){
         c.beginPath();c.arc(0,0,89+j*9,-2.78,-1.18);
         c.strokeStyle='rgba(91,107,124,.2)';c.lineWidth=1.2;c.stroke();
       }
     });
     return paint('#fff',0,.65,2,tex);
   }
   const lensPositions=[[-24.5,69],[-24.5,50.7],[-8.4,59.85]];
   lensPositions.forEach(([x,y],i)=>{
     shade(phone,x+.42,y,2.928,16,16,8,1.85,.74,.92);
     disc(phone,seam,x,y,3.03,8.36,.32);
     disc(phone,silver,x,y,4.43,8.25,2.88,.24);
     disc(phone,rim,x,y,5.8,8.09,.54,.17);
     disc(phone,darkMetal,x,y,6.03,7.83,.38,.1);
     disc(phone,rim,x,y,6.22,7.59,.16);
     disc(phone,graphite,x,y,6.33,7.45,.17);
     disc(phone,optic([.15,-.31,.5][i]),x,y,6.431,7.16,.075);
   });
   const flash=radial([[0,'#fff9ea'],[.41,'#fbefd9'],[.81,'#fffcf1'],[.94,'#d7d4cd'],[1,'#fcf9f1']]);
   disc(phone,rim,25.5,69,2.97,3.6,.22);
   disc(phone,paint('#fff',0,.22,1,flash),25.5,69,3.087,3.35);
   disc(phone,seam,25.5,50.7,2.97,3.68,.2);
   const sensor=radial([[0,'#131622'],[.26,'#181b26'],[.4,'#171821'],[.8,'#12141b'],[1,'#282a31']]);
   disc(phone,paint('#fff',0,.4,2,sensor),25.5,50.7,3.069,3.56);
   disc(phone,black,25.5,59.85,2.963,.8,.14);
   // Front glass with a recessed pill, lock screen and narrow dark bezel.
   const wallpaper=texture(780,1640,(c,w,h)=>{
     c.fillStyle='#101723';c.fillRect(0,0,w,h);
     const gradient=c.createLinearGradient(0,0,200,h);
     for(const [t,v] of [[0,'#354357'],[.35,'#7e8999'],[.7,'#ced7db'],[1,'#182533']])gradient.addColorStop(t,v);
     c.fillStyle=gradient;c.fillRect(0,0,w,h);
     for(let i=0;i<4;i++){
       c.save();c.translate(i%2?1020:-160,1340-i*39);c.rotate(i%2?.8:-.75);c.scale(.86,1.33);
       const g=c.createRadialGradient(0,0,312,0,0,747);
       for(const [t,v] of [[0,'#111928'],[.41,'#273346'],[.66,'#848fa2'],[.83,'#eef3f6'],[.848,'#788899'],[.88,'#313c4b'],[.98,'#172032'],[1,'#748194']])g.addColorStop(t,v);
       c.fillStyle=g;c.beginPath();c.arc(0,0,745,0,Math.PI*2);c.fill();c.restore();
     }
     c.fillStyle='#ffffffe6';c.textAlign='center';c.font='500 32px -apple-system,sans-serif';c.fillText('星期五  9 月 18 日',w/2,228);
     c.font='600 216px -apple-system,sans-serif';c.fillText('9:41',w/2,435);
     c.fillStyle='#ffffffcc';c.beginPath();c.roundRect(w/2-127,h-26,254,9,5);c.fill();
   });
   const front=new T.Group();front.rotation.y=Math.PI;phone.add(front);
   slab(front,graphite,0,0,8.43,76.45,161.9,.65,12.87,.25,true);
   slab(front,paint('#fff',0,.33,1,wallpaper),0,0,8.762,73.5,158.65,.064,11.48,.018,true);
   slab(front,black,0,73.3,8.812,18.9,5.4,.06,2.69,.015);
   disc(front,darkMetal,6.6,73.32,8.86,1.43,.08);
   disc(front,optic(.2),6.6,73.32,8.914,1.24,.06);
   slab(front,graphite,0,80.2,8.78,12.8,.46,.105,.21);
   // Machined side buttons, antenna breaks, speaker holes and USB-C.
   for(const sign of [-1,1]){
     const right=(x,y,z,w,h,d,r,b,m)=>{
       const o=slab(phone,m,x*sign,y,z,w,h,d,r,b);o.rotation.y=sign*Math.PI/2;return o;
     };
     for(const y of [-61.2,61.2])right(38.986,y,-4.4,5.2,.91,.06,.24,.022,seam);
     const buttons=sign>0?[[43,8.9],[24.8,14],[7.6,14]]:[[20,23],[-43.4,19]];
     for(const [y,h] of buttons){
       const cap=y<0;
       right(39.034,y,-4.37,3.24,h+.45,.14,1.55,.055,darkMetal);
       right(cap?39.14:39.29,y,-4.37,2.87,h,cap?.24:.72,1.4,.11,cap?seam:silver);
     }
   }
   function socket(parent,x,y,z,w,h,m){
     const o=slab(parent,m,x,y,z,w,h,.18,h/2,.048);o.rotation.x=Math.PI/2;return o;
   }
   socket(phone,0,-81.723,-4.35,9.3,3.32,darkMetal);
   socket(phone,0,-81.853,-4.35,8.66,2.74,black);
   socket(phone,0,-81.96,-4.35,6.64,.6,seam);
   for(const s of [-1,1]){
     socket(phone,s*7.6,-81.708,-4.35,1.16,1.16,darkMetal);
     for(let i=0;i<(s>0?6:4);i++)socket(phone,s*(11.3+i*2.52),-81.708,-4.35,1.45,1.45,graphite);
   }
   // Agent Hub: independent layers so the exploded view disassembles the actual parts.
   const y=-23.2;
   const shadow=shade(phone,0,y,.26,69.6,116.9,9.1,2.96,.68,.65);
   slab(pad,paint('#bbb7b0',.26),0,y,.52,68.86,115.96,.82,9,.22,true);
   const magnet=paint('#98999a',.61,.76);
   const ring=attach(pad,new T.TorusGeometry(24.35,1.92,12,96),magnet,0,-1.7,1.18);
   ring.scale.z=.22;
   slab(pad,magnet,0,-35,1.13,5,10,.42,2.4,.12);
   slab(shell,ivory,0,y,4.67,70,117,7.59,9.45,1.36,true);
   slab(shell,paint('#aca9a5'),0,y,7.887,69.64,116.64,.105,9.26,.035,true);
   slab(shell,porcelain,0,y,8.585,70,117,1.74,9.44,.84,true);
   const key=slab(shell,paint('#ff7917',.07,.52),-35.36,13.45,5.48,2.72,12.7,1.48,1.35,.55);
   key.rotation.y=-Math.PI/2;
   socket(shell,0,-81.748,4.68,9.4,3.1,darkMetal);
   socket(shell,0,-81.866,4.68,8.96,2.65,black);
   socket(shell,0,-81.975,4.68,6.5,.6,seam);
   for(let i=0;i<5;i++)socket(shell,11+i*2.08,-81.716,4.68,1.13,1.13,graphite);
   slab(glass,paint('#121316',.36,.55),0,y,9.535,63.86,106.56,.46,2.28,.21);
   const panel=slab(glass,paint('#fff',0,.15,1,cover),0,y,9.793,61.6,104.2,.11,1.28,.026);
   const tubing=paint('#e8e4dd',.02,.12);
   for(const height of [-4.35,4.68]){
     const plug=slab(link,tubing,0,-83.42,height,10.9,3.92,3.46,1.78,.64);
     plug.rotation.x=Math.PI/2;
   }
   const flex=new T.CatmullRomCurve3([new T.Vector3(0,-84.7,-4.35),new T.Vector3(0,-87.62,-3.6),new T.Vector3(0,-88.92,.17),new T.Vector3(0,-87.62,3.9),new T.Vector3(0,-84.7,4.68)]);
   const section=new T.Shape();section.moveTo(-3.3,-.52);section.lineTo(3.3,-.52);section.lineTo(3.3,.52);section.lineTo(-3.3,.52);section.closePath();
   attach(link,new T.ExtrudeGeometry(section,{steps:32,bevelEnabled:false,extrudePath:flex}),tubing,0,0,0);
   const foot=texture(384,96,(c,w,h)=>{
     c.scale(w,h);const g=c.createRadialGradient(.5,.5,0,.5,.5,.5);
     g.addColorStop(0,'rgba(31,36,42,.19)');g.addColorStop(.42,'rgba(45,51,65,.11)');g.addColorStop(1,'rgba(67,70,81,0)');
     c.fillStyle=g;c.fillRect(0,0,1,1);
   });
   const floor=attach(scene,new T.PlaneGeometry(146,19),paint('#fff',0,0,3,foot),2,-89,-25);
   let yaw,pitch,roll,size=1,dirty=false,frame=0,anim=0,stopped=false;
   let origin=0,span=0;
   function redraw(){
     if(stopped||frame||document.hidden)return;
     frame=requestAnimationFrame(()=>{
       frame=0;
       if(stopped)return;
       try{renderer.render(scene,camera);}catch(e){fallback();}
     });
   }
   function resize(){
     const w=box.clientWidth,h=box.clientHeight;
     if(!w||!h||stopped)return;
     renderer.setPixelRatio(Math.min(Math.max(1.6,devicePixelRatio||1),2.75,Math.sqrt(2240000/(w*h))));
     renderer.setSize(w,h,false);
     camera.aspect=w/h;
     const wide=mode==='parts'?191:mode==='single'?112:143;
     const high=mode==='parts'?235:mode==='single'?151:193;
     span=Math.max(high,wide/camera.aspect);
     camera.fov=Math.atan(span/(2*camera.position.z*size))*360/Math.PI;
     camera.updateProjectionMatrix();redraw();
   }
   function pose(){
     root.rotation.set(pitch,yaw,roll,'YXZ');
     const center=new T.Vector3(0,origin,mode==='single'?4.8:0);
     root.position.copy(center.applyQuaternion(root.quaternion)).multiplyScalar(-1);
     root.position.y+=mode==='mount'?4:1;
     floor.visible=size<1.14&&mode!=='parts';
     floor.position.y=mode==='mount'?-91:-66;
     floor.scale.x=mode==='mount'?1:.77;
     redraw();
   }
   function display(){
     const solo=mode==='single',apart=mode==='parts';
     phone.visible=!solo;
     link.visible=mode==='mount'&&wire.checked;
     shadow.visible=!apart;panel.visible=screen.checked;
     groups.forEach((g,i)=>{g.position.z=apart?[-51,-10,19,52,0][i]:0;});

     redraw();
   }
   function help(){
     command('reset').hidden=!dirty;
     hint(mode==='parts'?'手机 · 磁吸层 · 外壳 · 屏幕':mode==='single'?'Agent Hub · 暖白色':dirty?'双击复位':'拖动旋转');
   }
   const pointers=new Map();
   function cancel(){cancelAnimationFrame(anim);anim=0;}
   function reset(){
     cancel();pointers.clear();dirty=false;size=1;
     origin=mode==='single'?-23.2:mode==='parts'?-12:0;
     pitch=mode==='parts'?-.64:-.455;yaw=mode==='parts'?.82:.345;roll=mode==='parts'?-.055:.128;
     display();resize();pose();help();
   }
   function zoom(factor){
     cancel();size=Math.max(.63,Math.min(2.65,size*factor));dirty=true;
     resize();pose();help();
   }
   let speed=0,last=0,travel=0,lastTap=0,lastPoint;
   const dist=()=>{
     const [a,b]=pointers.values();return Math.hypot(a.x-b.x,a.y-b.y);
   };
   function turn(x,y){
     yaw+=x;pitch=Math.max(-Math.PI*.49,Math.min(Math.PI*.49,pitch+y));
     roll=mode==='parts'?-.055:.128*Math.cos(yaw);
     pose();if(!dirty){dirty=true;help();}
   }
   canvas.onpointerdown=e=>{
     if(e.button!==0||pointers.size>=2)return;
     cancel();openSettings(false);canvas.setPointerCapture(e.pointerId);
     pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
     last=e.timeStamp;speed=0;travel=pointers.size===1?0:50;
   };
   canvas.onpointermove=e=>{
     const p=pointers.get(e.pointerId);if(!p)return;
     const before=pointers.size===2?dist():0;
     const dx=e.clientX-p.x,dy=e.clientY-p.y;
     p.x=e.clientX;p.y=e.clientY;
     if(before){zoom(dist()/before);speed=0;return;}
     travel+=Math.hypot(dx,dy);
     if(travel<2)return;
     const f=4.75/Math.min(610,Math.max(295,box.clientWidth));
     turn(dx*f,dy*f*.78);
     speed=.48*speed+.52*dx*f/Math.max(8,e.timeStamp-last);last=e.timeStamp;
   };
   function end(e){
     if(!pointers.delete(e.pointerId)||pointers.size)return;
     if(e.type!=='pointerup')return;
     if(travel<5){
       if(lastPoint&&e.timeStamp-lastTap<360&&Math.hypot(e.clientX-lastPoint.x,e.clientY-lastPoint.y)<28){
         reset();lastPoint=null;return;
       }
       lastPoint={x:e.clientX,y:e.clientY};lastTap=e.timeStamp;return;
     }
     if(reduced.matches||e.timeStamp-last>80)return;
     let t=performance.now();speed=Math.max(-.0058,Math.min(.0058,speed));
     function coast(now){
       const dt=Math.max(1,Math.min(35,now-t));t=now;
       speed*=Math.exp(-dt/155);turn(speed*dt,0);
       if(Math.abs(speed)>.00008)anim=requestAnimationFrame(coast);
     }
     anim=requestAnimationFrame(coast);
   }
   canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=end;
   canvas.ondblclick=reset;
   canvas.onkeydown=e=>{
     const move={ArrowRight:[.15,0],ArrowLeft:[-.15,0],ArrowUp:[0,-.15],ArrowDown:[0,.15]}[e.key];
     if(move){e.preventDefault();cancel();turn(...move);}
     if(e.key==='Home'){e.preventDefault();reset();}
     if(['+','=','-'].includes(e.key)){e.preventDefault();zoom(e.key==='-'?1/1.16:1.16);}
   };
   canvas.addEventListener('wheel',e=>{
     if(!viewer.classList.contains('expanded')&&!e.ctrlKey)return;
     e.preventDefault();zoom(Math.exp(-e.deltaY*.0025));
   },{passive:false});
   const observer=new ResizeObserver(resize);
   observer.observe(box);
   const visibility=()=>{if(document.hidden)cancel();else redraw();};
   document.addEventListener('visibilitychange',visibility);
   api={reset,display,resize,zoom,stop(){
     stopped=true;cancel();cancelAnimationFrame(frame);observer.disconnect();
     document.removeEventListener('visibilitychange',visibility);
     scene.traverse(ob=>ob.geometry?.dispose());
     for(const mat of mats.values()){mat.uniforms.tex.value?.dispose();mat.dispose();}
     renderer.dispose();
   }};
   reset();
   // Avoid showing an untextured panel over the poster on slow networks.
   const ready=()=>{
     if(failed)return;
     if(!cover.image){cover.onUpdate=()=>{cover.onUpdate=null;requestAnimationFrame(ready);};return;}
     renderer.render(scene,camera);
     viewer.classList.add('live');
     if(!reduced.matches&&!dirty&&mode==='mount'&&!pointers.size){
       // A single, short turn makes the affordance visible, then the GPU goes idle.
       const t0=performance.now(),target=yaw;
       function settle(now){
         if(stopped||document.hidden||dirty)return;
         const t=Math.min(1,(now-t0)/1650);
         yaw=target-.21*Math.pow(1-t,3);pose();
         if(t<1)anim=requestAnimationFrame(settle);
       }
       anim=requestAnimationFrame(settle);
     }
   };
   ready();
 }
 start().catch(e=>{console.warn('3D preview',e.message);fallback();});
}
