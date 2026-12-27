import * as THREE from 'three';
import { ARMORS, WEAPONS } from './catalog';
import { createFlameShaderMaterial } from './shaders';
import type { GameTextureSet } from './textures';
import type { ArmorDef, BossDef, EnemyArchetype, WeaponDef } from './types';

export interface ArticulatedRig {
  root: THREE.Group;
  body: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  weaponMount: THREE.Group;
  shieldMount: THREE.Group;
  capeMesh?: THREE.Mesh;
  armorMeshes: THREE.Mesh[];
  trimMeshes: THREE.Mesh[];
  emissiveMeshes: THREE.Mesh[];
  weaponGroup?: THREE.Group;
  hitFlashMaterials: THREE.MeshStandardMaterial[];
  setWeapon: (weaponId: string) => void;
  setArmor: (armorId: string) => void;
}

function makeContactShadow(textures: GameTextureSet, radius: number): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(radius * 2, radius * 2);
  const mat = new THREE.MeshBasicMaterial({
    map: textures.contactShadow,
    transparent: true,
    opacity: 0.52,
    depthWrite: false,
  });
  const m = new THREE.Mesh(geo, mat);
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.025;
  return m;
}

export function buildWeaponMesh(weapon: WeaponDef): THREE.Group {
  const g = new THREE.Group();
  const bladeMat = new THREE.MeshStandardMaterial({
    color: weapon.bladeColor,
    metalness: weapon.kind === 'staff' ? 0.55 : 0.92,
    roughness: weapon.kind === 'staff' ? 0.35 : 0.22,
    emissive: weapon.glowColor ? new THREE.Color(weapon.glowColor) : new THREE.Color(0x000000),
    emissiveIntensity: weapon.glowColor ? 0.55 : 0,
  });
  const hiltMat = new THREE.MeshStandardMaterial({
    color: weapon.hiltColor,
    metalness: 0.35,
    roughness: 0.72,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: '#c9a459',
    metalness: 0.88,
    roughness: 0.28,
  });

  // Pommel & grip (local +Z / +Y oriented upward so arm rotation swings naturally)
  const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.065, 0), goldMat);
  pommel.position.y = -0.22;
  g.add(pommel);

  const gripLen = weapon.kind === 'spear' || weapon.kind === 'halberd' || weapon.kind === 'staff' ? 1.85 : 0.38;
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, gripLen, 8), hiltMat);
  grip.position.y = gripLen * 0.5 - 0.18;
  g.add(grip);

  if (weapon.kind === 'longsword' || weapon.kind === 'greatsword') {
    const isGreat = weapon.kind === 'greatsword';
    const guardW = isGreat ? 0.62 : 0.38;
    const guard = new THREE.Mesh(new THREE.BoxGeometry(guardW, 0.06, 0.09), goldMat);
    guard.position.y = 0.2;
    g.add(guard);

    const bladeShape = new THREE.Shape();
    const bw = isGreat ? 0.11 : 0.062;
    const bh = isGreat ? 1.75 : 1.18;
    bladeShape.moveTo(-bw, 0);
    bladeShape.lineTo(bw, 0);
    bladeShape.lineTo(bw * 0.55, bh * 0.85);
    bladeShape.lineTo(0, bh);
    bladeShape.lineTo(-bw * 0.55, bh * 0.85);
    bladeShape.closePath();

    const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
      depth: isGreat ? 0.04 : 0.025,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.012,
      bevelSegments: 2,
    });
    bladeGeo.center();
    const blade = new THREE.Mesh(bladeGeo, bladeMat);
    blade.position.y = 0.2 + bh * 0.5;
    blade.rotation.y = Math.PI / 2;
    blade.castShadow = true;
    g.add(blade);
  } else if (weapon.kind === 'axe') {
    const headShape = new THREE.Shape();
    headShape.moveTo(0, -0.18);
    headShape.quadraticCurveTo(0.45, -0.35, 0.52, 0.0);
    headShape.quadraticCurveTo(0.45, 0.42, 0, 0.24);
    headShape.closePath();
    const axeGeo = new THREE.ExtrudeGeometry(headShape, {
      depth: 0.05,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.02,
      bevelSegments: 2,
    });
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.048, 1.35, 8), hiltMat);
    shaft.position.y = 0.55;
    g.add(shaft);
    const bladeL = new THREE.Mesh(axeGeo, bladeMat);
    bladeL.position.set(0, 1.05, -0.025);
    bladeL.castShadow = true;
    g.add(bladeL);
    const bladeR = new THREE.Mesh(axeGeo, bladeMat);
    bladeR.position.set(0, 1.05, 0.025);
    bladeR.rotation.y = Math.PI;
    bladeR.castShadow = true;
    g.add(bladeR);
  } else if (weapon.kind === 'spear' || weapon.kind === 'halberd') {
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.14, 8), goldMat);
    collar.position.y = 1.68;
    g.add(collar);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.58, 4), bladeMat);
    tip.position.y = 2.02;
    tip.castShadow = true;
    g.add(tip);
    if (weapon.kind === 'halberd') {
      const crescent = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.28, 0.04), bladeMat);
      crescent.position.set(0.18, 1.68, 0);
      crescent.rotation.z = -0.22;
      g.add(crescent);
    }
  } else {
    // Arcane Staff
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.032, 8, 20), goldMat);
    ring.position.y = 1.88;
    g.add(ring);
    const gem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.13, 0),
      new THREE.MeshStandardMaterial({
        color: weapon.glowColor || '#78b8ff',
        emissive: new THREE.Color(weapon.glowColor || '#78b8ff'),
        emissiveIntensity: 1.8,
        roughness: 0.1,
        metalness: 0.2,
      })
    );
    gem.position.y = 1.88;
    g.add(gem);
  }

  return g;
}

