function OrbitViewer(toast){
 'use strict';
 const $=s=>document.querySelector(s),box=$('#canvas-box'),group=$('#viewer');
 const labels={mount:['iPhone Air 磁吸背屏','底边齐平，暖白细纹外壳。柔性短接头额外伸出约 7.7 mm。'],single:['独立小屏','左侧橙键支持自定义。单机形态需接入独立外部电源。'],parts:['逐层查看','从下到上依次是手机、贴合层与磁环、外壳、屏幕。壳内是结构占位，未放入电路与电池。']};
 let mode='mount',drawing,starting,fail=false,scale=1;
 const wire=$('#wire'),glass=$('#glass');
 function script(src){return new Promise((res,rej)=>{const s=document.createElement('script');s.src=src;s.onload=res;s.onerror=rej;document.body.append(s);});}
 function refresh(){
   $('#view-copy b').textContent=labels[mode][0];$('#view-copy p').textContent=labels[mode][1];
   document.querySelectorAll('[data-view]').forEach(b=>{b.classList.toggle('active',b.dataset.view===mode);b.setAttribute('aria-pressed',String(b.dataset.view===mode));});
   wire.disabled=fail||mode!=='mount';
   if(drawing)drawing(mode);
 }
 function fallback(){
   fail=true;box.innerHTML='<img src="assets/flat.webp" alt="静态正视图"><p style="position:absolute;bottom:5px;left:0;right:0;text-align:center;font-size:13px">此浏览器无法显示 3D，可下载模型查看</p>';
   group.querySelectorAll('[data-view],input,[data-cam]').forEach(b=>b.disabled=true);
   toast('已切换到静态预览');mode='mount';refresh();
 }
 async function load(){
   if(starting)return starting;
   return starting=(async()=>{
     $('#load3d').textContent='载入模型…';
     await Promise.all([script('assets/three.min.js'),script('assets/geometry.js'),script('assets/panel.js')]);
     const T=window.THREE,r=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'low-power'});
     const scene=new T.Scene(),cam=new T.OrthographicCamera(-100,100,100,-100,.1,1100);
     cam.position.set(0,0,500);cam.lookAt(0,0,0);const model=new T.Group();scene.add(model);
     const draw=()=>r.render(scene,cam);
     r.setPixelRatio(Math.min(2,window.devicePixelRatio||1));
     r.setClearColor(0xffffff,0);r.outputColorSpace=T.SRGBColorSpace;
     const image=new T.TextureLoader().load(window.ORBIT_SCREEN,draw);
     image.colorSpace=T.SRGBColorSpace;image.anisotropy=4;
     let panel;
     for(const [name,color,layer,raw,faces] of window.ORBIT_GEOMETRY){
       const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(raw,3));g.setIndex(faces);g.computeVertexNormals();
       let metal=['barrel','lensRing','chassis','alignment'].includes(name);
       let material=new T.MeshStandardMaterial({color:'#'+color,roughness:metal?.28:.57,metalness:metal?.43:.04,side:T.DoubleSide});
       if(name==='display'){
         const uv=[];for(let i=0;i<raw.length;i+=3)uv.push(raw[i]/61.6+.5,(raw[i+1]+19.59)/104.2+.5);
         g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
         material=new T.MeshBasicMaterial({map:image,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});panel=material;
       }
       const ob=new T.Mesh(g,material);ob.userData={name,layer};model.add(ob);
     }
     scene.add(new T.HemisphereLight(0xfffdfa,0xdeefff,1.75));
     [[-180,110,300,1.8],[183,-43,0,1.2],[-20,90,-60,1]].forEach(([x,y,z,i])=>{let a=new T.DirectionalLight(0xfffaf4,i);a.position.set(x,y,z);scene.add(a);});
     const canvas=r.domElement;box.replaceChildren(canvas);canvas.setAttribute('role','img');canvas.setAttribute('aria-label','可拖动背屏模型，使用方向键旋转');canvas.tabIndex=0;
     function fit(){
       let w=box.clientWidth,h=box.clientHeight;if(!w||!h)return;
       r.setSize(w,h,false);
       const span=mode==='parts'?248:mode==='single'?150:200;
       const half=Math.max(span,h/w*span*.78)/2/scale;
       cam.left=-half*w/h;cam.right=-cam.left;cam.top=half;cam.bottom=-half;cam.updateProjectionMatrix();draw();
     }
     let move=null,dx=-.13,dy=.1,raf;
     const pos=()=>{model.rotation.set(dx,dy,mode==='parts'?-.15:.075,'YXZ');draw();};
     const reset=()=>{scale=1;dx=mode==='parts'?-.86:-.26;dy=mode==='parts'?.72:.38;pos();fit();};
     let current;
     drawing=(next,action)=>{
       const change=current!==next;current=next;
       model.children.forEach(ob=>{
         const k=ob.userData.layer;
         ob.visible=k===4?mode==='mount'&&wire.checked:k===0?mode!=='single':true;
         ob.position.set(0,mode==='single'?19.59:0,mode==='parts'?[-32,-4,19,43,0][k]:0);
       });
       panel.map=glass.checked?image:null;panel.color.set(glass.checked?0xffffff:0x151618);panel.needsUpdate=true;
       if(change||action==='reset')reset();else fit();
     };
     canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);move=[e.clientX,e.clientY,dx,dy];};
     canvas.onpointermove=e=>{if(!move)return;dy=move[3]+(e.clientX-move[0])/103;dx=move[2]+(e.clientY-move[1])/103;cancelAnimationFrame(raf);raf=requestAnimationFrame(pos);};
     canvas.onlostpointercapture=canvas.onpointerup=canvas.onpointercancel=()=>move=null;
     canvas.onkeydown=e=>{if(!e.key.startsWith('Arrow'))return;e.preventDefault();dy+=(e.key==='ArrowRight'?.18:e.key==='ArrowLeft'?-.18:0);dx+=e.key==='ArrowDown'?.18:e.key==='ArrowUp'?-.18:0;pos();};
     new ResizeObserver(fit).observe(box);drawing(mode);
   })().catch(e=>{console.warn('viewer unavailable',e.message);fallback();});
 }
 $('#load3d').onclick=load;
 document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{mode=b.dataset.view;refresh();load();});
 [glass,wire].forEach(b=>b.onchange=()=>{refresh();load();});
 document.querySelectorAll('[data-cam]').forEach(b=>b.onclick=async()=>{
   const act=b.dataset.cam;
   if(act==='full'){
     try{if(document.fullscreenElement)await document.exitFullscreen();else await group.requestFullscreen();}catch(e){toast('当前浏览器不支持全屏');}
   }
   await load();if(fail)return;
   if(act==='in'||act==='out')scale=Math.max(.48,Math.min(2.8,scale*(act==='in'?1.16:.86)));
   drawing(mode,act);
 });
}
