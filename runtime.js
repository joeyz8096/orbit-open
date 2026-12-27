/* Declarative player. No package strings are interpreted as HTML or JS. */
(function(){
 const {icon,esc,appIcon,clock}=UI;
 const ledColors={green:'#5ac974',orange:'#fa943b',red:'#e04131',blue:'#3e85e6',white:'#fff',violet:'#9066ee'};
 function run(host,raw,options={}){
   const p=Orbit.validate(raw);let dead=false,muted=false,base=0,theme=options.theme||'paper',hiding=false,previousBuzz=0;
   const sim=!!options.sim;
   const vm=Orbit.engine(p,(op,v,extra,state)=>{
     if(op==='buzz'){
        if(Date.now()-previousBuzz<380)return;
        previousBuzz=Date.now();
     }
     if(!sim||op==='workspace'||op==='message'||op==='led'){
       if(options.effect)options.effect(op,v,extra,state);
     }
     if(sim){
       const say=options.status||(()=>{});
       if(op==='record'){vm.patch({playing:1-state.playing});say(state.playing?'已结束录音演示':'正在模拟录音，不访问麦克风');}
       else if(op==='mark'){if(state.playing)vm.patch({marked:state.marked+1});say(state.playing?'已添加时间戳':'请先开始录音');}
       else if(op==='listen')say('语音演示 · 手机上的应用可启用麦克风');
       else if(op==='photo')say('相机演示 · 真机拍摄需要授权');
       else if(op==='buzz')say('模拟振动 · '+v+' ms');
       else if(op==='say')say(v);
       else if(op==='led')say(v==='off'?'模拟指示灯已熄灭':'扩展板模拟亮灯');
       else if(op==='pin')say('模拟引脚 '+v+' → '+extra);
     }
   });
   host.innerHTML='<div class="oa '+theme+'" style="--accent:'+p.color+'"><header><span>'+icon(appIcon(p))+esc(p.name)+'</span><small>'+(sim?'模拟':'本机')+'</small></header><div class="oa-stage"></div><div class="oa-note" role="status"></div><div class="oa-ctrl">'+p.buttons.map((b,i)=>'<button class="oa-key" data-index="'+i+'">'+esc(b)+'</button>').join('')+'</div></div>';
   const find=q=>host.querySelector(q),stage=find('.oa-stage'),note=find('.oa-note'),ctrl=find('.oa-ctrl');
   let drag=false,prevX,origin=Date.now(),lastHTML='',previousPaint;
   function draw(s=vm.read()){
     if(dead)return;
     const privacy=hiding||s.hidden;
     // Older Android WebViews dispatch accessibility events on every text assignment.
     // Quantize motion to visible increments, leaving the unrounded values in the engine.
     const stamp=JSON.stringify([privacy,s.tilt,Math.round((s.roll||0)*10),Math.round((s.pitch||0)*10),s.playing,s.seconds,s.remaining,s.value,s[p.metric],s.marked,s.running,s.pending,s.errors,s.humidity,s.message,s.led,s.page]);
     if(stamp===previousPaint)return;previousPaint=stamp;
     find('header span').innerHTML=privacy?icon('shield')+' 已隐藏':icon(appIcon(p))+esc(p.name);
     let body='',value=s[p.metric],v=value==null?'—':Math.round(value*1000)/1000;
     let title='<div class="oa-value"><span>'+esc(v)+'</span></div><div class="oa-unit">'+esc(p.unit)+'</div>';
     const graph='<div class="oa-graphic">'+icon(appIcon(p),60,1.35)+'</div>';
     let tip=s.message||p.summary;
     if(privacy){body=icon('shield',58,1.3);tip='轻触下方按钮恢复';}
     else if(p.view==='level'){
       const center=s.tilt!=null&&s.tilt<=p.target;
       body='<div class="oa-level '+(center?'centered':'')+'"><i style="left:'+clamp(50+(s.roll||0)*1.62,19,81)+'%;top:'+clamp(50+(s.pitch||0)*1.62,19,81)+'%"></i></div><div class="oa-value">'+(s.tilt==null?'—':s.tilt.toFixed(1))+'°</div>';
       tip=s.tilt==null?'等待姿态数据':center?'已放平':sim?'拖动气泡，试着放平':'缓慢调整设备角度';
     }else if(p.view==='timer'||p.view==='dial'){
       const timer=p.view==='timer',pct=timer?s.remaining/p.initial:s.value/100;
       body='<div class="oa-circle"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" stroke-width="4" stroke="var(--track)" fill="none"/><circle cx="50" cy="50" r="46" stroke-width="4" stroke-linecap="round" stroke="var(--accent)" stroke-dasharray="'+(pct*289)+' 290" fill="none"/></svg><strong>'+(timer?clock(s.remaining):s.value+'%')+'</strong></div>';
     }else if(p.view==='voice'||p.view==='recorder'){
       body='<div class="oa-wave '+(s.playing?'live':'')+'">'+[10,32,23,57,84,39,67,47,27,73,64,45,22,35,12].map((x,i)=>'<i style="height:'+x+'%;animation-delay:-'+i*39+'ms"></i>').join('')+'</div>'+(p.view==='recorder'?'<div class="oa-value">'+clock(s.seconds)+'</div><span class="oa-unit">'+s.marked+' 个标记</span>':title);
     }else if(p.view==='face'||p.view==='tasks'){
       let field=p.view==='face'?['running','pending','errors','running'][s.page]:p.metric;
       if(p.view==='face')body+='<div class="oa-face"><i></i><i></i></div>';
       body+='<div class="oa-value">'+(s[field]==null?'—':s[field])+'</div><div class="oa-unit">'+esc(({running:'项运行中',pending:'项待确认',errors:'项异常'})[field]||p.unit)+'</div><div class="oa-leds">'+Array.from({length:6},(_,i)=>'<i class="'+(i<(s[field]||0)?'on':'')+'"></i>').join('')+'</div>';
       if(s[field]==null)tip='还没有连接任务源';
     }else if(p.view==='weather'){
       body=graph+title+'<div class="oa-count">'+(s.humidity==null?'—':s.humidity)+' % RH</div>';
     }else if(['meter','count','tag','compass'].includes(p.view)){
       body=graph+title;if(p.view==='meter')body+='<div class="oa-meter"><i style="width:'+clamp((v||0)/(p.target||800)*50,0,100)+'%"></i></div>';
     }else body=graph;
     if(p.permissions.includes('ble')&&!privacy)body+='<i class="oa-led" aria-label="指示灯" style="background:'+(ledColors[s.led]||'var(--track)')+'"></i>';
     if(body!==lastHTML){stage.innerHTML=body;lastHTML=body;}
     note.textContent=tip;
     Array.from(ctrl.children).forEach((el,i)=>{
       el.hidden=privacy&&i>0;
       el.textContent=privacy?'恢复显示':i===0&&(p.view==='timer'||p.view==='recorder')&&s.playing?(p.view==='timer'?'暂停':'结束录音'):p.buttons[i];
     });
   }
   function clamp(x,min,max){return Math.min(max,Math.max(min,x))||0;}
   function send(event,data){
     if(dead)return;
     const s=vm.dispatch(event,data);draw(s);
     if(!sim&&p.view==='dial'&&['dial','primary','secondary'].includes(event)&&options.effect)options.effect('brightness',s.value,0,s);
     if(options.change)options.change(event,s);
     return s;
   }
   function button(i){
     if(hiding||vm.read().hidden){hiding=false;vm.patch({hidden:false});draw();return;}
     if(p.view==='timer'&&i===0)origin=Date.now();
     send(['primary','secondary','plus','minus'][i]);
   }
   ctrl.onclick=e=>{const b=e.target.closest('[data-index]');if(b)button(+b.dataset.index);};
   function move(e){
     if(!drag)return;
     let b=stage.getBoundingClientRect();
     if(p.view==='level'){
       const r=stage.querySelector('.oa-level');if(!r)return;
       b=r.getBoundingClientRect();
       send('motion',{roll:(e.clientX-b.left-b.width/2)/b.width*62,pitch:(e.clientY-b.top-b.height/2)/b.height*62});
     }else if(p.view==='dial'){
       const d=Math.round((e.clientX-prevX)/2);if(d){prevX=e.clientX;send('dial',{turn:d});}
     }
   }
   if((sim&&p.view==='level')||p.view==='dial'){
     stage.classList.add('control');
     stage.onpointerdown=e=>{drag=true;prevX=e.clientX;stage.setPointerCapture(e.pointerId);move(e);};
     stage.onpointermove=move;stage.onpointercancel=stage.onpointerup=()=>drag=false;
   }
   send('open');
   if(sim){
     if(p.permissions.includes('motion'))send('motion',{roll:9,pitch:-7,rotation:1,acceleration:9.8,heading:132});
     if(p.permissions.includes('power'))send('power',{battery:76});
     if(p.permissions.includes('status'))send('task',{pending:2,running:4,errors:0});
     if(p.permissions.includes('light'))send('light',{light:285,distance:6});
     if(p.permissions.includes('barometer'))send('pressure',{pressure:1013});
     if(p.permissions.includes('location'))send('arrive',{latitude:31.231,longitude:121.476});
     if(p.permissions.includes('ble'))send('environment',{temperature:23.5,humidity:61});
   }
   let ticker=setInterval(()=>{
     const gap=Math.min(90,Math.floor((Date.now()-origin)/1000));
     if(gap<1)return;origin+=gap*1000;
     if(vm.read().playing||p.rules.some(r=>r.on==='tick')){
       for(let i=0;i<gap;i++)vm.dispatch('tick');
       draw();
     }
   },200);
   let pressTimer;
   const hardwareKey=(action='preset')=>{
     if(hiding||vm.read().hidden){button(0);return;}
     if(action==='hide'){hiding=!hiding;draw();}else if(action==='primary'||action==='secondary')button(action==='primary'?0:1);
     else if(p.rules.some(r=>r.on==='double')){
       if(pressTimer){clearTimeout(pressTimer);pressTimer=null;send('double');}
       else pressTimer=setTimeout(()=>{pressTimer=null;if(!dead){if(p.rules.some(r=>r.on==='key'))send('key');else button(0);}},310);
     }else if(p.rules.some(r=>r.on==='key'))send('key');else button(0);
   };
   return {send,read:vm.read,patch:c=>{vm.patch(c);draw();},theme:(t,c)=>{find('.oa').className='oa '+t;find('.oa').style.setProperty('--accent',c||p.color);},
     key:hardwareKey,
     dispose:()=>{dead=true;clearTimeout(pressTimer);clearInterval(ticker);host.innerHTML='';}};
 }
 window.OrbitPlay=run;
})();