function buildShieldMesh(trimColor: string, primaryColor: string): THREE.Group {
  const g = new THREE.Group();
  const s = new THREE.Shape();
  s.moveTo(-0.26, 0.34);
  s.lineTo(0.26, 0.34);
  s.lineTo(0.28, -0.02);
  s.quadraticCurveTo(0.2, -0.28, 0, -0.4);
  s.quadraticCurveTo(-0.2, -0.28, -0.28, -0.02);
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.045,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.015,
    bevelSegments: 2,
  });
  geo.center();
  const body = new THREE.Mesh(
    geo,
    new THREE.MeshStandardMaterial({ color: primaryColor, metalness: 0.72, roughness: 0.42 })
  );
  body.castShadow = true;
  g.add(body);

  const boss = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.085, 0),
    new THREE.MeshStandardMaterial({ color: trimColor, metalness: 0.9, roughness: 0.25 })
  );
  boss.position.z = 0.055;
  g.add(boss);
  return g;
}

function buildHelmDetails(style: ArmorDef['helmStyle'], armorMat: THREE.MeshStandardMaterial, trimMat: THREE.MeshStandardMaterial): THREE.Group {
  const group = new THREE.Group();
  if (style === 'horned') {
    [-1, 1].forEach((side) => {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.14, 0.12, 0.02),
        new THREE.Vector3(side * 0.28, 0.24, 0.0),
        new THREE.Vector3(side * 0.32, 0.42, -0.08),
      ]);
      const horn = new THREE.Mesh(new THREE.TubeGeometry(curve, 8, 0.028, 6, false), trimMat);
      group.add(horn);
    });
  } else if (style === 'crown') {
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.022, 6, 16), trimMat);
    band.rotation.x = Math.PI / 2;
    band.position.y = 0.14;
    group.add(band);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.15, 4), trimMat);
      spike.position.set(Math.sin(a) * 0.16, 0.22, Math.cos(a) * 0.16);
      group.add(spike);
    }
  } else if (style === 'hood') {
    const cowl = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.36, 8), armorMat);
    cowl.position.set(0, 0.14, -0.06);
    cowl.rotation.x = -0.35;
    group.add(cowl);
  } else {
    // Sallet crest ridge
    const crest = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.12, 0.34), trimMat);
    crest.position.set(0, 0.2, -0.02);
    group.add(crest);
  }
  return group;
}

