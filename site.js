(function(){
'use strict';
const $=s=>document.querySelector(s),$$=s=>Array.from(document.querySelectorAll(s)),{icon,esc,saveAs,appIcon}=UI,O=Orbit;
$$('[data-icon]').forEach(e=>e.innerHTML=icon(e.dataset.icon));
let toastTimer;function toast(text){$('#toast').textContent=text;$('#toast').classList.add('active');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('active'),3200);}
const modal=$('#modal'),edition=document.documentElement.dataset.edition||'project';
function dialog(title,body,mode=''){
  modal.className=mode;$('#dialog-title').textContent=title;$('#modal-body').innerHTML=body;if(!modal.open)modal.showModal();
}
function dismiss(){modal.close();}
$('#dismiss').onclick=dismiss;
modal.onclose=()=>{$('#modal-body').innerHTML='';modal.className='';};
modal.onclick=e=>{if(e.target!==modal)return;const b=modal.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dismiss();};
$('#menu').onclick=()=>$('#menu').setAttribute('aria-expanded',String($('#nav').classList.toggle('open')));
$$('#nav a').forEach(a=>a.onclick=()=>{$('#nav').classList.remove('open');$('#menu').setAttribute('aria-expanded','false');});
const pics=[['hero','背面 · 磁吸安装'],['flat','正视图 · 独立触屏'],['side','侧视图 · USB-C 供电']];
let angle=0,picTimer;
const visual=$('#hero-img');
function picture(index){
 angle=(index+pics.length)%pics.length;
 $$('#angles button').forEach((e,i)=>{e.classList.toggle('active',i===angle);e.setAttribute('aria-pressed',String(i===angle));});
 $('#hero-tag').textContent=pics[angle][1];
 visual.classList.add('fade');clearTimeout(picTimer);
 picTimer=setTimeout(()=>{visual.src='assets/'+pics[angle][0]+'.webp';visual.alt=pics[angle][1];visual.decode().catch(()=>{}).finally(()=>visual.classList.remove('fade'));},170);
}
$('#angles').innerHTML=pics.map((x,i)=>'<button data-angle="'+i+'" aria-pressed="'+(i===0)+'" aria-label="'+x[1]+'" class="'+(!i?'active':'')+'"></button>').join('');
$$('[data-angle]').forEach(b=>b.onclick=()=>picture(+b.dataset.angle));
$('#prev-pic').onclick=()=>picture(angle-1);$('#next-pic').onclick=()=>picture(angle+1);
let startx;
$('#hero-visual').addEventListener('touchstart',e=>startx=e.touches[0].clientX,{passive:true});
$('#hero-visual').addEventListener('touchend',e=>{let dx=e.changedTouches[0].clientX-startx;if(Math.abs(dx)>60)picture(angle+(dx<0?1:-1));},{passive:true});
$('#hero-enlarge').onclick=()=>dialog(pics[angle][1]+' · 概念渲染','<img src="assets/'+pics[angle][0]+'.webp" alt="产品细节">','m-photo');
let app,player,current='create',ai=null,theme='paper',key='preset',loadKind='app',cancel;
const store=OrbitStorage(()=>{if(current==='shelf')shelf();},msg=>toast(msg));
const lib=OrbitLibrary(store);
const note=(t,bad=false)=>{$('#note').textContent=t;$('#note').classList.toggle('error',bad);};
const status=t=>$('#simmsg').textContent=t;
function previewPage(id='chat'){
 dialog('ORBIT 桌面 · 示例环境','<iframe title="示例桌面" src="pocket.html?demo=1#'+encodeURIComponent(id)+'"></iframe>','m-desk');
}
window.addEventListener('message',e=>{
 const frame=$('#modal-body iframe');
 if(!frame||frame.contentWindow!==e.source||!e.data)return;
 if(e.data.type==='editOrbit'){try{let p=O.validate(e.data.app);dismiss();pick(p,true);}catch(err){toast(err.message);}}
});
$('#open-pocket').onclick=$('#try-desk').onclick=()=>previewPage();
function showResult(){
 if(matchMedia('(max-width:700px)').matches){
   if(document.activeElement&&document.activeElement.blur)document.activeElement.blur();
   $('.simulator').scrollIntoView({block:'start'});
 }
}
$('#back-edit').onclick=()=>$('#studio').scrollIntoView({block:'start'});
// Test every input granted to the current preview, including additional rules.
const labs={
 motion:['姿态与方向',['roll','侧倾角 °',-180,180,6],['pitch','俯仰角 °',-180,180,8],['heading','方向 °',0,360,132],['acceleration','加速度',0,250,9.8],['rotation','角速度',-50,50,0]],
 environment:['温湿度',['temperature','温度 °C',-40,125,24],['humidity','湿度 %',0,100,60]],
 dial:['转动旋钮',['turn','旋钮增量',-99,99,5]],press:['按下扩展键'],key:['单按侧键'],double:['双按侧键'],
 task:['任务数量',['running','运行中',0,999,1],['pending','待确认',0,999,2],['errors','异常',0,999,0]],
 light:['光照与距离',['light','照度 lx',0,150000,80],['distance','距离 cm',0,500,3]],
 pressure:['气压',['pressure','气压 hPa',1,1500,1013]],power:['电量',['battery','电量 %',0,100,20]],
 tag:['碰一碰 NFC'],arrive:['位置更新',['latitude','纬度',-90,90,31.231],['longitude','经度',-180,180,121.476]],
 tick:['时钟前进一秒'],finish:['计时结束']
};
function available(p){
 return Object.keys(labs).filter(k=>p.rules.some(r=>r.on===k)||k==='tick'&&p.view==='timer'||O.events[k]&&p.permissions.includes(O.events[k])&&(!['double','press','key'].includes(k)));
}
$('#test-input').onclick=()=>{
 const keys=available(app).sort((a,b)=>Number(app.rules.some(q=>q.on===b))-Number(app.rules.some(q=>q.on===a)));
 if(!keys.length)return;
 dialog('模拟输入','<p>只改变预览里的读数，不会访问设备。</p><form id="signals"><select aria-label="输入事件" id="event-choice">'+keys.map(k=>'<option value="'+k+'">'+labs[k][0]+'</option>').join('')+'</select><div id="values"></div><button type="submit" class="pill dark">发送到预览</button></form>');
 const choice=$('#event-choice');
 function fields(){
   const state=player.read(),spec=labs[choice.value];
   $('#values').innerHTML=spec.slice(1).map(([k,text,min,max,v])=>'<label>'+text+'<input type="number" required step="'+(['pending','running','errors','turn'].includes(k)?'1':'any')+'" min="'+min+'" max="'+max+'" name="'+k+'" value="'+(Number.isFinite(state[k])?state[k]:v)+'"></label>').join('');
 }
 choice.onchange=fields;fields();
 $('#signals').onsubmit=e=>{
   e.preventDefault();const name=choice.value,data={};
   for(const [k,v] of new FormData(e.target))data[k]=Number(v);
   dismiss();
   if(name==='finish'&&app.view==='timer')Object.assign(data,{playing:0,remaining:0});
   player.send(name,data);showResult();
 };
};
function sensors(p){
 $('#test-input').hidden=!available(p).length;
 const slot=$('#sensors');slot.replaceChildren();
 function add(name,act){let b=document.createElement('button');b.textContent=name;b.onclick=act;slot.append(b);}
 function slider(label,min,max,v,act){
  const r=document.createElement('input');r.min=min;r.max=max;r.type='range';r.value=v;r.setAttribute('aria-label',label);
  r.oninput=()=>act(+r.value);slot.append(r);
 }
 if(p.view==='level'){
   status('拖动气泡，或试试自动放平');add('放平',()=>player.send('motion',{pitch:0,roll:0}));add('倾斜',()=>player.send('motion',{pitch:-9,roll:12}));
 }else if(p.permissions.includes('status')){
   status('模拟任务 · 改变数量查看反馈');add('待确认 +1',()=>player.send('task',{pending:(player.read().pending||0)+1}));add('全部完成',()=>player.send('task',{pending:0,running:0}));
 }else if(p.permissions.includes('light')){
   status('模拟环境光');slider('环境光',0,900,285,v=>player.send('light',{light:v}));
 }else if(p.permissions.includes('barometer')){
   status('模拟气压');slider('气压',900,1080,1013,v=>player.send('pressure',{pressure:v}));
 }else if(p.view==='weather'){
   status('滑动模拟温度变化');slider('温度',-10,48,24,v=>player.send('environment',{temperature:v}));
 }else if(p.view==='tag'){
   status('标签仅触发事件，不读取卡号');add('模拟贴近标签',()=>player.send('tag'));
 }else if(p.view==='timer'){
   status('试试橙色侧键');add('快进至最后三秒',()=>{player.patch({playing:1});let n=player.read().remaining;player.send('tick',{remaining:Math.min(n||4,4)});});
 }else if(p.view==='dial'){status('左右滑动刻度，或模拟实体旋钮');add('左转',()=>player.send('dial',{turn:-10}));add('右转',()=>player.send('dial',{turn:10}));}
 else{status('模拟模式 · 试试橙色侧键');add('按一下',()=>player.key(key));add('重新运行',()=>pick(app));}
}
// Keep each suggested prompt reproducible by the browser's offline template matcher.
const prompts={
 level:'做个水平仪，放平了就轻轻震一下。',focus:'专注 25 分钟，时间到了提醒我。',memo:'录音时，按一下侧键标记重点。',
 friend:'做个语音助手，能读简报。',flow:'有任务等我确认时，震一下。',pal:'让桌宠跟着任务换表情。',
 photo:'拍张照片，再问个问题。',deck:'把常用的快捷键放在一起。',code:'在小屏上打开终端。',mac:'连回我的 Mac 看桌面。',
 dial:'做个调光旋钮，转一转就能调亮灯。',climate:'做个气象站，太热时亮灯。',light:'光线太暗时提醒我。',
 pressure:'告诉我现在的气压。',counter:'按一下就加一，帮我计数。',tag:'碰一碰 NFC 标签，记一次。',
 place:'打开时显示我所在的坐标。',beacon:'有待确认的事项时，让旋钮亮灯。',switch:'做两个开关，分别控制 D0 和 D1。'
};
function pick(raw,go=false){
 const p=O.validate(raw);if(player)player.dispose();app=p;
 $('#appname').value=p.name;$('#revision').value=p.version;$('#json').value=JSON.stringify(p,null,2);
 $('#colors').innerHTML=O.shades.map((c,i)=>'<button aria-label="'+['橙','蓝','绿','紫','红','青','黑'][i]+'色" style="background:'+c+'" data-color="'+c+'" class="'+(c===p.color?'active':'')+'"></button>').join('');
 $$('#colors button').forEach(b=>b.onclick=()=>pick({...app,color:b.dataset.color}));
 player=OrbitPlay($('#sim'),app,{theme,sim:true,status,effect:(op,v)=>{if(op==='workspace')previewPage(v);}});
 sensors(p);note('');
 if(go){mode('create');$('#idea').value=prompts[p.id]||p.summary;$('#provider').value='local';$('#studio').scrollIntoView({block:'start'});}
}
function mode(name){
 current=name;$$('.panel').forEach(p=>p.hidden=p.id!==name);
 $$('#modes button').forEach(b=>{b.classList.toggle('active',b.dataset.mode===name);b.setAttribute('aria-pressed',String(b.dataset.mode===name));});
 if(name==='shelf')shelf();note('');
}
$$('#modes button').forEach(b=>b.onclick=()=>mode(b.dataset.mode));
$('#side-key').onclick=()=>player.key(key);
$('#edit-rules').onclick=()=>{
 dialog('触发规则','<div id="rules"></div>');
 OrbitRules($('#rules'),app,p=>{pick(p);dismiss();note('已更新预览。安装或导出，即可保存。');showResult();});
};
$$('[data-studio]').forEach(b=>b.onclick=()=>{
 mode('create');
 $('#studio').scrollIntoView();
});
$('#surface').onchange=e=>{theme=e.target.value;player.theme(theme);};
$('#keyaction').onchange=e=>key=e.target.value;
$('#save-theme').onclick=()=>saveAs('orbit-theme.json',JSON.stringify({format:'orbit-theme-1',theme,key,color:app.color},null,2)).catch(e=>note(e.message,true));
$('#open-theme').onclick=()=>{loadKind='theme';$('#filein').click();};
$('#import-app').onclick=()=>{loadKind='app';$('#filein').click();};
$('#filein').onchange=async e=>{
 const file=e.target.files[0];e.target.value='';if(!file)return;
 try{
   if(file.size>65536)throw Error('文件过大');
   const s=await file.text();
   if(loadKind==='theme'){
     let t=O.readTheme(JSON.parse(s));
     const updated=O.validate({...app,color:t.color});$('#surface').value=theme=t.theme;$('#keyaction').value=key=t.key;pick(updated);note('主题已载入');
   }else{pick(O.parse(s));mode('source');note('已载入预览。安装前请检查权限。');}
 }catch(x){note(x.message,true);}
};
function setFromEditor(){
 const obj=O.validate(JSON.parse($('#json').value),true);pick(obj);return obj;
}
$('#apply-src').onclick=()=>{try{setFromEditor();note('规则已校验，权限已按动作重新计算。');}catch(e){note(e.message,true);}};
$('#restore').onclick=()=>{pick(app);note('已恢复至上次运行的版本');};
async function copy(text){try{await navigator.clipboard.writeText(text);toast('已复制');}catch(e){dialog('复制内容','<textarea rows="8" readonly>'+esc(text)+'</textarea>');$('#modal-body textarea').select();}}
$('#copy-code').onclick=()=>copy($('#json').value);
async function create(){
 const text=$('#idea').value.trim();if(!text)return note('先写下你的想法',true);
 if(cancel){cancel.abort();cancel=null;return;}
 try{
   if($('#provider').value==='ai'&&ai){
     const req=cancel=new AbortController();
     note('正在生成应用规则…');$('#generate').innerHTML='停止 '+icon('stop');$('#generate').setAttribute('aria-label','停止生成');
     const next=await ai.json(O.prompt(text),{signal:req.signal,modelTier:'quick'});
     if(req.signal.aborted)return;
     if(next.error)throw Error(String(next.error).slice(0,140));
     pick(O.validate(next,true));note('AI 草稿已生成。查看源码后再安装。');
   }else{pick(O.compile(text));note('正在预览「'+app.name+'」');}
   showResult();
 }catch(e){note(e.name==='AbortError'?'已停止':e.message,true);}
 finally{cancel=null;$('#generate').innerHTML='预览 '+icon('arrow');$('#generate').setAttribute('aria-label','生成预览');}
}
$('#make').onsubmit=e=>{e.preventDefault();create();};
$('#idea').onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();create();}};
$$('#ideas button').forEach(b=>b.onclick=()=>{$('#idea').value=b.textContent;$('#provider').value='local';create();});
$('#download').onclick=async()=>{try{if(current==='source')setFromEditor();await saveAs(app.id+'.orbit',JSON.stringify(app,null,2));}catch(e){note(e.message,true);}};
function confirmApp(next,revert=false){
 const p=O.validate(next),r=lib.all().find(x=>x.current.id===p.id);
 if(!revert&&r&&JSON.stringify(r.current)!==JSON.stringify(p)&&r.current.version>=p.version)p.version=r.current.version+1;
 dialog((revert?'回退':'安装')+'「'+p.name+'」','<p>v'+p.version+' · 仅保存在预览库，模拟以下能力。'+(r&&!revert?' 更新后保留上一个版本。':'')+'</p>'+
 p.permissions.map(k=>'<label><input type="checkbox" value="'+k+'">'+esc(O.permissions[k])+'</label>').join('')+
 '<div id="permission-error" role="alert"></div><button class="pill dark" id="confirm">'+(revert?'确认回退':'确认安装')+'</button>');
 $('#confirm').onclick=()=>{
   const grants=$$('#modal-body input:checked').map(b=>b.value);
   try{pick(revert?lib.undo(p.id,grants):lib.install(p,grants));dismiss();mode('shelf');note('已保存「'+p.name+'」v'+p.version);}
   catch(e){$('#permission-error').textContent=e.message;}
 };
}
$('#install').onclick=()=>{try{if(current==='source')setFromEditor();confirmApp(app);}catch(e){note(e.message,true);}};
function shelf(){
 const list=lib.all();
 $('#shelf-list').innerHTML=list.map(({current:p,before},i)=>'<div class="shelfrow"><b>'+esc(p.name)+' · v'+p.version+'</b><button data-play="'+i+'">运行</button>'+(before?'<button data-undo="'+i+'">回退</button>':'')+'<button aria-label="移除 '+esc(p.name)+'" data-remove="'+i+'">'+icon('trash',18)+'</button></div>').join('')||'<p class="hint">还没有安装应用。先试一个模板，或从文件导入。</p>';
 $$('[data-play]').forEach(b=>b.onclick=()=>{pick(list[b.dataset.play].current);showResult();});
 $$('[data-undo]').forEach(b=>b.onclick=()=>confirmApp(list[b.dataset.undo].before,true));
 $$('[data-remove]').forEach(b=>b.onclick=()=>{
   let p=list[b.dataset.remove].current;
   dialog('移除 '+p.name,'<p>当前应用和上一个版本都将从本机预览库中移除。</p><button class="pill dark" id="remove-confirm">移除应用</button>');
   $('#remove-confirm').onclick=()=>{lib.remove(p.id);if(p.id===app.id)pick(O.get('focus'));dismiss();shelf();};
 });
}
pick(O.get('focus'));mode('create');


