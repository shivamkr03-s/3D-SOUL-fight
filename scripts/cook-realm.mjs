// Build-time only. Run with the licensed asset directories outside the source tree.
import fs from 'node:fs';
import path from 'node:path';
import {gzipSync} from 'node:zlib';
import sharp from 'sharp';
import {NodeIO,Logger} from '@gltf-transform/core';
import {ALL_EXTENSIONS, EXTTextureWebP} from '@gltf-transform/extensions';
import {prune,dedup,resample,simplify,meshopt,unpartition,compactPrimitive} from '@gltf-transform/functions';
import {MeshoptEncoder,MeshoptSimplifier} from 'meshoptimizer';
const root=path.resolve(process.argv[2] || '../');
const assets=path.resolve('public/assets/world');
process.chdir(root);
await Promise.all([MeshoptEncoder.ready,MeshoptSimplifier.ready]);
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder});
io.setLogger(new Logger(Logger.Verbosity.WARN));
sharp.cache(false);sharp.concurrency(2);
const packs={
  hero:['01_Knight/GLB/Knight.glb',.113,1024,'km_idle_combat km_idle_relaxed km_run_forward_inplace km_walk_forward_inplace km_walk_backward_inplace km_walk_left_inplace km_attack_slash_sword km_attack_overhead km_attack_thrust km_parry_riposte_sword km_roll_forward_inplace km_hit_front km_death_backward_inplace km_block cast_a_spell km_battle_cry idle_sword km_warrior_idle_b_sword'],
  hunter:['05_Goblin/GLB/Goblin.glb',.052,512,'km_idle_combat_spear km_walk_forward_inplace km_attack_thrust km_hit_front_inplace km_block_spear km_attack_combo_spear km_death_backward_inplace'],
  seer:['10_Witch/GLB/Witch.glb',.054,640,'km_idle_combat_staff km_walk_forward_inplace km_cast_bolt km_cast_circle_summon km_hit_front_inplace km_death_backward_inplace km_idle_breathe km_channel_idle'],
  warden:['Models/drowned_bellwarden/03_Rift_Furnace/01_Basalt_Ember_LOD2.gltf',.65,768,'Watch Wake Sounding_Sweep Tripod_March Brace Great_Toll Pilgrim_Kneel'],
  king:['Models/Graft_Aurochs/04_Crown_of_the_May_Court/03_Sloe_Blue_LOD1.gltf',.73,256,'Graze_Watch Tread Antler_Reap Orchard_Charge Orchard_Shudder Windbreak'],
  leviathan:['Models/ossuary_regent/04_Briar_Leviathan/03_Abyssal_Kelp_LOD2.gltf',.68,768,'Glide Unseal Pressure_Pulse Undertow_Draw Spiral_Flare Sounding_Dive'],
  fir:['fir_tree_01',1,512],statue:['gothic_statue',.28,768], door:['large_castle_door',.65,768], stone:['rock_moss_set_01',.06,512],
  fern:['fern_02',.20,512],cliff:['rock_face_02',.125,768],tree:['dead_tree_trunk_02',.058,768],hammer:['ornate_war_hammer',.56,512],
};
const output='licensed/production';
fs.mkdirSync(output,{recursive:true});
const chunks=[];
for(const [key,[file,ratio,dim,keep]] of Object.entries(packs)){
 const cached=path.join(output,key+'.part');
 if(!fs.existsSync(cached)){
 const doc=await io.read(file.includes('/')?file:'ph/'+file+'/'+file+'.gltf');
 const r=doc.getRoot();
 if(key==='fir'){
   const trees=r.listNodes();
   trees.slice(0,2).forEach(n=>n.dispose());
   trees[2].setTranslation([0,0,0]);
   await doc.transform(prune());
   const budgets=[1050,7400,450,1200];
   for(const [i,p] of trees[2].getMesh().listPrimitives().entries()){
     const ids=Uint32Array.from(p.getIndices().getArray());
     const xyz=p.getAttribute('POSITION').getArray();
     const [indices]=MeshoptSimplifier.simplifySloppy(ids,xyz,3,null,budgets[i]*3,.2);
     p.getIndices().setArray(indices);compactPrimitive(p);
   }
   for(const m of r.listMaterials()){
     m.setAlphaMode('OPAQUE').setDoubleSided(true);
   }
 }
 r.listScenes().slice(1).forEach(x=>x.dispose());
 for(const a of r.listAnimations()){
   const name=a.getName().replaceAll(' ','_');
   if(!keep?.split(' ').includes(name)){a.listChannels().forEach(c=>c.dispose()); a.listSamplers().forEach(s=>s.dispose()); a.dispose();continue}
   a.setName(name);
   for(const c of a.listChannels()){
     const bone=c.getTargetNode().getName();
     if(bone.endsWith('_Equipped') || (bone==='root' && c.getTargetPath()==='translation')){
       c.getSampler()?.dispose(); c.dispose();
     }
   }
 }
 for(const n of r.listNodes()) if(n.getName().endsWith('_Equipped'))n.setScale([1,1,1]);
 for(const m of r.listMeshes()) for(const p of m.listPrimitives()){
   p.setAttribute('JOINTS_1',null).setAttribute('WEIGHTS_1',null);
   const w=p.getAttribute('WEIGHTS_0');
   if(w){const row=[];for(let i=0;i<w.getCount();i++){w.getElement(i,row);let sum=row[0]+row[1]+row[2]+row[3];if(sum>0&&sum!==1)w.setElement(i,row.map(x=>x/sum));}}
 }
 await doc.transform(prune({keepLeaves:true}),dedup(),resample({tolerance:0.0002}),simplify({simplifier:MeshoptSimplifier,ratio,error:0.035}),prune({keepLeaves:true}),unpartition());
 doc.createExtension(EXTTextureWebP).setRequired(true);
 for(const t of r.listTextures()){
   const name=t.getName();
   let size=dim;
   if(/Gauntlet|Longsword|Staff|Spear|Helmet/i.test(name)) size=Math.min(dim,key==='hero'?640:384);
   if(/LipRim|MouthV3|Neck/.test(name))size=128;
   if(key==='hero'&&/Body/.test(name))size=1536;
   const b=await sharp(t.getImage(),{limitInputPixels:false}).resize(size,size,{fit:'inside',withoutEnlargement:true}).webp({quality:/normal|nor_gl/.test(name)?82:78,effort:3}).toBuffer();
   t.setImage(b).setMimeType('image/webp').setURI('');
 }
 await doc.transform(meshopt({encoder:MeshoptEncoder, level:'high',quantizePosition:15,quantizeTexcoord:13}));
 const triangles=r.listMeshes().flatMap(m=>m.listPrimitives()).reduce((s,p)=>s+p.getIndices().getCount()/3,0);
 const bytes=await io.writeBinary(doc);
 console.log(key,triangles,'tris',r.listAnimations().length,'clips',Math.round(bytes.length/1024),'kb');
 fs.writeFileSync(cached,bytes);
 }
 chunks.push([key,fs.readFileSync(cached)]);
}

fs.mkdirSync(assets,{recursive:true});
fs.copyFileSync('ph/bellapais_abbey_ruins/bellapais_abbey_ruins.hdr',assets+'/abbey.hdr');
for(const [name,label,dim] of [['mossy_cobblestone','floor',2048],['castle_brick_01','wall',1536],['medieval_blocks_02','stone',1024]]){
 for(const ch of ['Diffuse','nor_gl','arm']){
  await sharp('ph/'+name+'/'+name+'_'+ch+'.jpg').resize(dim,dim,{withoutEnlargement:true}).webp({quality:ch==='nor_gl'?85:80}).toFile(assets+'/'+label+'-'+ch+'.webp');
 }
}
const table=Buffer.from(JSON.stringify(chunks.map(([key,b])=>[key,b.byteLength])));
const prefix=Buffer.alloc(4);prefix.writeUInt32LE(table.byteLength);
const bundle=gzipSync(Buffer.concat([prefix,table,...chunks.map(([,b])=>b)]),{level:6});
fs.writeFileSync(assets+'/citadel.realm',bundle);
console.log('Compiled',bundle.length);