export function buildPlayerKnight(
  textures: GameTextureSet,
  weaponId: string,
  armorId: string
): ArticulatedRig {
  const armor = ARMORS[armorId] ?? ARMORS.fallen_knight;
  const root = new THREE.Group();
  const body = new THREE.Group();
  body.position.y = 0.98; // Hip pivot
  root.add(body);
  root.add(makeContactShadow(textures, 0.72));

  const armorMat = new THREE.MeshStandardMaterial({
    color: armor.primaryColor,
    metalness: 0.78,
    roughness: 0.36,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: armor.trimColor,
    metalness: 0.9,
    roughness: 0.26,
  });
  const clothMat = new THREE.MeshStandardMaterial({
    color: armor.capeColor,
    metalness: 0.05,
    roughness: 0.88,
    side: THREE.DoubleSide,
  });
  const underMat = new THREE.MeshStandardMaterial({
    color: '#1f2024',
    metalness: 0.18,
    roughness: 0.78,
  });
  const visorMat = new THREE.MeshStandardMaterial({
    color: '#101014',
    emissive: new THREE.Color('#ffcf86'),
    emissiveIntensity: 0.35,
    metalness: 0.9,
    roughness: 0.1,
  });

  const armorMeshes: THREE.Mesh[] = [];
  const trimMeshes: THREE.Mesh[] = [];
  const emissiveMeshes: THREE.Mesh[] = [];

  // Waist / Tassets
  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.22, 0.22, 10), underMat);
  body.add(pelvis);
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.255, 0.255, 0.07, 10), trimMat);
  belt.position.y = 0.04;
  body.add(belt);
  trimMeshes.push(belt);

  // Chest cuirass (sculpted multi-plate)
  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.22, 0.56, 10), armorMat);
  chest.position.y = 0.38;
  chest.castShadow = true;
  body.add(chest);
  armorMeshes.push(chest);

  const breastplate = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.36, 0.22), armorMat);
  breastplate.position.set(0, 0.42, 0.11);
  breastplate.castShadow = true;
  body.add(breastplate);
  armorMeshes.push(breastplate);

  const chestTrim = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.34, 0.24), trimMat);
  chestTrim.position.set(0, 0.42, 0.115);
  body.add(chestTrim);
  trimMeshes.push(chestTrim);

  // Gorget
  const gorget = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.21, 0.11, 10), trimMat);
  gorget.position.y = 0.69;
  body.add(gorget);
  trimMeshes.push(gorget);

  // Head
  const head = new THREE.Group();
  head.position.set(0, 0.85, 0);
  body.add(head);

  const helm = new THREE.Mesh(new THREE.SphereGeometry(0.175, 14, 12), armorMat);
  helm.scale.set(0.92, 1.08, 1.02);
  helm.castShadow = true;
  head.add(helm);
  armorMeshes.push(helm);

  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.04, 0.12), visorMat);
  visor.position.set(0, 0.01, 0.13);
  head.add(visor);
  emissiveMeshes.push(visor);

  let helmDetails = buildHelmDetails(armor.helmStyle, armorMat, trimMat);
  head.add(helmDetails);

  // Tapered sculpted dark fantasy cloak with natural drape
  const capeGeo = new THREE.PlaneGeometry(0.66, 1.28, 5, 8);
  capeGeo.translate(0, -0.64, 0);
  const capePos = capeGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < capePos.count; i++) {
    const cx = capePos.getX(i);
    const cy = capePos.getY(i);
    const frac = Math.min(1, Math.max(0, -cy / 1.28));
    capePos.setX(i, cx * (0.72 + frac * 0.42));
    capePos.setZ(i, -frac * frac * 0.22 + Math.cos(cx * 7.5) * 0.035 * frac);
  }
  capeGeo.computeVertexNormals();
  const capeMesh = new THREE.Mesh(capeGeo, clothMat);
  capeMesh.position.set(0, 0.64, -0.18);
  capeMesh.rotation.x = 0.06;
  capeMesh.castShadow = true;
  body.add(capeMesh);

  // Arms + Pauldrons
  const buildArm = (side: -1 | 1): THREE.Group => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.36, 0.56, 0);
    const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.145, 10, 8), armorMat);
    pauldron.scale.set(1.15, 0.85, 1.1);
    pauldron.castShadow = true;
    arm.add(pauldron);
    armorMeshes.push(pauldron);
    const pTrim = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.018, 6, 12), trimMat);
    pTrim.rotation.x = Math.PI / 2;
    pTrim.position.y = -0.04;
    arm.add(pTrim);
    trimMeshes.push(pTrim);

    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.068, 0.34, 8), underMat);
    upper.position.y = -0.18;
    arm.add(upper);
    const gauntlet = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.056, 0.34, 8), armorMat);
    gauntlet.position.set(0, -0.46, 0.04);
    gauntlet.rotation.x = -0.22;
    gauntlet.castShadow = true;
    arm.add(gauntlet);
    armorMeshes.push(gauntlet);
    return arm;
  };

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);
  body.add(leftArm, rightArm);

  const weaponMount = new THREE.Group();
  weaponMount.position.set(0, -0.6, 0.12);
  weaponMount.rotation.x = Math.PI * 0.42;
  rightArm.add(weaponMount);

  const shieldMount = new THREE.Group();
  shieldMount.position.set(-0.08, -0.42, 0.08);
  shieldMount.rotation.y = -Math.PI * 0.45;
  leftArm.add(shieldMount);
  shieldMount.add(buildShieldMesh(armor.trimColor, armor.primaryColor));

  // Legs
  const buildLeg = (side: -1 | 1): THREE.Group => {
    const leg = new THREE.Group();
    leg.position.set(side * 0.145, 0, 0);
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.085, 0.46, 8), underMat);
    thigh.position.y = -0.23;
    leg.add(thigh);
    const greave = new THREE.Mesh(new THREE.CylinderGeometry(0.086, 0.072, 0.48, 8), armorMat);
    greave.position.y = -0.66;
    greave.castShadow = true;
    leg.add(greave);
    armorMeshes.push(greave);
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.25), armorMat);
    boot.position.set(0, -0.92, 0.05);
    boot.castShadow = true;
    leg.add(boot);
    armorMeshes.push(boot);
    return leg;
  };
  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);
  body.add(leftLeg, rightLeg);

  let weaponGroup: THREE.Group | undefined;

  const setWeapon = (wId: string) => {
    if (weaponGroup) {
      weaponMount.remove(weaponGroup);
    }
    const def = WEAPONS[wId] ?? WEAPONS.ashen_longsword;
    weaponGroup = buildWeaponMesh(def);
    weaponMount.add(weaponGroup);
  };

  const setArmor = (aId: string) => {
    const def = ARMORS[aId] ?? ARMORS.fallen_knight;
    armorMat.color.set(def.primaryColor);
    trimMat.color.set(def.trimColor);
    clothMat.color.set(def.capeColor);
    head.remove(helmDetails);
    helmDetails = buildHelmDetails(def.helmStyle, armorMat, trimMat);
    head.add(helmDetails);
    shieldMount.clear();
    shieldMount.add(buildShieldMesh(def.trimColor, def.primaryColor));
  };

  setWeapon(weaponId);

  return {
    root,
    body,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    weaponMount,
    shieldMount,
    capeMesh,
    armorMeshes,
    trimMeshes,
    emissiveMeshes,
    weaponGroup,
    hitFlashMaterials: [armorMat, trimMat],
    setWeapon,
    setArmor,
  };
}

