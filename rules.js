/* Shared visual editor. Changes stay in a private draft until the user applies them. */
(function(){
'use strict';
const {esc}=UI,O=Orbit;
const events={primary:'按钮 1',secondary:'按钮 2',plus:'按钮 3',minus:'按钮 4',key:'单按侧键',double:'双按侧键',press:'按下扩展键',dial:'转动旋钮',environment:'温湿度变化',motion:'姿态变化',light:'光线或距离变化',pressure:'气压变化',task:'任务状态更新',power:'电量更新',arrive:'定位更新',tag:'碰到 NFC 标签',open:'打开应用',tick:'每秒',finish:'计时结束'};
const actions={message:'显示提示',buzz:'振动',led:'指示灯',pin:'数字输出',add:'增减数值',set:'设置数值',toggle:'开始或暂停',pause:'暂停',reset:'重置',clear:'清空提示',hide:'切换隐私',next:'翻页',workspace:'打开工作区',record:'开始或结束录音',mark:'插入标记',listen:'语音输入',say:'朗读',photo:'拍照'};
const metrics={value:'当前值',tilt:'倾斜角 °',roll:'侧倾角 °',pitch:'俯仰角 °',acceleration:'加速度',rotation:'角速度',heading:'方向 °',light:'照度 lx',distance:'距离 cm',pressure:'气压 hPa',temperature:'温度 °C',humidity:'湿度 %',pending:'待确认数',running:'运行数',errors:'异常数',turn:'旋钮增量',remaining:'剩余秒数',seconds:'已过秒数',playing:'运行状态',marked:'标记数',latitude:'纬度',longitude:'经度',battery:'电量 %'};
const lamp={orange:'橙色',green:'绿色',red:'红色',white:'白色',blue:'蓝色',violet:'紫色',off:'关闭'};
const desk={chat:'会话',projects:'项目',files:'文件',terminal:'终端',apps:'应用',settings:'设置',remote:'远程桌面',mac:'连接 Mac'};
const ops={'<':'小于','<=':'不高于','>':'大于','>=':'不低于','==':'等于','!=':'不等于'};
const btn=(key,text,type='',title='')=>'<button type="button" data-rule="'+key+'" class="'+type+'"'+(title?' aria-label="'+esc(title)+'"':'')+'>'+esc(text)+'</button>';
const choose=(key,options,v,label)=>'<select data-field="'+key+'" aria-label="'+label+'">'+Object.keys(options).map(k=>'<option value="'+esc(k)+'"'+(k===String(v)?' selected':'')+'>'+esc(options[k])+'</option>').join('')+'</select>';
const field=(key,v,label,n=0)=>'<input data-field="'+key+'" aria-label="'+label+'" '+(n?'type="text" maxlength="'+n+'"':'type="number" step="any"')+' value="'+esc(String(v))+'">';
const line=(...els)=>'<div class="or-line">'+els.join('')+'</div>';
const heading=s=>'<strong>'+esc(s)+'</strong>';
function defaults(x){
  const d={message:'收到',say:'当前数值 {value}',pin:'D0',led:'orange',buzz:60,add:1,set:0,workspace:'chat'};
  return d[x]===undefined?[x]:x==='pin'?[x,d[x],0]:[x,d[x]];
}
function arg([x,v,w],i){
 const id='v'+i;
 if(x==='led')return choose(id,lamp,v,'灯光颜色');
 if(x==='workspace')return choose(id,desk,v,'目标工作区');
 if(x==='pin')return choose(id,{D0:'D0',D1:'D1',D3:'D3',D8:'D8',D9:'D9',D10:'D10'},v,'引脚')+choose('w'+i,{0:'低',1:'高'},w,'电平');
 if(x==='add'||x==='set')return field(id,v,'输入数值或 turn',14);
 if(x==='buzz')return field(id,v,'振动毫秒数')+'<small>毫秒</small>';
 if(x==='message'||x==='say')return field(id,v,'文字内容',92);
 return '';
}
function start(el,raw,commit){
 let p=O.validate(raw),edit=-1,r;
 const find=k=>el.querySelector('[data-field="'+k+'"]');
 el.className='or-rules';
 const show=(html,scroll=true)=>{
   el.innerHTML=html+'<div role="alert" class="or-error"></div>';
   if(scroll){let container=el.closest('dialog,section[role=dialog]');if(container)container.scrollTop=0;}
 };
 function menu(){
   edit=-1;
   const device=p.permissions.map(k=>O.permissions[k]).join('、')||'无需额外权限';
   let list=p.rules.map((q,i)=>{
     const test=q.if?' · '+metrics[q.if[0]]+' '+q.if[1]+' '+q.if[2]:'';
     return '<div class="or-row"><button type="button" data-rule="edit:'+i+'"><b>'+esc(events[q.on]+test)+'</b><span>'+esc(q.do.map(v=>actions[v[0]]).join('、'))+'</span></button>'+
       (i?btn('up:'+i,'↑','or-small','上移第 '+(i+1)+' 条'):'')+btn('del:'+i,'−','or-small','移除第 '+(i+1)+' 条')+'</div>';
   }).join('');
   show(line(heading(p.name),btn('config','基本设置'))+'<small>按顺序执行。点击任一条即可修改。</small>'+list+
     '<small>需要 '+esc(device)+'</small>'+line(btn('new','＋ 添加规则'),btn('apply','应用并预览','or-primary')));
 }
 function config(){
   let h=heading('应用名称与版本')+line(field('name',p.name,'应用名称',28),field('version',p.version,'应用版本'))+
     heading('应用 ID')+line(field('id',p.id,'应用 ID',40))+'<small>更换 ID 可保存为独立应用。更新同一个应用时，请增大版本号。</small>'+
     heading('简介')+line(field('summary',p.summary,'简介',118));
   if(p.view==='timer')h+=heading('时长（秒）')+line(field('initial',p.initial,'时长'));
   if(p.view==='level')h+=heading('放平容差（度）')+line(field('target',p.target,'放平容差'));
   if(p.view==='count'||p.view==='dial')h+=heading('起始值')+line(field('initial',p.initial,'起始值'));
   h+=heading('按钮文字')+[0,1,2,3].map(i=>line('<small>'+(i+1)+'</small>',field('label'+i,p.buttons[i]||'','按钮 '+(i+1)+' 文字',14))).join('');
   show(h+'<small>最多 4 个，按顺序填写。请在规则中为每个按钮指定动作。</small>'+line(btn('back','取消'),btn('update','完成','or-primary')));
 }
 function form(scroll=true){
   const names={...events};
   p.buttons.forEach((b,i)=>{let k=['primary','secondary','plus','minus'][i];names[k]+=' · '+b;});
   const allowed=['key','double','primary','secondary','plus','minus','press'].includes(r.on);
   let html=heading('当')+line(choose('on',names,r.on,'触发事件'))+heading('满足条件')+
     line(choose('metric',{'':'始终',...metrics},r.if?r.if[0]:'','条件读数'));
   if(r.if)html+=line(choose('op',ops,r.if[1],'比较方式'),field('value',r.if[2],'阈值'))+line(choose('edge',{yes:'仅在首次满足时',no:'每次满足时'},r.edge?'yes':'no','触发频率'));
   html+=heading('执行');
   r.do.forEach((a,i)=>{
     let choices={...actions};
     if(!allowed)for(let k of ['listen','photo','record','workspace','mark','pin'])delete choices[k];
     if(!choices[a[0]])choices[a[0]]=actions[a[0]]+'（需按键）';
     html+='<div class="or-action">'+line(choose('a'+i,choices,a[0],'动作 '+(i+1)),r.do.length>1?btn('remove:'+i,'移除','or-quiet'):'')+
       (a.length>1?line(arg(a,i)):'')+'</div>';
   });
   if(r.do.some(a=>a[0]==='pin'))html+='<small>数字输出仅用于 outputs 固件。默认 D3 预留给 PWM。</small>';
   if(r.do.some(a=>['add','set'].includes(a[0])))html+='<small>可填写数值，或输入 turn 使用旋钮增量。</small>';
   if(r.do.some(a=>['message','say'].includes(a[0])))html+='<small>文字中可用 {value}、{tilt} 等引用已有读数。</small>';
   if(r.do.length<6)html+=btn('more','＋ 连续执行另一个动作','or-quiet');
   show(html+line(btn('back','取消'),btn('save','保存规则','or-primary')),scroll);
 }
 function num(k){const raw=find(k).value.trim();if(!raw||!Number.isFinite(+raw))throw Error('请输入有效数字');return +raw;}
 function read(){
   const next={on:find('on').value,do:[]},metric=find('metric').value;
   if(metric){
     next.if=[metric,find('op')?find('op').value:'>=',find('value')?num('value'):1];
     next.edge=!find('edge')||find('edge').value==='yes';
   }
   r.do.forEach((a,i)=>{
     const x=find('a'+i).value;
     if(x!==a[0]||a.length===1){next.do.push(defaults(x));return;}
     const s=find('v'+i).value;
     if(x==='pin')next.do.push([x,s,num('w'+i)]);
     else if(x==='buzz'||(['set','add'].includes(x)&&s!=='turn'))next.do.push([x,num('v'+i)]);
     else next.do.push([x,s]);
   });
   r=next;
 }
 function problem(e){let n=el.querySelector('.or-error');if(n){n.textContent=e.message;n.scrollIntoView({block:'nearest'});}}
 el.onchange=e=>{
   if(e.target.tagName!=='SELECT'||edit<0)return;
   try{read();form(false);}catch(err){problem(err);}
 };
 el.onclick=e=>{
   const b=e.target.closest('[data-rule]');if(!b)return;
   e.preventDefault();e.stopPropagation();
   const [key,n]=b.dataset.rule.split(':'),i=Number(n);
   try{
    if(key==='config')config();
    if(key==='update'){
      let q={...p,id:find('id').value.trim(),version:num('version'),name:find('name').value.trim(),summary:find('summary').value.trim(),buttons:[]};
      if(find('initial'))q.initial=num('initial');
      if(find('target')){
        q.target=num('target');if(q.target<=0||q.target>90)throw Error('放平容差需大于 0 且不超过 90°');
        q.rules=p.rules.map(rule=>rule.if&&rule.if[0]==='tilt'&&rule.if[2]===p.target?{...rule,if:['tilt',rule.if[1],q.target]}:rule);
      }
      for(let j=0;j<4;j++){const name=find('label'+j).value.trim();if(name){if(q.buttons.length!==j)throw Error('请按顺序填写按钮文字');q.buttons.push(name);}}
      p=O.validate(q,true);menu();
    }
    if(key==='back')menu();
    if(key==='edit'||key==='new'){
      if(key==='new'&&p.rules.length>=32)throw Error('最多 32 条规则');
      edit=key==='new'?p.rules.length:i;
      r=key==='new'?{on:'primary',do:[defaults('message')]}:JSON.parse(JSON.stringify(p.rules[i]));form();
    }
    if(key==='up'||key==='del'){
      if(key==='up')p.rules.splice(i-1,0,p.rules.splice(i,1)[0]);else p.rules.splice(i,1);
      p=O.validate(p,true);menu();
    }
    if(key==='remove'||key==='more'){read();if(key==='more')r.do.push(defaults('buzz'));else r.do.splice(i,1);form(false);}
    if(key==='save'){read();const rules=p.rules.slice();rules[edit]=r;p=O.validate({...p,rules},true);menu();}
    if(key==='apply')commit(O.validate(p));
   }catch(err){problem(err);}
 };
 menu();
}
window.OrbitRules=start;
})();
