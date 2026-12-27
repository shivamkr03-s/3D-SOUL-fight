import * as THREE from 'three';
import { BIOMES, BOSSES } from './catalog';
import {
  buildBonfire,
  buildBrazier,
  buildBrokenPillar,
  buildGothicArch,
  buildShrineRelic,
} from './models';
import {
  createFogGateShaderMaterial,
  createLavaShaderMaterial,
  createOceanShaderMaterial,
  createSkyDomeMaterial,
} from './shaders';
import type { GameTextureSet } from './textures';
import type { BiomeDef, BiomeId, EnemyArchetype } from './types';

export interface WorldObstacle {
  x: number;
  z: number;
  radius: number;
}

export interface WorldShrine {
  id: string;
  x: number;
  z: number;
  mesh: THREE.Group;
  collected: boolean;
  rewardShards: number;
  rewardStones: number;
}

export interface EnemySpawnPoint {
  x: number;
  z: number;
  archetype: EnemyArchetype;
  tint: string;
}

export interface BuiltBiomeWorld {
  biome: BiomeDef;
  group: THREE.Group;
  obstacles: WorldObstacle[];
  shrines: WorldShrine[];
  enemySpawns: EnemySpawnPoint[];
  bonfireLight: THREE.PointLight;
  fogGatePos: { x: number; z: number };
  fogGateMesh: THREE.Mesh;
  animatedShaders: THREE.ShaderMaterial[];
  weatherPoints: THREE.Points;
  weatherVelocities: Float32Array;
  skyMat: THREE.ShaderMaterial;
  sunLight: THREE.DirectionalLight;
  hemiLight: THREE.HemisphereLight;
  rimLight: THREE.DirectionalLight;
  dispose: () => void;
}