export function buildEnemyModel(
  textures: GameTextureSet,
  archetype: EnemyArchetype,
  tintHex: string
): ArticulatedRig {
  const root = new THREE.Group();
  const scale = archetype === 'vanguard' ? 1.28 : archetype === 'knight' ? 1.06 : 1.0;
  const body = new THREE.Group();
  body.position.y = 0.96 * scale;
  root.add(body);
  root.add(makeContactShadow(textures, archetype === 'vanguard' ? 0.95 : 0.68));

  const primaryMat = new THREE.MeshStandardMaterial({
    color: archetype === 'sorcerer' ? '#2c2938' : archetype === 'archer' ? '#46413b' : tintHex,
    metalness: archetype === 'sorcerer' || archetype === 'archer' ? 0.18 : 0.72,
    roughness: archetype === 'sorcerer' ? 0.85 : 0.45,
  });
  const boneMat = new THREE.MeshStandardMaterial({
    color: '#c4ba9e',
    metalness: 0.05,
    roughness: 0.72,
  });
  const eyeColor =
    archetype === 'sorcerer' ? '#70b8ff' : archetype === 'vanguard' ? '#ff6429' : archetype === 'archer' ? '#9be06c' : '#ffaa44';
  const emissiveMat = new THREE.MeshStandardMaterial({
    color: eyeColor,
    emissive: new THREE.Color(eyeColor),
    emissiveIntensity: 1.9,
    roughness: 0.2,
  });

  const torsoH = archetype === 'vanguard' ? 0.66 : 0.56;
  const torso = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28 * scale, 0.2 * scale, torsoH * scale, 8),
    primaryMat
  );
  torso.position.y = 0.36 * scale;
  torso.castShadow = true;
  body.add(torso);

  const head = new THREE.Group();
  head.position.set(0, 0.84 * scale, 0);
  body.add(head);

  const skull = new THREE.Mesh(
    new THREE.SphereGeometry(0.165 * scale, 10, 10),
    archetype === 'archer' ? boneMat : primaryMat
  );
  skull.castShadow = true;
  head.add(skull);

  if (archetype === 'sorcerer') {
    const hood = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.5, 8), primaryMat);
    hood.position.set(0, 0.2, -0.04);
    hood.rotation.x = -0.25;
    head.add(hood);
  } else if (archetype === 'vanguard') {
    [-1, 1].forEach((side) => {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.36, 5), boneMat);
      horn.position.set(side * 0.18, 0.16, 0);
      horn.rotation.z = side * -0.55;
      head.add(horn);
    });
  } else if (archetype === 'knight') {
    const crown = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.16, 0.3), primaryMat);
    crown.position.set(0, 0.2, -0.02);
    head.add(crown);
  }

  [-0.06, 0.06].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.028 * scale, 6, 6), emissiveMat);
    eye.position.set(ex * scale, 0.02 * scale, 0.14 * scale);
    head.add(eye);
  });

  const makeArm = (side: -1 | 1): THREE.Group => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.34 * scale, 0.54 * scale, 0);
    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.12 * scale, 8, 6), primaryMat);
    arm.add(shoulder);
    const limb = new THREE.Mesh(new THREE.CylinderGeometry(0.06 * scale, 0.05 * scale, 0.62 * scale, 6), primaryMat);
    limb.position.y = -0.3;
    limb.castShadow = true;
    arm.add(limb);
    return arm;
  };
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);
  body.add(leftArm, rightArm);

  const weaponMount = new THREE.Group();
  weaponMount.position.set(0, -0.55 * scale, 0.12 * scale);
  weaponMount.rotation.x = Math.PI * 0.42;
  rightArm.add(weaponMount);

  const shieldMount = new THREE.Group();
  shieldMount.position.set(-0.08, -0.4, 0.08);
  shieldMount.rotation.y = -Math.PI * 0.45;
  leftArm.add(shieldMount);

  if (archetype === 'knight') {
    weaponMount.add(buildWeaponMesh(WEAPONS.ashen_longsword));
    shieldMount.add(buildShieldMesh('#8c7143', '#3b3c42'));
  } else if (archetype === 'vanguard') {
    const axe = buildWeaponMesh(WEAPONS.iron_cleaver);
    axe.scale.setScalar(1.15);
    weaponMount.add(axe);
  } else if (archetype === 'sorcerer') {
    weaponMount.add(buildWeaponMesh(WEAPONS.astral_staff));
  } else {
    // Bow on left hand
    const bowCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.45, 0),
      new THREE.Vector3(0, 0, 0.22),
      new THREE.Vector3(0, 0.45, 0),
    ]);
    const bow = new THREE.Mesh(new THREE.TubeGeometry(bowCurve, 10, 0.025, 6, false), boneMat);
    leftArm.add(bow);
    bow.position.set(0, -0.45, 0.22);
  }

  const makeLeg = (side: -1 | 1): THREE.Group => {
    const leg = new THREE.Group();
    leg.position.set(side * 0.155 * scale, 0, 0);
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.115 * scale, 0.09 * scale, 0.46 * scale, 7), primaryMat);
    thigh.position.y = -0.23 * scale;
    thigh.castShadow = true;
    leg.add(thigh);
    const greave = new THREE.Mesh(new THREE.CylinderGeometry(0.092 * scale, 0.075 * scale, 0.48 * scale, 7), primaryMat);
    greave.position.y = -0.66 * scale;
    greave.castShadow = true;
    leg.add(greave);
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.15 * scale, 0.11 * scale, 0.25 * scale), primaryMat);
    boot.position.set(0, -0.9 * scale, 0.04 * scale);
    leg.add(boot);
    return leg;
  };
  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);
  body.add(leftLeg, rightLeg);

  return {
    root,
    body,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    weaponMount,
    shieldMount,
    armorMeshes: [torso, skull],
    trimMeshes: [],
    emissiveMeshes: [],
    hitFlashMaterials: [primaryMat],
    setWeapon: () => {},
    setArmor: () => {},
  };
}

