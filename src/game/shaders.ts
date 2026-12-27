import * as THREE from 'three';

export function createSkyDomeMaterial(
  topColor: string,
  horizonColor: string,
  bottomColor: string,
  sunColor: string,
  isEclipse = false
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTopColor: { value: new THREE.Color(topColor) },
      uHorizonColor: { value: new THREE.Color(horizonColor) },
      uBottomColor: { value: new THREE.Color(bottomColor) },
      uSunColor: { value: new THREE.Color(sunColor) },
      uSunDir: { value: new THREE.Vector3(-0.35, 0.34, -0.87).normalize() },
      uTime: { value: 0 },
      uEclipse: { value: isEclipse ? 1.0 : 0.0 },
    },
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(worldPos.xyz);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uTopColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uBottomColor;
      uniform vec3 uSunColor;
      uniform vec3 uSunDir;
      uniform float uTime;
      uniform float uEclipse;
      varying vec3 vWorldDir;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      void main() {
        vec3 d = normalize(vWorldDir);
        float h = d.y;
        vec3 col = mix(uHorizonColor, uTopColor, smoothstep(0.0, 0.62, max(0.0, h)));
        col = mix(col, uBottomColor, smoothstep(0.0, 0.35, max(0.0, -h)));

        // Drifting volumetric cloud bands
        if (h > 0.02) {
          vec2 cuv = d.xz / (h + 0.18) * 1.6 + vec2(uTime * 0.012, uTime * 0.004);
          float c = noise(cuv) * 0.6 + noise(cuv * 2.4 - uTime * 0.01) * 0.4;
          float cloudMask = smoothstep(0.42, 0.78, c) * smoothstep(0.02, 0.25, h) * 0.36;
          col = mix(col, uHorizonColor * 1.25 + uSunColor * 0.2, cloudMask);
        }

        // Moon / Sun / Dark Eclipse disc
        float sd = max(0.0, dot(d, normalize(uSunDir)));
        float halo = pow(sd, 10.0) * 0.35;
        col += uSunColor * halo;
        if (uEclipse > 0.5) {
          float ring = smoothstep(0.992, 0.9955, sd) * (1.0 - smoothstep(0.9955, 0.997, sd));
          float core = smoothstep(0.9958, 0.9972, sd);
          col = mix(col, vec3(0.03, 0.02, 0.03), core);
          col += vec3(1.0, 0.52, 0.18) * ring * 2.8;
        } else {
          float disc = smoothstep(0.995, 0.9985, sd);
          col = mix(col, uSunColor * 1.4, disc * 0.85);
        }

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

export function createLavaShaderMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
    },
    vertexShader: `
      varying vec2 vUv;
      uniform float uTime;
      void main() {
        vUv = uv;
        vec3 p = position;
        p.y += sin(p.x * 0.25 + uTime * 1.3) * 0.08;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec2 vUv;
      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }
      void main() {
        vec2 uv = vUv * 8.0;
        float n1 = noise(uv + vec2(uTime * 0.22, uTime * 0.14));
        float n2 = noise(uv * 2.1 - vec2(uTime * 0.18, -uTime * 0.16));
        float flow = n1 * 0.55 + n2 * 0.45;
        vec3 crust = vec3(0.11, 0.04, 0.03);
        vec3 magma = vec3(1.0, 0.28, 0.05);
        vec3 hot = vec3(1.0, 0.85, 0.35);
        vec3 col = mix(crust, magma, smoothstep(0.35, 0.62, flow));
        col = mix(col, hot, smoothstep(0.68, 0.86, flow));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

export function createOceanShaderMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uDeepColor: { value: new THREE.Color('#0c1f2e') },
      uShallowColor: { value: new THREE.Color('#27546b') },
      uFoamColor: { value: new THREE.Color('#b6d3de') },
    },
    vertexShader: `
      uniform float uTime;
      varying vec2 vUv;
      varying float vWave;
      void main() {
        vUv = uv;
        vec3 p = position;
        float w = sin(p.x * 0.12 + uTime * 1.4) * 0.42 + cos(p.z * 0.16 + uTime * 1.1) * 0.34;
        p.y += w;
        vWave = w;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uDeepColor;
      uniform vec3 uShallowColor;
      uniform vec3 uFoamColor;
      varying float vWave;
      varying vec2 vUv;
      void main() {
        float h = smoothstep(-0.6, 0.75, vWave);
        vec3 col = mix(uDeepColor, uShallowColor, h);
        float foam = smoothstep(0.56, 0.76, vWave);
        col = mix(col, uFoamColor, foam * 0.55);
        gl_FragColor = vec4(col, 0.94);
      }
    `,
    transparent: true,
  });
}

export function createFlameShaderMaterial(colorHex = '#ff8a2a'): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(colorHex) },
    },
    vertexShader: `
      varying vec2 vUv;
      uniform float uTime;
      void main() {
        vUv = uv;
        vec3 p = position;
        float sway = sin(uTime * 8.0 + p.y * 4.5) * 0.08 * uv.y;
        p.x += sway;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        float center = abs(vUv.x - 0.5) * 2.0;
        float shape = (1.0 - center) * (1.0 - vUv.y * 0.92);
        float flicker = 0.8 + 0.2 * sin(uTime * 15.0 + vUv.y * 10.0);
        float alpha = smoothstep(0.18, 0.78, shape * flicker);
        vec3 col = mix(uColor, vec3(1.0, 0.96, 0.72), smoothstep(0.35, 0.95, shape));
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
}

export function createFogGateShaderMaterial(colorHex = '#d9b56a'): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(colorHex) },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uColor;
      varying vec2 vUv;
      void main() {
        float swirl = sin(vUv.x * 12.0 + uTime * 2.0) * cos(vUv.y * 8.0 - uTime * 1.6);
        float edge = smoothstep(0.0, 0.2, vUv.x) * smoothstep(1.0, 0.8, vUv.x) * smoothstep(0.0, 0.25, vUv.y);
        float alpha = edge * (0.28 + 0.16 * (0.5 + 0.5 * swirl));
        gl_FragColor = vec4(uColor * (0.9 + 0.3 * swirl), alpha);
      }
    `,
  });
}
