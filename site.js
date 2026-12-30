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
let app,player,current='create',ai=null,theme='paper',key='preset',loadKind='app',cancel;
const store=OrbitStorage(()=>{if(current==='shelf')shelf();},msg=>toast(msg));
const lib=OrbitLibrary(store);
const note=(t,bad=false)=>{$('#note').textContent=t;$('#note').classList.toggle('error',bad);};
const status=t=>$('#simmsg').textContent=t;
function previewPage(id='chat'){
 dialog('Agent Hub · 示例桌面','<iframe title="示例桌面" src="pocket.html?demo=1#'+encodeURIComponent(id)+'"></iframe>','m-desk');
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
function applyMetadata(){
 const name=$('#appname'),revision=$('#revision');
 try{pick({...app,name:name.value.trim(),version:revision.valueAsNumber});}
 catch(e){
   name.value=app.name;revision.value=app.version;
   note(e.message,true);
 }
}
$('#appname').onchange=applyMetadata;
$('#revision').onchange=applyMetadata;
$('#edit-rules').onclick=()=>{
 dialog('触发规则','<div id="rules"></div>');
 OrbitRules($('#rules'),app,p=>{pick(p);dismiss();note('已更新预览。安装或导出，即可保存。');showResult();});
};
$$('[data-studio]').forEach(b=>b.onclick=()=>{
 mode('create');
 $('#studio').scrollIntoView({block:'start'});
 $('#studio-title').focus({preventScroll:true});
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
 ['陪伴',['pal','focus','climate']],
 ['工作',['flow','friend','code']],
 ['控制',['deck','mac','switch']],
 ['记忆',['memo','photo','tag']],
 ['创造',['dial','beacon','light']]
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
 const expanded=all;
 $$('#categories button').forEach((e,i)=>{
   e.classList.toggle('active',i===category);
   e.setAttribute('aria-pressed',String(i===category));
   e.setAttribute('aria-label',catalog[i][0]+'模式');
 });
 const featured=catalog[category][1];
 const list=featured.map(O.get);
 if(expanded)list.push(...O.templates.filter(p=>!featured.includes(p.id)&&p.id!=='level'),O.get('level'));
 const more=$('#all-apps');
 const heading=$('#mode-apps');
 if(heading)heading.textContent=expanded?'全部应用':catalog[category][0]+'模式推荐';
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
$('#all-apps').onclick=()=>{all=!all;gallery();($('#mode-apps')||$('#gallery')).scrollIntoView({block:'start'});};gallery();
const dev={
 voice:['“还有几件事等我确认？”用 CoreS3 LITE 试做语音挂件。先在电脑上预览四项任务数量，再接入实验版实时语音。','CoreS3 LITE  /  示例','python3 sdk/live_counts.py --demo --preview\n\nAH1 D 2 0 1 0\n\n运行中 2    待审批 0\n待输入 1    异常 0'],
 pack:['从一个 25 分钟的专注钟开始。用这组命令创建、检查、打包和预览应用。','Terminal','./sdk/orbit create "专注 25 分钟"\n./sdk/orbit check focus.json\n./sdk/orbit pack focus.json\n./sdk/orbit preview focus.orbit'],
 board:['比如，倾斜角度小于或等于 1.5° 时，震一下并亮绿灯。用蓝牙连接 XIAO ESP32-S3，手机的 USB-C 口就能留给电源。','level.orbit  /  rules','{\n  "on": "motion", "edge": true,\n  "if": ["tilt", "<=", 1.5],\n  "do": [["buzz", 55], ["led", "green"]]\n}'],
 native:['想在自己的 Android 应用里调用背屏？从装箱计数器示例开始，用 AIDL 查询设备支持的功能，再把草稿发到背屏预览。','IOrbit.aidl','interface IOrbit {\n  String capabilities();\n  String snapshot();\n  boolean preview(String orbitJson);\n}']};
function devMode(k){let [p,f,c]=dev[k];$('#devdesc').textContent=p;$('#filename').textContent=f;$('#snippet').textContent=c;$$('[data-dev]').forEach(b=>{const active=b.dataset.dev===k;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));});}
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
  dialog('分享 Agent Hub',
    '<div class="share-main"><a href="assets/qr.png" download="Agent-Hub.png" aria-label="保存二维码" title="保存二维码"><img src="assets/qr.png" width="204" height="204" style="height:auto" alt="Agent Hub 首页二维码"></a>'+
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
      try{await navigator.share({title:'Agent Hub',url:publishedURL});}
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
// Keep the desk companion fast to first paint. The poster is already visible,
// so initialise the heavier 3D scene only when the next screen is actually seen.
if('IntersectionObserver' in window){
 const viewerObserver=new IntersectionObserver(([entry])=>{
   if(!entry.isIntersecting)return;
   viewerObserver.disconnect();
   OrbitViewer();
 },{threshold:.05});
 viewerObserver.observe($('#appearance'));
}else OrbitViewer();

})();

;/* Agent Hub companion. The same renderer runs in a WebView, on the Mac and in the offline demo.
   No account access, task execution, storage, or external requests in this component. */