export function buildBiomeWorld(
  biomeId: BiomeId,
  textures: GameTextureSet,
  collectedShrines: string[]
): BuiltBiomeWorld {
  const biome = BIOMES[biomeId];
  const group = new THREE.Group();
  const obstacles: WorldObstacle[] = [];
  const animatedShaders: THREE.ShaderMaterial[] = [];

  // 1. Atmospheric Sky Dome with drifting clouds and eclipse/moon
  const skyMat = createSkyDomeMaterial(
    biome.skyTop,
    biome.skyHorizon,
    biome.skyBottom,
    biome.sunColor,
    biomeId === 'forgotten_kingdom'
  );
  animatedShaders.push(skyMat);
  const skyMesh = new THREE.Mesh(new THREE.SphereGeometry(260, 28, 20), skyMat);
  group.add(skyMesh);

  // 2. Three-point cinematic warm/cool lighting rig (1 shadow-casting directional key)
  const sunLight = new THREE.DirectionalLight(biome.sunColor, biome.sunIntensity);
  sunLight.position.set(-28, 36, -34);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(1024, 1024);
  const d = 48;
  sunLight.shadow.camera.left = -d;
  sunLight.shadow.camera.right = d;
  sunLight.shadow.camera.top = d;
  sunLight.shadow.camera.bottom = -d;
  sunLight.shadow.camera.near = 2;
  sunLight.shadow.camera.far = 120;
  sunLight.shadow.bias = -0.0006;
  sunLight.shadow.normalBias = 0.02;
  group.add(sunLight);

  const hemiLight = new THREE.HemisphereLight(biome.hemiSky, biome.hemiGround, biome.hemiIntensity);
  group.add(hemiLight);

  const rimLight = new THREE.DirectionalLight(biome.rimColor, 0.95);
  rimLight.position.set(26, 18, 28);
  group.add(rimLight);

  // 3. Natural extended terrain extending far past playable zone into horizon fog
  const outerGround = new THREE.Mesh(
    new THREE.CircleGeometry(210, 48),
    new THREE.MeshStandardMaterial({
      map: textures.ashMap,
      bumpMap: textures.stoneBump,
      bumpScale: 0.06,
      color: biomeId === 'frozen_kingdom' ? '#95a5b5' : '#6e6a64',
      roughness: 0.96,
      metalness: 0.02,
      envMapIntensity: 0.3,
    })
  );
  outerGround.rotation.x = -Math.PI / 2;
  outerGround.position.y = -0.04;
  outerGround.receiveShadow = true;
  group.add(outerGround);

  // Courtyard cobblestone arena & path to boss (deep moody gothic slate)
  const arenaMat = new THREE.MeshStandardMaterial({
    map: textures.cobbleMap,
    bumpMap: textures.stoneBump,
    bumpScale: 0.1,
    roughnessMap: textures.stoneRough,
    roughness: biomeId === 'frozen_kingdom' ? 0.45 : 0.86,
    metalness: biomeId === 'frozen_kingdom' ? 0.14 : 0.06,
    color: biomeId === 'forgotten_kingdom' ? '#707782' : biomeId === 'frozen_kingdom' ? '#9cb0c2' : biome.stoneTint,
    envMapIntensity: 0.38,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  // Main walkway connecting bonfire (south) to boss throne (north)
  const walkway = new THREE.Mesh(new THREE.PlaneGeometry(14, 66), arenaMat);
  walkway.rotation.x = -Math.PI / 2;
  walkway.position.set(0, 0.0, 2);
  walkway.receiveShadow = true;
  group.add(walkway);

  // Grand circular boss sanctuary disc
  const bossArenaDisc = new THREE.Mesh(new THREE.CircleGeometry(22, 36), arenaMat);
  bossArenaDisc.rotation.x = -Math.PI / 2;
  bossArenaDisc.position.set(0, 0.02, biome.bossSpawnPos.z + 2);
  bossArenaDisc.receiveShadow = true;
  group.add(bossArenaDisc);

  // Starting courtyard disc around bonfire
  const spawnDisc = new THREE.Mesh(new THREE.CircleGeometry(14, 32), arenaMat);
  spawnDisc.rotation.x = -Math.PI / 2;
  spawnDisc.position.set(0, 0.02, biome.bonfirePos.z);
  spawnDisc.receiveShadow = true;
  group.add(spawnDisc);

  // 4. Bonfire checkpoint
  const bonfire = buildBonfire(textures);
  bonfire.group.position.set(biome.bonfirePos.x, 0, biome.bonfirePos.z);
  group.add(bonfire.group);
  animatedShaders.push(bonfire.flameMat);
  obstacles.push({ x: biome.bonfirePos.x, z: biome.bonfirePos.z, radius: 1.5 });

  // 5. Monumental Northern Fog Gate / Cathedral Arch framing the spawn vista
  const fogGatePos = { x: 0, z: biome.bossSpawnPos.z + 20 };
  const mainArch = buildGothicArch(textures, biome.stoneTint, 12, 13.5);
  mainArch.position.set(fogGatePos.x, 0, fogGatePos.z);
  group.add(mainArch);
  obstacles.push({ x: -6.0, z: fogGatePos.z, radius: 1.3 });
  obstacles.push({ x: 6.0, z: fogGatePos.z, radius: 1.3 });

  const bossDef = BOSSES[biome.bossId];
  const fogGateMat = createFogGateShaderMaterial(bossDef?.emissiveColor ?? '#e0ba68');
  animatedShaders.push(fogGateMat);
  const fogGateMesh = new THREE.Mesh(new THREE.PlaneGeometry(10.5, 13.0), fogGateMat);
  fogGateMesh.position.set(fogGatePos.x, 6.5, fogGatePos.z);
  group.add(fogGateMesh);

  // Distant monumental cathedral/fortress silhouette behind boss
  const farArch = buildGothicArch(textures, biome.stoneTint, 18, 22);
  farArch.position.set(0, 0, biome.bossSpawnPos.z - 22);
  group.add(farArch);

  // 6. Braziers lining the grand walkway
  const brazierColor =
    biomeId === 'frozen_kingdom' ? '#6bd8ff' : biomeId === 'whispering_forest' ? '#70e89f' : '#ff7d2a';
  for (let i = 0; i < 4; i++) {
    const z = 14 - i * 8;
    [-6.2, 6.2].forEach((x) => {
      const b = buildBrazier(textures, brazierColor);
      b.group.position.set(x, 0, z);
      group.add(b.group);
      animatedShaders.push(b.flameMat);
      obstacles.push({ x, z, radius: 0.72 });
    });
  }

  // 7. Arena colonnade ring (natural-feeling ruined gothic perimeter)
  const ringCount = 12;
  for (let i = 0; i < ringCount; i++) {
    const angle = (i / ringCount) * Math.PI * 2;
    // Leave south entrance gap toward walkway
    if (Math.cos(angle) > 0.78 && Math.abs(Math.sin(angle)) < 0.45) continue;
    const px = Math.sin(angle) * 23;
    const pz = biome.bossSpawnPos.z + 2 + Math.cos(angle) * 23;
    const pillar = buildBrokenPillar(textures, biome.stoneTint, 5.2 + (i % 3) * 2.1);
    pillar.position.set(px, 0, pz);
    pillar.rotation.y = angle;
    group.add(pillar);
    obstacles.push({ x: px, z: pz, radius: 1.05 });
  }

  // 8. Biome-specific signature terrain, shaders, and jagged natural cliff barriers
  const rockGeo = new THREE.DodecahedronGeometry(1.0, 0);
  const rPos = rockGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < rPos.count; i++) {
    const vx = rPos.getX(i);
    const vy = rPos.getY(i);
    const vz = rPos.getZ(i);
    const jitter = 0.76 + 0.42 * Math.abs(Math.sin(vx * 3.1 + vy * 2.3 + vz * 4.7));
    rPos.setXYZ(i, vx * jitter, vy * (vy > 0 ? 1.25 : 0.7), vz * jitter);
  }
  rockGeo.computeVertexNormals();
  const rockMat = new THREE.MeshStandardMaterial({
    map: textures.masonryMap,
    color: biomeId === 'forgotten_kingdom' ? '#585d66' : biome.stoneTint,
    roughness: biomeId === 'frozen_kingdom' ? 0.34 : 0.94,
    metalness: biomeId === 'frozen_kingdom' ? 0.14 : 0.05,
    flatShading: true,
    envMapIntensity: 0.32,
  });
  const rockCount = 44;
  const rockInst = new THREE.InstancedMesh(rockGeo, rockMat, rockCount);
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  for (let i = 0; i < rockCount; i++) {
    const a = (i / rockCount) * Math.PI * 2 + (i % 3) * 0.11;
    const dist = 42 + (i % 5) * 9;
    const rx = Math.cos(a) * dist;
    const rz = Math.sin(a) * dist;
    const sy = 4.2 + (i % 6) * 3.2;
    const sx = 3.0 + (i % 4) * 1.8;
    dummy.position.set(rx, sy * 0.25 - 0.8, rz);
    dummy.rotation.set((i % 3 - 1) * 0.18, a, (i % 2 - 0.5) * 0.22);
    dummy.scale.set(sx, sy, sx * (0.75 + (i % 3) * 0.22));
    dummy.updateMatrix();
    rockInst.setMatrixAt(i, dummy.matrix);
    color.set(biomeId === 'forgotten_kingdom' ? '#636873' : biome.stoneTint).offsetHSL(0, 0, ((i % 5) - 2) * 0.04);
    rockInst.setColorAt(i, color);
  }
  rockInst.instanceMatrix.needsUpdate = true;
  if (rockInst.instanceColor) rockInst.instanceColor.needsUpdate = true;
  rockInst.computeBoundingSphere();
  group.add(rockInst);

  if (biomeId === 'infernal_forge') {
    // Flowing molten lava rivers flanking the fortress walkway
    const lavaMat = createLavaShaderMaterial();
    animatedShaders.push(lavaMat);
    [-18, 18].forEach((lx) => {
      const river = new THREE.Mesh(new THREE.PlaneGeometry(18, 120, 12, 24), lavaMat);
      river.rotation.x = -Math.PI / 2;
      river.position.set(lx, 0.04, 0);
      group.add(river);
    });
    const forgeGlow = new THREE.PointLight('#ff5a1f', 22, 55, 1.4);
    forgeGlow.position.set(0, 8, -22);
    group.add(forgeGlow);
  } else if (biomeId === 'whispering_forest') {
    // Instanced tall woodland pine trunks + layered canopies surrounding the sanctuary
    const trunkGeo = new THREE.CylinderGeometry(0.28, 0.48, 8.5, 7);
    const trunkMat = new THREE.MeshStandardMaterial({ color: '#3b2e22', roughness: 0.92, metalness: 0.02 });
    const leafGeo = new THREE.ConeGeometry(2.6, 6.2, 7);
    const leafMat = new THREE.MeshStandardMaterial({ color: '#263d2d', roughness: 0.88, metalness: 0.0 });
    const treeCount = 46;
    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);
    const leaves = new THREE.InstancedMesh(leafGeo, leafMat, treeCount);
    for (let i = 0; i < treeCount; i++) {
      const a = (i / treeCount) * Math.PI * 2 + 0.08 * (i % 3);
      const r = 16 + (i % 5) * 6.5;
      const tx = Math.cos(a) * r;
      const tz = Math.sin(a) * r + (i % 2 === 0 ? 4 : -14);
      // Keep central walkway & boss arena clear
      if (Math.abs(tx) < 10 && tz > -34 && tz < 32) continue;
      const s = 0.85 + (i % 4) * 0.2;
      dummy.position.set(tx, 4.2 * s, tz);
      dummy.rotation.set(0, a, 0);
      dummy.scale.setScalar(s);
      dummy.updateMatrix();
      trunks.setMatrixAt(i, dummy.matrix);

      dummy.position.set(tx, 9.2 * s, tz);
      dummy.scale.set(s, s * 1.15, s);
      dummy.updateMatrix();
      leaves.setMatrixAt(i, dummy.matrix);
      color.set('#274531').offsetHSL(((i % 5) - 2) * 0.015, 0, ((i % 4) - 1.5) * 0.03);
      leaves.setColorAt(i, color);
    }
    trunks.instanceMatrix.needsUpdate = true;
    leaves.instanceMatrix.needsUpdate = true;
    if (leaves.instanceColor) leaves.instanceColor.needsUpdate = true;
    trunks.computeBoundingSphere();
    leaves.computeBoundingSphere();
    group.add(trunks, leaves);
  } else if (biomeId === 'frozen_kingdom') {
    // Translucent glacial crystal spires encircling the mountain peak
    const iceGeo = new THREE.ConeGeometry(1.6, 12.0, 5);
    const iceMat = new THREE.MeshStandardMaterial({
      color: '#a7dcf2',
      emissive: new THREE.Color('#235578'),
      emissiveIntensity: 0.3,
      roughness: 0.14,
      metalness: 0.28,
    });
    const spireCount = 26;
    const spires = new THREE.InstancedMesh(iceGeo, iceMat, spireCount);
    for (let i = 0; i < spireCount; i++) {
      const a = (i / spireCount) * Math.PI * 2;
      const r = 28 + (i % 3) * 8;
      dummy.position.set(Math.cos(a) * r, 4.8 + (i % 4), Math.sin(a) * r - 6);
      dummy.rotation.set((i % 3 - 1) * 0.2, a, (i % 2 - 0.5) * 0.24);
      dummy.scale.set(0.8 + (i % 3) * 0.35, 0.9 + (i % 4) * 0.28, 0.8 + (i % 3) * 0.35);
      dummy.updateMatrix();
      spires.setMatrixAt(i, dummy.matrix);
    }
    spires.instanceMatrix.needsUpdate = true;
    spires.computeBoundingSphere();
    group.add(spires);
  } else if (biomeId === 'abyssal_coast') {
    // Rolling animated ocean waves enveloping the coastal cliff temple
    const oceanMat = createOceanShaderMaterial();
    animatedShaders.push(oceanMat);
    const ocean = new THREE.Mesh(new THREE.PlaneGeometry(280, 280, 42, 42), oceanMat);
    ocean.rotation.x = -Math.PI / 2;
    ocean.position.y = -0.35;
    group.add(ocean);

    // Stone causeway elevation framing sea cliffs
    const pier = new THREE.Mesh(new THREE.BoxGeometry(16, 1.4, 72), rockMat);
    pier.position.set(0, -0.7, 2);
    group.add(pier);

    // Wrecked ship hull silhouette off the eastern cliff
    const hull = new THREE.Mesh(
      new THREE.BoxGeometry(4.2, 3.0, 14.0),
      new THREE.MeshStandardMaterial({ color: '#2b241f', roughness: 0.94, metalness: 0.05 })
    );
    hull.position.set(22, 0.6, -4);
    hull.rotation.set(0.18, 0.5, -0.26);
    group.add(hull);
    const mast = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.26, 13, 6),
      new THREE.MeshStandardMaterial({ color: '#221c17', roughness: 0.95 })
    );
    mast.position.set(22, 5.5, -4);
    mast.rotation.z = -0.35;
    group.add(mast);
  }

  // 9. Loot / Upgrade Shrines inside each region
  const shrineCoords = [
    { x: -10.5, z: 16 },
    { x: 10.5, z: 4 },
  ];
  const shrines: WorldShrine[] = shrineCoords.map((pos, idx) => {
    const id = `${biomeId}_shrine_${idx}`;
    const collected = collectedShrines.includes(id);
    const mesh = buildShrineRelic(idx === 0 ? '#f2c86b' : '#73c6ff');
    mesh.position.set(pos.x, 0, pos.z);
    if (collected) mesh.visible = false;
    group.add(mesh);
    return {
      id,
      x: pos.x,
      z: pos.z,
      mesh,
      collected,
      rewardShards: 220 + idx * 110,
      rewardStones: 1,
    };
  });

  // 10. Curated Enemy Encounter Roster per Biome (visible right along approach!)
  const enemyTint =
    biomeId === 'infernal_forge'
      ? '#4a3530'
      : biomeId === 'whispering_forest'
        ? '#3f4f3f'
        : biomeId === 'frozen_kingdom'
          ? '#6f879e'
          : biomeId === 'abyssal_coast'
            ? '#334d5c'
            : '#4d525c';

  const enemySpawns: EnemySpawnPoint[] = [
    { x: -2.8, z: 8, archetype: 'knight', tint: enemyTint },
    { x: 3.4, z: 3, archetype: 'archer', tint: enemyTint },
    { x: -3.2, z: -3, archetype: 'sorcerer', tint: enemyTint },
    { x: 2.2, z: -7, archetype: 'vanguard', tint: enemyTint },
  ];

  // 11. Weather Particle Cloud (ash / embers / spores / snow / rain)
  const pCount = biome.weather === 'rain' ? 420 : 240;
  const positions = new Float32Array(pCount * 3);
  const weatherVelocities = new Float32Array(pCount * 3);
  for (let i = 0; i < pCount; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 90;
    positions[i * 3 + 1] = Math.random() * 26;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 90;
    if (biome.weather === 'embers') {
      weatherVelocities[i * 3] = (Math.random() - 0.5) * 0.8;
      weatherVelocities[i * 3 + 1] = 1.4 + Math.random() * 2.1;
      weatherVelocities[i * 3 + 2] = (Math.random() - 0.5) * 0.8;
    } else if (biome.weather === 'rain') {
      weatherVelocities[i * 3] = -1.6;
      weatherVelocities[i * 3 + 1] = -22 - Math.random() * 6;
      weatherVelocities[i * 3 + 2] = 0.6;
    } else if (biome.weather === 'snow') {
      weatherVelocities[i * 3] = -1.1 + Math.random() * 2.2;
      weatherVelocities[i * 3 + 1] = -2.4 - Math.random() * 1.4;
      weatherVelocities[i * 3 + 2] = -0.8 + Math.random() * 1.6;
    } else {
      weatherVelocities[i * 3] = 0.4 + Math.random() * 0.6;
      weatherVelocities[i * 3 + 1] = -0.7 - Math.random() * 0.6;
      weatherVelocities[i * 3 + 2] = (Math.random() - 0.5) * 0.5;
    }
  }
  const weatherGeo = new THREE.BufferGeometry();
  weatherGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const weatherColor =
    biome.weather === 'embers'
      ? '#ff8636'
      : biome.weather === 'spores'
        ? '#9ff0b0'
        : biome.weather === 'snow'
          ? '#eef6ff'
          : biome.weather === 'rain'
            ? '#9bbad4'
            : '#c7c0b3';
  const weatherMat = new THREE.PointsMaterial({
    color: weatherColor,
    map: textures.softGlow,
    size: biome.weather === 'rain' ? 0.24 : biome.weather === 'embers' ? 0.35 : 0.28,
    transparent: true,
    opacity: biome.weather === 'rain' ? 0.55 : 0.78,
    depthWrite: false,
    blending: biome.weather === 'embers' || biome.weather === 'spores' ? THREE.AdditiveBlending : THREE.NormalBlending,
  });
  const weatherPoints = new THREE.Points(weatherGeo, weatherMat);
  group.add(weatherPoints);

  const dispose = () => {
    group.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh;
        m.geometry?.dispose();
        if (Array.isArray(m.material)) {
          m.material.forEach((mat) => mat.dispose());
        } else {
          m.material?.dispose();
        }
      }
    });
    weatherGeo.dispose();
    weatherMat.dispose();
  };

  return {
    biome,
    group,
    obstacles,
    shrines,
    enemySpawns,
    bonfireLight: bonfire.light,
    fogGatePos,
    fogGateMesh,
    animatedShaders,
    weatherPoints,
    weatherVelocities,
    skyMat,
    sunLight,
    hemiLight,
    rimLight,
    dispose,
  };
}