export function buildBossModel(textures: GameTextureSet, boss: BossDef): ArticulatedRig {
  const root = new THREE.Group();
  const s = boss.scale;
  const body = new THREE.Group();
  body.position.y = 1.65 * s;
  root.add(body);
  root.add(makeContactShadow(textures, 2.35));

  const mainMat = new THREE.MeshStandardMaterial({
    color: boss.primaryColor,
    metalness: boss.id === 'hollow_forest_king' ? 0.18 : 0.82,
    roughness: boss.id === 'hollow_forest_king' ? 0.78 : boss.id === 'frozen_titan' ? 0.2 : 0.34,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: boss.accentColor,
    metalness: boss.id === 'frozen_titan' ? 0.3 : 0.88,
    roughness: boss.id === 'frozen_titan' ? 0.14 : 0.28,
  });
  const emissiveMat = new THREE.MeshStandardMaterial({
    color: boss.emissiveColor,
    emissive: new THREE.Color(boss.emissiveColor),
    emissiveIntensity: 2.0,
    roughness: 0.15,
    metalness: 0.1,
  });

  // Broad heroic/monstrous torso
  const waist = new THREE.Mesh(new THREE.CylinderGeometry(0.46 * s, 0.38 * s, 0.45 * s, 10), mainMat);
  body.add(waist);
  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.72 * s, 0.44 * s, 1.15 * s, 10), mainMat);
  chest.position.y = 0.72 * s;
  chest.castShadow = true;
  body.add(chest);

  // Glowing chest core / rune sigil
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.26 * s, 0), emissiveMat);
  core.position.set(0, 0.78 * s, 0.56 * s);
  body.add(core);

  // Head
  const head = new THREE.Group();
  head.position.set(0, 1.56 * s, 0);
  body.add(head);

  const helm = new THREE.Mesh(new THREE.CylinderGeometry(0.25 * s, 0.3 * s, 0.44 * s, 8), accentMat);
  helm.castShadow = true;
  head.add(helm);

  const eyeBar = new THREE.Mesh(new THREE.BoxGeometry(0.38 * s, 0.06 * s, 0.18 * s), emissiveMat);
  eyeBar.position.set(0, 0.03 * s, 0.24 * s);
  head.add(eyeBar);

  // Unique boss silhouette accents
  if (boss.id === 'hollow_forest_king') {
    [-1, 1].forEach((side) => {
      const c1 = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.2 * s, 0.2 * s, 0),
        new THREE.Vector3(side * 0.7 * s, 0.85 * s, -0.1 * s),
        new THREE.Vector3(side * 0.92 * s, 1.38 * s, 0.15 * s),
      ]);
      head.add(new THREE.Mesh(new THREE.TubeGeometry(c1, 10, 0.06 * s, 6, false), accentMat));
      const c2 = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.55 * s, 0.68 * s, -0.05 * s),
        new THREE.Vector3(side * 0.38 * s, 1.15 * s, 0.2 * s),
      ]);
      head.add(new THREE.Mesh(new THREE.TubeGeometry(c2, 6, 0.04 * s, 6, false), emissiveMat));
    });
  } else if (boss.id === 'frozen_titan') {
    for (let i = -2; i <= 2; i++) {
      const spire = new THREE.Mesh(new THREE.ConeGeometry(0.14 * s, (0.65 + (2 - Math.abs(i)) * 0.2) * s, 5), accentMat);
      spire.position.set(i * 0.24 * s, 1.35 * s, -0.35 * s);
      spire.rotation.x = -0.35;
      body.add(spire);
    }
  } else if (boss.id === 'last_sovereign') {
    // Radiant eclipse halo floating behind the Sovereign's crown
    const halo = new THREE.Mesh(new THREE.TorusGeometry(1.18 * s, 0.045 * s, 10, 32), emissiveMat);
    halo.position.set(0, 1.45 * s, -0.45 * s);
    body.add(halo);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const ray = new THREE.Mesh(new THREE.ConeGeometry(0.05 * s, 0.36 * s, 4), accentMat);
      ray.position.set(Math.cos(a) * 1.35 * s, 1.45 * s + Math.sin(a) * 1.35 * s, -0.45 * s);
      ray.rotation.z = a - Math.PI / 2;
      body.add(ray);
    }
  } else if (boss.id === 'abyssal_leviathan') {
    for (let i = 0; i < 5; i++) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.08 * s, 0.65 * s, 0.42 * s), emissiveMat);
      fin.position.set(0, (1.4 - i * 0.25) * s, -0.6 * s - i * 0.05 * s);
      fin.rotation.x = -0.45;
      body.add(fin);
    }
  } else {
    // Iron Colossus furnace smokestacks on back
    [-0.4, 0.4].forEach((ox) => {
      const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.14 * s, 0.18 * s, 0.85 * s, 8), mainMat);
      stack.position.set(ox * s, 1.45 * s, -0.45 * s);
      body.add(stack);
      const glowTop = new THREE.Mesh(new THREE.SphereGeometry(0.13 * s, 8, 6), emissiveMat);
      glowTop.position.set(ox * s, 1.88 * s, -0.45 * s);
      body.add(glowTop);
    });
  }

  // Mantle / cape
  const capeGeo = new THREE.PlaneGeometry(1.4 * s, 2.2 * s, 4, 6);
  capeGeo.translate(0, -1.1 * s, 0);
  const capeMesh = new THREE.Mesh(
    capeGeo,
    new THREE.MeshStandardMaterial({
      color: boss.id === 'last_sovereign' ? '#5e1a24' : boss.primaryColor,
      roughness: 0.9,
      metalness: 0.05,
      side: THREE.DoubleSide,
    })
  );
  capeMesh.position.set(0, 1.18 * s, -0.48 * s);
  capeMesh.rotation.x = 0.2;
  body.add(capeMesh);

  const makeArm = (side: -1 | 1): THREE.Group => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.88 * s, 1.05 * s, 0);
    const pauldron = new THREE.Mesh(new THREE.DodecahedronGeometry(0.38 * s, 0), accentMat);
    pauldron.castShadow = true;
    arm.add(pauldron);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.2 * s, 0.16 * s, 0.8 * s, 8), mainMat);
    upper.position.y = -0.42 * s;
    upper.castShadow = true;
    arm.add(upper);
    const fore = new THREE.Mesh(new THREE.CylinderGeometry(0.17 * s, 0.14 * s, 0.78 * s, 8), accentMat);
    fore.position.set(0, -0.98 * s, 0.12 * s);
    fore.rotation.x = -0.2;
    fore.castShadow = true;
    arm.add(fore);
    return arm;
  };
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);
  body.add(leftArm, rightArm);

  // Boss signature massive weapon
  const weaponMount = new THREE.Group();
  weaponMount.position.set(0, -1.3 * s, 0.26 * s);
  weaponMount.rotation.x = Math.PI * 0.44;
  rightArm.add(weaponMount);
  const weaponDefId =
    boss.id === 'iron_colossus'
      ? 'iron_cleaver'
      : boss.id === 'hollow_forest_king'
        ? 'sylvan_spear'
        : boss.id === 'frozen_titan'
          ? 'glacial_halberd'
          : boss.id === 'abyssal_leviathan'
            ? 'glacial_halberd'
            : 'sovereign_blade';
  const bossWeapon = buildWeaponMesh(WEAPONS[weaponDefId]);
  bossWeapon.scale.setScalar(1.45 * s * 0.8);
  weaponMount.add(bossWeapon);

  const shieldMount = new THREE.Group();
  leftArm.add(shieldMount);

  const makeLeg = (side: -1 | 1): THREE.Group => {
    const leg = new THREE.Group();
    leg.position.set(side * 0.34 * s, 0, 0);
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.24 * s, 0.18 * s, 0.88 * s, 8), mainMat);
    thigh.position.y = -0.44 * s;
    thigh.castShadow = true;
    leg.add(thigh);
    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.2 * s, 0.17 * s, 0.86 * s, 8), accentMat);
    shin.position.y = -1.2 * s;
    shin.castShadow = true;
    leg.add(shin);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.32 * s, 0.18 * s, 0.56 * s), accentMat);
    foot.position.set(0, -1.58 * s, 0.1 * s);
    leg.add(foot);
    return leg;
  };
  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);
  body.add(leftLeg, rightLeg);

  return {
    root,
    body,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    weaponMount,
    shieldMount,
    capeMesh,
    armorMeshes: [chest, waist],
    trimMeshes: [],
    emissiveMeshes: [core, eyeBar],
    hitFlashMaterials: [mainMat, accentMat],
    setWeapon: () => {},
    setArmor: () => {},
  };
}