(function(global){
'use strict';
const modes=['pet','task','usage','paper'];
const sources=['codex','workbuddy','claude'];
const names={dsh:'DSH Go',codex:'Codex',workbuddy:'WorkBuddy',claude:'Claude'};
const speech={listening:'正在听',thinking:'思考中',speaking:'播报中'};
const safeSource=k=>sources.includes(k)||k==='dsh';
const labels=['桌宠','进度','用量','墨水'];
const states={approval:'等你确认',input:'等你回复',running:'正在工作',error:'出错了',idle:'空闲',unloaded:'未载入',unknown:'状态未知',done:'已完成',offline:'连接中断',empty:'暂无任务',loading:'正在连接'};
const activity={tool:'正在使用工具',result:'已收到工具结果',report:'刚刚汇报进度',plan:'已更新计划',started:'刚刚开始',reply:'正在回复'};
const fmt=new Intl.NumberFormat('en-US');
const valid=n=>Number.isSafeInteger(n)&&n>=0;
const num=n=>valid(n)?fmt.format(n):'—';
const pad=n=>('0'+n).slice(-2);
const clock=t=>pad(t.getHours())+':'+pad(t.getMinutes());
const limitText=w=>w.minutes%1440===0?w.minutes/1440+' 天':w.minutes%60===0?w.minutes/60+' 小时':w.minutes+' 分钟';
const pct=value=>Number.isFinite(value)&&value>=0&&value<=100?Math.round(value*10)/10+'%':'—';
const waiting=s=>s==='input'||s==='approval';
const live=s=>s==='running'||waiting(s);
const mood=mode=>waiting(mode)?'ask':({running:'run',done:'done',offline:'off',error:'fail',loading:'blink'})[mode]||'idle';
const mouth={ask:'M328 237a14 14 0 1 0 28 0a14 14 0 1 0-28 0',run:'M311 218 C321 250 362 250 373 218',idle:'M319 229 Q342 247 365 229',off:'M322 235H362',blink:'M322 235H362',fail:'M315 243 Q342 220 369 243',done:'M306 214 C311 258 373 258 378 214'};
const path={
  dsh:'M12 2 4 7l8 5 8-5zM4 12l8 5 8-5M4 17l8 5 8-5',
  codex:'M12 2 3.5 7v10l8.5 5 8.5-5V7zM3.5 7l8.5 5 8.5-5M12 12v10',
  workbuddy:'M2 6l4.2 12h2.4L12 8l3.4 10h2.4L22 6M6 6l1.6 4.5M18 6l-1.6 4.5',
  claude:'M12 2v20M2 12h20M4.9 4.9l14.2 14.2M4.9 19.1 19.1 4.9M8 2.9l8 18.2M2.9 8l18.2 8M2.9 16 21.1 8M8 21.1 16 2.9',
  pet:'M4 9a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v6a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z M8 10v2m8-2v2m-6 2q2 2 4 0',
  task:'M10 6h10M10 12h10M10 18h10M3 5l1.5 1.5L7 4M3 11l1.5 1.5L7 10M4 18h1',
  usage:'M4 19V12m5 7V5m6 14V9m5 10V3',
  paper:'M6 4h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM8 9h8m-8 4h8m-8 4h4',
  eye:'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zm7 0a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
  list:'M3 5h18M3 12h18M3 19h18',exit:'M10 5H5v14h5m0-7h11m-5-5 5 5-5 5',
  back:'M19 12H5m6-6-6 6 6 6',close:'M6 6l12 12M6 18 18 6',next:'m7 17 10-10M7 7h10v10',
  left:'m14 5-7 7 7 7',right:'m10 5 7 7-7 7',down:'m6 9 6 6 6-6',tick:'m4 13 5 5L20 6',expand:'M9 4H4v5m11-5h5v5M9 20H4v-5m11 5h5v-5'
};
const icon=k=>'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+path[k]+'"/></svg>';
function resetText(ts,now) {
  if(!valid(ts)||!ts)return '重置时间未知';
  const d=new Date(ts), n=new Date(now);
  const days=(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())-Date.UTC(n.getFullYear(),n.getMonth(),n.getDate()))/86400000;
  return (days===0?'今天':days===1?'明天':d.getMonth()+1+'月'+d.getDate()+'日')+' '+clock(d)+' 重置';
}
function duration(ms){
  const sec=Math.max(0,Math.floor(ms/1000));
  return (sec>=3600?Math.floor(sec/3600)+':':'')+pad(Math.floor(sec/60)%60)+':'+pad(sec%60);
}
function limits(snapshot,now) {
  if(!snapshot||!snapshot.online||!snapshot.quota)return [];
  const q=snapshot.quota;
  if(q.checked&&(now-q.checked>210000||q.checked>now+5000))return [];
  return (Array.isArray(q.windows)?q.windows:[]).filter(w=>w&&valid(w.minutes)&&w.minutes>0&&Number.isFinite(w.left)&&w.left>=0&&w.left<=100&&(!w.reset||w.reset>now)).slice(0,2);
}
function pick(data,pin){
  if(!data)return {state:'loading',name:'正在读取任务'};
  if(data.mobile&&!(data.rows&&data.rows.length))return {state:'empty',label:'仅应用入口',name:names[data.provider]+(data.installed?' 已安装':' 移动版')};
  if(!data.online&&data.installed)return {state:'empty',label:'暂无数据',name:'未读取到本机会话'};
  if(!data.online)return {state:'offline',name:'暂时没有连接'};
  const rows=data.rows||[];
  return (pin&&rows.find(r=>r.id===pin))||rows.find(r=>waiting(r.state))||rows.find(r=>r.state==='running')||rows[0]||{state:'empty',name:'还没有任务'};
}
// Standby follows attention across assistants. A detail page stays on its selected client.
function follow(results){
  let best='codex',rank=-1,needs=0,tasks=0,rows=0;
  for(const k of sources){
    const source=results[k];
    if(!source||!source.online||source.mobile)continue;
    const list=source.rows;
    const blocked=list.filter(r=>waiting(r.state)).length;
    const busy=list.filter(r=>r.state==='running').length;
    needs+=blocked;tasks+=busy;rows+=list.length;
    const score=blocked?3:busy?2:list.length?1:0;
    if(score>rank){best=k;rank=score;}
  }
  return {best,needs,tasks,rows,online:rank>=0};
}
function dateMark(t){
  if(!valid(t)||!t)return '';
  const d=new Date(t);
  return Number.isFinite(d.getTime())?(d.getFullYear()!==new Date().getFullYear()?d.getFullYear()+'/':'')+(d.getMonth()+1)+'/'+d.getDate()+' '+clock(d):'';
}
function metric(provider,r,t){
  const c=r.context||{};
  if(provider==='workbuddy')return {title:'上下文占用',ratio:valid(c.used)&&valid(c.size)&&c.size>0&&c.used<=c.size?100*c.used/c.size:null,
    label:num(c.used)+' / '+num(c.size)+' Token',help:'积分余额请在 WorkBuddy 查看'};
  return {title:'输入缓存命中率',ratio:valid(t.input)&&t.input>0&&valid(t.cached)&&t.cached<=t.input?100*t.cached/t.input:null,
    label:'写入缓存  '+num(t.created)+' Token',help:'缓存读写计入输入量'};
}
function deviceLine(system,demo){
  if(!system)return '';
  const xj=system.source==='xiaoju',android=system.source==='android';
  const parts=[demo?'示例':xj?'小橘子':android?'手机':'Mac'];
  const fraction=(title,value)=>{if(Number.isFinite(value)&&value>=0&&value<=100)parts.push(title+' '+Math.round(value)+'%');};
  if(android)fraction('电量',system.battery);
  else fraction('CPU',system.cpu);
  if(xj)fraction('内存',system.mem);
  else if(valid(system.freeMiB))parts.push((android?'可用':'空闲')+'内存 '+(system.freeMiB/1024).toFixed(1)+' GiB');
  fraction(android?'存储':'磁盘',system.disk);
  if(xj&&Object.prototype.hasOwnProperty.call(speech,system.voice))parts.push(speech[system.voice]);
  if(system.fallback)parts.push('小橘子离线');
  return parts.join('  ·  ');
}
function switcher(){
  return ['dsh'].concat(sources).map(k=>'<button type="button" data-client="'+k+'" class="ahd-choice ahd-'+k+'">'+icon(k)+'<span>'+names[k]+'</span></button>').join('');
}
function dashboard(){
  return '<div class="ahd-desk" data-e="overview" hidden>'+
    '<div class="ahd-deskhead">'+icon('dsh')+'<strong>DSH Go</strong><span data-e="deskSummary"></span><button type="button" data-a="watch">'+icon('pet')+'桌宠值守</button></div>'+
    sources.map(k=>'<button type="button" class="ahd-tile ahd-'+k+'" data-a="choose-'+k+'">'+
      '<span class="ahd-mark">'+icon(k)+'</span><span class="ahd-app"><strong>'+names[k]+'</strong><small data-e="'+k+'Via"></small></span>'+
      '<span class="ahd-work"><b data-e="'+k+'Status"></b><small data-e="'+k+'Info"></small></span>'+
      '<span class="ahd-amount"><b data-e="'+k+'Value"></b><small data-e="'+k+'Scope"></small></span>'+icon('right')+'</button>').join('')+
    '<div class="ahd-deskfoot"><span data-e="deskVia"></span><button data-a="sync" data-e="deskLink" hidden>连接 Mac ↗</button></div></div>';
}
function markup(demo){
  const tab=(k,i)=>'<button type="button" data-a="'+k+'" aria-label="'+labels[i]+'">'+icon(k)+'<span>'+labels[i]+'</span></button>';
  return '<div class="ahd-fit"><div class="ahd-surface">'+
   '<div class="ahd-pet" data-e="pet"><button class="ahd-face" data-a="task" aria-label="轻触桌宠查看任务进度">'+
   '<svg class="ahd-facesvg" viewBox="0 0 684 432" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Agent Hub 表情">'+
   '<g class="ahd-look"><g class="ahd-eyel"><rect x="165" y="99" width="84" height="148" rx="42"/><rect class="ahd-pixels" x="165" y="99" width="84" height="148" rx="42"/></g>'+
   '<g class="ahd-eyer"><rect x="435" y="99" width="84" height="148" rx="42"/><rect class="ahd-pixels" x="435" y="99" width="84" height="148" rx="42"/></g>'+
   '<path data-e="mouth" d="'+mouth.run+'" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="10"/>'+
   '<path class="ahd-blush" d="M116 263l6-13m8 13 6-13m8 13 6-13M534 263l6-13m8 13 6-13m8 13 6-13" fill="none" stroke="#fa9046" stroke-width="5.5" stroke-linecap="round"/></g></svg>'+
   '<span class="ahd-faceinfo"><i></i><span data-e="faceLabel"></span><strong data-e="faceCount"></strong></span></button></div>'+
   '<div class="ahd-panel" data-e="panel" hidden>'+
   '<header><button data-a="picker" class="ahd-source" aria-label="切换关注的任务"><i></i><span data-e="source">CODEX</span>'+icon('down')+'</button><b data-e="state"></b></header>'+
   '<div class="ahd-monitor" data-e="monitor"><button class="ahd-title" data-a="open"><span data-e="title"></span><b data-e="steps"></b></button>'+
   '<div class="ahd-track" data-e="track" role="img"><div data-e="progress"></div></div>'+
   '<div class="ahd-line"><span data-e="phase"></span><button data-a="open" data-e="openlink" class="ahd-link"></button></div>'+
   '<button class="ahd-stats" data-a="usage" aria-label="查看 Token 用量和账号额度"><span><small data-e="unit">对话累计 Token</small><strong data-e="tokens"></strong></span><span><small data-e="cycle"></small><strong data-e="left"></strong></span></button></div>'+
   '<div data-e="usage" class="ahd-usage" hidden><div class="ahd-usageCols">'+
   '<section><button data-a="period" class="ahd-period"><span data-e="period"></span>'+icon('down')+'</button><strong data-e="total"></strong>'+
   '<div class="ahd-meters"><i data-e="inBar"></i><i data-e="outBar"></i></div>'+
   '<div><span>输入</span><b data-e="input"></b></div>'+
   '<div class="ahd-subset"><span>其中缓存命中</span><b data-e="cached"></b></div>'+
   '<div class="ahd-output"><span>输出</span><b data-e="output"></b></div>'+
   '<div class="ahd-subset" data-e="reasonLine"><span>其中推理</span><b data-e="reasoning"></b></div></section>'+
   '<section class="ahd-cycles"><h3 data-e="cycleHeader">账号额度剩余</h3><div data-e="cycles"></div></section></div>'+
   '<div class="ahd-meta"><button data-a="task">'+icon('left')+'<span data-e="usageName"></span></button><span data-e="asof"></span></div></div>'+
   '</div>'+
   dashboard()+'<div data-e="dots" class="ahd-dots" aria-hidden="true"><i></i><i></i><i></i><i></i></div>'+
   '</div></div>'+
   '<button type="button" data-a="picker" data-e="petSource" class="ahd-petsource" aria-label="切换助手和任务"><span data-e="petBrand"></span>'+icon('down')+'</button>'+
   '<button class="ahd-menu" data-a="toolbar" aria-label="显示切换栏" title="切换界面"><i></i><i></i><i></i></button>'+
   '<div class="ahd-signal" data-e="signal"></div>'+
   '<div class="ahd-controls" data-e="controls" hidden><div class="ahd-tabs">'+modes.map(tab).join('')+'</div>'+
   '<button data-a="picker" title="关注任务" aria-label="选择任务">'+icon('list')+'</button><button data-a="hide" title="隐藏内容" aria-label="隐藏内容">'+icon('eye')+'</button>'+
   '<button data-a="exit" title="退出横屏" aria-label="退出横屏">'+icon('exit')+'</button></div>'+
   '<button class="ahd-veil" data-e="veil" data-a="reveal" hidden><span>已隐藏 · 轻触恢复</span></button>'+
   '<div class="ahd-dialog" data-e="dialog" role="dialog" aria-label="选择关注任务" aria-modal="true" hidden><div class="ahd-sheet">'+
   '<div class="ahd-dialogtop"><b data-e="dialogTitle">关注任务</b><button data-a="dismiss" aria-label="关闭面板">'+icon('close')+'</button></div>'+
   '<div class="ahd-switch" data-e="switcher" hidden>'+switcher()+'</div><div data-e="list" class="ahd-list"></div></div></div>'+
   '<div data-e="hint" class="ahd-hint" hidden role="status"></div>';
}
function mount(root,opt={}) {
  if(!root||!root.ownerDocument)throw Error('Missing screen');
  const demo=!!opt.demo;
  root.classList.add('ahd');root.dataset.demo=demo?'on':'off';
  root.innerHTML=markup(demo);
  const el={},qs=s=>root.querySelector(s);
  for(const x of root.querySelectorAll('[data-e]'))el[x.dataset.e]=x;
  const txt=(k,s)=>{const v=String(s);if(el[k].textContent!==v)el[k].textContent=v;};
  const gx=qs('.ahd-look'),svg=qs('.ahd-facesvg'),face=qs('.ahd-face'),stats=qs('.ahd-stats');
  const suffix=String(Math.floor(Math.random()*1e8));
  svg.insertAdjacentHTML('afterbegin','<defs><pattern id="dot'+suffix+'" width="5.6" height="5.6" patternUnits="userSpaceOnUse"><circle cx="2.8" cy="2.8" r="1.18" fill="#111" opacity=".105"/></pattern><linearGradient x2="0" y2="1" id="glow'+suffix+'"><stop stop-color="white" stop-opacity=".51"/><stop offset="1" stop-color="white" stop-opacity="0"/></linearGradient></defs>');
  for(const x of root.querySelectorAll('.ahd-pixels')){
    let light=x.cloneNode();light.classList.remove('ahd-pixels');
    light.setAttribute('fill','url(#glow'+suffix+')');
    x.parentNode.insertBefore(light,x);x.setAttribute('fill','url(#dot'+suffix+')');
  }
  let data=null,pin=opt.pin||'',mode=modes.includes(opt.mode)?opt.mode:'pet',last=false;
  let catalog=null,provider=sources.includes(opt.provider)?opt.provider:'codex',overview=opt.provider==='dsh';
  let watching=opt.provider==='watch',all=null;
  const pins=Object.create(null),sourceKey=()=>overview?'dsh':provider;
  function result(k){
    if(!catalog)return null;
    const raw=k==='codex'?catalog:catalog.clients&&catalog.clients[k];
    return raw&&raw.online===true&&Array.isArray(raw.rows)?raw:
      {provider:k,online:false,rows:[],installed:!!(raw&&raw.installed),remote:!!catalog.remote};
  }
  function choose(k,view){
    if(disposed||frozen||(!safeSource(k)&&k!=='watch'))return;
    closeDialog();toolbar(false);el.hint.hidden=true;chosen='';last=false;stamp='';
    if(!watching)pins[provider]=pin;
    watching=k==='watch';
    overview=k==='dsh';
    if(!overview&&!watching){
      provider=k;pin=pins[k]||'';data=result(k);observed='';
    }else if(watching){
      pin='';view='pet';
    }
    if(modes.includes(view))mode=view;
    render(true);
    if(opt.onMode)opt.onMode(mode);
  }
  let frozen=false,disposed=false,swipe=null,skipClick=0,chosen='',opening=false,fetching=false,dialogMode='',returnFocus=null;
  let timer,barTimer,hintTimer,stamp='',paperAt=0,signature='',current=null,observed='',seq=0,ro,pollT,requestId=0,lastFresh=0;
  const now=()=>Date.now();
  function resize(){
    if(disposed)return;
    const w=root.clientWidth,h=root.clientHeight;
    if(!w||!h)return;
    const scene=qs('.ahd-surface');
    const scale=Math.min(w/684,h/432);
    const sw=Math.max(684,Math.min(866,w/scale));
    scene.style.width=sw+'px';scene.style.height='432px';
    scene.style.transform='translate(-50%,-50%) scale('+scale+')';
    root.dataset.shape=h>w?'portrait':'wide';
    root.dataset.tiny=w<520||h<295?'yes':'no';
  }
  function notify(msg){
    if(frozen||disposed)return;
    txt('hint',msg);el.hint.hidden=false;clearTimeout(hintTimer);
    hintTimer=setTimeout(()=>el.hint.hidden=true,2750);
  }
  function toolbar(visible=true){
    clearTimeout(barTimer);
    el.controls.hidden=!visible||frozen||!!dialogMode;
    root.classList.toggle('ahd-tools',!el.controls.hidden);
    const trigger=qs('[data-a="toolbar"]');trigger.setAttribute('aria-expanded',String(!el.controls.hidden));
    if(!el.controls.hidden)barTimer=setTimeout(()=>{
      if(el.controls.contains(document.activeElement)&&root.matches(':focus-within')&&userKeyboard)toolbar();
      else toolbar(false);
    },4000);
  }
  function hide(active=true){
    closeDialog();toolbar(false);frozen=active;el.veil.hidden=!frozen;el.hint.hidden=true;
    root.classList.toggle('ahd-hidden',frozen);
    if(active) {
      clearTimeout(pollT);requestId++;fetching=false;if(!demo){catalog=null;data=null;}current=null;chosen='';
      for(const n of el.overview.querySelectorAll('[data-e]'))n.textContent='';
      for(const k of ['source','petBrand','deskSummary'])txt(k,'');
      for(const k of ['title','tokens','total','period','left','input','output','cached','reasoning','cycle','asof','state','usageName','phase','faceLabel','faceCount','signal','steps','hint'])txt(k,'');
      el.total.removeAttribute('title');
      face.removeAttribute('aria-label');stats.removeAttribute('aria-label');el.track.removeAttribute('aria-label');
      el.cycles.textContent='';stamp='';el.veil.focus();
    } else {render(true);poll();qs('.ahd-menu').focus();}
    if(opt.onHide)opt.onHide(frozen);
  }
  function setMode(next,tell=false){
    if(!modes.includes(next)||disposed||frozen)return;
    const change=mode!==next||overview;mode=next;overview=false;
    if(next!=='pet')watching=false;
    closeDialog();toolbar(false);
    if(change){last=false;el.hint.hidden=true;}
    render(true);if(opt.onMode)opt.onMode(mode);
    if(tell)notify(labels[modes.indexOf(mode)]);
  }
  function cycle(d=1){if(!frozen)setMode(overview?(d<0?'paper':'pet'):modes[(modes.indexOf(mode)+d+4)%4]);}
  function dispatch(k){
    if(disposed)return;
    if(frozen){if(k==='reveal'||k==='hide')hide(false);return;}
    if(modes.includes(k)){setMode(k);return;}
    if(k.indexOf('choose-')===0){choose(k.slice(7),'task');return;}
    switch(k){
    case 'hub':choose('dsh');break;
    case 'watch':choose('watch');break;
    case 'sync':if(opt.onPair&&overview)opt.onPair();break;
    case 'next':cycle();break;
    case 'prev':cycle(-1);break;
    case 'toolbar':toolbar(el.controls.hidden);break;
    case 'hide':hide(true);break;
    case 'exit':if(opt.onExit)opt.onExit();break;
    case 'picker':showList();break;
    case 'dismiss':closeDialog();break;
    case 'auto':pin='';last=false;closeDialog();render(true);break;
    case 'period':last=!last;render(true);break;
    case 'open':openRow(chosen||(current&&current.id));break;
    }
  }
  function validPlan(r){
    const p=(r&&r.plan);
    return p&&valid(p.total)&&p.total>0&&valid(p.done)&&p.done<=p.total?p:null;
  }
  function rowLabel(r){
    return (r&&r.label)||states[(r&&r.state)]||states.unknown;
  }
  function showSheet(title){
    toolbar(false);
    if(!dialogMode)returnFocus=root.contains(document.activeElement)?document.activeElement:null;
    txt('dialogTitle',title);el.dialog.hidden=false;el.list.textContent='';el.switcher.hidden=true;
    dialogMode=title;el.dialog.querySelector('button').focus();
  }
  function closeDialog(){
    if(!dialogMode)return;
    dialogMode='';el.dialog.hidden=true;el.list.textContent='';el.switcher.hidden=true;
    if(returnFocus&&root.contains(returnFocus)&&returnFocus.getClientRects().length)returnFocus.focus();
    returnFocus=null;
  }
  function listButton(text,detail,selected,onClick){
    const b=document.createElement('button');b.type='button';b.className='ahd-row';
    const span=document.createElement('span');span.textContent=text;
    const note=document.createElement('small');note.textContent=detail;
    b.append(span,note);b.setAttribute('aria-pressed',String(selected));
    b.addEventListener('click',onClick);el.list.appendChild(b);
  }
  function showList(){
    showSheet(overview?'选择助手':names[provider]+(demo?' · 示例任务':' · 关注任务'));
    el.switcher.hidden=false;
    for(const btn of el.switcher.querySelectorAll('button'))btn.setAttribute('aria-pressed',String(btn.dataset.client===sourceKey()));
    if(overview)return;
    const auto=pick(data,'');
    if(!data||!data.rows.length){
      listButton(auto.name,'查看详情',false,()=>setMode('task'));
      return;
    }
    listButton('自动优先提醒',rowLabel(auto),!pin,()=>dispatch('auto'));
    if((data&&data.online))for(const r of data.rows){
      listButton(r.name||'未命名',r.updated&&!live(r.state)?dateMark(r.updated):rowLabel(r),r.id===pin,()=>{
        if(!(data&&data.online)||!data.rows.some(x=>x.id===r.id)){closeDialog();notify('任务已变化，请重新选择');return;}
        pin=r.id;last=false;closeDialog();setMode('task');
      });
    }
  }
  async function openRow(id){
    if(provider!=='codex'&&!demo){
      if(opening||disposed||frozen||overview||!data||data.remote||!opt.activate||!(data.mobile||data.installed))return;
      opening=true;
      const target=provider;
      try{
        const message=await opt.activate(target,catalog);
        if(!disposed&&!frozen&&provider===target&&message)notify(message);
      }catch(_){if(!disposed&&!frozen&&provider===target)notify('未能打开 '+names[target]+'，请检查应用是否可用');}
      finally{opening=false;}
      return;
    }
    if(opening||disposed||frozen||!(data&&data.online)||!(current&&current.id)||!id||id!==current.id||id!==pick(data,pin).id){
      notify('请先选择可用任务');return;
    }
    if(demo){
      showSheet('示例任务');
      const summary=document.createElement('p');
      summary.textContent=(current.name||'示例任务')+' · '+rowLabel(current);
      const explain=document.createElement('p');
      const detail=opt.taskDetail(current);explain.textContent=detail.text;
      el.list.append(summary,explain);
      listButton(detail.action,'',false,()=>{closeDialog();detail.run();});
      return;
    }
    opening=true;
    try{
      if(!opt.open||data.remote||current.canOpen===false)throw Error();
      const message=await opt.open(id,data);
      if(!disposed&&!frozen&&message)notify(message);
    }catch(_){if(!disposed&&!frozen)notify('未能打开对话，请检查连接和任务状态');}
    finally{opening=false;}
  }
  function drawHub(){
    let needs=0,tasks=0,rows=0,available=0;
    for(const k of sources){
      const src=result(k),items=src&&src.online?src.rows:[],mobile=src&&src.mobile;
      const row=pick(src,k===provider?pin:pins[k]),count=items.filter(x=>waiting(x.state)).length;
      const running=items.filter(x=>x.state==='running').length;
      needs+=count;tasks+=running;rows+=items.length;
      if(src&&src.online&&!mobile)available++;
      const scope=row.usageLabel==='最近一次 Token'?'最近一次':'会话累计';
      const value=row.usage&&row.usage.total;
      const status=mobile?(src.installed?'已安装':'未安装'):count?count+' 项待处理':running?running+' 项进行中':rowLabel(row);
      el[k+'Status'].dataset.indicator=count?'ask':running?'run':row.state==='error'?'fail':'idle';
      txt(k+'Via',mobile?'移动应用':k==='codex'?'DSH Go':k==='workbuddy'?'本机记录':(src&&src.via==='dsh'?'DSH Go · SDK':'Claude Code'));
      txt(k+'Status',status);
      txt(k+'Info',mobile?'仅应用入口':items.length?items.length+' 个会话':!src?'读取中':src.online?'暂无记录':'数据不可用');
      txt(k+'Value',mobile?(src.installed?'打开':'前往'):num(value));
      el[k+'Value'].style.fontSize=num(value).length>13?'16px':num(value).length>10?'21px':'';
      txt(k+'Scope',mobile?(src.installed?'客户端':'官方页面'):valid(value)?scope+' Token':'未上报用量');
    }
    txt('deskSummary',needs?needs+' 项待处理':tasks?tasks+' 项进行中':!catalog?'读取中':available?'暂无进行中任务':'暂无连接');
    txt('deskVia',opt.remote?'来自 Mac · 只读摘要':deviceLine(catalog&&catalog.system,demo)||
       (demo?'示例数据 · 轻触助手查看详情':opt.handset?'手机本机 · 点击助手查看详情':'本机 · 各助手独立统计'));
    el.deskLink.hidden=!opt.onPair;
    txt('deskLink',opt.pairLabel||'连接 Mac ↗');
    return {rows,needs,tasks,online:available>0};
  }
  function extraUsage(r,t){
    const m=metric(provider,r,t),available=Number.isFinite(m.ratio);
    txt('cycleHeader',m.title);
    const key=JSON.stringify([provider,m,!!(data&&data.mobile)]);
    if(key!==stamp){
      stamp=key;el.cycles.textContent='';el.cycles.className='ahd-single';
      const box=document.createElement('div'),gauge=document.createElement('div'),bar=document.createElement('i');
      const amount=document.createElement('b'),label=document.createElement('span'),help=document.createElement('small');
      box.className='ahd-extra';gauge.className='ahd-gauge';gauge.appendChild(bar);
      amount.textContent=pct(m.ratio);bar.style.width=(available?m.ratio:0)+'%';
      label.textContent=available?m.label:'暂无可用统计';
      help.textContent=data&&data.mobile?(opt.onPair?'连接 Mac 后可查看电脑记录':'请在对应客户端内查看'):m.help;
      box.append(amount,gauge,label,help);el.cycles.appendChild(box);
    }
    const date=dateMark(provider==='workbuddy'&&r.context?r.context.at:(r.usage&&r.usage.at)||r.updated);
    txt('usageName',r.name||'返回进度');
    txt('asof',(demo?'示例':data&&data.remote?'Mac':provider==='claude'?'Claude Code':'本机')+(date?' · '+date:''));
  }
  function renderUsage(r,windows,time){
    const u=r.usage||{},available=valid(u.last&&u.last.total);
    if(!available)last=false;
    el.period.parentElement.disabled=!available;
    const t=last?u.last:u;
    txt('period',last?'最近一次 Token':(r.usageLabel||(provider==='codex'?'对话累计 Token':'Token 用量')));
    txt('total',num(t.total));
    el.total.style.fontSize=num(t.total).length>15?'20px':num(t.total).length>12?'26px':num(t.total).length>9?'35px':'45px';
    el.total.title=valid(u.at)?'计数时间 '+new Date(u.at).toLocaleString('zh-CN'):'';
    for(const key of ['input','output','cached','reasoning']){
      const value=num(t[key]);txt(key,value);
      el[key].style.fontSize=value.length>16?'12px':value.length>13?'14px':'';
    }
    el.reasonLine.hidden=!valid(t.reasoning);
    el.total.parentElement.classList.toggle('ahd-compact',!el.reasonLine.hidden);
    const sum=valid(t.input)&&valid(t.output)?t.input+t.output:0;
    el.inBar.style.width=(sum?100*t.input/sum:0)+'%';
    el.outBar.style.width=(sum?100*t.output/sum:0)+'%';
    if(provider!=='codex'){extraUsage(r,t);return;}
    txt('cycleHeader','账号额度剩余');
    const key=JSON.stringify([windows,!!data,!!(data&&data.online),!!(data&&data.signedOut),(data&&data.quotaNote),Math.floor(time/60000)]);
    if(key!==stamp){
      stamp=key;el.cycles.textContent='';
      if(!windows.length){
        const p=document.createElement('p');p.className='ahd-unavailable';
        p.textContent=!data?'正在读取额度…':!data.online?'连接中断':data.signedOut?'登录后可查看额度':(data.quotaNote||'暂未取得额度');
        el.cycles.appendChild(p);
      }
      for(const win of windows){
        const box=document.createElement('div');box.className='ahd-cycle'+(win.left<=15?' ahd-low':'');
        const head=document.createElement('div'),title=document.createElement('span'),v=document.createElement('b');
        title.textContent=limitText(win);v.textContent=pct(win.left);head.append(title,v);
        let line=document.createElement('div'),bar=document.createElement('i');line.className='ahd-gauge';bar.style.width=win.left+'%';line.append(bar);
        const foot=document.createElement('small');foot.textContent=resetText(win.reset,time);
        box.append(head,line,foot);el.cycles.appendChild(box);
      }
      el.cycles.classList.toggle('ahd-single',windows.length===1);
    }
    txt('usageName',r.name||'返回进度');
    const scope=(data&&data.quotaSource)||(opt.demo?'示例':'本机 CLI');
    txt('asof',windows.length?scope+(data&&data.quota&&data.quota.checked?' · '+clock(new Date(data.quota.checked))+' 更新':''):'—');
  }
  function render(force=false){
    if(disposed||frozen)return;
    let time=now();
    if(watching&&!dialogMode){
      all=follow({codex:result('codex'),claude:result('claude'),workbuddy:result('workbuddy')});
      provider=all.best;data=result(provider);
    }
    if(pin&&(data&&data.online)&&!data.rows.some(x=>x.id===pin)){pin='';notify('关注的任务已离开列表，恢复自动选择');}
    const r=pick(data,pin),s=r.state;
    const rows=(data&&data.online)?data.rows:[],tasks=rows.filter(x=>x.state==='running').length;
    const needs=rows.filter(x=>waiting(x.state)).length;
    const plan=validPlan(r),windows=limits(data,time),lowest=windows.slice().sort((a,b)=>a.left-b.left)[0];
    const alert=!!lowest&&lowest.left<=15&&!waiting(s)&&!['error','offline','loading'].includes(s);
    const key=JSON.stringify([mode,provider,r.id,s,pin,r.name,needs,!!(data&&data.online)]);
    if(!overview&&mode==='paper'&&!force&&signature===key&&time-paperAt<30000)return;
    if(mode==='paper')paperAt=time;
    if(observed!==r.id){last=false;observed=r.id;}
    signature=key;current=r;const paper=mode==='paper',usage=mode==='usage',pet=mode==='pet';
    const label=rowLabel(r),look=alert&&pet?'warn':mood(s);
    root.dataset.view=overview?'hub':mode;root.dataset.mood=overview?'idle':look;root.dataset.provider=sourceKey();
    el.pet.hidden=overview||!pet;el.panel.hidden=overview||pet;el.monitor.hidden=usage;el.usage.hidden=!usage;
    el.overview.hidden=!overview;el.dots.hidden=overview;el.petSource.hidden=overview||!pet;
    txt('petBrand',watching?'全部值守':names[provider]);
    el.mouth.setAttribute('d',mouth[look]||mouth.run);
    for(const [i,n] of Array.from(el.dots.children).entries())n.classList.toggle('on',modes[i]===mode);
    root.querySelectorAll('.ahd-tabs button').forEach(b=>b.setAttribute('aria-pressed',String(!overview&&b.dataset.a===mode)));
    const p=plan?plan.done+' / '+plan.total:'';
    const many=(!pin&&waiting(s)&&needs>1)?needs+' 项等你处理':!pin&&tasks>1&&s==='running'?tasks+' 项进行中':label;
    const runningFor=live(s)&&valid(r.started)&&r.started>0&&r.started<=time?duration(time-r.started):'';
    const asking=waiting(s)&&(pin||needs===1)&&!r.label;
    const labelText=alert?limitText(lowest)+'额度剩余':asking?(s==='approval'?'有一步等你确认':'有一步想问你'):many;
    txt('faceLabel',watching&&all&&all.online?
      (all.needs||all.tasks||alert?names[provider]+' · '+(asking?label:labelText):'暂无进行中的任务'):labelText);
    txt('faceCount',alert?pct(lowest.left):waiting(s)?'':(p||runningFor));
    face.setAttribute('aria-label','轻触桌宠查看任务进度，'+el.faceLabel.textContent+' '+el.faceCount.textContent);
    const extra=pin&&needs&&!waiting(s)?needs+' 项待处理':'';
    const voice=catalog&&catalog.system&&catalog.system.voice;
    const talking=Object.prototype.hasOwnProperty.call(speech,voice)?'小橘子 · '+speech[voice]:'';
    txt('signal',overview?'':demo?'演示':extra||(!(data&&data.online)&&data?'已离线':pet?talking:''));
    el.signal.hidden=!el.signal.textContent;
    txt('source',(provider==='codex'?(opt.brand||'CODEX'):names[provider])+(pin?' · 已关注':''));
    txt('state',usage?'用量明细':label);
    txt('title',r.name||'未命名对话');
    txt('steps',p||runningFor);
    const width=plan?100*plan.done/plan.total:0;
    el.track.className='ahd-track'+(!plan?(s==='running'?' ahd-live':' ahd-none'):'');
    el.track.setAttribute('aria-label',plan?'计划完成 '+p:'没有可用的计划');
    el.track.style.setProperty('--parts',plan&&plan.total<=15?String(plan.total):'1');
    el.progress.style.width=width+'%';
    const kind=activity[r.activity&&r.activity.kind]||'';
    const detail=plan?(plan.total===plan.done?'计划项已完成':plan.done===plan.total-1?'还剩最后一项':'还有 '+(plan.total-plan.done)+' 项'):kind||(
      waiting(s)?'请在对话中处理':s==='running'?'未提供计划':s==='error'?'查看详情':'');
    const alt=provider!=='codex',mobile=data&&data.mobile,remote=data&&data.remote;
    const desc=mobile?'本机无法读取应用内会话':!r.id?(data&&data.installed?'可打开桌面客户端':'暂无可用记录'):
      (remote?'Mac 摘要':provider==='claude'?'Claude Code':'WorkBuddy')+(r.updated?' · '+dateMark(r.updated):'');
    txt('phase',alt?desc:data&&data.signedOut&&s==='idle'?'在设置中登录 Codex':detail);
    const canOpen=!remote&&(alt&&!demo?!!(opt.activate&&data&&(mobile||data.installed)):!!r.id&&r.canOpen!==false&&!!(demo||opt.open)&&!!(data&&data.online));
    el.openlink.hidden=!canOpen;el.title.disabled=!canOpen;
    txt('openlink',demo?'查看示例 ↗':alt?(mobile&&!data.installed?'前往官网 ↗':'打开 '+names[provider]+' ↗'):(opt.openLabel||'打开对话 ↗'));
    txt('unit',r.usageLabel||(alt?'Token 用量':'对话累计 Token'));
    const amount=num(r.usage&&r.usage.total);
    txt('tokens',amount);
    el.tokens.style.fontSize=amount.length>14?'22px':amount.length>12?'29px':amount.length>10?'35px':'43px';
    const m=alt?metric(provider,r,r.usage||{}):null;
    txt('cycle',m?m.title:lowest?limitText(lowest)+'额度剩余':'账号额度剩余');
    txt('left',m?pct(m.ratio):lowest?pct(lowest.left):'—');
    stats.setAttribute('aria-label',(alt?'查看用量，':'查看 Token 用量和账号额度，')+el.unit.textContent+' '+amount+'，'+el.cycle.textContent+' '+el.left.textContent);
    el.left.classList.toggle('ahd-low',!!lowest&&lowest.left<=15);
    if(usage)renderUsage(r,windows,time);
    const stateTag=[mode,sourceKey(),pin,r.id||'',s].join('|');
    if(stateTag!==currentTag){currentTag=stateTag;if(opt.onModeChange)opt.onModeChange(mode);}
    const state=overview?drawHub():{online:!!(data&&data.online),rows:rows.length,needs,tasks,selected:r.id||'',pin};
    if(opt.onState)opt.onState(Object.assign(state,watching?all:{},{mode,provider:sourceKey(),watching}));
  }
  function accept(obj){
    if(disposed||frozen)return;
    catalog=obj&&typeof obj==='object'?obj:{online:false,rows:[]};data=result(provider);
    lastFresh=now();
    if(!data.online){if(!obj||el.switcher.hidden)closeDialog();stamp='';}
    render();
  }
  async function poll(){
    if(!opt.read||disposed||frozen||fetching||document.hidden)return;
    clearTimeout(pollT);fetching=true;
    const id=++requestId;
    try{const response=await opt.read();if(id===requestId)accept(response);}
    catch(_){if(id===requestId)accept(null);}
    finally{
      if(!disposed&&id===requestId){
        fetching=false;
        pollT=setTimeout(poll,(data&&data.online)?(opt.interval||2600):3800);
      }
    }
  }
  let userKeyboard=false,currentTag='';
  function click(e){
    if(skipClick>now()&&e.detail>0){e.preventDefault();return;}
    const client=e.target.closest('[data-client]');
    if(client){choose(client.dataset.client,overview||mode==='pet'?'task':mode);return;}
    const b=e.target.closest('[data-a]');
    if(b)dispatch(b.dataset.a);
    else if(e.target===el.dialog)closeDialog();
    else if(!dialogMode&&!frozen)toolbar();
    chosen='';
  }
  function down(e){
    userKeyboard=false;
    if(!e.isPrimary||e.button!==0||dialogMode||frozen)return;
    chosen=e.target.closest('[data-a="open"]')&&current?current.id:'';
    if(e.target.closest('.ahd-controls,.ahd-menu'))return;
    swipe=[e.pointerId,e.clientX,e.clientY,now()];
  }
  function up(e){
    if(!swipe||e.pointerId!==swipe[0])return;
    const dx=e.clientX-swipe[1],dy=e.clientY-swipe[2],dt=now()-swipe[3];swipe=null;
    if(Math.abs(dx)>Math.max(32,Math.min(72,root.clientWidth*.10))&&Math.abs(dx)>Math.abs(dy)*1.35&&dt<1100){
      skipClick=now()+350;chosen='';cycle(dx<0?1:-1);e.preventDefault();
    }
  }
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  function gaze(e){
    if(mode!=='pet'||e.pointerType==='touch'||frozen||reduced.matches||dialogMode)return;
    const box=svg.getBoundingClientRect();
    gx.style.transform='translate('+Math.round(((e.clientX-box.x)/box.width-.5)*31)+'px,'+Math.round(((e.clientY-box.y)/box.height-.5)*20)+'px)';
  }
  function resetGaze(){gx.style.transform='';swipe=null;}
  function back(){
    if(frozen)hide(false);
    else if(dialogMode)closeDialog();
    else if(!el.controls.hidden)toolbar(false);
    else if(opt.onExit)opt.onExit();
  }
  function key(e){
    if(e.ctrlKey||e.metaKey||e.altKey||e.isComposing)return;
    if(e.target.matches&&e.target.matches('input,textarea,select,[contenteditable=true]'))return;
    userKeyboard=true;
    const k=e.key;
    if(k==='Tab'){
      if(frozen)return;
      if(dialogMode){
        const items=Array.from(el.dialog.querySelectorAll('button')).filter(b=>b.getClientRects().length);
        if(e.shiftKey&&document.activeElement===items[0]){e.preventDefault();items[items.length-1].focus();}
        if(!e.shiftKey&&document.activeElement===items[items.length-1]){e.preventDefault();items[0].focus();}
        return;
      }
      toolbar();return;
    }
    if(!['Escape','1','2','3','4','ArrowRight','ArrowLeft','h','H','m','M','t','T','d','D','f','F'].includes(k))return;
    if((k==='F'||k==='f')&&!opt.full)return;
    e.stopImmediatePropagation();e.preventDefault();
    if(e.repeat)return;
    if(k==='Escape'){back();return;}
    if(k==='h'||k==='H'){hide(!frozen);return;}
    if(dialogMode||frozen)return;
    if(k==='ArrowRight'||k==='ArrowLeft')cycle(k==='ArrowRight'?1:-1);
    else if(k==='m'||k==='M')toolbar(el.controls.hidden);
    else if(k==='t'||k==='T')showList();
    else if(k==='d'||k==='D')overview?setMode(mode):choose('dsh');
    else if(k==='f'||k==='F')opt.full();
    else setMode(modes[Number(k)-1]);
  }
  function visibility(){
    if(document.hidden){
      clearTimeout(pollT);fetching=false;requestId++;resetGaze();
      if(!demo){data=null;catalog=null;current=null;closeDialog();render(true);}
    }else {resize();render(true);poll();}
  }
  const events=[[root,'click',click],[root,'pointerdown',down],[root,'pointerup',up],[root,'pointermove',gaze],
    [root,'pointercancel',resetGaze],[root,'pointerleave',resetGaze],[root,'keydown',key,true],
    [window,'resize',resize],[document,'visibilitychange',visibility]];
  for(const x of events)x[0].addEventListener(x[1],x[2],x[3]);
  if(window.ResizeObserver){ro=new ResizeObserver(resize);ro.observe(root);}
  function close(){
    if(disposed)return;
    disposed=true;requestId++;clearInterval(timer);clearTimeout(pollT);clearTimeout(barTimer);clearTimeout(hintTimer);
    for(const x of events)x[0].removeEventListener(x[1],x[2],x[3]);
    if(ro)ro.disconnect();root.textContent='';root.classList.remove('ahd','ahd-hidden','ahd-tools');
    for(const k of ['view','demo','mood','shape','tiny','provider'])delete root.dataset[k];
  }
  resize();if(opt.initial)accept(opt.initial);else render(true);
  if(opt.read)poll();
  timer=setInterval(()=>{
    if(frozen||document.hidden||disposed)return;
    if(opt.read&&catalog&&now()-lastFresh>15000)accept(null);
    else if(mode==='paper'||(mode==='usage'&&demo)||(live(current&&current.state)&&!(current&&current.plan)))render();
  },1000);
  return {close,dispatch,hide,cycle,back,setMode,choose,resize,refresh:poll,update:accept,
    state:()=>({mode,provider:sourceKey(),watching,hidden:frozen,online:!!(data&&data.online),selected:(current&&current.id)||''})};
}
function example(scenario='working',time=Date.now()){
 const row={id:'example-1',name:'登录页回归测试',state:'running',label:'正在测试',started:time-312000,plan:{done:3,total:4},
  usage:{at:time,total:12840,input:9620,output:3220,cached:4864,reasoning:1056,last:{total:2736,input:1872,cached:1024,output:864,reasoning:192}}};
 const other={id:'example-2',name:'整理录音与会议纪要',state:'idle',usage:{at:time,total:3982,input:2728,output:1254,cached:1024}};
 const q={checked:0,windows:[{minutes:300,left:86,reset:time+10440000},{minutes:10080,left:72,reset:time+257400000}]};
 if(scenario==='ask')Object.assign(row,{state:'approval',label:''});
 if(scenario==='done')Object.assign(row,{state:'done',label:'测试通过',plan:{done:4,total:4}});
 if(scenario==='low')q.windows[0].left=9;
 if(scenario==='idle')Object.assign(row,{state:'idle',label:'准备好了',plan:null});
 if(scenario==='fail')Object.assign(row,{state:'error',label:'检查失败'});
 if(scenario==='offline')return {online:false,rows:[]};
 const workbuddy={provider:'workbuddy',online:true,via:'local',rows:[
   {id:'wb-example',name:'本周项目简报',state:'done',updated:time-2160000,usageLabel:'最近一次 Token',
    usage:{at:time-2160000,total:9236,input:8184,cached:6172,output:1052},context:{used:8184,size:32768,at:time-2160000}},
   {id:'wb-earlier',name:'整理客户反馈',state:'idle',label:'历史记录',updated:time-86500000}]};
 const claude={provider:'claude',online:true,via:'dsh',rows:[
   {id:'claude-example',name:'重构组件库',state:'idle',label:'历史记录',updated:time-4780000,usageLabel:'对话累计 Token',
    usage:{at:time-4780000,total:36842,input:31212,cached:24216,created:5708,output:5630,
      last:{total:4658,input:4052,cached:3228,created:520,output:606}}}]};
 if(scenario==='follow'){
   Object.assign(workbuddy.rows[0],{state:'approval',updated:time});
   Object.assign(claude.rows[0],{state:'running',label:'',updated:time});
 }
 return {online:true,rows:[row,other],quota:q,quotaSource:'示例',clients:{workbuddy,claude},system:{source:'mac',cpu:18,freeMiB:3379,disk:58}};
}
global.AgentHubDeck={mount,example,switcher};
})(window);
/* Public, self-contained sample. The companion never receives a real task or a microphone. */
;(()=>{
  const $ = id => document.getElementById('pet-'+id);
  const hero = document.getElementById('desk-demo');
  if(!hero)return;
  const api=window.AgentHubDeck;
  const glass=$('glass'), zoom=$('zoom'), scene=$('scene'), hint=$('hint'), hide=$('hide');
  const home=glass.parentNode, tabs=Array.from(hero.querySelectorAll('[data-pet]'));
  $('clients').innerHTML=api.switcher();
  const clients=Array.from($('clients').querySelectorAll('button'));
  const hints={
    pet:'点表情看进度，按顶部橙键换一屏。',
    task:'点任务标题看详情，点下方数字看用量。',
    usage:'点用量标题，切换统计范围。',
    paper:'墨水屏预览，任务有变化就刷新。'
  };
  let blocked=false, timer, visible=true, scenario=scene.value;
  function show({mode,provider,watching,pin,selected}){
    // Never display a Codex status above a different assistant or a pinned task.
    const custom=provider!=='codex'||pin||selected==='example-2';
    const shared=scenario==='follow'||scenario==='xiaoju';
    const label=custom&&!shared?'custom':scenario;
    if(scene.value!==label)scene.value=label;
    const hub=provider==='dsh';
    tabs.forEach(b=>b.setAttribute('aria-pressed',String(!hub && b.dataset.pet===mode)));
    clients.forEach(b=>b.setAttribute('aria-pressed',String((watching?'dsh':provider)===b.dataset.client)));
    const note=blocked?'内容已隐藏，点一下屏幕就能恢复。':
      scene.value==='xiaoju'?'小橘子语音演示，未开启麦克风。':
      watching?'有几个助手在忙，先看需要你确认的。':
      hub?'点一个助手，查看它的任务。':hints[mode];
    if(hint.textContent!==note)hint.textContent=note;
  }
  function privacy(value){
    blocked=value;
    [...tabs,...clients,scene,$('orange')].forEach(b=>b.disabled=value);
    hide.setAttribute('aria-pressed',String(value));
    hide.title=value?'恢复显示':'隐藏内容';
    hide.setAttribute('aria-label',hide.title);
    show(deck.state());
  }
  function expand(){
    if(zoom.open){zoom.close();return;}
    zoom.append(glass);
    zoom.showModal();
    deck.resize();
    glass.focus({preventScroll:true});
  }
  zoom.addEventListener('close',()=>{
    home.insertBefore(glass,$('orange'));
    deck.resize();
    $('full').focus({preventScroll:true});
  });
  function taskDetail(row){
    const other={
      'example-2':'会议录音已经分段。下一步可以把讨论结论和待办事项分开整理。',
      'wb-example':row.state==='approval'?'周报已经写好，正在等你核对下周的安排。':'简报已经整理好，分为本周进展、待解决的问题和下周计划。',
      'wb-earlier':'客户反馈已按主题归类，随时可以接着整理。',
      'claude-example':row.state==='running'?'正在把各页面重复使用的按钮整理成一个组件。':'上次整理到了按钮样式，下一步可以检查它在手机上的显示。'
    };
    const steps={
      running:['4 项测试已通过 3 项，还剩一次手机登录测试。','试试确认提醒','ask'],
      approval:['前三项都通过了。要用测试账号完成最后一次手机登录吗？','模拟确认并继续','done'],
      done:['4 项测试全部通过，手机登录也正常。','重新演示','working'],
      error:['最后一项没通过，手机登录后没有跳回首页。','模拟重试','working'],
      idle:['测试页面已准备好，等待开始。','模拟开始测试','working']
    };
    const [message,action,next]=row.id==='example-1'?steps[row.state]||[]:[other[row.id]];
    return {
      text:message||'这是一项示例任务，可以回到小屏查看进度。',
      action:action||'返回任务屏',
      run:()=>{
        if(next)runScene(next);
        deck.setMode('task');
      }
    };
  }
  const deck=api.mount(glass,{
    taskDetail,
    mode:'pet',provider:'codex',demo:true,initial:api.example('working'),
    onState:show,onHide:privacy,full:expand,
    onExit:()=>zoom.open?zoom.close():deck.choose('codex','pet')
  });
  // Keep the renderer in place. A native dialog can use the whole viewport even
  // when the display on the model is only 150 pixels tall.
  const sheet=glass.querySelector('.ahd-dialog');
  const panel=document.createElement('dialog');
  panel.id='pet-panel';
  panel.setAttribute('aria-labelledby','pet-panel-title');
  sheet.querySelector('[data-e="dialogTitle"]').id='pet-panel-title';
  for(const attr of ['role','aria-modal','aria-label'])sheet.removeAttribute(attr);
  sheet.replaceWith(panel);
  panel.append(sheet);
  const syncPanel=()=>{
    if(sheet.hidden){
      if(panel.open)panel.close();
    }else if(!panel.open)panel.showModal();
  };
  new MutationObserver(syncPanel).observe(sheet,{attributes:true,attributeFilter:['hidden']});
  panel.addEventListener('cancel',e=>{
    e.preventDefault();
    deck.dispatch('dismiss');
  });
  panel.addEventListener('click',e=>{
    if(e.target===panel)deck.dispatch('dismiss');
  });
  $('full').onclick=expand;
  $('close').onclick=()=>zoom.close();
  hide.onclick=()=>deck.dispatch('hide');
  $('orange').onclick=()=>deck.cycle();
  tabs.forEach(b=>b.onclick=()=>deck.setMode(b.dataset.pet));
  clients.forEach(b=>b.onclick=()=>{
    deck.choose(b.dataset.client,deck.state().mode);
    glass.focus({preventScroll:true});
  });
  scene.onchange=()=>runScene(scene.value);
  function runScene(key){
    clearInterval(timer);
    if(key==='custom')return;
    scenario=key;
    const sample=api.example(key);
    if(key==='xiaoju'){
      const phases=['listening','thinking','speaking'];
      let phase=0;
      sample.system={source:'xiaoju',cpu:23,mem:51,disk:58,voice:phases[0]};
      timer=setInterval(()=>{
        if(blocked||document.hidden||(!visible&&!zoom.open))return;
        phase=(phase+1)%phases.length;
        sample.system.voice=phases[phase];
        deck.update(sample);
      },2600);
    }
    deck.update(sample);
    deck.choose(key==='follow'?'watch':key==='xiaoju'?'dsh':'codex',key==='low'?'usage':'pet');
    deck.dispatch('auto');
    scene.blur();
  }
  const head=document.querySelector('.global'), nav=document.getElementById('nav');
  const closeNav=()=>{
    nav.classList.remove('open');
    document.getElementById('menu').setAttribute('aria-expanded','false');
  };
  head.querySelector('.brand').addEventListener('click',closeNav);
  document.addEventListener('click',e=>{if(!nav.contains(e.target)&&!e.target.closest('#menu'))closeNav()});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('open'))closeNav()});
  if('IntersectionObserver' in window){
    new IntersectionObserver(([entry])=>{
      visible=entry.isIntersecting;
      head.classList.toggle('on-desk',visible && entry.intersectionRatio>.6);
      hero.classList.toggle('pet-away',!visible);
    },{threshold:[0,.6]}).observe(hero);
  }else head.classList.remove('on-desk');
})();

