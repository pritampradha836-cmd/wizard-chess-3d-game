import * as THREE from 'three';

export interface SolidPillar {
  x: number;
  z: number;
  r: number;
  maxY: number;
  isColumn: boolean;
}

export interface ArenaBounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
}

export interface MonumentalArenaHandle {
  group: THREE.Group;
  bounds: ArenaBounds;
  solidPillars: SolidPillar[];
  brazierLights: THREE.PointLight[];
  update: (elapsed: number, moodFactor: number) => void;
  setMood: (mood: 'sanctum' | 'golden' | 'moonlit') => void;
  createEnvironment: (renderer: THREE.WebGLRenderer) => THREE.Texture;
}

/**
 * Generates procedural veined warm travertine / Carrara marble texture + bump map
 * using offscreen 2D Canvas (zero external 404 assets).
 */
function createTravertineTextures(
  maxAniso: number,
  baseHex: string,
  veinHex: string,
  repeatX: number,
  repeatY: number
): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  // Warm travertine base
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  // Subtle horizontal sedimentary stone strata & mineral veining
  for (let i = 0; i < 42; i++) {
    const y = (i / 42) * size;
    const h = 4 + Math.random() * 14;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(255, 248, 232, 0.08)' : 'rgba(62, 50, 38, 0.06)';
    ctx.fillRect(0, y, size, h);

    bCtx.fillStyle = i % 2 === 0 ? 'rgba(215, 215, 215, 0.14)' : 'rgba(45, 45, 45, 0.14)';
    bCtx.fillRect(0, y, size, h * 0.7);
  }

  // Organic diagonal marble veins
  ctx.strokeStyle = veinHex;
  bCtx.strokeStyle = 'rgba(40, 40, 40, 0.28)';
  for (let v = 0; v < 24; v++) {
    ctx.lineWidth = 0.7 + Math.random() * 2.2;
    bCtx.lineWidth = ctx.lineWidth;
    ctx.globalAlpha = 0.08 + Math.random() * 0.14;
    bCtx.globalAlpha = 0.18;

    let x = Math.random() * size;
    let y = Math.random() * size;
    ctx.beginPath();
    bCtx.beginPath();
    ctx.moveTo(x, y);
    bCtx.moveTo(x, y);
    for (let s = 0; s < 10; s++) {
      x += 34 + Math.random() * 38;
      y += (Math.random() - 0.45) * 30;
      ctx.lineTo(x % size, (y + size) % size);
      bCtx.lineTo(x % size, (y + size) % size);
    }
    ctx.stroke();
    bCtx.stroke();
  }
  ctx.globalAlpha = 1;
  bCtx.globalAlpha = 1;

  // Fine stone block ashlar mortar grid
  ctx.strokeStyle = 'rgba(28, 22, 16, 0.24)';
  ctx.lineWidth = 2;
  bCtx.strokeStyle = '#262626';
  bCtx.lineWidth = 3;
  const rows = 4;
  const rowH = size / rows;
  for (let r = 0; r < rows; r++) {
    const y = r * rowH;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(size, y);
    ctx.stroke();
    bCtx.beginPath();
    bCtx.moveTo(0, y);
    bCtx.lineTo(size, y);
    bCtx.stroke();

    const cols = 2;
    const offset = (r % 2) * (size / (cols * 2));
    for (let c = 0; c < cols; c++) {
      const x = (c * (size / cols) + offset) % size;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + rowH);
      ctx.stroke();
      bCtx.beginPath();
      bCtx.moveTo(x, y);
      bCtx.lineTo(x, y + rowH);
      bCtx.stroke();
    }
  }

  // Fine mineral grain speckles
  for (let p = 0; p < 1600; p++) {
    const px = Math.random() * size;
    const py = Math.random() * size;
    const bright = Math.random() > 0.5;
    ctx.fillStyle = bright ? 'rgba(255,250,240,0.08)' : 'rgba(30,24,18,0.08)';
    ctx.fillRect(px, py, 2, 2);
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(repeatX, repeatY);
  map.anisotropy = maxAniso;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(repeatX, repeatY);
  bumpMap.anisotropy = maxAniso;

  return { map, bumpMap };
}

/**
 * Generates radial inlaid marble floor texture for the monumental sanctuary terrace.
 */