export function buildBonfire(textures: GameTextureSet): {
  group: THREE.Group;
  flameMat: THREE.ShaderMaterial;
  light: THREE.PointLight;
} {
  const group = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({
    map: textures.masonryMap,
    bumpMap: textures.stoneBump,
    bumpScale: 0.08,
    roughness: 0.88,
    metalness: 0.08,
    color: 0xffffff,
  });
  const ironMat = new THREE.MeshStandardMaterial({
    color: '#34363d',
    metalness: 0.86,
    roughness: 0.36,
  });
  const emberMat = new THREE.MeshStandardMaterial({
    color: '#2b1208',
    emissive: new THREE.Color('#d93b0a'),
    emissiveIntensity: 1.5,
    roughness: 0.92,
  });

  // Ring of ash & cracked hearth stones
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.78, 0.24, 12), stoneMat);
  plinth.position.y = 0.12;
  plinth.receiveShadow = true;
  group.add(plinth);

  const ashMound = new THREE.Mesh(
    new THREE.CylinderGeometry(0.72, 1.05, 0.26, 9),
    new THREE.MeshStandardMaterial({ color: '#1b1817', roughness: 0.96, metalness: 0.02 })
  );
  ashMound.position.y = 0.22;
  group.add(ashMound);

  // Irregular glowing charred ember chunks nestled in ash
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const chunk = new THREE.Mesh(new THREE.DodecahedronGeometry(0.18 + (i % 2) * 0.07, 0), emberMat);
    chunk.position.set(Math.cos(a) * (0.28 + (i % 3) * 0.12), 0.34, Math.sin(a) * (0.28 + (i % 3) * 0.12));
    chunk.rotation.set(i * 0.9, i * 1.4, 0);
    group.add(chunk);
  }

  // Coiled iron sword driven into ashes
  const sword = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.75, 0.03), ironMat);
  sword.position.set(0, 1.05, 0);
  sword.rotation.z = 0.14;
  group.add(sword);
  const cross = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.06, 0.07), ironMat);
  cross.position.set(-0.07, 1.54, 0);
  cross.rotation.z = 0.14;
  group.add(cross);

  // Layered crossed flame planes
  const flameMat = createFlameShaderMaterial('#ff7b1e');
  for (let i = 0; i < 3; i++) {
    const f = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 2.1), flameMat);
    f.position.y = 1.15;
    f.rotation.y = (i * Math.PI) / 3;
    group.add(f);
  }

  const light = new THREE.PointLight('#ff7e29', 6.2, 16, 1.7);
  light.position.set(0, 1.65, 0);
  group.add(light);

  return { group, flameMat, light };
}