const catalog=[
 ['精选',['pal','focus','memo','flow','dial','climate']],
 ['生活',['focus','light','counter','tag','place','pressure','level']],
 ['创作',['memo','friend','photo','pal']],
 ['工作',['flow','deck','code','mac']],
 ['扩展板',['dial','climate','beacon','switch']]
];
const galleryTitles={pal:'星伴',flow:'任务提醒',friend:'语音助手',tag:'NFC 计数',deck:'快捷操作',place:'我的坐标',beacon:'提醒灯',memo:'录音笔',code:'终端',photo:'拍照提问'};
const captions={
 pal:'让小伙伴陪你等任务完成',focus:'留 25 分钟，专心做一件事',memo:'边录音，边标记重点',flow:'有事等你确认时，轻轻震一下',
 dial:'转动旋钮，调节灯光亮度',climate:'看温湿度，太热时亮灯提醒',mac:'连回 Mac，查看电脑桌面',friend:'问问还有哪些事等你确认',
 deck:'一键打开项目、文件和终端',beacon:'需要确认时，旋钮就会亮起',place:'打开看坐标，退出就停止定位',
 code:'接着写代码，查看运行结果',pressure:'查看当前气压',tag:'碰一下记一次，不保存卡号',switch:'分别控制两个开关',
 photo:'拍张照片，问问眼前的东西',counter:'每按一下，记一次',light:'光线太暗时提醒你',level:'放平时轻轻震一下'
};
const galleryArt={
 pal:'<rect x="10" y="11" width="4.7" height="10.5" rx="2.35"/><rect x="25.3" y="11" width="4.7" height="10.5" rx="2.35"/><path d="M17 23q3 4 6 0" stroke="currentColor" stroke-width="1.7" fill="none" stroke-linecap="round"/>',
 memo:'<path d="M6 18v4m4-9v14m4-18v22m4-16v10m4-14v18m4-22v26m4-18v10m4-7v4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
 focus:'<g stroke="currentColor" fill="none"><circle cx="20" cy="21.5" r="11.5" stroke-width="2.2"/><path d="M17 6h6M20 22l6-6" stroke-width="2.4" stroke-linecap="round"/></g><circle cx="20" cy="22" r="1.8"/>',
 dial:'<circle cx="20" cy="20" r="14.6" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="1 3.18"/><circle cx="20" cy="20" r="11"/><path d="M24 16l2-2" stroke="#685235" stroke-width="2.5" stroke-linecap="round"/>',
 climate:'<circle cx="25" cy="14" r="7" fill="#ffe075"/><path d="M12 29a6 6 0 0 1-.5-12 9 9 0 0 1 17 2 5 5 0 0 1-.5 10z"/>',
 flow:'<g fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m7 13 3 3 6-7m-9 16 3 3 6-7m5-8h11M21 25h11"/></g>'
};
function appBadge(p){
 const mark=galleryArt[p.id];
 return mark?'<svg viewBox="0 0 40 40" fill="currentColor" aria-hidden="true">'+mark+'</svg>':icon(appIcon(p),25,1.75);
}
let category=0,all=false;
function gallery(){
 const expanded=category===0&&all;
 $$('#categories button').forEach((e,i)=>{
   e.classList.toggle('active',i===category);
   e.setAttribute('aria-pressed',String(i===category));
   if(!i)e.textContent=expanded?'全部':'精选';
 });
 const list=expanded?catalog.flatMap(([_,ids],i)=>i?ids.map(O.get):[]):catalog[category][1].map(O.get);
 const more=$('#all-apps');
 more.hidden=category>0;
 more.setAttribute('aria-expanded',String(expanded));
 more.innerHTML=expanded?'收起 '+icon('minus'):'全部 '+O.templates.length+' 款应用 '+icon('down');
 $('#templates').innerHTML=list.map(p=>
   '<button class="example" data-template="'+p.id+'"><span class="app-badge" aria-hidden="true">'+appBadge(p)+'</span>'+
   '<span class="app-label"><b>'+esc(galleryTitles[p.id]||p.name)+'</b><small>'+esc(captions[p.id]||p.summary)+'</small></span>'+
   '<span class="app-enter" aria-hidden="true">'+icon('right',18,1.9)+'</span></button>'
 ).join('');
 $$('#templates button').forEach(b=>b.onclick=()=>{pick(O.get(b.dataset.template),true);showResult();});
}
$('#categories').innerHTML=catalog.map(c=>'<button>'+c[0]+'</button>').join('');
$$('#categories button').forEach((b,i)=>b.onclick=()=>{category=i;all=false;gallery();});
$('#all-apps').onclick=()=>{all=!all;gallery();if(!all)$('#gallery').scrollIntoView();};gallery();
const dev={
 voice:['“还有几件事等我确认？”用 CoreS3 LITE 试做语音挂件。先在电脑上预览四项任务数量，再接入实验版实时语音。','CoreS3 LITE  /  示例','python3 sdk/live_counts.py --demo --preview\n\nAH1 D 2 0 1 0\n\n运行中 2    待审批 0\n待输入 1    异常 0'],
 pack:['从一个 25 分钟的专注钟开始。用这组命令创建、检查、打包和预览应用。','Terminal','./sdk/orbit create "专注 25 分钟"\n./sdk/orbit check focus.json\n./sdk/orbit pack focus.json\n./sdk/orbit preview focus.orbit'],
 board:['比如，倾斜角度小于或等于 1.5° 时，震一下并亮绿灯。用蓝牙连接 XIAO ESP32-S3，手机的 USB-C 口就能留给电源。','level.orbit  /  rules','{\n  "on": "motion", "edge": true,\n  "if": ["tilt", "<=", 1.5],\n  "do": [["buzz", 55], ["led", "green"]]\n}'],
 native:['想在自己的 Android 应用里调用背屏？从装箱计数器示例开始，用 AIDL 查询设备支持的功能，再把草稿发到背屏预览。','IOrbit.aidl','interface IOrbit {\n  String capabilities();\n  String snapshot();\n  boolean preview(String orbitJson);\n}']};