function createSanctuaryFloorTexture(maxAniso: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 1024;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  const b = document.createElement('canvas');
  b.width = size;
  b.height = size;
  const bCtx = b.getContext('2d')!;

  const cx = size * 0.5;
  const cy = size * 0.5;

  // Deep limestone & ivory concentric marble floor
  const grad = ctx.createRadialGradient(cx, cy, 40, cx, cy, size * 0.5);
  grad.addColorStop(0.0, '#2a2826');
  grad.addColorStop(0.28, '#3b3732');
  grad.addColorStop(0.55, '#595146');
  grad.addColorStop(0.82, '#474038');
  grad.addColorStop(1.0, '#2a2520');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  bCtx.fillStyle = '#888888';
  bCtx.fillRect(0, 0, size, size);

  // Concentric inlaid brass & marble compass rings
  const rings = [145, 225, 315, 410, 485];
  rings.forEach((rad, i) => {
    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(218, 178, 72, 0.55)' : 'rgba(22, 19, 16, 0.5)';
    ctx.lineWidth = i % 2 === 0 ? 4 : 3;
    ctx.stroke();

    bCtx.beginPath();
    bCtx.arc(cx, cy, rad, 0, Math.PI * 2);
    bCtx.strokeStyle = '#303030';
    bCtx.lineWidth = 4;
    bCtx.stroke();
  });

  // 24 radial stone slab seams & star compass spokes
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const innerR = i % 3 === 0 ? 110 : 145;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * innerR, cy + Math.sin(a) * innerR);
    ctx.lineTo(cx + Math.cos(a) * 498, cy + Math.sin(a) * 498);
    ctx.strokeStyle = i % 3 === 0 ? 'rgba(218, 178, 72, 0.38)' : 'rgba(18, 16, 14, 0.34)';
    ctx.lineWidth = i % 3 === 0 ? 3 : 1.5;
    ctx.stroke();

    bCtx.beginPath();
    bCtx.moveTo(cx + Math.cos(a) * innerR, cy + Math.sin(a) * innerR);
    bCtx.lineTo(cx + Math.cos(a) * 498, cy + Math.sin(a) * 498);
    bCtx.strokeStyle = '#383838';
    bCtx.lineWidth = 2.5;
    bCtx.stroke();
  }

  // Subtle marble patina
  for (let i = 0; i < 2400; i++) {
    const px = Math.random() * size;
    const py = Math.random() * size;
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255, 245, 224, 0.045)' : 'rgba(10, 9, 8, 0.06)';
    ctx.fillRect(px, py, 3, 3);
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAniso;

  const bumpMap = new THREE.CanvasTexture(b);
  bumpMap.anisotropy = maxAniso;

  return { map, bumpMap };
}

/**
 * Builds the Grand Celestial Pantheon / Imperial Acropolis Monumental Arena:
 * An open-air cliffside classical marble sanctuary under a procedural starlit twilight sky,
 * ringed by 12 colossal fluted travertine columns, a continuous carved entablature,
 * twin monumental triumphal arches, celestial bronze obelisks, reflecting water basin,
 * and 4 flickering bronze tripod fire cauldrons.
 */
