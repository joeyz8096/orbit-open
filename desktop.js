(function(){
 const {icon,esc}=UI;
 const nav=[['chat','会话','chat'],['projects','项目','code'],['files','文件','folder'],['terminal','终端','terminal'],['apps','应用','grid'],['settings','设置','gear']];
 const dock=[['browser','浏览器','globe','#19a0ff'],['files','文件','folder','#58aeeb'],['terminal','终端','terminal','#444343'],['chat','Codex','cube','#57524e'],['editor','编辑器','code','#137fe0'],['git','Git','git','#17191c'],['notes','笔记','file','#4f85ff'],['table','表格','sheet','#18a360'],['slides','演示','slide','#ff911a'],['apps','应用','grid','transparent']];
 function button(id,title,img,label='',color=''){
    return '<button type="button" aria-label="'+esc(title)+'" title="'+esc(title)+'" data-go="'+id+'"'+(color?' style="background:'+color+'"':'')+'>'+icon(img)+label+'</button>';
 }
 function example(){
    return '<div class="dt-ask">做个小伙伴，<br>陪我等任务完成。</div>'+
      '<div class="dt-assistant">'+icon('cube')+'<b>Codex</b></div><p>它叫星伴。需要你确认时，<br>它会抬眼看你。</p>'+
      '<button type="button" data-go="pal" class="dt-preview" aria-label="运行星伴">'+
      '<div><b>星伴</b>'+icon('out')+'</div>'+
      '<svg aria-hidden="true" viewBox="0 0 330 161" style="width:100%;height:6.4em;flex:none">'+
      '<g fill="#90fff7"><rect x="65" y="19" width="40" height="82" rx="20"/><rect x="225" y="19" width="40" height="82" rx="20"/></g>'+
      '<g fill="none" stroke-linecap="round"><path d="M146 88q19 27 38 0" stroke="#90fff7" stroke-width="7"/>'+
      '<path d="M50 106l-4 10m16-10-4 10m16-10-4 10m192-10-4 10m16-10-4 10m16-10-4 10" stroke="#ff9251" stroke-width="5"/></g></svg>'+
      '<em>轻触运行 '+icon('out')+'</em></button>'+
      '<div class="dt-detail">'+icon('check')+' 任务提醒</div>';
 }
 function shell(content,active='chat',title='Codex',options={}){
   let {full=false,collapsed=false,demo=true,workspace='本机',menu=false}=options;
   return '<div class="desktop'+(full?' dt-full':'')+(collapsed?' dt-collapse':'')+(menu?' dt-menu':'')+'">'+
     '<div class="dt-top"><button type="button" data-go="chat">'+icon('cube')+'<b>'+esc(title)+'</b></button><span></span>'+
      button('search','搜索','search')+button('menu','菜单','menu')+button('min','收起','minus')+button('max','切换全屏','max')+button('close','关闭视图','close')+'</div>'+
     '<div class="dt-body"><nav>'+nav.map(([id,t,img])=>button(id,t,img,t).replace('<button ','<button class="'+(active===id?'dt-on':'')+'" ')).join('')+
     '<div></div><button type="button" class="dt-target" data-go="target">'+icon(workspace==='本机'?'mobile':'monitor')+esc(workspace)+'</button></nav>'+
     '<main class="dt-content">'+(content||example())+'</main></div>'+
     (active==='chat'?'<div class="dt-compose">'+button('attach','添加文件','plus')+'<form id="compose"><input aria-label="发给 Codex" placeholder="'+(demo?'描述你的想法…':'发给 '+esc(workspace)+'…')+'" maxlength="4000" autocomplete="off">'+button('submit','发送','send')+'</form></div>':'')+
     '<div class="dt-dock">'+dock.map(([id,t,img,c])=>button(id,t,img,'',c)).join('')+'</div></div>';
 }
 window.Desktop={shell,nav,dock,example};
})();

