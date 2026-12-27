(function(root,factory){
 if(typeof module==='object'&&module.exports)module.exports=factory(require('./orbit.js'));
 else root.OrbitLibrary=factory(root.Orbit);
})(typeof window==='object'?window:this,function(O){
  'use strict';
  const key='orbit.open.v1';
  function library(storage){
    function all(){
      const raw=storage.getItem(key);
      if(raw===null||raw===undefined)return [];
      const rows=JSON.parse(raw);
      if(!Array.isArray(rows)||rows.length>64)throw Error('请检查应用仓库');
      return rows.map(row=>({current:O.validate(row.current),before:row.before?O.validate(row.before):null}));
    }
    function put(rows){if(rows.length>64)throw Error('本机最多安装 64 个小应用');storage.setItem(key,JSON.stringify(rows));}
    function install(raw,grants){
      const app=O.validate(raw),granted=new Set(grants);
      if(app.permissions.some(p=>!granted.has(p)))throw Error('未授予全部所需权限');
      const rows=all(),row=rows.find(r=>r.current.id===app.id);
      if(row){
        if(JSON.stringify(app)===JSON.stringify(row.current))return row.current;
        if(app.version<=row.current.version)throw Error('版本号需要大于 '+row.current.version);
        row.before=row.current;row.current=app;
      }else rows.unshift({current:app,before:null});
      put(rows);return app;
    }
    function undo(id,grants){
      const rows=all(),row=rows.find(r=>r.current.id===id);
      if(!row||!row.before)throw Error('没有旧版本');
      if(row.before.permissions.some(x=>!(grants||[]).includes(x)))throw Error('请重新授权');
      row.current=row.before;row.before=null;put(rows);return row.current;
    }
    function remove(id){put(all().filter(r=>r.current.id!==id));}
    return {all,install,undo,remove};
  }
  return library;
});


/* Same storage interface on the Android app, standalone browser and private artifact. */
if(typeof window==='object'){
 window.OrbitStorage=function(onChange,onError){
   const apps='orbit.open.v1',appearance='open.theme';
   try{
     const local=window.localStorage;
     local.getItem(apps);
     window.addEventListener('storage',e=>{if(e.key===apps||e.key===appearance)onChange(e.key);});
     return local;
   }catch(_){}
   let rows=[],skin=null,backend=null,writing=0,alive=true,queue=Promise.resolve();
   const stops=[];
   const message='没有写入持久存储，请导出应用备份。';
   function fail(){if(alive)onError(message);}
   function save(job){
     ++writing;
     queue=queue.then(job).catch(fail).then(()=>{--writing;});
   }
   function rowOf(row){return {current:Orbit.validate(row.current),before:row.before?Orbit.validate(row.before):null};}
   function setRows(value){
     const raw=JSON.parse(value);
     if(!Array.isArray(raw)||raw.length>64)throw Error('预览库格式错误');
     const prev=new Map(rows.map(r=>[r.current.id,JSON.stringify(r)]));
     rows=raw.map(rowOf);
     if(!backend){if(alive)setTimeout(fail,0);return;}
     const entries=[];
     for(const row of rows){
       const id=row.current.id,value=JSON.stringify(row);
       if(prev.get(id)!==value)entries.push({id,value});
       prev.delete(id);
     }
     const db=backend.shelf;
     save(async()=>{
       for(const e of entries)await db.doc(e.id).set({row:e.value,saved:Date.now()});
       for(const id of prev.keys())await db.doc(id).delete();
     });
   }
   function safeSkin(value){
     const t=JSON.parse(value);
     if(!t||typeof t!=='object'||typeof t.color!=='string')throw Error('主题无效');
     const checked=Orbit.readTheme({format:'orbit-theme-1',theme:t.theme,key:t.key,color:t.color||'#ff731c'});
     return JSON.stringify({theme:checked.theme,key:checked.key,color:t.color?checked.color:''});
   }
   const api={
     getItem:k=>k===apps?JSON.stringify(rows):k===appearance?skin:null,
     setItem(k,v){
       if(!alive)throw Error('预览库已关闭，请刷新');
       if(!api.loaded)throw Error('正在恢复预览库，请稍候');
       if(k===apps)setRows(v);
       if(k===appearance){skin=safeSkin(v);const saved=skin;if(backend)save(()=>backend.account.set({skin:saved}));else setTimeout(fail,0);}
     },
     loaded:false,complete:()=>queue
   };
   function apply(snap){
     if(!alive||writing)return;
     const next=[];
     for(const d of snap.docs){
       try{
         const item=d.data(),row=rowOf(JSON.parse(item.row));
         if(row.current.id===d.id)next.push({row,saved:Number(item.saved)||0});
       }catch(e){onError('有一个应用包无法读取，其余应用不受影响。');}
     }
     rows=next.sort((a,b)=>b.saved-a.saved).slice(0,64).map(x=>x.row);
     if(api.loaded)onChange(apps);
   }
   async function load(){
     if(!window.claude||!window.claude.use)return;
     const [db,user]=await Promise.all([window.claude.use('db'),window.claude.use('user')]);
     if(!db||!user)return;
     const id=await user.id();
     if(!id||String(id).includes('/')||!await user.isOwner())return;
     const base='libraries/'+id,account=db.doc(base),shelf=db.collection(base+'/apps');
     const [profile,snapshot]=await Promise.all([account.get(),shelf.get()]);
     if(!alive)return;
     if(profile.exists){try{skin=safeSkin(profile.data().skin);}catch(e){skin=null;}}
     apply(snapshot);
     backend={account,shelf};
     stops.push(shelf.onSnapshot(apply,fail));
   }
   api.ready=load().catch(fail).then(()=>{api.loaded=true;onChange(apps);});
   window.addEventListener('pagehide',e=>{if(!e.persisted){alive=false;for(const stop of stops)if(typeof stop==='function')stop();}});
   return api;
 };
}