function devMode(k){let [p,f,c]=dev[k];$('#devdesc').textContent=p;$('#filename').textContent=f;$('#snippet').textContent=c;$$('[data-dev]').forEach(b=>b.classList.toggle('active',b.dataset.dev===k));}
$$('[data-dev]').forEach(b=>b.onclick=()=>devMode(b.dataset.dev));devMode('pack');$('#copy-dev').onclick=()=>copy($('#filename').textContent.includes('CoreS3')?$('#snippet').textContent.split('\n')[0]:$('#snippet').textContent);
function asset(name){
 const a=document.createElement('a');
 a.href='downloads/'+name;a.download=name;document.body.append(a);a.click();a.remove();
}
$('#board-download').onclick=()=>asset('ORBIT-Firmware.zip');
$('#model-download').onclick=()=>asset('ORBIT-Design.zip');$('#sdk').onclick=()=>asset('ORBIT-SDK.zip');
$('#dev-help').onclick=()=>{
 dialog('开始开发','<p>下载并解压 SDK。安装 Node.js 22 或更高版本，在解压目录用终端运行示例。用 Ctrl + C 结束预览。</p><p>开发包包含 19 个应用、协议与命令行。需要真机的示例请先看对应硬件和权限说明。仅安装你信任的来源。</p><div class="dialog-links"><button id="get-doc">下载开发套件 '+icon('download')+'</button><button id="try-src">编辑专注钟源码 '+icon('out')+'</button></div>');
 $('#get-doc').onclick=()=>{dismiss();asset('ORBIT-SDK.zip');};
 $('#try-src').onclick=()=>{dismiss();pick(O.get('focus'),true);mode('source');};
};
const publishedURL=document.querySelector('link[rel="canonical"]').href;
function openShare(){
  $('#nav').classList.remove('open');
  $('#menu').setAttribute('aria-expanded','false');
  dialog('分享 ORBIT Open',
    '<div class="share-main"><a href="assets/qr.png" download="ORBIT-Open.png" aria-label="保存二维码" title="保存二维码"><img src="assets/qr.png" width="204" height="204" style="height:auto" alt="ORBIT Open 公开体验网址二维码"></a>'+
    '<p>扫码访问，或点击保存二维码。<br>只分享首页，不含你的草稿。</p>'+
    '<input id="share-address" aria-label="公开网址" readonly value="'+esc(publishedURL)+'">'+
    '<div class="share-actions"><button class="pill dark" id="copy-link">复制链接</button>'+
    '<button class="pill native-share" hidden id="native-share">更多分享</button></div>'+
    '<p class="share-status" role="status"></p></div>', 'share-sheet');
  const addr=$('#share-address'), status=$('.share-status'), native=$('#native-share');
  addr.onclick=()=>addr.select();
  $('#copy-link').onclick=async()=>{
    try{
      await navigator.clipboard.writeText(publishedURL);
      status.textContent='已复制公开链接';
    }catch(e){
      addr.focus();addr.select();
      status.textContent='已选中网址，请手动复制';
    }
  };
  if(typeof navigator.share==='function'){
    native.hidden=false;
    native.onclick=async()=>{
      try{await navigator.share({title:'ORBIT Open',url:publishedURL});}
      catch(e){if(e.name!=='AbortError')status.textContent='请选择复制链接';}
    };
  }
}
$$('[data-share]').forEach(button=>button.onclick=openShare);