export function buildMonumentalArena(renderer: THREE.WebGLRenderer): MonumentalArenaHandle {
  const maxAniso = renderer.capabilities.getMaxAnisotropy() || 8;
  const group = new THREE.Group();
  group.name = 'Monumental_Acropolis_Arena';

  // Procedural PBR Materials with high roughness contrast & chiseled surface grain
  const travertine = createTravertineTextures(maxAniso, '#cfc3ae', '#7d6e58', 2, 3);
  const darkMarble = createTravertineTextures(maxAniso, '#22252e', '#464e62', 2, 2);
  const floorTex = createSanctuaryFloorTexture(maxAniso);

  const travertineMat = new THREE.MeshStandardMaterial({
    map: travertine.map,
    bumpMap: travertine.bumpMap,
    bumpScale: 0.035,
    color: 0xd9cebc,
    roughness: 0.72,
    metalness: 0.04,
  });

  const warmPlinthMat = new THREE.MeshStandardMaterial({
    map: travertine.map,
    bumpMap: travertine.bumpMap,
    bumpScale: 0.028,
    color: 0xb7a790,
    roughness: 0.78,
    metalness: 0.04,
  });

  const obsidianAltarMat = new THREE.MeshStandardMaterial({
    map: darkMarble.map,
    bumpMap: darkMarble.bumpMap,
    bumpScale: 0.018,
    color: 0x1a1e28,
    roughness: 0.24,
    metalness: 0.26,
  });

  const brushedGoldMat = new THREE.MeshStandardMaterial({
    color: 0xdcb44a,
    roughness: 0.24,
    metalness: 0.90,
  });

  const antiqueBronzeMat = new THREE.MeshStandardMaterial({
    color: 0x5c4632,
    roughness: 0.42,
    metalness: 0.78,
  });

  const sanctuaryFloorMat = new THREE.MeshStandardMaterial({
    map: floorTex.map,
    bumpMap: floorTex.bumpMap,
    bumpScale: 0.025,
    roughness: 0.52,
    metalness: 0.08,
  });

  // =========================================================================
  // 1. Procedural Twilight / Starlit Celestial Sky Dome (Custom GLSL Shader)
  // =========================================================================
  const skyUniforms = {
    uTime: { value: 0 },
    uZenithColor: { value: new THREE.Color(0x070e22) },
    uMidSkyColor: { value: new THREE.Color(0x16294b) },
    uHorizonColor: { value: new THREE.Color(0xd98a4a) },
    uSunDir: { value: new THREE.Vector3(0.42, 0.20, -0.88).normalize() },
    uStarIntensity: { value: 0.85 },
  };

  const skyMat = new THREE.ShaderMaterial({
    uniforms: skyUniforms,
    side: THREE.BackSide,
    depthWrite: false,
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uZenithColor;
      uniform vec3 uMidSkyColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uSunDir;
      uniform float uStarIntensity;
      varying vec3 vWorldDir;

      float hash31(vec3 p) {
        p = fract(p * vec3(443.897, 441.423, 437.195));
        p += dot(p, p.yzx + 19.19);
        return fract((p.x + p.y) * p.z);
      }

      void main() {
        vec3 dir = normalize(vWorldDir);
        float h = clamp(dir.y, -0.25, 1.0);

        // Smooth atmospheric gradient from horizon glow -> twilight indigo -> cosmic zenith
        float tLow = smoothstep(-0.04, 0.24, h);
        float tHigh = smoothstep(0.18, 0.78, h);
        vec3 col = mix(uHorizonColor, uMidSkyColor, tLow);
        col = mix(col, uZenithColor, tHigh);

        // Warm golden celestial solar/lunar corona near the horizon
        float sunDot = max(0.0, dot(dir, normalize(uSunDir)));
        float sunGlow = pow(sunDot, 7.0) * 0.42 + pow(sunDot, 48.0) * 0.75 + pow(sunDot, 360.0) * 1.4;
        col += vec3(1.0, 0.76, 0.44) * sunGlow;

        // Subtle drifting high-altitude cirrus cloud wisps
        float cloudBand = smoothstep(0.03, 0.22, h) * (1.0 - smoothstep(0.35, 0.72, h));
        float angle = atan(dir.z, dir.x);
        float wisp = sin(angle * 7.0 + uTime * 0.04) * cos(h * 18.0 - uTime * 0.03);
        float wisp2 = sin(angle * 13.0 - uTime * 0.025 + 1.4) * 0.5;
        float cloud = smoothstep(0.25, 0.85, 0.5 + 0.35 * wisp + 0.25 * wisp2) * cloudBand;
        col = mix(col, uHorizonColor * 1.15 + vec3(0.14, 0.10, 0.08), cloud * 0.22);

        // Crisp procedural starfield in the upper vault
        if (h > 0.06 && uStarIntensity > 0.01) {
          vec3 grid = floor(dir * 190.0);
          float rnd = hash31(grid);
          if (rnd > 0.992) {
            float twinkle = 0.65 + 0.35 * sin(uTime * (2.2 + rnd * 4.0) + rnd * 80.0);
            float starMask = smoothstep(0.08, 0.38, h) * twinkle * uStarIntensity;
            vec3 starTint = mix(vec3(0.84, 0.91, 1.0), vec3(1.0, 0.92, 0.76), fract(rnd * 37.0));
            col += starTint * starMask * 1.35;
          }
        }

        // Below horizon deep misty mountain valley fade
        if (dir.y < 0.0) {
          col = mix(col, uZenithColor * 0.65, smoothstep(0.0, -0.22, dir.y));
        }

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(56, 36, 24), skyMat);
  skyDome.renderOrder = -10;
  group.add(skyDome);

  // =========================================================================
  // 2. Natural Outdoor Horizon Perimeter: Distant Mountain Ridge Silhouettes
  //    & Infinite Twilight Sea / Valley Mist (never floating in an empty void)
  // =========================================================================
  const ridgeMat = new THREE.MeshStandardMaterial({
    color: 0x181c28,
    roughness: 0.95,
    metalness: 0.0,
  });

  const ridgeRingGeo = new THREE.CylinderGeometry(44, 48, 12, 64, 4, true);
  const rPos = ridgeRingGeo.attributes.position;
  for (let i = 0; i < rPos.count; i++) {
    const x = rPos.getX(i);
    const y = rPos.getY(i);
    const z = rPos.getZ(i);
    if (y > 0) {
      const ang = Math.atan2(z, x);
      const peak =
        Math.sin(ang * 5.0 + 0.4) * 3.1 +
        Math.cos(ang * 11.0 - 1.2) * 1.8 +
        Math.sin(ang * 19.0) * 0.9;
      rPos.setY(i, Math.max(-1.5, y + peak - 3.6));
    }
  }
  ridgeRingGeo.computeVertexNormals();
  const mountainRing = new THREE.Mesh(ridgeRingGeo, ridgeMat);
  mountainRing.position.y = -2.2;
  group.add(mountainRing);

  // Extended valley/terrace apron beneath the acropolis
  const outerApron = new THREE.Mesh(
    new THREE.CircleGeometry(52, 48),
    new THREE.MeshStandardMaterial({
      color: 0x161923,
      roughness: 0.92,
      metalness: 0.05,
    })
  );
  outerApron.rotation.x = -Math.PI / 2;
  outerApron.position.y = -1.65;
  group.add(outerApron);

  // =========================================================================
  // 3. Animated Celestial Reflecting Water Basin encircling the Sanctuary
  // =========================================================================
  const waterUniforms = {
    uTime: { value: 0 },
    uDeepColor: { value: new THREE.Color(0x0b1628) },
    uGlowColor: { value: new THREE.Color(0xd99248) },
  };
  const waterMat = new THREE.ShaderMaterial({
    uniforms: waterUniforms,
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uDeepColor;
      uniform vec3 uGlowColor;
      varying vec3 vWorldPos;

      void main() {
        float r = length(vWorldPos.xz);
        float ang = atan(vWorldPos.z, vWorldPos.x);
        float rip1 = sin(r * 4.5 - uTime * 1.45 + sin(ang * 6.0) * 0.8);
        float rip2 = cos(vWorldPos.x * 2.8 + vWorldPos.z * 2.4 + uTime * 1.1);
        float shimmer = smoothstep(0.35, 0.98, 0.5 + 0.28 * rip1 + 0.22 * rip2);

        vec3 V = normalize(cameraPosition - vWorldPos);
        float fresnel = pow(1.0 - max(0.0, V.y), 2.8);

        // Warm reflected glow from the 4 tripod fire cauldrons & horizon sun
        vec3 col = mix(uDeepColor, uGlowColor * 0.72, fresnel * 0.65);
        col += uGlowColor * shimmer * (0.22 + fresnel * 0.45);
        gl_FragColor = vec4(col, 0.94);
      }
    `,
    transparent: true,
  });

  const reflectingBasin = new THREE.Mesh(
    new THREE.RingGeometry(11.1, 17.5, 64),
    waterMat
  );
  reflectingBasin.rotation.x = -Math.PI / 2;
  reflectingBasin.position.y = -0.36;
  group.add(reflectingBasin);

  // Outer carved stone parapet rim enclosing the reflecting pool
  const outerRim = new THREE.Mesh(
    new THREE.TorusGeometry(17.55, 0.34, 10, 64),
    warmPlinthMat
  );
  outerRim.rotation.x = Math.PI / 2;
  outerRim.position.y = -0.22;
  group.add(outerRim);

  // =========================================================================
  // 4. Stepped Monumental Stylobate & Grand Sanctuary Floor
  // =========================================================================
  const stepLevels = [
    { radius: 11.4, height: 0.24, y: -0.44, mat: warmPlinthMat },
    { radius: 10.65, height: 0.22, y: -0.21, mat: travertineMat },
    { radius: 9.85, height: 0.20, y: 0.0, mat: sanctuaryFloorMat },
  ];
  for (const s of stepLevels) {
    const disc = new THREE.Mesh(
      new THREE.CylinderGeometry(s.radius, s.radius + 0.14, s.height, 64),
      s.mat
    );
    disc.position.y = s.y - s.height * 0.5;
    disc.receiveShadow = true;
    group.add(disc);
  }

  // Inlaid golden meridian ring flush on the terrace
  const floorGoldRing = new THREE.Mesh(
    new THREE.RingGeometry(4.48, 4.62, 64),
    brushedGoldMat
  );
  floorGoldRing.rotation.x = -Math.PI / 2;
  floorGoldRing.position.y = 0.008;
  group.add(floorGoldRing);

  const outerGoldRing = new THREE.Mesh(
    new THREE.RingGeometry(7.72, 7.86, 64),
    brushedGoldMat
  );
  outerGoldRing.rotation.x = -Math.PI / 2;
  outerGoldRing.position.y = 0.008;
  group.add(outerGoldRing);

  // =========================================================================
  // 5. Central Monumental Chess Altar (Exact height match: top slab at y=0.722,
  //    supporting the existing chessboard at BOARD_SURFACE_Y = 0.775)
  // =========================================================================
  const altarGroup = new THREE.Group();
  // Broad marble plinth step
  const altarStep1 = new THREE.Mesh(
    new THREE.BoxGeometry(4.76, 0.16, 4.56),
    warmPlinthMat
  );
  altarStep1.position.y = 0.08;
  altarStep1.receiveShadow = true;
  altarGroup.add(altarStep1);

  // Recessed sculpted dark marble pedestal core
  const altarCore = new THREE.Mesh(
    new THREE.BoxGeometry(3.86, 0.44, 3.68),
    obsidianAltarMat
  );
  altarCore.position.y = 0.38;
  altarCore.castShadow = true;
  altarCore.receiveShadow = true;
  altarGroup.add(altarCore);

  // 4 sculpted corner bronze relief pilasters on the altar
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const pilaster = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.46, 0.28),
        antiqueBronzeMat
      );
      pilaster.position.set(sx * 1.88, 0.39, sz * 1.78);
      altarGroup.add(pilaster);

      const capGold = new THREE.Mesh(
        new THREE.BoxGeometry(0.34, 0.05, 0.34),
        brushedGoldMat
      );
      capGold.position.set(sx * 1.88, 0.62, sz * 1.78);
      altarGroup.add(capGold);
    }
  }

  // Polished obsidian top altar slab (top surface precisely at y = 0.722)
  const altarTopSlab = new THREE.Mesh(
    new THREE.BoxGeometry(4.40, 0.124, 4.20),
    obsidianAltarMat
  );
  altarTopSlab.position.y = 0.722 - 0.062;
  altarTopSlab.castShadow = true;
  altarTopSlab.receiveShadow = true;
  altarGroup.add(altarTopSlab);

  // Golden inlaid border molding around the altar perimeter
  const altarBevel = new THREE.Mesh(
    new THREE.BoxGeometry(4.46, 0.024, 4.26),
    brushedGoldMat
  );
  altarBevel.position.y = 0.606;
  altarGroup.add(altarBevel);

  group.add(altarGroup);

  // =========================================================================
  // 6. Colossal Peristyle Colonnade (12 Multi-Part Fluted Classical Columns
  //    + Circular Entablature Ring & Carved Coffered Architrave Overhead)
  // =========================================================================
  const solidPillars: SolidPillar[] = [];
  const colonnadeRadius = 8.45;
  const columnHeight = 7.4;

  // Shared multi-part geometries for all 12 classical columns
  const plinthGeo = new THREE.BoxGeometry(1.16, 0.34, 1.16);
  const baseTorusGeo = new THREE.TorusGeometry(0.46, 0.10, 10, 24);
  const shaftGeo = new THREE.CylinderGeometry(0.36, 0.43, columnHeight - 1.15, 20);
  const neckRingGeo = new THREE.TorusGeometry(0.39, 0.055, 8, 20);
  const echinusGeo = new THREE.CylinderGeometry(0.56, 0.37, 0.34, 20);
  const abacusGeo = new THREE.BoxGeometry(1.22, 0.22, 1.22);
  const goldCollarGeo = new THREE.TorusGeometry(0.41, 0.032, 8, 20);

  const numColumns = 12;
  for (let i = 0; i < numColumns; i++) {
    // Offset by 15 degrees so the North & South ceremonial axes (z = ±8.45) remain grand open portals!
    const angle = ((i + 0.5) / numColumns) * Math.PI * 2;
    const cx = Math.cos(angle) * colonnadeRadius;
    const cz = Math.sin(angle) * colonnadeRadius;

    const colGroup = new THREE.Group();
    colGroup.position.set(cx, 0, cz);
    colGroup.rotation.y = -angle;

    const plinth = new THREE.Mesh(plinthGeo, warmPlinthMat);
    plinth.position.y = 0.17;
    plinth.receiveShadow = true;
    colGroup.add(plinth);

    const baseTorus = new THREE.Mesh(baseTorusGeo, travertineMat);
    baseTorus.rotation.x = Math.PI / 2;
    baseTorus.position.y = 0.42;
    colGroup.add(baseTorus);

    const shaft = new THREE.Mesh(shaftGeo, travertineMat);
    shaft.position.y = 0.46 + (columnHeight - 1.15) * 0.5;
    shaft.receiveShadow = true;
    colGroup.add(shaft);

    const goldCollar = new THREE.Mesh(goldCollarGeo, brushedGoldMat);
    goldCollar.rotation.x = Math.PI / 2;
    goldCollar.position.y = columnHeight - 0.78;
    colGroup.add(goldCollar);

    const neck = new THREE.Mesh(neckRingGeo, travertineMat);
    neck.rotation.x = Math.PI / 2;
    neck.position.y = columnHeight - 0.66;
    colGroup.add(neck);

    const echinus = new THREE.Mesh(echinusGeo, travertineMat);
    echinus.position.y = columnHeight - 0.44;
    colGroup.add(echinus);

    const abacus = new THREE.Mesh(abacusGeo, warmPlinthMat);
    abacus.position.y = columnHeight - 0.15;
    colGroup.add(abacus);

    group.add(colGroup);

    solidPillars.push({
      x: cx,
      z: cz,
      r: 0.92,
      maxY: columnHeight + 1.8,
      isColumn: true,
    });
  }

  // Continuous Monumental Circular Entablature, Frieze & Golden Cornice Ring
  const architrave = new THREE.Mesh(
    new THREE.TorusGeometry(colonnadeRadius, 0.52, 10, 64),
    travertineMat
  );
  architrave.rotation.x = Math.PI / 2;
  architrave.scale.set(1, 1, 1.35);
  architrave.position.y = columnHeight + 0.34;
  group.add(architrave);

  const goldFriezeBand = new THREE.Mesh(
    new THREE.TorusGeometry(colonnadeRadius - 0.44, 0.08, 8, 64),
    brushedGoldMat
  );
  goldFriezeBand.rotation.x = Math.PI / 2;
  goldFriezeBand.position.y = columnHeight + 0.42;
  group.add(goldFriezeBand);

  const upperCornice = new THREE.Mesh(
    new THREE.TorusGeometry(colonnadeRadius, 0.64, 8, 64),
    warmPlinthMat
  );
  upperCornice.rotation.x = Math.PI / 2;
  upperCornice.scale.set(1, 1, 0.48);
  upperCornice.position.y = columnHeight + 0.96;
  group.add(upperCornice);

  // =========================================================================
  // 7. Twin Grand Triumphal Arch Pylons & Celestial Obelisks (North & South)
  // =========================================================================
  function createMonumentalTriumphalGate(zPos: number): THREE.Group {
    const gate = new THREE.Group();
    gate.position.set(0, -0.22, zPos);

    // Twin massive stepped piers flanking the ceremonial axis
    for (const side of [-1, 1]) {
      const pier = new THREE.Group();
      pier.position.set(side * 3.1, 0, 0);

      const base = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.7, 2.1), warmPlinthMat);
      base.position.y = 0.35;
      pier.add(base);

      const body = new THREE.Mesh(new THREE.BoxGeometry(1.65, 6.8, 1.65), travertineMat);
      body.position.y = 4.1;
      pier.add(body);

      const goldInset = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.14, 1.72), brushedGoldMat);
      goldInset.position.y = 6.95;
      pier.add(goldInset);

      const cap = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.45, 2.05), warmPlinthMat);
      cap.position.y = 7.65;
      pier.add(cap);

      // Tapered Obelisk Pinnacle crowned with a golden pyramidion
      const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.56, 3.2, 4), travertineMat);
      spire.rotation.y = Math.PI / 4;
      spire.position.y = 9.45;
      pier.add(spire);

      const pyramidion = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.62, 4), brushedGoldMat);
      pyramidion.rotation.y = Math.PI / 4;
      pyramidion.position.y = 11.35;
      pier.add(pyramidion);

      gate.add(pier);
    }

    // Grand semi-circular stone arch spanning between the twin piers
    const archCurve = new THREE.TorusGeometry(3.1, 0.58, 10, 32, Math.PI);
    const archMesh = new THREE.Mesh(archCurve, travertineMat);
    archMesh.position.y = 6.45;
    gate.add(archMesh);

    const archGoldTrim = new THREE.Mesh(
      new THREE.TorusGeometry(2.58, 0.08, 8, 32, Math.PI),
      brushedGoldMat
    );
    archGoldTrim.position.y = 6.45;
    gate.add(archGoldTrim);

    // Crown attic entablature above the arch
    const attic = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.85, 1.55), warmPlinthMat);
    attic.position.y = 9.85;
    gate.add(attic);

    // Central celestial astrolabe medallion atop the gate
    const haloRing = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.09, 10, 32), brushedGoldMat);
    haloRing.position.y = 11.45;
    gate.add(haloRing);

    const innerRing = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.06, 8, 24), brushedGoldMat);
    innerRing.position.y = 11.45;
    innerRing.rotation.y = Math.PI / 4;
    gate.add(innerRing);

    return gate;
  }

  group.add(createMonumentalTriumphalGate(-13.8));
  group.add(createMonumentalTriumphalGate(13.8));

  // Flanking ceremonial granite causeway bridges over the reflecting basin
  for (const zSign of [-1, 1]) {
    const bridge = new THREE.Mesh(
      new THREE.BoxGeometry(4.2, 0.28, 7.2),
      warmPlinthMat
    );
    bridge.position.set(0, -0.26, zSign * 14.1);
    group.add(bridge);
  }

  // =========================================================================
  // 8. Four Ornate Bronze Tripod Fire Cauldrons with Living GLSL Flames
  // =========================================================================
  const brazierLights: THREE.PointLight[] = [];
  const flameUniformsList: Array<{ uTime: { value: number } }> = [];

  const cauldronFlameVertex = `
    uniform float uTime;
    uniform float uSeed;
    varying float vH;
    varying vec3 vNormal;
    varying vec3 vWorldPos;

    void main() {
      vec3 p = position;
      vH = clamp((p.y + 0.55) / 1.1, 0.0, 1.0);
      float sway = pow(vH, 1.25);
      p.x += sin(uTime * 6.2 + p.y * 5.0 + uSeed) * 0.09 * sway;
      p.z += cos(uTime * 5.5 + p.y * 4.7 - uSeed) * 0.09 * sway;
      p.y += sin(uTime * 7.8 + uSeed) * 0.06 * sway;
      vec4 wp = modelMatrix * vec4(p, 1.0);
      vWorldPos = wp.xyz;
      vNormal = normalize(mat3(modelMatrix) * normal);
      gl_Position = projectionMatrix * viewMatrix * wp;
    }
  `;

  const cauldronFlameFragment = `
    uniform float uTime;
    uniform float uSeed;
    varying float vH;
    varying vec3 vNormal;
    varying vec3 vWorldPos;

    void main() {
      vec3 V = normalize(cameraPosition - vWorldPos);
      float facing = pow(clamp(abs(dot(normalize(vNormal), V)), 0.0, 1.0), 1.6);
      float flicker = 0.8 + 0.2 * sin(uTime * 9.5 + vH * 8.0 + uSeed);
      vec3 core = vec3(1.0, 0.94, 0.64);
      vec3 mid = vec3(1.0, 0.52, 0.10);
      vec3 tip = vec3(0.92, 0.18, 0.02);
      vec3 col = mix(core, mid, smoothstep(0.05, 0.52, vH));
      col = mix(col, tip, smoothstep(0.48, 0.95, vH));
      float alpha = (1.0 - smoothstep(0.55, 1.0, vH)) * smoothstep(0.0, 0.12, vH) * facing * flicker;
      if (alpha < 0.01) discard;
      gl_FragColor = vec4(col * 1.9, alpha * 0.88);
    }
  `;

  const tripodCoords: Array<[number, number, number]> = [
    [-4.35, 0, -4.35],
    [4.35, 0, -4.35],
    [-4.35, 0, 4.35],
    [4.35, 0, 4.35],
  ];

  tripodCoords.forEach(([tx, ty, tz], idx) => {
    const tripod = new THREE.Group();
    tripod.position.set(tx, ty, tz);

    // Stepped stone pedestal base
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.58, 0.42, 12), warmPlinthMat);
    ped.position.y = 0.21;
    tripod.add(ped);

    // 3 sculpted bronze tripod legs
    for (let leg = 0; leg < 3; leg++) {
      const a = (leg / 3) * Math.PI * 2;
      const strut = new THREE.Mesh(
        new THREE.CylinderGeometry(0.045, 0.065, 1.02, 8),
        antiqueBronzeMat
      );
      strut.position.set(Math.cos(a) * 0.24, 0.84, Math.sin(a) * 0.24);
      strut.rotation.z = Math.cos(a) * 0.14;
      strut.rotation.x = -Math.sin(a) * 0.14;
      tripod.add(strut);
    }

    // Bronze brazier bowl + golden rim
    const bowl = new THREE.Mesh(
      new THREE.CylinderGeometry(0.48, 0.26, 0.34, 18),
      antiqueBronzeMat
    );
    bowl.position.y = 1.32;
    tripod.add(bowl);

    const bowlRim = new THREE.Mesh(
      new THREE.TorusGeometry(0.48, 0.045, 8, 24),
      brushedGoldMat
    );
    bowlRim.rotation.x = Math.PI / 2;
    bowlRim.position.y = 1.48;
    tripod.add(bowlRim);

    // Glowing coal mound
    const coals = new THREE.Mesh(
      new THREE.SphereGeometry(0.38, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5),
      new THREE.MeshStandardMaterial({
        color: 0x220c04,
        emissive: 0xff5a12,
        emissiveIntensity: 2.2,
        roughness: 0.9,
      })
    );
    coals.position.y = 1.40;
    tripod.add(coals);

    // Layered GLSL flames
    const uTime = { value: 0 };
    flameUniformsList.push({ uTime });
    const fMat = new THREE.ShaderMaterial({
      uniforms: { uTime, uSeed: { value: idx * 2.35 } },
      vertexShader: cauldronFlameVertex,
      fragmentShader: cauldronFlameFragment,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });

    const outerFlame = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.05, 14, 8, true), fMat);
    outerFlame.position.y = 1.98;
    tripod.add(outerFlame);

    const innerFlame = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.78, 12, 6, true), fMat);
    innerFlame.position.y = 1.88;
    innerFlame.rotation.y = 1.1;
    tripod.add(innerFlame);

    // Warm flickering firelight (2 primary opposite point lights keep light count lean)
    if (idx === 0 || idx === 3) {
      const pLight = new THREE.PointLight(0xff9b44, 4.4, 18.5, 1.35);
      pLight.position.set(tx, 2.05, tz);
      pLight.userData.baseIntensity = 4.4;
      group.add(pLight);
      brazierLights.push(pLight);
    }

    group.add(tripod);

    solidPillars.push({
      x: tx,
      z: tz,
      r: 0.72,
      maxY: 2.3,
      isColumn: false,
    });
  });

  // =========================================================================
  // 9. Mood Presets & Custom PMREM Environment Map for the Open Acropolis
  // =========================================================================
  function setMood(mood: 'sanctum' | 'golden' | 'moonlit'): void {
    if (mood === 'golden') {
      skyUniforms.uZenithColor.value.set(0x162448);
      skyUniforms.uMidSkyColor.value.set(0x4b4a78);
      skyUniforms.uHorizonColor.value.set(0xf5a255);
      skyUniforms.uStarIntensity.value = 0.25;
      waterUniforms.uDeepColor.value.set(0x14223a);
      waterUniforms.uGlowColor.value.set(0xf5a852);
    } else if (mood === 'moonlit') {
      skyUniforms.uZenithColor.value.set(0x040814);
      skyUniforms.uMidSkyColor.value.set(0x0c1a36);
      skyUniforms.uHorizonColor.value.set(0x3a6499);
      skyUniforms.uStarIntensity.value = 1.25;
      waterUniforms.uDeepColor.value.set(0x061022);
      waterUniforms.uGlowColor.value.set(0x7cb6ff);
    } else {
      // 'sanctum' — regal twilight indigo & warm gilded sunset horizon
      skyUniforms.uZenithColor.value.set(0x070e22);
      skyUniforms.uMidSkyColor.value.set(0x16294b);
      skyUniforms.uHorizonColor.value.set(0xd98a4a);
      skyUniforms.uStarIntensity.value = 0.85;
      waterUniforms.uDeepColor.value.set(0x0b1628);
      waterUniforms.uGlowColor.value.set(0xd99248);
    }
  }

  function createEnvironment(glRenderer: THREE.WebGLRenderer): THREE.Texture {
    const pmremGen = new THREE.PMREMGenerator(glRenderer);
    pmremGen.compileEquirectangularShader();
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0x182136);
    const boxGeo = new THREE.BoxGeometry(1, 1, 1);
    const addPanel = (colorHex: number, intensity: number, pos: [number, number, number], scl: [number, number, number]) => {
      const mat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(colorHex).multiplyScalar(intensity),
      });
      const m = new THREE.Mesh(boxGeo, mat);
      m.position.fromArray(pos);
      m.scale.fromArray(scl);
      envScene.add(m);
    };
    // Open twilight sky zenith & golden horizon reflection panels
    addPanel(0x9bc0ff, 2.2, [0, 11, 0], [18, 1, 18]);
    addPanel(0xffbe74, 3.0, [8, 3.5, -14], [14, 4, 2]);
    addPanel(0x88aae8, 1.9, [-12, 5, 10], [12, 4, 2]);
    addPanel(0xff9438, 2.8, [-5, 2.0, -5], [2.5, 2.5, 2.5]);
    addPanel(0xff9438, 2.8, [5, 2.0, 5], [2.5, 2.5, 2.5]);
    addPanel(0x6d6150, 1.1, [0, -4.5, 0], [20, 1, 20]);

    const tex = pmremGen.fromScene(envScene, 0.04).texture;
    boxGeo.dispose();
    pmremGen.dispose();
    return tex;
  }

  function update(elapsed: number, _moodFactor: number): void {
    skyUniforms.uTime.value = elapsed;
    waterUniforms.uTime.value = elapsed;
    for (let i = 0; i < flameUniformsList.length; i++) {
      flameUniformsList[i].uTime.value = elapsed;
    }
    for (let i = 0; i < brazierLights.length; i++) {
      const baseInt = brazierLights[i].userData.baseIntensity || 4.4;
      brazierLights[i].intensity =
        baseInt +
        Math.sin(elapsed * 5.8 + i * 2.1) * 0.34 +
        Math.cos(elapsed * 9.4 + i) * 0.18;
    }
  }

  const bounds: ArenaBounds = {
    minX: -15.5,
    maxX: 15.5,
    minY: 0.38,
    maxY: 13.5,
    minZ: -17.5,
    maxZ: 17.5,
  };

  group.visible = false;

  return {
    group,
    bounds,
    solidPillars,
    brazierLights,
    update,
    setMood,
    createEnvironment,
  };
}