/* Local scenes for the public product tour. */
;(()=>{
 const story=document.getElementById('mode-story');
 if(!story)return;
 const glass=document.getElementById('mode-glass'), action=story.querySelector('.mode-action');
 const tabs=Array.from(document.querySelectorAll('#categories button'));
 const scenes=[
  ['下一场会，提前提醒','桌宠平时陪你工作。收到新消息，或离开会还剩五分钟时，小屏会提醒你。','看看日程','回到桌宠'],
  ['需要你时，再看一眼','Codex 已经跑完前三项测试。最后一项需要你确认，点开看清楚，再决定要不要继续。','模拟确认','再试一次'],
  ['讲到哪，翻到哪','讲演示文稿时，轻点小屏就能翻页。也可以把它当作电脑的触控板。Phone Use 仍在规划中。','下一页','上一页'],
  ['给关键那句话做个记号','听到关键决定，按一下侧键。整理会议纪要时，从标记处回听，省去来回拖动录音的时间。','标记重点','取消标记'],
  ['给台灯装个旋钮','把旋钮接到 ESP32，转动时让台灯跟着变亮。还可以下载 SDK，改成自己的控制方式。','调亮灯光','调暗灯光']
 ];
 let current=0,changed=false;
 const wave=Array.from({length:43},(_,i)=>'<i style="height:'+Math.round(13+Math.abs(Math.sin(i*1.68)*Math.cos(i*.23))*84)+'%"></i>').join('');
 function preview(){
   const b=changed;
   const screen=[
    b?'<small>今日日程</small><strong>14:30</strong><span>产品周会 · 还有 5 分钟</span>':
     '<div class="tour-eyes"><i></i><b></b><i></i></div><span>一条新消息 · 设计稿更新了</span>',
    '<small>Codex · 登录页测试</small><strong>'+(b?'测试通过':'等你确认')+'</strong><div class="tour-track"><i></i></div><span>'+(b?'4 / 4 项已完成':'3 / 4 · 继续手机登录测试？')+'</span>',
    '<small>演示文稿</small><div class="tour-slide"><i></i><b></b></div><span>'+(b?'02':'01')+' / 02</span>',
    '<small>会议录音 · 示例</small><div class="tour-wave">'+wave+'</div><span>'+(b?'已标记 · 01:26':'01:26')+'</span>',
    '<small>ESP32 · 桌灯</small><div class="tour-dial"><strong>'+(b?'85':'30')+'%</strong></div><span>亮度</span>'
   ];
   glass.innerHTML=screen[current];
   glass.classList.toggle('changed',b);
   const label=scenes[current][b?3:2];
   glass.setAttribute('aria-label',glass.textContent+'，'+label);
   action.innerHTML=label+'<span aria-hidden="true"> ›</span>';
 }
 function choose(i){
   current=i;changed=false;
   story.dataset.scene=['pet','work','remote','memo','maker'][i];
   story.querySelector('.mode-name').textContent=tabs[i].textContent+'模式';
   story.querySelector('h3').textContent=scenes[i][0];
   story.querySelector('p').textContent=scenes[i][1];
   preview();
 }
 tabs.forEach((tab,i)=>{
   tab.setAttribute('aria-controls','mode-story templates');
   tab.addEventListener('click',()=>choose(i));
   tab.addEventListener('keydown',e=>{
     if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
     e.preventDefault();
     const next=tabs[(i+(e.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length];
     next.focus();next.click();
   });
 });
 action.onclick=glass.onclick=()=>{changed=!changed;preview()};
 choose(0);
})();

;(()=>{
 const root=document.getElementById('wallpapers');
 if(!root)return;
 const $=s=>root.querySelector(s), art=$('#land-art'),clock=$('#land-time');
 const skies={
  night:['#080f26','#263e87','#aaaffb','#ebeafa','#8598eb','#445ec0','#293679','#192451','#080f27','#a4ccff'],
  lake:['#454568','#df8580','#ffd1a0','#fff7cc','#cc8d88','#9c6776','#625578','#3e3b60','#211f38','#ffd899'],
  ink:['#cdd1cf','#eef0ea','#fffdf5','#c6412e','#c6ccca','#a6afaf','#728083','#425055','#20292a','#f5f5e9']
 };
 function draw(theme){
  const c=skies[theme],night=theme==='night',ink=theme==='ink';
  let seed=93;
  const r=()=> (seed=seed*16807%2147483647)/2147483647;
  const f=n=>n.toFixed(1);
  const many=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
  const grad=(id,a,b,d)=>'<linearGradient id="'+id+'" x2="0" y2="1"><stop stop-color="'+a+'"/><stop offset=".72" stop-color="'+b+'"/><stop offset="1" stop-color="'+d+'"/></linearGradient>';
  const peaks=ink?[270,360,495,575,710,810,960,1030,1100]:[350,460,530,740,880,1020,1130];
  const ridge=i=>{
   let path='M0 390',y=0,trees='';
   for(let x=0;x<=1200;x+=3){
    const t=x/1200;
    y=372-28*Math.sin(x*.011+i*3)-11*Math.cos(x*.027+i*13)-5*Math.sin(x*.086)-r()*4;
    if(i<3) y-=Math.max(...peaks.map((v,k)=>Math.max(0,(.45+((k*3+i*5)%8)/12)*(200-i*49)-Math.abs(x-v+i*54)*(ink?1.67:.82))))*(.25+t);
    else y=363-(i===3?95:69)*Math.pow(Math.abs(t-.65)*1.65,1.6)-13*Math.cos(x*.017+i*8)-r()*3-((x>940)?(x-940)*.26:0)+i*4;
    path+='L'+x+' '+f(y);
    if(i>=3&&y<351&&r()>.18)trees+='<use href="#land-pine" transform="translate('+x+' '+f(y+3)+') scale('+f(.12+r()*.52)+')"/>';
   }
   return '<g fill="'+c[4+i]+'"><path d="'+path+'V392H0Z"/>'+trees+'</g>';
  };
  const sky=night?many(155,()=>'<circle cx="'+f(r()*1200)+'" cy="'+f(r()*267)+'" r="'+f(.25+r()*1.12)+'" opacity="'+f(.2+r()*.75)+'"/>'):'';
  const moonX=ink?918:861,moonY=ink?102:136;
  const shine=many(210,()=>{const y=r()*162;return '<path d="M'+f(moonX+(r()-.5)*(65+y*1.4))+' '+f(391+y)+'h'+f(3+r()*29)+'" opacity="'+f(r()*.53)+'"/>';});
  const birds=many(7,i=>'<path transform="translate('+(ink?620:975)+ ' '+(ink?110:97)+') translate('+i*24+' '+f(Math.sin(i*.72)*18+r()*14)+') scale('+f(.36+r()*.55)+')" d="M-15 -5Q-5 -5 0 3Q4 -6 18 -9Q4 -4 0 8Q-6 0 -15 -5"/>');
  const petals=night?many(17,()=>'<path transform="translate('+f(425+r()*770)+' '+f(28+r()*340)+') rotate('+f(r()*170)+') scale('+f(.3+.62*r())+')" d="M0 9Q-5 -1 2 -6L4 -4L6 -5Q10 2 0 9Z" fill="#ffdcf6" opacity="'+f(.4+r()*.4)+'"/>'):'';
  const swallow=ink?'<path fill="#222a2b" d="M779 182Q755 151 699 146Q749 171 764 194L735 223L775 201L790 230L785 196Q804 164 869 146Q821 142 779 182Z"/>':'';
  art.innerHTML='<defs>'+grad('landSky',c[0],c[1],c[2])+grad('landWater',c[2],c[1],c[0])+
   '<radialGradient id="landHalo"><stop stop-color="'+c[3]+'" stop-opacity=".6"/><stop offset="1" stop-color="'+c[3]+'" stop-opacity="0"/></radialGradient>'+
   '<path id="land-pine" d="M0 -56L-6 -34L-3 -35L-10 -22L-6 -24L-14 -10L-8 -13L-16 -3L-2 -6V0H2V-6L14 -3L8 -15L12 -12L5 -26L8 -24L3 -36L5 -34Z"/>'+
   '<g id="landRidges">'+many(5,ridge)+'</g></defs>'+
   '<path fill="url(#landSky)" d="M0 0H1200V390H0Z"/><g fill="#fff">'+sky+'</g>'+
   '<circle cx="'+moonX+'" cy="'+moonY+'" r="'+(ink?0:162)+'" fill="url(#landHalo)"/><circle cx="'+moonX+'" cy="'+moonY+'" r="'+(ink?31:56)+'" fill="'+c[3]+'"/>'+
   '<g fill="'+(night?c[9]:c[8])+'">'+birds+'</g>'+swallow+'<use href="#landRidges"/>'+
   '<path fill="url(#landWater)" d="M0 390H1200V550H0Z"/><use href="#landRidges" transform="translate(0 657) scale(1 -.68)" opacity=".54"/>'+
   '<g stroke="'+c[3]+'">'+shine+'</g><g stroke="'+c[9]+'" opacity=".32">'+many(120,()=>'<path d="M'+f(r()*1200)+' '+f(390+r()*160)+'h'+f(8+r()*68)+'"/>')+'</g>'+
   '<g fill="'+c[8]+'"><path d="M629 439Q669 443 710 437L695 446H645Z M674 436V383L702 433Z M671 436V398L647 435Z"/><path opacity=".45" d="M649 450L695 450L675 457V487L665 458Z"/>'+
   '<path d="M900 550Q1005 532 1070 493L1200 439V550Z"/>'+many(44,i=>'<use href="#land-pine" transform="translate('+(1000+i*5)+' '+(544-i*2.2)+') scale('+f(.4+r()*(.55+i/24))+')"/>')+'</g>'+petals;
  $('.land-canvas').dataset.light=theme;
 }
 root.querySelectorAll('[data-sky]').forEach(btn=>btn.onclick=()=>{
  root.querySelectorAll('[data-sky]').forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));
  draw(btn.dataset.sky);
 });
 const steps=[['Codex · 正在工作','登录测试 · 3 / 4','点一下任务，看看哪一步需要你确认。'],['等你确认','继续测试手机登录？','点击确认，继续最后一项测试。'],['测试通过','4 / 4 · 查看结果','点击查看 Claude 的检查结果。'],['Claude · 检查完成','没有发现新问题','点击重新体验。']];
 let step=0;
 $('#land-job').onclick=()=>{
  step=(step+1)%steps.length;
  const [title,detail,hint]=steps[step];
  $('#land-job b').textContent=title;$('#land-job small').textContent=detail;$('#land-hint').textContent=hint;
  $('#land-job').dataset.step=step;
 };
 function tick(){
  const d=new Date();
  clock.textContent=[d.getHours(),d.getMinutes()].map(n=>String(n).padStart(2,'0')).join(':');
  $('#land-day').textContent=(d.getMonth()+1)+'月'+d.getDate()+'日 · 星期'+'日一二三四五六'[d.getDay()];
  setTimeout(tick,60020-Date.now()%60000);
 }
 draw('night');tick();
})();
;(()=>{
 const phone=document.querySelector('.phone-preview');
 if(!phone)return;
 const swap=phone.querySelector('#phone-swap'),go=phone.querySelector('#team-advance');
 const rows=phone.querySelectorAll('.peer-row p'),note=phone.querySelector('#team-note');
 const steps=[
  [rows[0].textContent,rows[1].textContent,note.textContent,go.textContent],
  ['已完成 3 项，还差验证码过期测试','已找到一条不清楚的提示','Codex 还在测试，Claude 已回复。','查看汇总'],
  ['4 项测试全部通过','建议把「无效」改成「验证码已过期」','登录功能正常。上线前，记得改一处提示语。','再试一次']
 ];
 let n=0;
 go.onclick=()=>{
  n=(n+1)%steps.length;
  [rows[0].textContent,rows[1].textContent,note.textContent,go.textContent]=steps[n];
 };
 swap.onclick=()=>{
  const detail=phone.classList.toggle('show-photo');
  swap.setAttribute('aria-pressed',String(detail));
  swap.textContent=detail?'回到派任务':'看侧键细节';
 };
})();

;(()=>{
 const d=document.querySelector('#docks');
 if(!d)return;
 const tabs=d.querySelectorAll('[data-dock]'),panes=d.querySelectorAll('[data-place]');
 tabs.forEach(t=>t.onclick=()=>{
  tabs.forEach(b=>b.setAttribute('aria-pressed',String(t===b)));
  panes.forEach(p=>p.hidden=p.dataset.place!==t.dataset.dock);
 });
 const release=d.querySelector('#dock-release'),images=d.querySelectorAll('[data-place=home] img');
 release.onclick=()=>{
  const lifted=images[1].hidden;
  images[0].hidden=lifted;
  images[1].hidden=!lifted;
  release.setAttribute('aria-pressed',String(lifted));
  release.querySelector('span').textContent=lifted?'装回屏幕':'取下屏幕';
 };
})();
