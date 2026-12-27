import * as THREE from 'three';

const COBBLE_URL = '/src/assets/images/tex_stone_cobble_1798391585416.jpg';
const MASONRY_URL = '/src/assets/images/tex_ruined_masonry_1798391586143.jpg';
const ASH_URL = '/src/assets/images/tex_ash_ground_1798391585349.jpg';

export interface GameTextureSet {
  cobbleMap: THREE.Texture;
  masonryMap: THREE.Texture;
  ashMap: THREE.Texture;
  stoneBump: THREE.CanvasTexture;
  stoneRough: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  softGlow: THREE.CanvasTexture;
  dispose: () => void;
}

function makeNoiseCanvas(size: number, contrast: number, base: number, lines = false): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const d = img.data;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      const hash = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
      const n1 = hash - Math.floor(hash);
      const n2 = 0.5 + 0.5 * Math.sin(x * 0.08 + Math.cos(y * 0.09) * 2.0);
      let v = base + (n1 * 0.65 + n2 * 0.35 - 0.5) * contrast;
      if (lines) {
        const mortarY = y % 32 < 2;
        const offset = Math.floor(y / 32) % 2 === 0 ? 0 : 32;
        const mortarX = (x + offset) % 64 < 2;
        if (mortarX || mortarY) v *= 0.45;
      }
      const c = Math.max(0, Math.min(255, Math.round(v)));
      d[i] = c;
      d[i + 1] = c;
      d[i + 2] = c;
      d[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

function makeRadialCanvas(size: number, innerColor: string, outerColor: string): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, innerColor);
  g.addColorStop(1, outerColor);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return canvas;
}

export function createGameTextures(renderer: THREE.WebGLRenderer): GameTextureSet {
  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const loader = new THREE.TextureLoader();

  const configureColor = (tex: THREE.Texture, repeatX: number, repeatY: number) => {
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.anisotropy = maxAniso;
    return tex;
  };

  // Fallback dark canvas until jpg loads so there is zero white flash
  const cobbleMap = configureColor(loader.load(COBBLE_URL), 10, 10);
  const masonryMap = configureColor(loader.load(MASONRY_URL), 2, 2);
  const ashMap = configureColor(loader.load(ASH_URL), 14, 14);

  const stoneBump = new THREE.CanvasTexture(makeNoiseCanvas(256, 130, 128, true));
  stoneBump.wrapS = THREE.RepeatWrapping;
  stoneBump.wrapT = THREE.RepeatWrapping;
  stoneBump.repeat.set(6, 6);
  stoneBump.anisotropy = maxAniso;

  const stoneRough = new THREE.CanvasTexture(makeNoiseCanvas(256, 90, 185, true));
  stoneRough.wrapS = THREE.RepeatWrapping;
  stoneRough.wrapT = THREE.RepeatWrapping;
  stoneRough.repeat.set(6, 6);

  const contactShadow = new THREE.CanvasTexture(
    makeRadialCanvas(128, 'rgba(0,0,0,0.68)', 'rgba(0,0,0,0)')
  );
  const softGlow = new THREE.CanvasTexture(
    makeRadialCanvas(128, 'rgba(255,255,255,1)', 'rgba(255,255,255,0)')
  );

  return {
    cobbleMap,
    masonryMap,
    ashMap,
    stoneBump,
    stoneRough,
    contactShadow,
    softGlow,
    dispose: () => {
      cobbleMap.dispose();
      masonryMap.dispose();
      ashMap.dispose();
      stoneBump.dispose();
      stoneRough.dispose();
      contactShadow.dispose();
      softGlow.dispose();
    },
  };
}
