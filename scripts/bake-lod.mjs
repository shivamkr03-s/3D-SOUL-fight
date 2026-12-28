// Bake vertex selections against the final decoded, quantized game archive.
// Geometry, material and animation data stay in the main archive only.
import fs from 'node:fs';
import {gzipSync,gunzipSync} from 'node:zlib';
import {MeshoptSimplifier as simplify} from 'meshoptimizer';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
globalThis.self=globalThis;
globalThis.createImageBitmap=async()=>({width:1,height:1});
const path='public/assets/world/';
const open=process.argv.includes('--open');
const bytes=open?null:gunzipSync(fs.readFileSync(path+'citadel.realm'));
let offset=bytes?4+bytes.readUInt32LE():0;
const list=bytes?JSON.parse(bytes.toString('utf8',4,offset)) : ['fir','statue','door','stone','fern','cliff','tree','hammer'].map(name=>[name,0]);
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
await simplify.ready;
const budgets={fir:490,hero:7900,hunter:2100,king:4700,leviathan:5100,warden:4700,seer:3100,statue:870,door:1150,stone:138,tree:290,cliff:105,hammer:540,fern:165};
const chunks=[];
for(const [name,length] of list){
  const model=open?fs.readFileSync(path+'open-models/'+name+'.glb'):bytes.subarray(offset,offset+length);
  const part=model.buffer.slice(model.byteOffset,model.byteOffset+model.byteLength);
  offset+=length;
  const {scene}=await loader.parseAsync(part,'');
  const geometries=[];
  scene.traverse(node=>{if(node.isMesh)geometries.push(node.geometry)});
  const faces=geometries.reduce((f,g)=>f+g.index.count/3,0);
  let total=0;
  for(const g of geometries){
    const v=g.attributes.position,uv=g.attributes.uv,xyz=new Float32Array(v.count*3),st=new Float32Array(v.count*2);
    for(let i=0;i<v.count;i++){
      xyz.set([v.getX(i),v.getY(i),v.getZ(i)],i*3);
      if(uv)st.set([uv.getX(i),uv.getY(i)],i*2);
    }
    const tris=g.index.count/3;
    const target=3*Math.min(tris,Math.max(12,Math.floor(tris*budgets[name]/faces)));
    const original=new Uint32Array(g.index.array);
    let [indices]=simplify.simplifyWithAttributes(original,xyz,3,st,2,[.018,.018],null,target,.28,['Permissive','Prune']);
    if(indices.length>target*1.45){
      const [fast]=simplify.simplifySloppy(original,xyz,3,null,target,.6);
      if(fast.length>=target*.38)indices=fast;
    }
    if(!indices.length)indices=original;
    chunks.push(Buffer.from(Uint32Array.of(indices.length).buffer),Buffer.from(indices.buffer,indices.byteOffset,indices.byteLength));
    total+=indices.length/3;
  }
  console.log(name,faces,'=>',total);
}
fs.writeFileSync(path+(open?'open-models/open-detail.bin':'detail.bin'),gzipSync(Buffer.concat(chunks)));