export function buildGothicArch(
  textures: GameTextureSet,
  tint: string,
  width = 10,
  height = 12
): THREE.Group {
  const group = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({
    map: textures.masonryMap,
    bumpMap: textures.stoneBump,
    bumpScale: 0.09,
    roughness: 0.86,
    metalness: 0.06,
    color: tint,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: '#4e525c',
    roughness: 0.55,
    metalness: 0.25,
  });

  // Left and right solid stone jamb pillars
  [-width / 2, width / 2].forEach((px) => {
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.2, 2.2), stoneMat);
    base.position.set(px, 0.6, 0);
    base.castShadow = true;
    base.receiveShadow = true;
    group.add(base);

    const shaft = new THREE.Mesh(new THREE.BoxGeometry(1.5, height - 2.2, 1.5), stoneMat);
    shaft.position.set(px, 1.2 + (height - 2.2) / 2, 0);
    shaft.castShadow = true;
    shaft.receiveShadow = true;
    group.add(shaft);

    const cap = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.65, 2.0), trimMat);
    cap.position.set(px, height - 0.8, 0);
    group.add(cap);
  });

  // Pointed gothic arch lintel
  const leftSpan = new THREE.Mesh(new THREE.BoxGeometry(width * 0.62, 1.2, 1.45), stoneMat);
  leftSpan.position.set(-width * 0.24, height + 0.9, 0);
  leftSpan.rotation.z = 0.42;
  leftSpan.castShadow = true;
  group.add(leftSpan);

  const rightSpan = new THREE.Mesh(new THREE.BoxGeometry(width * 0.62, 1.2, 1.45), stoneMat);
  rightSpan.position.set(width * 0.24, height + 0.9, 0);
  rightSpan.rotation.z = -0.42;
  rightSpan.castShadow = true;
  group.add(rightSpan);

  const spire = new THREE.Mesh(new THREE.ConeGeometry(0.9, 3.2, 4), trimMat);
  spire.position.set(0, height + 3.2, 0);
  group.add(spire);

  return group;
}

