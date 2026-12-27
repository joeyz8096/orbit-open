'use strict';
(()=>{
 const root=document.documentElement, $=s=>document.getElementById(s);
 const text=(id,t)=>{if($(id).textContent!==String(t))$(id).textContent=t};
 const sides={pet:'桌宠',task:'任务副屏',paper:'墨水屏 · 排版预览'};
 const status={approval:'等你确认',input:'等你回复',running:'正在工作',error:'运行出错',idle:'空闲',unloaded:'未载入',unknown:'状态未知',done:'测试通过',offline:'连接中断',empty:'暂无任务',loading:'正在连接'};
 const activity={tool:'正在使用工具',result:'收到工具结果',report:'刚刚汇报进度',plan:'计划已更新',started:'刚刚开始',reply:'正在回复'};
 const moods={approval:'wait',input:'wait',error:'error',idle:'idle',unloaded:'idle',unknown:'idle',empty:'idle',offline:'offline',loading:'idle',done:'done',running:'running'};
 const mouths={wait:'M328 237 a14 14 0 1 0 28 0 a14 14 0 1 0 -28 0',error:'M314 240 Q342 211 370 240',offline:'M321 239 H363',idle:'M326 233 Q342 245 358 233',done:'M297 218 C310 270 374 270 387 218',warn:'M322 233 H362'};
 const normal='M311 218 C321 250 362 250 373 218';
 const waiting=s=>['input','approval'].includes(s);
 const reduced=matchMedia('(prefers-reduced-motion:reduce)');
 const fm=new Intl.NumberFormat('en-US');
 const windowName=w=>{const m=w.minutes;return m%1440===0?m/1440+' 天':m%60===0?m/60+' 小时':m+' 分钟'};
 const timeAgo=t=>{const min=Math.floor(Math.max(0,Date.now()-t)/60000);return min<1?'不到 1 分钟':min<60?min+' 分钟':Math.floor(min/60)+' 小时 '+min%60+' 分钟'};
 const sample={id:'example',state:'running',name:'登录页回归测试',plan:{done:3,total:4},usage:{total:12840}};
 const exampleQuota={windows:[{minutes:10080,left:72}]};
 let mode=['pet','task','paper'].includes(location.hash.slice(1))?location.hash.slice(1):'pet';
 let row,noticeTimer,barTimer,stepTimer;
 const tip=t=>text('guide',t);
 function toast(t){
   text('toast',t);$('toast').hidden=false;clearTimeout(noticeTimer);
   noticeTimer=setTimeout(()=>$('toast').hidden=true,3100);
 }
 function titleOf(r){
   if(r.state==='running')return '正在测试';
   return status[r.state]||status.unknown;
 }
 function showMeter(p){
   const mark=p?p.done+'/'+p.total:'-';
   if($('meter').dataset.mark===mark)return;
   $('meter').dataset.mark=mark;
   $('meter').classList.toggle('unsized',!p);
   $('meter').replaceChildren();
   const length=p&&p.total<=15?p.total:1;
   for(let k=0;k<length;k++){
     const seg=document.createElement('i');
     if (p?.total>15)seg.style.background='linear-gradient(90deg,var(--eye) '+(p.done/p.total*100)+'%,var(--track) 0)';
     else if(p&&k<p.done)seg.className='ok';
     $('meter').append(seg);
   }
 }
 function refresh(){
   row=sample;
   const s=row.state, p=row.plan, count=p?p.done+' / '+p.total:'';
   const q=exampleQuota.windows, limit=q.reduce((a,b)=>!a||b.left<a.left?b:a,null);
   const warn=limit&&limit.left<=15 && !waiting(s) && !['error','offline','loading'].includes(s);
   const mood=warn?'warn':moods[s]||'idle';
   const name=titleOf(row),label=waiting(s)?'有一步想问你':name;
   $('panel').dataset.mode=mode;$('panel').dataset.look=mood;
   $('mouth').setAttribute('d',mouths[mood]||normal);
   text('faceText',warn?windowName(limit)+'额度剩余':label);
   text('faceCount',warn?limit.left+'%':count);
   $('face').setAttribute('aria-label',label+' '+count+'，点一下查看任务');
   $('face').hidden=mode!=='pet';$('monitor').hidden=mode==='pet';
   text('state',name);text('taskName',row.name);text('steps',count);
   $('taskName').title=row.name;
   showMeter(p);
   const detail=waiting(s)?'等你确认':s==='done'?'全部通过':'还剩最后一项';
   const next=waiting(s)?'点此查看问题':s==='done'?'查看测试结果':'检查移动端布局';
   text('activity',detail);text('nextStep',next);
   const total=row.usage?.total;
   text('token',Number.isSafeInteger(total)?fm.format(total):'—');
   $('token').classList.toggle('long',total>=100000000);
   $('token').title=row.usage?.at?'最近记录于 '+new Date(row.usage.at).toLocaleString()+'，包含重复上下文。':'对话累计量，包含重复上下文。';
   text('windowLabel',limit?windowName(limit)+'额度剩余':'周期额度剩余');
   text('quota',limit?limit.left+'%':'—');
   $('quota').title=q.map(x=>windowName(x)+'剩余 '+x.left+'%'+(x.reset?' · '+new Date(x.reset).toLocaleString()+' 重置':'')).join('\n');
   $('monitor').setAttribute('aria-label',row.name+'，'+name+' '+count+'。累计 Token '+$('token').textContent+'，'+$('windowLabel').textContent+$('quota').textContent+'，打开对话');
   text('modeTag',sides[mode]);
   for(const btn of $('modes').children)btn.setAttribute('aria-pressed',String(btn.dataset.mode===mode));
   $('simulate').firstChild.nodeValue=waiting(s)?'查看问题':s==='done'?'重新演示':'试试提醒';
   if(mode==='paper')tip('墨水屏排版预览。点任务查看示例对话，按橙键切换显示。');
   else if(mode==='pet')tip(waiting(s)?'眼睛抬起来了。点一下小屏，看看它在等什么。':'点眼睛看进度。顶部的橙键可以切换显示。');
   else tip('点小屏上的任务，看看示例对话。');
 }
 function change(next){if(!sides[next])return;mode=next;refresh();}
 const cycle=()=>change(({pet:'task',task:'paper',paper:'pet'})[mode]);
 function showDialog(){
   const s=sample.state;
   text('dialogText',s==='approval'?'还剩手机端布局。要把小屏幕的样式也一起检查吗？':s==='done'?'四项检查都通过了，手机上也能正常登录。':'已检查表单、错误提示和验证码。正在检查手机端布局。');
   text('continue',waiting(s)?'继续检查':s==='done'?'重新演示':'回到小屏');
   $('conversation').showModal();
 }
 $('monitor').onclick=showDialog;
 $('modes').onclick=e=>change(e.target.closest('button')?.dataset.mode);
 $('button').onclick=cycle;
 $('face').onclick=()=>change('task');
 $('face').onpointermove=e=>{
    if(reduced.matches||e.pointerType==='touch')return;
    const b=$('face').getBoundingClientRect();
    $('gaze').style.setProperty('--gx',((e.clientX-b.x)/b.width-.5)*31+'px');
    $('gaze').style.setProperty('--gy',((e.clientY-b.y)/b.height-.5)*20+'px');
 };
 $('face').onpointerleave=()=>$('gaze').removeAttribute('style');
 function restart(){
    clearTimeout(stepTimer);Object.assign(sample,{state:'running',plan:{done:3,total:4},usage:{total:12840}});change('pet');
 }
 $('simulate').onclick=()=>{
    if(sample.state==='done')return restart();
    if(waiting(sample.state))return showDialog();
    clearTimeout(stepTimer);sample.state='approval';
    if(mode==='paper')refresh();else change('pet');
 };
 $('dismiss').onclick=()=>$('conversation').close();
 $('continue').onclick=()=>{
    $('conversation').close();
    if(sample.state==='done')return restart();
    if(!waiting(sample.state))return;
    sample.state='running';sample.usage.total=13120;refresh();
    stepTimer=setTimeout(()=>{sample.state='done';sample.plan.done=4;sample.usage.total=13570;refresh();},1900);
 };

 const screen=()=>root.dataset.screen==='on';
 function reveal(){
    if(!screen())return;
    clearTimeout(barTimer);$('screenbar').classList.add('show');
    barTimer=setTimeout(()=>$('screenbar').classList.remove('show'),1900);
 }
 function screenOnly(yes){
   root.dataset.screen=yes?'on':'off';$('screenbar').hidden=!yes;
   if(yes)reveal();else $('expand').focus({preventScroll:true});
 }
 $('expand').onclick=()=>screenOnly(true);
 $('exit').onclick=()=>screenOnly(false);
 $('screenbar').addEventListener('click',e=>change(e.target.dataset.view));
 document.addEventListener('pointermove',reveal,{passive:true});
 document.addEventListener('pointerdown',reveal,{passive:true});
 document.addEventListener('keydown',e=>{
    if($('sendDesk').open||$('conversation').open||e.target.tagName==='SELECT'||e.ctrlKey||e.metaKey||e.altKey)return;
    if(e.key==='Escape'&&screen())screenOnly(false);
    else if(['1','2','3'].includes(e.key))change(['pet','task','paper'][Number(e.key)-1]);
    else if(e.key==='f')screenOnly(!screen());
 });
 refresh();if(screen())screenOnly(true);
})();


(()=>{
 'use strict';
 const modal=document.getElementById('sendDesk'),url=modal.querySelector('.desk-address').href;
 const state=modal.querySelector('.send-outcome'),native=document.getElementById('systemShare');
 document.getElementById('shareDesk').onclick=()=>{state.textContent='';modal.showModal()};
 document.getElementById('closeDesk').onclick=()=>modal.close();
 modal.addEventListener('click',event=>{
  if(event.target!==modal)return;
  const r=modal.getBoundingClientRect();
  if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)modal.close();
 });
 document.getElementById('copyDesk').onclick=async()=>{
  try{await navigator.clipboard.writeText(url);state.textContent='已复制公开链接';}
  catch(_){
   const range=document.createRange();range.selectNodeContents(modal.querySelector('.desk-address'));
   const selection=window.getSelection();selection.removeAllRanges();selection.addRange(range);
   state.textContent='已选中地址，请手动复制';
  }
 };
 if(typeof navigator.share==='function'){
   native.hidden=false;
   native.onclick=async()=>{try{await navigator.share({title:'Agent Hub · 无线桌面伙伴',url});}
   catch(e){if(e.name!=='AbortError')state.textContent='请选择复制链接';}};
 }
})();
