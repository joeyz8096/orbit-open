/* ORBIT Open SDK 1.0. Pure data only. Shared by CLI, Android and web preview. */
(function (root, factory) {
  const api=factory();
  if(typeof module==='object' && module.exports)module.exports=api;
  else root.Orbit=api;
})(typeof window==='object'?window:this,function(){
  'use strict';
  const perms={
    motion:'姿态与运动',vibrate:'振动反馈',keys:'前台按键',light:'环境光与距离',barometer:'气压',
    voice:'语音输入',record:'录音与打点',camera:'拍照',location:'定位',tag:'NFC 标签',
    status:'匿名任务计数',power:'本机电量',ble:'蓝牙扩展板',speak:'语音朗读',desk:'打开工作区'
  };
  const views=['level','timer','meter','count','voice','recorder','photo','weather','matrix','tasks','face','dial','remote','tag','compass','terminal'];
  const metrics={rotation:'motion',acceleration:'motion',tilt:'motion',roll:'motion',pitch:'motion',light:'light',distance:'light',pressure:'barometer',heading:'motion',temperature:'ble',humidity:'ble',pending:'status',running:'status',errors:'status',turn:'ble',remaining:'',value:'',seconds:'',playing:'',marked:'',battery:'power',latitude:'location',longitude:'location'};
  const events={'tick':'','open':'',primary:'',secondary:'',plus:'',minus:'',key:'keys',double:'keys',motion:'motion',light:'light',pressure:'barometer',arrive:'location',task:'status',power:'power',dial:'ble',press:'ble',tag:'tag',environment:'ble',finish:''};
  const actions={buzz:'vibrate',led:'ble',say:'speak',record:'record',mark:'record',listen:'voice',photo:'camera',workspace:'desk',message:'',set:'',add:'',reset:'',toggle:'',pause:'',clear:'',hide:'',next:'',pin:'ble'};
  const viewNeeds={level:['motion'],face:['status'],tasks:['status'],recorder:['record'],photo:['camera'],voice:['voice'],tag:['tag'],terminal:['desk'],remote:['desk'],weather:['ble'],compass:['motion']};
  const shades=['#ff731c','#2b6cf6','#15965f','#865ee8','#d94d53','#197e91','#333339'];
  const clone=x=>JSON.parse(JSON.stringify(x));
  const has=(a,k)=>typeof k==='string'&&Object.prototype.hasOwnProperty.call(a,k);
  const err=m=>{throw new Error(m);};
  function object(x,keys,name){
    if(!x||typeof x!=='object'||Array.isArray(x))err(name+' 需要对象');
    for(let key of Object.keys(x))if(!keys.includes(key))err(name+' 不支持字段 '+key.slice(0,28));
  }
  function str(x,len,key){
    if(typeof x!=='string'||x.length>len||/[\u0000-\u001f]/.test(x)||!x.trim())err(key+' 需为 1–'+len+' 个字符');
  }
  const finite=(v,max=1000000)=>typeof v==='number'&&Number.isFinite(v)&&Math.abs(v)<=max;
  function validate(p,generate=false){
    object(p,['format','id','version','name','summary','view','color','metric','unit','buttons','initial','target','permissions','rules'],'应用');
    if(p.format!==1)err('需要 ORBIT 格式 1');
    if(typeof p.id!=='string'||!(/^[a-z][a-z0-9-]{1,39}$/.test(p.id))||['constructor','prototype'].includes(p.id))err('请使用 2–40 位小写英文应用 ID');
    if(!Number.isSafeInteger(p.version)||p.version<1||p.version>999999)err('版本号需为正整数');
    str(p.name,28,'名称');str(p.summary,118,'简介');
    if(!views.includes(p.view))err('未知界面');
    if(!/^#[a-f0-9]{6}$/i.test(p.color)||typeof p.color!=='string')err('请使用六位 HEX 颜色');
    if(!has(metrics,p.metric))err('不支持这个读数');
    if(typeof p.unit!=='string'||p.unit.length>12)err('请检查单位');
    if(!finite(p.initial)||!finite(p.target))err('初始值或目标值超出范围');
    if(p.view==='timer'&&(!Number.isInteger(p.initial)||p.initial<1||p.initial>86400))err('计时须为 1 到 86400 秒');
    if(!Array.isArray(p.buttons)||p.buttons.length>4||!p.buttons.length)err('请设置 1 到 4 个按钮');
    p.buttons.forEach(v=>str(v,14,'按钮'));
    if(!Array.isArray(p.rules)||p.rules.length>32)err('最多 32 条规则');
    const needed=new Set(viewNeeds[p.view]||[]);
    const need=k=>{if(k)needed.add(k);};need(metrics[p.metric]);
    p.rules.forEach((r,i)=>{
      const msg='规则 '+(i+1);
      object(r,['on','if','do','edge'],msg);
      if(!has(events,r.on))err(msg+' 的事件不可用');
      need(events[r.on]);
      if(r.edge!==undefined&&typeof r.edge!=='boolean')err(msg+' 的 edge 需要布尔值');
      if(r.if!==undefined){
        let t=r.if;
        if(!Array.isArray(t)||t.length!==3||!has(metrics,t[0])||!['<','>','>=','<=','==','!='].includes(t[1])||!finite(t[2]))err(msg+' 的条件无效');
        need(metrics[t[0]]);
      }
      if(!Array.isArray(r.do)||r.do.length<1||r.do.length>6)err(msg+' 需要 1 至 6 个动作');
      r.do.forEach(a=>{
        if(!Array.isArray(a)||!has(actions,a[0]))err(msg+' 的动作不可用');
        const [op,v]=a;need(actions[op]);
        const arity={led:2,buzz:2,say:2,workspace:2,message:2,set:2,add:2,pin:3};
        if(a.length!==(arity[op]||1))err(msg+' 参数数量错误');
        if(['say','message'].includes(op))str(v,92,msg);
        if(op==='led'&&!['off','orange','white','red','blue','green','violet'].includes(v))err(msg+' 的灯色不可用');
        if(op==='workspace'&&!['chat','terminal','files','mac','projects','settings','apps','remote'].includes(v))err(msg+' 工作区不可用');
        if(op==='pin'&&(!['D0','D1','D3','D8','D9','D10'].includes(v)||![0,1].includes(a[2])))err(msg+' 请检查数字引脚');
        if(op==='buzz'&&(!Number.isInteger(v)||v<10||v>500))err(msg+' 振动范围为 10–500 ms');
        if(['set','add'].includes(op)&&!(finite(v)||v==='turn'))err(msg+' 数值不可用');
        if(v==='turn'&&['set','add'].includes(op))need('ble');
        if(['listen','photo','record','workspace','mark','pin'].includes(op)&&!['key','double','primary','secondary','plus','minus','press'].includes(r.on))err(msg+' 敏感动作需要明确按键操作');
      });
    });
    const required=[...needed].sort();
    if(generate)p.permissions=required;
    if(!Array.isArray(p.permissions)||p.permissions.some(k=>!has(perms,k))||JSON.stringify(required)!==JSON.stringify([...p.permissions].sort()))err('权限不匹配，需要 '+(required.join(', ')||'无权限'));
    if(JSON.stringify(p).length>24576)err('应用包过大');
    return clone(p);
  }
  function readTheme(t){
    object(t,['format','theme','key','color'],'主题');
    if(t.format!=='orbit-theme-1'||!['paper','mono','night'].includes(t.theme)||
       !['preset','primary','secondary','hide'].includes(t.key)||typeof t.color!=='string'||
       !/^#[0-9a-f]{6}$/i.test(t.color))err('主题格式不支持');
    return {format:'orbit-theme-1',theme:t.theme,key:t.key,color:t.color.toLowerCase()};
  }
  function parse(s){ if(typeof s!=='string'||s.length>65536)err('文件超出 64K');return validate(JSON.parse(s)); }
  function create(id,name,summary,view,metric,unit,color,buttons,rules,initial=0,target=0){
    return validate({format:1,id,version:1,name,summary,view,metric,unit,color,initial,target,buttons,rules},true);
  }
  const rule=(on,...acts)=>({on,do:acts}),when=(on,test,...acts)=>({on,if:test,edge:true,do:acts});
  const templates=[
    create('level','水平仪','放平时轻震一下。','level','tilt','°',shades[2],['校准','重置'],[when('motion',['tilt','<=',1.5],['buzz',55]),rule('primary',['message','已校准']),rule('secondary',['reset'])],0,1.5),
    create('focus','专注钟','留出一段安静的时间。','timer','remaining','秒',shades[0],['开始','重置'],[rule('primary',['toggle']),rule('key',['toggle']),rule('secondary',['reset']),rule('finish',['buzz',180],['message','专注完成'])],1500),
    create('memo','灵感录音','边录边标记，随时听回重点。','recorder','marked','个标记',shades[4],['开始录音','打点'],[rule('primary',['record']),rule('secondary',['mark']),rule('key',['mark'])]),
    create('friend','Orbit 语音','按一下，说出你想做的事。','voice','pending','项等待',shades[3],['说句话','读简报'],[rule('primary',['listen']),rule('secondary',['say','还有 {pending} 件事等你确认']),rule('key',['listen'])]),
    create('flow','任务小窗','有任务需要确认时轻轻提醒。','tasks','pending','项待确认',shades[6],['看任务','隐藏'],[when('task',['pending','>',0],['buzz',90]),rule('primary',['workspace','chat']),rule('secondary',['hide'])]),
    create('pal','星伴','会跟随任务状态变化的小伙伴。','face','running','项运行中',shades[1],['翻页','隐私'],[rule('primary',['next']),rule('key',['next']),rule('secondary',['hide'])]),
    create('photo','随手问','拍下眼前的物品，带着照片提问。','photo','value','',shades[1],['拍照','打开会话'],[rule('primary',['photo']),rule('secondary',['workspace','chat'])]),
    create('deck','工作快捷键','把最常用的动作排在一起。','matrix','value','',shades[3],['项目','文件','终端','桌面'],[rule('primary',['workspace','projects']),rule('secondary',['workspace','files']),rule('plus',['workspace','terminal']),rule('minus',['workspace','remote'])]),
    create('code','开发终端','在手机上继续本机项目。','terminal','value','',shades[6],['终端','文件'],[rule('primary',['workspace','terminal']),rule('secondary',['workspace','files'])]),
    create('mac','我的 Mac','连接授权的电脑，查看桌面。','remote','value','',shades[1],['连接桌面','设备'],[rule('primary',['workspace','remote']),rule('secondary',['workspace','settings'])]),
    create('dial','旋钮调光','滑动刻度或转动配件，调整亮度值。','dial','value','%',shades[0],['调低','调高','开灯','关灯'],[rule('dial',['add','turn']),rule('primary',['add',-5]),rule('secondary',['add',5]),rule('plus',['led','orange']),rule('minus',['led','off'])],45),
    create('climate','桌面气象站','读取扩展板温湿度，温度过高时亮灯。','weather','temperature','°C',shades[5],['指示灯','关灯'],[when('environment',['temperature','>',28],['led','orange']),when('environment',['temperature','<=',28],['led','off']),rule('primary',['led','blue']),rule('secondary',['led','off'])]),
    create('light','光线计','测量环境照度，光线不足时提示。','meter','light','lx',shades[0],['记录'],[when('light',['light','<',80],['message','光线偏暗']),rule('primary',['message','当前照度 {light} lx'])],0,80),
    create('pressure','口袋气压计','读取当前大气压力。','meter','pressure','hPa',shades[5],['读数'],[rule('primary',['say','当前气压 {pressure} 百帕'])]),
    create('counter','随手计数','每按一下，加一并轻轻振动。','count','value','次',shades[1],['加一','减一','重置'],[rule('primary',['add',1],['buzz',30]),rule('key',['add',1]),rule('secondary',['add',-1]),rule('plus',['reset'])]),
    create('tag','碰一碰','读取 NFC 标签的出现次数，不保存卡号。','tag','value','次发现',shades[3],['清空'],[rule('tag',['add',1],['buzz',60]),rule('primary',['reset'])]),
    create('place','此刻坐标','在前台查看坐标，离开后停止定位。','meter','latitude','° N',shades[2],['经度'],[rule('primary',['message','经度 {longitude}°'])]),
    create('beacon','审批信号灯','有待确认任务时，点亮外接旋钮。','tasks','pending','项待确认',shades[0],['去查看','关灯'],[when('task',['pending','>',0],['led','orange']),when('task',['pending','==',0],['led','off']),rule('primary',['workspace','chat']),rule('secondary',['led','off'])]),
    create('switch','双路开关','独立控制 D0、D1，需 outputs 固件。','matrix','value','',shades[5],['D0 打开','D0 关闭','D1 打开','D1 关闭'],[rule('primary',['pin','D0',1]),rule('secondary',['pin','D0',0]),rule('plus',['pin','D1',1]),rule('minus',['pin','D1',0])])
  ];
  const get=id=>{const p=templates.find(x=>x.id===id);if(!p)err('没有这个模板');return clone(p);};
  const matches=[
    ['level',/水平|放平|倾斜|level|平衡/i],['timer',/倒计时|计时|休息|专注|番茄|分钟|timer|focus/i],
    ['memo',/录音|打点|会议|笔记|灵感|record/i],['friend',/问答|语音|说话|简报|助手|voice/i],
    ['beacon',/审批灯|待确认.*灯|审批.*亮|信号灯/],['pal',/表情|伙伴|桌宠|宠物|星伴/],
    ['flow',/任务|计数卡|进度|审批|状态|墨水|纸白/],['climate',/天气|气象|气温|温度|湿度/],
    ['dial',/旋钮|调光|蓝牙灯|dial/i],['light',/光线|照度|亮度|lux/i],['pressure',/气压/],
    ['tag',/NFC|碰一碰/i],['mac',/远程|电脑|Mac|桌面控制/i],['code',/终端|代码|Linux/i],
    ['photo',/相机|拍|识图|扫描/],['place',/定位|GPS|经度|坐标/i],['counter',/计数|数数|加一/],
    ['deck',/面板|快捷|遥控|按键盘/],['switch',/GPIO|D0|开关/i]];
  function compile(input){
    const text=String(input).trim().slice(0,500);if(!text)err('描述希望它做的事情');
    const match=matches.find(m=>m[1].test(text)); if(!match)err('本地模板还不能表达这条需求。可使用 AI 创建，或打开源码编辑。');
    const p=get(match[0]==='timer'?'focus':match[0]);
    const num=(pat,fallback)=>{const m=text.match(pat);return m?Number(m[1]):fallback;};
    if(p.view==='timer'){
      p.initial=Math.min(86400,Math.max(1,Math.round(num(/(\d+)\s*小时/,0)*3600+num(/(\d+)\s*(?:分钟|分|min)/i,0)*60+num(/(\d+)\s*(?:秒|sec)/i,0)||1500)));
      p.summary='专注 '+(p.initial%60?p.initial+' 秒':p.initial/60+' 分钟')+'，结束时提醒。';
    }
    if(p.id==='level'){
      p.target=Math.max(.1,Math.min(60,num(/(\d+(?:\.\d+)?)\s*(?:度|°)/,1.5)));p.rules[0].if[2]=p.target;
      if(/灯|LED/i.test(text)){
        p.rules[0].do.push(['led',/红/.test(text)?'red':'green']);
        p.rules.push(when('motion',['tilt','>',p.target],['led','off']));
      }
    }
    if(p.id==='light'||p.id==='climate'){
      let x=num(/(\d+(?:\.\d+)?)\s*(?:度|°|lx|勒克斯)/i,p.id==='light'?80:28);
      p.rules.filter(r=>r.if).forEach(r=>r.if[2]=x);p.target=x;
    }
    const colors=['橙','蓝','绿','紫','红','青','黑'];let ci=colors.findIndex(c=>text.includes(c+'色'));if(ci>=0)p.color=shades[ci];
    const name=text.match(/(?:叫做|名为|取名|叫)[「“]?([^，。,”」\s]{1,16})/);
    if(name)p.name=name[1];
    if(/不震|不振|不要震|无振动|静音/.test(text)){
      p.rules.forEach(r=>r.do=r.do.filter(a=>a[0]!=='buzz'&&a[0]!=='say'));
      p.rules=p.rules.filter(r=>r.do.length);p.summary=text.slice(0,88).replace(/\s/g,' ');
    }
    return validate(p,true);
  }
  function engine(raw,effect=()=>{}){
    const app=validate(raw),edges=new Set();let state,base=[0,0],last=[0,0];
    function reset(){state={seconds:0,value:app.initial,playing:0,remaining:app.initial,marked:0,hidden:false,led:'off',message:'',page:0};edges.clear();base=[0,0];}
    reset();
    function matches(c){
      if(!c)return true;
      const [k,op,b]=c,a=state[k];if(!finite(a))return false;
      return {'==':a===b,'!=':a!==b,'<':a<b,'>':a>b,'>=':a>=b,'<=':a<=b}[op];
    }
    function dispatch(k,values={}){
      if(!has(events,k))err('无效事件');
      const allowed=cap=>!cap||app.permissions.includes(cap);
      if(!allowed(events[k]))return {...state};
      for(const key in values)if(has(metrics,key)&&allowed(metrics[key])&&finite(values[key]))state[key]=values[key];
      if(k==='motion'&&finite(values.roll)&&finite(values.pitch)){
        last=[values.roll,values.pitch];state.roll=last[0]-base[0];state.pitch=last[1]-base[1];
        state.tilt=+Math.hypot(state.roll,state.pitch).toFixed(1);
      }
      if(app.view==='level'&&k==='primary'){base=[...last];state.tilt=state.roll=state.pitch=0;}
      if(k==='tick'&&state.playing){
        ++state.seconds;
        if(app.view==='timer'&&--state.remaining<=0){state.playing=0;dispatch('finish');}
      }
      for(let i=0;i<app.rules.length;i++){
        let r=app.rules[i]; if(k!==r.on)continue;
        if(!matches(r.if)){edges.delete(i);continue;}
        if(r.edge&&edges.has(i))continue;edges.add(i);
        for(const a of r.do){
          const op=a[0],v=a[1]==='turn'?(state.turn||0):a[1];
          if(op==='reset')reset();
          else if(op==='toggle'){if(state.remaining<=0)state.remaining=app.initial;state.playing=1-state.playing;state.message='';}
          else if(op==='pause')state.playing=0;
          else if(op==='hide')state.hidden=!state.hidden;
          else if(op==='clear')state.message='';
          else if(op==='next')state.page=(state.page+1)%4;
          else if(op==='add'||op==='set'){
            const x=op==='add'?state.value+v:v;state.value=app.view==='dial'?Math.max(0,Math.min(100,x)):Math.max(-1e6,Math.min(1e6,x));
          }else{
            let arg=typeof v==='string'?v.replace(/\{(\w+)\}/g,(_,s)=>has(metrics,s)&&state[s]!=null?state[s]:'—'):v;
            if(op==='message')state.message=arg;
            if(op==='led')state.led=arg;
            if(!state.hidden||!['say','workspace','listen','record','photo'].includes(op))effect(op,arg,a[2],{...state});
          }
        }
      }
      return {...state};
    }
    return {dispatch,read:()=>({...state}),patch:(change)=>{for(const k of ['playing','seconds','marked','message','hidden'])if(has(change,k))state[k]=change[k];return {...state};}};
  }
  function prompt(text){
    return 'Create one ORBIT Open v1 app. Return only a JSON object, no code or markup. Respect the user intent; if impossible return {"error":"简短原因"}. Use Chinese UI, name <= 28, summary <=118, 1..4 buttons mapped to primary,secondary,plus,minus. No arbitrary actions. No permissions field (derived). Set edge true to trigger once on entering a condition. max 32 rules of {on, if?:[metric, comparison,number], edge?:boolean, do:[[action,...args]]}. Comparisons < <= > >= == !=. Physical keys or buttons required for photo/record/mark/workspace/listen/pin. buzz uses 10..500 ms, led one of green,orange,off,blue,red,white,violet, add and set take number or "turn"; message/say take a string with {metric}; workspace takes chat,projects,files,settings,mac,remote,terminal. pin takes D0 or D1 and 0/1. Other actions take no args. Timer initial is seconds. Valid views: '+views.join(',')+'. Metrics: '+Object.keys(metrics)+'. Available events: '+Object.keys(events)+'. Actions: '+Object.keys(actions)+'. Examples: '+JSON.stringify([get('level'),get('focus'),get('climate')])+' User request: '+String(text).slice(0,600);
  }
  return {validate,compile,parse,readTheme,engine,get,templates:clone(templates),permissions:perms,views,events,actions,metrics,prompt,shades};
});