export function buildBrazier(textures: GameTextureSet, colorHex = '#ff7d2a'): {
  group: THREE.Group;
  flameMat: THREE.ShaderMaterial;
} {
  const group = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({
    map: textures.masonryMap,
    roughness: 0.85,
    metalness: 0.1,
    color: '#9ca0a6',
  });
  const ironMat = new THREE.MeshStandardMaterial({
    color: '#2d2f34',
    metalness: 0.85,
    roughness: 0.38,
  });

  const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.56, 1.3, 8), stoneMat);
  ped.position.y = 0.65;
  ped.castShadow = true;
  group.add(ped);

  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.28, 0.42, 8), ironMat);
  bowl.position.y = 1.48;
  group.add(bowl);

  const flameMat = createFlameShaderMaterial(colorHex);
  for (let i = 0; i < 2; i++) {
    const f = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 1.15), flameMat);
    f.position.y = 2.02;
    f.rotation.y = (i * Math.PI) / 2;
    group.add(f);
  }
  return { group, flameMat };
}

export function buildShrineRelic(colorHex = '#f2c86b'): THREE.Group {
  const g = new THREE.Group();
  const ped = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 0.62, 0.8, 6),
    new THREE.MeshStandardMaterial({ color: '#474a52', roughness: 0.8, metalness: 0.15 })
  );
  ped.position.y = 0.4;
  g.add(ped);

  const crystal = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.32, 0),
    new THREE.MeshStandardMaterial({
      color: colorHex,
      emissive: new THREE.Color(colorHex),
      emissiveIntensity: 1.8,
      roughness: 0.12,
      metalness: 0.3,
    })
  );
  crystal.position.y = 1.35;
  crystal.name = 'shrine_crystal';
  g.add(crystal);
  return g;
}

export function buildBrokenPillar(textures: GameTextureSet, tint: string, height = 6.5): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    map: textures.masonryMap,
    bumpMap: textures.stoneBump,
    bumpScale: 0.08,
    roughness: 0.86,
    metalness: 0.05,
    color: tint,
  });
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.9, 1.8), mat);
  base.position.y = 0.45;
  base.castShadow = true;
  base.receiveShadow = true;
  g.add(base);

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.72, height, 10), mat);
  shaft.position.y = 0.9 + height / 2;
  shaft.castShadow = true;
  shaft.receiveShadow = true;
  g.add(shaft);

  const top = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.4, 1.2), mat);
  top.position.set(0.15, 0.9 + height, 0);
  top.rotation.z = 0.16;
  g.add(top);
  return g;
}
