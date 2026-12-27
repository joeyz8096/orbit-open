/* Small, local stroke icons. No external fonts or tracking. */
(function(root){
const shapes={
  orbit:'<ellipse rx="10.4" ry="4.9" cx="12" cy="12" transform="rotate(-38 12 12)"/><ellipse rx="10.4" ry="4.9" cx="12" cy="12" transform="rotate(38 12 12)"/><circle cx="12" cy="12" r="1.35" fill="currentColor"/>',
  cube:'M12 2 3 7v10l9 5 9-5V7Zm0 20V12L3 7m9 5 9-5m-9 5 8 5',
  search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 6 6',menu:'M3 5h18M3 12h18M3 19h18',minus:'M5 12h14',max:'M5 5h14v14H5z',close:'M5 5l14 14M5 19 19 5',
  chat:'M5 4h14q3 0 3 3v8q0 3-3 3h-7l-5 4v-4H5q-3 0-3-3V7q0-3 3-3Z',
  code:'m8 6-6 6 6 6m8-12 6 6-6 6',folder:'M2 6q0-2 2-2h5l3 3h8q2 0 2 2v9q0 2-2 2H4q-2 0-2-2ZM2 10h20',
  terminal:'m3 5 7 7-7 7m10 0h8',grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  gear:'M9 5l1-3h4l1 3 2 1 3-.5 2 3-2 2v3l2 2-2 3-3-.5-2 1-1 3h-4l-1-3-2-1-3 .5-2-3 2-2v-3l-2-2 2-3 3 .5ZM15.3 12a3.3 3.3 0 1 1-6.6 0 3.3 3.3 0 1 1 6.6 0',
  plus:'M4 12h16M12 4v16',send:'M22 2 2 10l8 4 4 8Zm-12 12L22 2',arrow:'M3 12h17m-7-7 7 7-7 7',out:'M5 19 19 5M6 5h13v13',
  left:'m15 5-7 7 7 7',right:'m9 5 7 7-7 7',down:'m5 9 7 7 7-7',user:'M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21q0-7 8-7t8 7Z',
  monitor:'M4 3h16q2 0 2 2v11H2V5q0-2 2-2Zm8 13v5m-5 0h10',mobile:'M7 2h10q2 0 2 2v16q0 2-2 2H7q-2 0-2-2V4q0-2 2-2Zm4 17h2',
  globe:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2Q3 12 12 22 21 12 12 2',
  git:'M9 22v-3c-4 1-4-2-6-2m12 5v-4c0-1-1-2-1-2 4-.5 7-2 7-7 0-1-.5-2-2-3 .2-1 0-2 0-4l-5 2h-4L5 2c0 1-.5 3 0 4a6 6 0 0 0-2 4c0 4 3 6 7 6 0 0-1 1-1 2',
  file:'M5 2h9l5 5v15H5ZM14 2v5h5M9 12h6m-6 5h6',sheet:'M3 4h18v16H3zm0 5h18M3 14h18M9 9v11',
  slide:'M2 4h20M4 4v12h16V4M12 16v6M8 22l4-4 4 4',mic:'M8 6a4 4 0 1 1 8 0v6a4 4 0 1 1-8 0ZM4 11v1a8 8 0 0 0 16 0v-1m-8 9v2',
  wave:'M2 10v4m4-8v12m4-16v20M14 7v10m4-13v16m4-10v4',
  level:'M12 2v4m0 12v4M2 12h4m12 0h4M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0m-5 0a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  time:'M20 13a8 8 0 1 1-16 0 8 8 0 1 1 16 0ZM12 5V2M9 2h6m3 5 2-2m-8 4v4l3 2',camera:'M4 7h3l2-3h6l2 3h3q2 0 2 2v9q0 2-2 2H4q-2 0-2-2V9q0-2 2-2ZM16 13a4 4 0 1 0-8 0 4 4 0 1 0 8 0',
  sun:'M17 12a5 5 0 1 0-10 0 5 5 0 1 0 10 0M2 12h2m16 0h2M12 2v2m0 16v2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',
  check:'m4 12 5 5L20 6',spin:'M4 6h6m-6 0V1m0 5a10 10 0 1 1-1 10',
  download:'M12 2v13m-5-5 5 5 5-5M3 16v5h18v-5',upload:'M12 15V2m-5 5 5-5 5 5M3 16v5h18v-5',
  star:'M9 4Q9 12 1 13 9 14 9 22 10 14 17 13 10 12 9 4ZM18 1q0 5-4 5 4 0 4 5 0-5 4-5-4 0-4-5Z',
  bluetooth:'m5 6 14 12-7 4V2l7 4L5 18',shield:'m12 2 9 4v6c0 5-6 9-9 10-3-1-9-5-9-10V6ZM8 12l3 3 5-6',
  layers:'m2 7 10-5 10 5-10 5ZM2 12l10 5 10-5M2 17l10 5 10-5',
  reset:'M5 6a9 9 0 1 1-2 9M5 2v5h5',full:'M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6',
  sliders:'M2 6h4m4 0h12M2 18h13m4 0h3M6 3h4v6H6zm9 12h4v6h-4z',trash:'M3 6h18m-15 0 1 15h10l1-15M9 6V3h6v3m-5 4v7m4-7v7',
  pause:'M7 4v16m10-16v16',play:'M6 3v18l14-9Z',stop:'M5 5h14v14H5Z',copy:'M8 8h13v13H8zM3 15V3h12',
  pin:'M19.5 9.5C19.5 15 12 22 12 22S4.5 15 4.5 9.5a7.5 7.5 0 1 1 15 0ZM15 9a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  keyboard:'M2 5h20v14H2zM5 9h1m3 0h1m3 0h1m3 0h1M5 12h1m3 0h1m3 0h1m3 0h1M8 16h8'
};
const icon=(key,size=20,weight=1.75)=>{const p=shapes[key]||shapes.grid;return '<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="'+weight+'" stroke-linecap="round" stroke-linejoin="round">'+(p.startsWith('<')?p:'<path d="'+p+'"/>')+'</svg>';};
const esc=x=>String(x==null?'':x).replace(/[&<>"']/g,v=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[v]));
const appIcon=p=>({level:'level',timer:'time',meter:p.id==='place'?'pin':'sun',recorder:'wave',voice:'mic',face:'orbit',remote:'monitor',terminal:'terminal',photo:'camera',tasks:'layers',dial:'sliders',weather:'sun',count:'plus',tag:'wave',compass:'pin'})[p.view]||'grid';
const clock=v=>[Math.floor(v/60),v%60].map(n=>String(Math.max(0,n)).padStart(2,'0')).join(':');
async function saveAs(filename,data,mime='application/json'){
  const blob=data instanceof Blob?data:new Blob([data],{type:mime});
  if(root.OrbitDevice&&typeof data==='string'&&data.length<75000){root.OrbitDevice.post(JSON.stringify({op:'save',data,name:filename}));return;}
  if(root.claude&&root.claude.use&&blob.size<=67108864){
    const save=await root.claude.use('downloads').catch(()=>null);
    if(save){await save.save({filename:filename.replace(/\.orbit$/,'.orbit.json'),data:blob});return;}
  }
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
root.UI={esc,icon,clock,appIcon,saveAs};
})(window);