const hw=['RGB 旋钮','温湿度','双按键','墨水屏','第二个旋钮','按键扩展','数字输出与调光'],on=new Set([0,1,2]);
$('#accessories').innerHTML=hw.map(t=>'<button>'+t+'</button>').join('');
function pins(){
 const keys=on.has(2),expand=on.has(5),screen=on.has(3),outputs=on.has(6),collision=on.has(0)&&on.has(4),overflow=keys&&!expand&&screen;
 $$('#accessories button').forEach((b,i)=>{b.classList.toggle('active',on.has(i));b.setAttribute('aria-pressed',String(on.has(i)));});
 let items=[['D4 · D5','I²C 总线'],['旋钮 #1',on.has(0)?'0x3F':''],['温湿度',on.has(1)?'0x44':''],['旋钮 #2',on.has(4)?'0x3F':''],['TCA9534',expand?'0x20':''],['D0 · D1',screen?'片选 / 数据命令':outputs?'数字输出':keys&&!expand?'按键 1 / 2':''],['D3',screen?'复位':outputs?'PWM 调光':''],['D8 · D10',screen?'时钟 / 数据':outputs?'数字输出':''],['D9',screen?'忙信号':outputs?'数字输出':''],['按键',keys?expand?'P0 · P1':overflow||outputs?'引脚冲突':'D0 · D1':'']];
 $('#pinmap').innerHTML=items.map(([a,b])=>'<span class="'+(b?'pin-use':'')+'"><b>'+a+'</b>'+(b||'未分配')+'</span>').join('');
 const problems=[];if(collision)problems.push('旋钮地址重复，需调整硬件地址。');if(overflow)problems.push('墨水屏占用六个直连引脚。请增加按键扩展或取消双按键。');
 if(outputs&&screen)problems.push('数字输出和墨水屏不能共用同一组引脚。');
 if(outputs&&keys&&!expand)problems.push('数字输出占用按键引脚。请取消双按键。');
 if(outputs&&expand)problems.push('当前 outputs 固件未启用按键扩展。');
 const profile=outputs?'outputs':screen?(expand?'paper-keys':'paper'):expand?'keys':'default';
 $('#pinstatus').classList.toggle('warn',!!problems.length);
 $('#pinstatus').textContent=problems.join(' ')||('推荐固件 · '+profile+'。'+(outputs?'D3 已分配给调光。':screen?'墨水屏占用 6 个直连引脚。':'')+'已检查引脚与地址，接线和供电需实测。');
}
$$('#accessories button').forEach((b,i)=>b.onclick=()=>{on.has(i)?on.delete(i):on.add(i);pins();});pins();
OrbitViewer(toast);
$('#start-3d').addEventListener('click',()=>$('#load3d')?.click());
})();
