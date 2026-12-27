(function(){
 const {icon,esc}=UI;
 const nav=[['chat','会话','chat'],['projects','项目','code'],['files','文件','folder'],['terminal','终端','terminal'],['apps','应用','grid'],['settings','设置','gear']];
 const dock=[['browser','浏览器','globe','#19a0ff'],['files','文件','folder','#58aeeb'],['terminal','终端','terminal','#444343'],['chat','Codex','cube','#57524e'],['editor','编辑器','code','#137fe0'],['git','Git','git','#17191c'],['notes','笔记','file','#4f85ff'],['table','表格','sheet','#18a360'],['slides','演示','slide','#ff911a'],['apps','应用','grid','transparent']];
 function button(id,title,img,label='',color=''){
    return '<button type="button" aria-label="'+esc(title)+'" title="'+esc(title)+'" data-go="'+id+'"'+(color?' style="background:'+color+'"':'')+'>'+icon(img)+label+'</button>';
 }
 function example(){
    return '<div class="dt-ask">做个水平仪，放平时<br>轻轻振动一下。</div>'+
      '<div class="dt-assistant">'+icon('cube')+'<b>Codex</b></div><p>水平仪已准备好。倾斜设备，<br>看看气泡的位置变化。</p>'+
      '<button type="button" data-go="level" class="dt-preview"><div><b>水平仪</b><small>1.2°</small></div><div class="dt-bubble"><i></i></div><em>轻触运行 '+icon('out')+'</em></button>'+
      '<div class="dt-detail">'+icon('check')+' 加速度计 · 振动反馈</div>';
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

