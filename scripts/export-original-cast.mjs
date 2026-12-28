// Export editable GLB snapshots of the game's original articulated meshes.
// Runtime animation remains in engine.ts; these files have named, transformable
// mesh groups rather than third-party skeletal rigs or animation clips.
import fs from 'node:fs';
import path from 'node:path';
import { createCanvas, loadImage, Image, ImageData } from '@napi-rs/canvas';
import * as T from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { NodeIO } from '@gltf-transform/core';
import { dedup, prune, meshopt, textureCompress } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';
import sharp from 'sharp';
import { createGameTextures } from '../src/game/textures.ts';
import { buildPlayerKnight, buildEnemyModel, buildBossModel, buildLyraSpirit, buildForgottenBlacksmith } from '../src/game/models.ts';
import { BOSSES } from '../src/game/catalog.ts';

const Canvas=createCanvas(1,1).constructor;
Object.assign(globalThis,{
  document:{ createElement(name){if(name!=='canvas')throw Error(name);return createCanvas(1,1);} },
  HTMLCanvasElement:Canvas,HTMLImageElement:Image,ImageData,
  FileReader:class {
    readAsArrayBuffer(blob){blob.arrayBuffer().then(data=>{this.result=data;this.onloadend?.();this.onload?.();});}
    readAsDataURL(blob){blob.arrayBuffer().then(data=>{this.result='data:'+blob.type+';base64,'+Buffer.from(data).toString('base64');this.onloadend?.();this.onload?.();});}
  }
});
const pending=[];
T.TextureLoader.prototype.load=function(url,cb){
 const texture=new T.Texture();
 pending.push(loadImage(path.join('public',url)).then(image=>{texture.image=image;texture.needsUpdate=true;cb?.(texture);}));
 return texture;
};
const tex=createGameTextures({capabilities:{getMaxAnisotropy:()=>1}});
await Promise.all(pending);
await Promise.all([MeshoptEncoder.ready,MeshoptDecoder.ready]);
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder,'meshopt.decoder':MeshoptDecoder});
const templates=[
 ['fallen-knight',()=>buildPlayerKnight(tex,'ashen_longsword','fallen_knight')],
 ...[['knight','#9c8880'],['vanguard','#827e73'],['archer','#a59780'],['sorcerer','#657ea4']].map(([kind,tint])=>['enemy-'+kind,()=>buildEnemyModel(tex,kind,tint)]),
 ...Object.values(BOSSES).map(boss=>['boss-'+boss.id,()=>buildBossModel(tex,boss)]),
 ['lyra',()=>({root:buildLyraSpirit(tex)})],
 ['blacksmith',()=>({root:buildForgottenBlacksmith(tex)})],
];
const output='models/original-cast';fs.mkdirSync(output,{recursive:true});
const manifest=[];
for(const [name,build] of templates){
 const rig=build(),root=rig.root;root.name=name;
 for(const [key,obj] of Object.entries(rig))if(obj instanceof T.Group && obj!==root)obj.name=key;
 // Ground shadows and shader particles belong to the scene rather than the model.
 const remove=[];root.traverse(node=>{if(node.isMesh&&(node.material.isShaderMaterial||node.material.map===tex.contactShadow||node.material.map===tex.softGlow))remove.push(node);});
 remove.forEach(node=>node.removeFromParent());
 let i=0;root.traverse(node=>{if(!node.name)node.name=node.type+'_'+(++i);});
 const raw=await new GLTFExporter().parseAsync(root,{binary:true,onlyVisible:true,maxTextureSize:512});
 const doc=await io.readBinary(new Uint8Array(raw));
 await doc.transform(dedup(),prune({keepLeaves:true}),textureCompress({encoder:sharp,targetFormat:'webp',resize:[512,512],quality:82}),meshopt({encoder:MeshoptEncoder,level:'high'}));
 const bytes=await io.writeBinary(doc);
 const filename=name+'.glb';fs.writeFileSync(path.join(output,filename),bytes);
 const meshes=doc.getRoot().listMeshes(),triangles=meshes.reduce((total,m)=>total+m.listPrimitives().reduce((n,p)=>n+(p.getIndices()?.getCount()??p.getAttribute('POSITION').getCount())/3,0),0);
 if(triangles<100)throw Error(name+' has no usable geometry');
 manifest.push({file:filename,bytes:bytes.byteLength,triangles,source:'Original project mesh builder in src/game/models.ts; runtime animation in engine.ts.'});
 console.log(name,triangles,'triangles',bytes.byteLength,'bytes');
}
fs.writeFileSync(path.join(output,'manifest.json'),JSON.stringify({note:'Editable public mesh snapshots. Animated live character geometry is created from the same original source; no restricted models.',models:manifest},null,2)+'\n');
tex.dispose();
