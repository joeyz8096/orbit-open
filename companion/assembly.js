// Show only one transmitter and one side accessory. Motions follow the back plane.
'use strict';
(()=>{
 const $=id=>document.getElementById(id), opt={power:'tile',accessory:'dial',stand:'yes',open:false,front:false};
 const motion=!matchMedia('(prefers-reduced-motion:reduce)').matches;
 let render=null,loading=false,failed=false;
 const model=$('model'),note=$('modelNote'),world=$('world'),still=$('still');
 const inject=src=>new Promise((ok,bad)=>{
    const tag=document.createElement('script');tag.onload=ok;tag.onerror=bad;tag.src=src;document.head.append(tag)
 });
 function backstop(){
   const tag=opt.front?'Orbit':opt.open?'Orbit-explode':opt.power==='off'||opt.stand==='no'?'Body-rear':opt.power==='puck'?'Puck-rear':opt.accessory==='strap'?'Back-rear':'Orbit-rear';
   still.src='media/'+tag+'.webp';
   if(failed){
     note.textContent='静态参考图 · 3D 暂不可用';
     $('configNote').textContent='当前浏览器无法显示 3D。此处仅展示接近所选组合的参考图，可下载模型查看。';
   }
 }
 function update(view=false){
    for(const key of ['power','accessory','stand'])for(const btn of $(key).children)btn.setAttribute('aria-pressed',String(btn.dataset.value===opt[key]));
    $('explode').textContent=opt.open?'装回去':'拆开看';
    $('explode').setAttribute('aria-pressed',String(opt.open));
    $('explode').disabled=opt.power==='off'&&opt.accessory==='off'&&opt.stand==='no';
    $('flip').textContent=opt.front?'看背面':'看正面';
    model.classList.toggle('noFeet',opt.stand==='no'||opt.open);
    const power={tile:'磁吸电源宽 58 毫米，贴上后总厚约 20.5 毫米。',puck:'换成 7.6 毫米厚的桌面发射盘，电源需藏在底座或桌面内。',off:'取下供电模块后，无电池主机会息屏。'};
    const aux={dial:'旋钮用于切换任务。',strap:'两条穿带槽可固定织带。',off:'空位可试装自制配件。'};
    $('configNote').textContent=power[opt.power]+aux[opt.accessory];
    if(render){render.apply(view);note.textContent=(opt.open?'拆分示意':'3D 模型')+' · 拖动旋转';}
    else backstop();
 }
 function fail(){failed=true;render=null;model.classList.remove('live');still.hidden=false;world.hidden=true;backstop()}
 async function init(){
    if(loading||render||failed)return;loading=true;
    note.textContent='正在加载 3D';
    try{
      await Promise.all([inject('../assets/three.min.js'),inject('data/desk.js')]);
      await inject('lib/mesh.js');
      const T=window.THREE, group=await window.deskMeshes.readDesk();
      const renderer=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'low-power'});
      const scene=new T.Scene(),camera=new T.OrthographicCamera(-120,120,120,-120,.1,2000),body=new T.Group();
      renderer.outputColorSpace=T.SRGBColorSpace;renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));
      scene.environment=window.deskMeshes.environment();camera.position.z=800;
      scene.add(body);body.add(group);
      scene.add(new T.HemisphereLight(0xfffcf0,0xffeee6,1.67));
      function light(color,x,y,z,s){const d=new T.DirectionalLight(color,s);d.position.set(x,y,z);scene.add(d)}
      light(0xfffaf4,3.3,6,5.6,1.55);light(0xffffff,-4,-1,2,.64);
      light(0xfffbf7,-3.8,3,-4.8,1.42);light(0xffffff,4,2,-1,.48);
      const pane=group.children.find(o=>o.userData.id===6),texture=pane.material.map;
      const canvas=renderer.domElement;
      world.replaceChildren(canvas);world.hidden=false;
      let yaw=Math.PI-.42,pitch=.38,separate=0,zoom=1,aspect=1,frame=0,settle=0,isMoving=false;
      const poses=()=>opt.open?[Math.PI-.51,.46]:opt.front?[.36,.41]:[Math.PI-.42,.38];
      const visible=id=>id<170?true:id<180?opt.stand==='yes':id<187?opt.power==='tile':id<191?opt.power==='puck':id<199?opt.accessory==='dial':opt.accessory==='strap';
      const box=new T.Box3(),partBox=new T.Box3(),center=new T.Vector3(),size=new T.Vector3();
      function draw(){
        if(!world.clientHeight||!world.clientWidth)return;
        body.rotation.set(pitch,yaw,0,'ZXY');body.position.set(0,0,0);
        for(const part of group.children){
           const n=part.userData.id;
           part.visible=visible(n);
           if(!part.visible)continue;
           if(n<170)part.position.set(0,0,0);
           else if(n<180)part.position.set(0,-20,0);
           else if(n<191)part.position.set(22,2,-46);
           else part.position.set(-46,4,-26);
           part.position.multiplyScalar(separate);
        }
        body.updateMatrixWorld(true);box.makeEmpty();
        for(const o of group.children)if(o.visible)box.union(partBox.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld));
        box.getCenter(center);box.getSize(size);
        const h=Math.max(106,size.y/.71,size.x/(.81*aspect))/zoom;
        body.position.copy(center).negate();body.position.y+=h*.015;
        camera.left=-h*aspect/2;camera.right=h*aspect/2;camera.bottom=-h/2;camera.top=h/2;
        camera.updateProjectionMatrix();renderer.render(scene,camera);
      }
      function resize(){
         const w=world.clientWidth,h=world.clientHeight;
         if(!w||!h)return;aspect=w/h;renderer.setSize(w,h,false);draw();
      }
      function target(view=true){
         const lit=opt.power!=='off';
         pane.material.map=lit?texture:null;
         pane.material.color.setHex(lit?0xffffff:0x0a1012);pane.material.needsUpdate=true;
         const a=yaw,b=pitch,c=separate,desired=Number(opt.open);
         const [x,y]=view?poses():[a,b],dx=Math.atan2(Math.sin(x-a),Math.cos(x-a)),start=performance.now();
         if(view)zoom=1;
         clearTimeout(settle);cancelAnimationFrame(frame);isMoving=true;
         function move(now){
            const t=motion?Math.min(1,Math.max(0,(now-start)/475)):1;
            const ease=t*t*(3-2*t);yaw=a+dx*ease;pitch=b+(y-b)*ease;separate=c+(desired-c)*ease;draw();
            if(t<1)frame=requestAnimationFrame(move);else isMoving=false;
         }
         if(Math.abs(dx)+Math.abs(y-b)+Math.abs(desired-c)<.003)move(start+500);
         else if(!motion||document.hidden||!document.hasFocus())move(start+510);
         else {
           draw();
           frame=requestAnimationFrame(move);
           // Browser previews can suspend animation frames while staying visible.
           settle=setTimeout(()=>{if(isMoving){clearTimeout(settle);cancelAnimationFrame(frame);move(start+510)}},580);
         }
      }
      let drag=null;
      function stop(){
         if(isMoving){clearTimeout(settle);cancelAnimationFrame(frame);isMoving=false;separate=Number(opt.open)}
      }
      canvas.addEventListener('pointerdown',e=>{
        if(e.button!==0||!e.isPrimary)return;stop();canvas.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,a:yaw,b:pitch};
      });
      canvas.addEventListener('pointermove',e=>{
        if(!drag||!canvas.hasPointerCapture(e.pointerId))return;
        yaw=drag.a+(e.clientX-drag.x)*.0105;
        pitch=Math.max(-1.43,Math.min(1.43,drag.b+(e.clientY-drag.y)*.009));
        draw();
      });
      canvas.addEventListener('lostpointercapture',()=>drag=null);
      canvas.addEventListener('dblclick',()=>target(true));
      canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fail()});
      $('viewport').onkeydown=e=>{
         if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','+','-','Home'].includes(e.key))return;
         e.preventDefault();stop();
         if(e.key==='Home')return target(true);
         if(e.key==='ArrowUp'||e.key==='ArrowDown')pitch=Math.max(-1.44,Math.min(1.44,pitch+(e.key==='ArrowUp'?-.16:.16)));
         else if(e.key==='ArrowLeft'||e.key==='ArrowRight')yaw+=e.key==='ArrowLeft'?-.19:.19;
         else zoom=Math.min(2,Math.max(.72,zoom+(e.key==='+'?.08:-.08)));
         draw();
      };
      new ResizeObserver(resize).observe(world);
      resize();
      if(world.clientWidth&&!renderer.info.render.triangles)throw Error('empty viewport');
      render={apply:target};model.classList.add('live');still.hidden=true;update(true);
    }catch{fail()}finally{loading=false}
 }
 for(const key of ['power','accessory','stand']){
   $(key).onclick=e=>{
      const value=e.target.closest('button')?.dataset.value;if(!value)return;
      opt[key]=value;
      if(opt.stand==='no'&&opt.power==='off'&&opt.accessory==='off')opt.open=false;
      const turn=opt.front;opt.front=false;update(turn);init()
   };
 }
 $('explode').onclick=()=>{opt.open=!opt.open;opt.front=false;update(true);init()};
 $('flip').onclick=()=>{opt.front=!opt.front;opt.open=false;update(true);init()};
 $('reset').onclick=()=>{Object.assign(opt,{power:'tile',accessory:'dial',stand:'yes',open:false,front:false});update(true);init()};
 update();
 if('IntersectionObserver' in window){
   const io=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){io.disconnect();init()}},{rootMargin:'200px'});io.observe(model);
 }else init();
})();
