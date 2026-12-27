// Loads the packed CAD geometry without sending files off the computer.
'use strict';(()=>{
 const T=window.THREE;
 async function readDesk(){
   const bin=atob(window.deskData),z=new Uint8Array(bin.length);
   for(let i=0;i<z.length;i++)z[i]=bin.charCodeAt(i);
   const buffer=await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
   const header=new DataView(buffer);
   if(header.getUint32(0,true)!==0x46546c67||header.getUint32(8,true)!==buffer.byteLength)throw Error('GLB header');
   const length=header.getUint32(12,true);
   const json=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,length)));
   const start=28+length;const group=new T.Group();
   function attr(i){
     const a=json.accessors[i],view=json.bufferViews[a.bufferView],dim={VEC3:3,VEC2:2,SCALAR:1}[a.type];
     const C=a.componentType===5125?Uint32Array:Float32Array;
     return new T.BufferAttribute(new C(buffer,start+(view.byteOffset||0)+(a.byteOffset||0),dim*a.count),dim)
   }
   const images=await Promise.all((json.images||[]).map(async img=>{
     const v=json.bufferViews[img.bufferView];const bits=new Uint8Array(buffer,start+v.byteOffset,v.byteLength);
     const u=URL.createObjectURL(new Blob([bits],{type:img.mimeType}));
     try{
       const map=await new T.TextureLoader().loadAsync(u);
       map.flipY=false;map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
       return map
     }finally{URL.revokeObjectURL(u)}
   }));
   for(const n of json.nodes){
     const prim=json.meshes[n.mesh].primitives[0],fmt=prim.attributes;
     const geo=new T.BufferGeometry();geo.setAttribute('position',attr(fmt.POSITION));geo.setAttribute('normal',attr(fmt.NORMAL));
     if(fmt.TEXCOORD_0!==undefined)geo.setAttribute('uv',attr(fmt.TEXCOORD_0));
     geo.setIndex(attr(prim.indices));geo.scale(1000,1000,1000);geo.computeBoundingBox();
     const cfg=json.materials[prim.material].pbrMetallicRoughness,ref=cfg.baseColorTexture;
     const col=new T.Color(...cfg.baseColorFactor.slice(0,3));
     const map=ref?images[json.textures[ref.index].source]:null;
     const id=n.extras.component;
     const mat=id===6?new T.MeshBasicMaterial({map,toneMapped:false}):
        new T.MeshStandardMaterial({map,color:col,metalness:Math.min(.71,cfg.metallicFactor),roughness:cfg.roughnessFactor,envMapIntensity:.54});
     if(id===186||id===198){mat.emissive=new T.Color(0xff7108);mat.emissiveIntensity=.33}
     if(id===2){mat.emissive=new T.Color(0xff740a);mat.emissiveIntensity=.18}
     const obj=new T.Mesh(geo,mat);obj.name=n.name;obj.userData.id=id;
     obj.userData.panel=id===6?map:null;
     group.add(obj)
   }
   return group
 }

 function environment(){
   const w=256,h=128;const pixels=new Uint8Array(w*h*4);
   for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      const x=i/w,y=j/h;
      const light=(x>.02&&x<.175&&y>.34&&y<.79)||(x>.55&&x<.69&&y>.47&&y<.93)||(x>.81&&x<.858&&y>.25&&y<.8);
      const c=light?252:Math.floor(34+83*y);
      const offset=(j*w+i)*4;
      pixels[offset]=c;pixels[offset+1]=c*.98;pixels[offset+2]=c*.955;pixels[offset+3]=255
   }
   const env=new T.DataTexture(pixels,w,h);env.mapping=T.EquirectangularReflectionMapping;env.needsUpdate=true;
   return env
 }

 window.deskMeshes={readDesk,environment};
})();