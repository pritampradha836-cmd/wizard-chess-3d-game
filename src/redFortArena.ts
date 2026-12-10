import * as THREE from 'three';
import type { ArenaBounds, MonumentalArenaHandle, SolidPillar } from './monumentalArena';

/**
 * Generates procedural Delhi Red Sandstone ashlar masonry texture + bump map
 * for the Red Fort (Lal Qila) ramparts, bastions, and arches.
 */
function createRedSandstoneTextures(
  maxAniso: number,
  repeatX: number,
  repeatY: number
): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  const b = document.createElement('canvas');
  b.width = size;
  b.height = size;
  const bCtx = b.getContext('2d')!;

  // Rich Indian Lal Qila red sandstone base
  ctx.fillStyle = '#8b3a2b';
  ctx.fillRect(0, 0, size, size);

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  // Subtle horizontal sedimentary sandstone bands
  for (let i = 0; i < 48; i++) {
    const y = (i / 48) * size;
    const h = 3 + Math.random() * 10;
    const tone = i % 3 === 0 ? 'rgba(182, 88, 62, 0.14)' : 'rgba(66, 22, 16, 0.12)';
    ctx.fillStyle = tone;
    ctx.fillRect(0, y, size, h);
    bCtx.fillStyle = i % 2 === 0 ? 'rgba(205,205,205,0.12)' : 'rgba(55,55,55,0.12)';
    bCtx.fillRect(0, y, size, h * 0.7);
  }

  // Carved sandstone block ashlar courses with slight tonal variation per stone
  const rows = 8;
  const rowH = size / rows;
  const palette = ['#8f3c2d', '#7f3225', '#994333', '#863628', '#a14b38'];
  for (let r = 0; r < rows; r++) {
    const y = r * rowH;
    const cols = 4;
    const colW = size / cols;
    const offset = (r % 2) * (colW * 0.5);
    for (let col = -1; col <= cols; col++) {
      const x = col * colW + offset;
      ctx.fillStyle = palette[(r * 3 + col + 8) % palette.length];
      ctx.globalAlpha = 0.42;
      ctx.fillRect(x + 2, y + 2, colW - 4, rowH - 4);
      ctx.globalAlpha = 1;

      // Subtle bevel highlight on top edge of stone block
      ctx.fillStyle = 'rgba(235, 164, 128, 0.11)';
      ctx.fillRect(x + 2, y + 2, colW - 4, 3);
    }

    // Horizontal mortar seam
    ctx.fillStyle = 'rgba(42, 15, 10, 0.48)';
    ctx.fillRect(0, y, size, 2);
    bCtx.fillStyle = '#252525';
    bCtx.fillRect(0, y, size, 3);

    // Vertical mortar seams
    for (let col = 0; col < cols; col++) {
      const x = (col * colW + offset) % size;
      ctx.fillRect(x, y, 2, rowH);
      bCtx.fillRect(x, y, 3, rowH);
    }
  }

  // Natural sandstone mineral speckles
  for (let i = 0; i < 1800; i++) {
    const px = Math.random() * size;
    const py = Math.random() * size;
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(232,162,130,0.08)' : 'rgba(38,12,8,0.10)';
    ctx.fillRect(px, py, 2, 2);
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(repeatX, repeatY);
  map.anisotropy = maxAniso;

  const bumpMap = new THREE.CanvasTexture(b);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(repeatX, repeatY);
  bumpMap.anisotropy = maxAniso;

  return { map, bumpMap };
}

/**
 * Generates ornate Mughal courtyard floor texture: inlaid red sandstone & Makrana marble
 * geometric star/octagonal charbagh tiles.
 */
function createMughalCourtyardFloorTexture(maxAniso: number): {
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

  // Warm terracotta sandstone base
  ctx.fillStyle = '#6f3227';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#848484';
  bCtx.fillRect(0, 0, size, size);

  const cells = 8;
  const step = size / cells;
  for (let r = 0; r < cells; r++) {
    for (let col = 0; col < cells; col++) {
      const cx = col * step + step * 0.5;
      const cy = r * step + step * 0.5;

      // Recessed sandstone tile
      ctx.fillStyle = (r + col) % 2 === 0 ? '#7b382b' : '#6a2e23';
      ctx.fillRect(col * step + 3, r * step + 3, step - 6, step - 6);

      // Makrana white marble inlaid border
      ctx.strokeStyle = 'rgba(235, 224, 204, 0.45)';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(col * step + 8, r * step + 8, step - 16, step - 16);

      // 8-pointed Mughal Rub el Hizb lotus star inlay
      ctx.save();
      ctx.translate(cx, cy);
      ctx.strokeStyle = 'rgba(218, 178, 86, 0.46)';
      ctx.lineWidth = 2;
      const s = step * 0.26;
      ctx.strokeRect(-s, -s, s * 2, s * 2);
      ctx.rotate(Math.PI / 4);
      ctx.strokeRect(-s, -s, s * 2, s * 2);

      // Small central ivory medallion
      ctx.fillStyle = 'rgba(240, 232, 214, 0.35)';
      ctx.beginPath();
      ctx.arc(0, 0, step * 0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Grout lines in bump map
      bCtx.strokeStyle = '#2d2d2d';
      bCtx.lineWidth = 4;
      bCtx.strokeRect(col * step + 1, r * step + 1, step - 2, step - 2);
    }
  }

  for (let i = 0; i < 2200; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,230,200,0.04)' : 'rgba(20,8,6,0.06)';
    ctx.fillRect(Math.random() * size, Math.random() * size, 3, 3);
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3, 3);
  map.anisotropy = maxAniso;

  const bumpMap = new THREE.CanvasTexture(b);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(3, 3);
  bumpMap.anisotropy = maxAniso;

  return { map, bumpMap };
}

/**
 * Builds an authentic Mughal lotus onion dome using LatheGeometry.
 */
function createOnionDomeGeometry(radius: number, height: number): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [];
  const steps = 18;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    // Slight inward drum base -> bulbous lower belly -> graceful pointed ogee tip
    let r: number;
    if (t < 0.14) {
      r = radius * (0.76 + (t / 0.14) * 0.20);
    } else if (t < 0.45) {
      const u = (t - 0.14) / 0.31;
      r = radius * (0.96 + Math.sin(u * Math.PI * 0.5) * 0.08);
    } else {
      const u = (t - 0.45) / 0.55;
      r = radius * 1.04 * Math.pow(1 - u, 1.55);
    }
    pts.push(new THREE.Vector2(Math.max(0.002, r), t * height));
  }
  return new THREE.LatheGeometry(pts, 24);
}

/**
 * Builds the Indian Monumental Red Fort (Lal Qila) 3D Chess Arena:
 * - Monumental Lahori Gate North facade with twin octagonal bastions, grand arched pishtaq,
 *   row of 7 white Makrana marble chhatri pavilions, and animated ceremonial waving flag.
 * - Diwan-i-Aam arched royal pavilion on the South axis.
 * - Fortified red sandstone rampart walls with crenellated merlons (InstancedMesh).
 * - Charbagh Mughal gardens with animated turquoise reflecting canals, marble lotus fountains,
 *   and cypress groves (InstancedMesh).
 * - Central Mughal sandstone & inlaid white marble chess altar precisely aligned to y = 0.722.
 * - 4 flickering ornate brass Mughal Mashaal fire torches.
 */
export function buildRedFortArena(renderer: THREE.WebGLRenderer): MonumentalArenaHandle {
  const maxAniso = renderer.capabilities.getMaxAnisotropy() || 8;
  const group = new THREE.Group();
  group.name = 'Red_Fort_Monument_Arena';

  const sandstoneWallTex = createRedSandstoneTextures(maxAniso, 3, 2);
  const sandstoneTowerTex = createRedSandstoneTextures(maxAniso, 2, 3);
  const courtyardFloorTex = createMughalCourtyardFloorTexture(maxAniso);

  const redSandstoneMat = new THREE.MeshStandardMaterial({
    map: sandstoneWallTex.map,
    bumpMap: sandstoneWallTex.bumpMap,
    bumpScale: 0.04,
    color: 0xc2614b,
    roughness: 0.78,
    metalness: 0.04,
  });

  const deepSandstoneMat = new THREE.MeshStandardMaterial({
    map: sandstoneTowerTex.map,
    bumpMap: sandstoneTowerTex.bumpMap,
    bumpScale: 0.038,
    color: 0x9b4434,
    roughness: 0.82,
    metalness: 0.04,
  });

  const makranaMarbleMat = new THREE.MeshStandardMaterial({
    color: 0xf0e7d8,
    roughness: 0.34,
    metalness: 0.06,
  });

  const brassGoldMat = new THREE.MeshStandardMaterial({
    color: 0xe3b84c,
    roughness: 0.24,
    metalness: 0.90,
  });

  const bronzeMat = new THREE.MeshStandardMaterial({
    color: 0x5d4129,
    roughness: 0.42,
    metalness: 0.76,
  });

  const darkArchRecessMat = new THREE.MeshStandardMaterial({
    color: 0x26120e,
    roughness: 0.92,
    metalness: 0.04,
  });

  const courtyardFloorMat = new THREE.MeshStandardMaterial({
    map: courtyardFloorTex.map,
    bumpMap: courtyardFloorTex.bumpMap,
    bumpScale: 0.024,
    roughness: 0.60,
    metalness: 0.06,
  });

  const lawnMat = new THREE.MeshStandardMaterial({
    color: 0x2c5634,
    roughness: 0.88,
    metalness: 0.02,
  });

  // =========================================================================
  // 1. Warm Indian Sunset / Royal Dusk Sky Dome (Custom GLSL Shader)
  // =========================================================================
  const skyUniforms = {
    uTime: { value: 0 },
    uZenithColor: { value: new THREE.Color(0x161433) },
    uMidSkyColor: { value: new THREE.Color(0x6e3748) },
    uHorizonColor: { value: new THREE.Color(0xf0934b) },
    uSunDir: { value: new THREE.Vector3(-0.36, 0.19, -0.91).normalize() },
    uStarIntensity: { value: 0.42 },
  };

  const skyMat = new THREE.ShaderMaterial({
    uniforms: skyUniforms,
    side: THREE.BackSide,
    depthWrite: false,
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uZenithColor;
      uniform vec3 uMidSkyColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uSunDir;
      uniform float uStarIntensity;
      varying vec3 vDir;

      float hash31(vec3 p) {
        p = fract(p * vec3(443.897, 441.423, 437.195));
        p += dot(p, p.yzx + 19.19);
        return fract((p.x + p.y) * p.z);
      }

      void main() {
        vec3 dir = normalize(vDir);
        float h = clamp(dir.y, -0.25, 1.0);
        float tLow = smoothstep(-0.04, 0.24, h);
        float tHigh = smoothstep(0.18, 0.78, h);
        vec3 col = mix(uHorizonColor, uMidSkyColor, tLow);
        col = mix(col, uZenithColor, tHigh);

        float sunDot = max(0.0, dot(dir, normalize(uSunDir)));
        float sunGlow = pow(sunDot, 6.0) * 0.45 + pow(sunDot, 42.0) * 0.75 + pow(sunDot, 280.0) * 1.4;
        col += vec3(1.0, 0.78, 0.42) * sunGlow;

        float cloudBand = smoothstep(0.04, 0.25, h) * (1.0 - smoothstep(0.36, 0.70, h));
        float ang = atan(dir.z, dir.x);
        float wisp = sin(ang * 6.0 + uTime * 0.03) * cos(h * 16.0 - uTime * 0.02);
        float cloud = smoothstep(0.2, 0.85, 0.52 + 0.36 * wisp) * cloudBand;
        col = mix(col, uHorizonColor * 1.15 + vec3(0.15, 0.08, 0.05), cloud * 0.24);

        if (h > 0.10 && uStarIntensity > 0.01) {
          vec3 grid = floor(dir * 185.0);
          float rnd = hash31(grid);
          if (rnd > 0.992) {
            float tw = 0.65 + 0.35 * sin(uTime * 2.4 + rnd * 90.0);
            col += vec3(1.0, 0.94, 0.82) * smoothstep(0.10, 0.42, h) * tw * uStarIntensity;
          }
        }
        if (dir.y < 0.0) {
          col = mix(col, uZenithColor * 0.6, smoothstep(0.0, -0.22, dir.y));
        }
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(58, 36, 24), skyMat);
  skyDome.renderOrder = -10;
  group.add(skyDome);

  // Extended Delhi sandstone & Yamuna horizon apron (never floating in void)
  const outerGround = new THREE.Mesh(
    new THREE.CircleGeometry(54, 48),
    new THREE.MeshStandardMaterial({ color: 0x3b221a, roughness: 0.94, metalness: 0.02 })
  );
  outerGround.rotation.x = -Math.PI / 2;
  outerGround.position.y = -0.35;
  group.add(outerGround);

  // Distant Mughal domes & horizon skyline silhouette ring
  const horizonRingGeo = new THREE.CylinderGeometry(45, 48, 8, 56, 3, true);
  const hPos = horizonRingGeo.attributes.position;
  for (let i = 0; i < hPos.count; i++) {
    const y = hPos.getY(i);
    if (y > 0) {
      const ang = Math.atan2(hPos.getZ(i), hPos.getX(i));
      const bump = Math.sin(ang * 8) * 1.4 + Math.cos(ang * 15) * 0.9;
      hPos.setY(i, y + bump - 2.2);
    }
  }
  horizonRingGeo.computeVertexNormals();
  const horizonRing = new THREE.Mesh(
    horizonRingGeo,
    new THREE.MeshStandardMaterial({ color: 0x2a1816, roughness: 0.95 })
  );
  horizonRing.position.y = -0.8;
  group.add(horizonRing);

  // =========================================================================
  // 2. Royal Courtyard Terrace, Charbagh Lawns & Animated Reflecting Canals
  // =========================================================================
  const courtyardBase = new THREE.Mesh(
    new THREE.BoxGeometry(26.5, 0.36, 29.0),
    courtyardFloorMat
  );
  courtyardBase.position.y = -0.18;
  courtyardBase.receiveShadow = true;
  group.add(courtyardBase);

  // 4 Quadrant Mughal Charbagh emerald lawns bordered by white Makrana marble curbs
  const lawnCoords: Array<[number, number]> = [
    [-7.6, -7.2],
    [7.6, -7.2],
    [-7.6, 7.2],
    [7.6, 7.2],
  ];
  for (const [lx, lz] of lawnCoords) {
    const curb = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.14, 6.2), makranaMarbleMat);
    curb.position.set(lx, 0.07, lz);
    curb.receiveShadow = true;
    group.add(curb);

    const grass = new THREE.Mesh(new THREE.BoxGeometry(5.1, 0.16, 5.7), lawnMat);
    grass.position.set(lx, 0.085, lz);
    grass.receiveShadow = true;
    group.add(grass);
  }

  // Animated Mughal Reflecting Water Channels (North, South, East, West cross-axial canals)
  const waterUniforms = {
    uTime: { value: 0 },
    uDeepColor: { value: new THREE.Color(0x0f3b4d) },
    uGlowColor: { value: new THREE.Color(0xf0a65a) },
  };
  const canalWaterMat = new THREE.ShaderMaterial({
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
        float rip = sin(vWorldPos.z * 5.2 - uTime * 2.0) * 0.5 + cos(vWorldPos.x * 5.8 + uTime * 1.6) * 0.5;
        vec3 V = normalize(cameraPosition - vWorldPos);
        float fresnel = pow(1.0 - max(0.0, V.y), 2.5);
        vec3 col = mix(uDeepColor, uGlowColor * 0.78, fresnel * 0.58);
        col += uGlowColor * smoothstep(0.25, 0.95, 0.5 + rip * 0.45) * 0.28;
        gl_FragColor = vec4(col, 0.94);
      }
    `,
    transparent: true,
  });

  // North & South axial marble-rimmed reflecting channels
  for (const zSign of [-1, 1]) {
    const rim = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.14, 7.6), makranaMarbleMat);
    rim.position.set(0, 0.06, zSign * 7.6);
    group.add(rim);

    const water = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 7.1), canalWaterMat);
    water.rotation.x = -Math.PI / 2;
    water.position.set(0, 0.14, zSign * 7.6);
    group.add(water);

    // 2 sculpted white marble lotus fountain jets along each canal
    for (const fz of [zSign * 5.6, zSign * 9.2]) {
      const jetBase = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.28, 0.26, 12),
        makranaMarbleMat
      );
      jetBase.position.set(0, 0.24, fz);
      group.add(jetBase);
      const finial = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), brassGoldMat);
      finial.position.set(0, 0.42, fz);
      group.add(finial);
    }
  }

  // East & West transverse marble-rimmed canals
  for (const xSign of [-1, 1]) {
    const rim = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.14, 2.2), makranaMarbleMat);
    rim.position.set(xSign * 7.4, 0.06, 0);
    group.add(rim);

    const water = new THREE.Mesh(new THREE.PlaneGeometry(6.3, 1.72), canalWaterMat);
    water.rotation.x = -Math.PI / 2;
    water.position.set(xSign * 7.4, 0.14, 0);
    group.add(water);
  }

  // =========================================================================
  // 3. Central Mughal Chess Pavilion Altar (Top slab precisely at y = 0.722)
  // =========================================================================
  const altarGroup = new THREE.Group();
  const altarPlinth = new THREE.Mesh(new THREE.BoxGeometry(4.84, 0.16, 4.64), redSandstoneMat);
  altarPlinth.position.y = 0.08;
  altarPlinth.receiveShadow = true;
  altarGroup.add(altarPlinth);

  const altarCore = new THREE.Mesh(new THREE.BoxGeometry(3.96, 0.44, 3.76), makranaMarbleMat);
  altarCore.position.y = 0.38;
  altarCore.castShadow = true;
  altarCore.receiveShadow = true;
  altarGroup.add(altarCore);

  // Carved red sandstone corner lotus pilasters + gold filigree trim
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const pilaster = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.46, 0.30), deepSandstoneMat);
      pilaster.position.set(sx * 1.92, 0.39, sz * 1.82);
      altarGroup.add(pilaster);

      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.06, 0.36), brassGoldMat);
      cap.position.set(sx * 1.92, 0.63, sz * 1.82);
      altarGroup.add(cap);
    }
  }

  // Top marble-and-sandstone altar slab (top surface precisely at y = 0.722)
  const altarTopSlab = new THREE.Mesh(new THREE.BoxGeometry(4.44, 0.124, 4.24), deepSandstoneMat);
  altarTopSlab.position.y = 0.722 - 0.062;
  altarTopSlab.castShadow = true;
  altarTopSlab.receiveShadow = true;
  altarGroup.add(altarTopSlab);

  const altarGoldTrim = new THREE.Mesh(new THREE.BoxGeometry(4.50, 0.026, 4.30), brassGoldMat);
  altarGoldTrim.position.y = 0.606;
  altarGroup.add(altarGoldTrim);

  group.add(altarGroup);

  // =========================================================================
  // 4. Shared Chhatri Pavilion Builder (Iconic White Marble Mughal Kiosk Dome)
  // =========================================================================
  const largeOnionGeo = createOnionDomeGeometry(1.18, 1.85);
  const smallOnionGeo = createOnionDomeGeometry(0.56, 0.88);
  const chhatriPillarGeo = new THREE.CylinderGeometry(0.06, 0.075, 1.35, 8);

  function buildChhatri(scale = 1.0, isLarge = true): THREE.Group {
    const ch = new THREE.Group();
    const rad = isLarge ? 1.05 : 0.48;
    const pillars = isLarge ? 8 : 6;
    const pH = isLarge ? 1.35 : 0.78;

    // Octagonal marble podium
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(rad * 1.15, rad * 1.24, 0.24, 8),
      makranaMarbleMat
    );
    base.position.y = 0.12;
    ch.add(base);

    // Slender pillars arranged around the pavilion
    for (let i = 0; i < pillars; i++) {
      const a = (i / pillars) * Math.PI * 2;
      const pil = new THREE.Mesh(chhatriPillarGeo, makranaMarbleMat);
      pil.scale.set(isLarge ? 1 : 0.68, pH / 1.35, isLarge ? 1 : 0.68);
      pil.position.set(Math.cos(a) * rad * 0.88, 0.24 + pH * 0.5, Math.sin(a) * rad * 0.88);
      ch.add(pil);
    }

    // Sloping red sandstone chhajja eave
    const eave = new THREE.Mesh(
      new THREE.CylinderGeometry(rad * 1.05, rad * 1.48, 0.26, 8),
      redSandstoneMat
    );
    eave.position.y = 0.24 + pH + 0.12;
    ch.add(eave);

    // White Makrana marble lotus onion dome
    const dome = new THREE.Mesh(isLarge ? largeOnionGeo : smallOnionGeo, makranaMarbleMat);
    dome.position.y = 0.24 + pH + 0.22;
    ch.add(dome);

    // Golden inverted lotus + kalasha finial spire
    const domeH = isLarge ? 1.85 : 0.88;
    const kalasha = new THREE.Mesh(
      new THREE.CylinderGeometry(0.02, isLarge ? 0.14 : 0.08, isLarge ? 0.72 : 0.40, 10),
      brassGoldMat
    );
    kalasha.position.y = 0.24 + pH + 0.22 + domeH + (isLarge ? 0.30 : 0.16);
    ch.add(kalasha);

    ch.scale.setScalar(scale);
    return ch;
  }

  // =========================================================================
  // 5. Monumental Lahori Gate Facade (North, z = -12.6)
  // =========================================================================
  const lahoriGate = new THREE.Group();
  lahoriGate.position.set(0, 0, -12.8);

  // Main fortified red sandstone gatehouse block
  const gateBodyLeft = new THREE.Mesh(new THREE.BoxGeometry(5.6, 8.2, 3.0), redSandstoneMat);
  gateBodyLeft.position.set(-5.2, 4.1, 0);
  lahoriGate.add(gateBodyLeft);

  const gateBodyRight = new THREE.Mesh(new THREE.BoxGeometry(5.6, 8.2, 3.0), redSandstoneMat);
  gateBodyRight.position.set(5.2, 4.1, 0);
  lahoriGate.add(gateBodyRight);

  // Central tall Pishtaq monumental portal framing the grand Mughal arch
  const pishtaqTop = new THREE.Mesh(new THREE.BoxGeometry(5.6, 4.2, 3.3), deepSandstoneMat);
  pishtaqTop.position.set(0, 7.6, 0.1);
  lahoriGate.add(pishtaqTop);

  // Dark arched grand entrance recess + Makrana marble cusped arch border
  const archBackdrop = new THREE.Mesh(new THREE.BoxGeometry(4.1, 5.6, 1.4), darkArchRecessMat);
  archBackdrop.position.set(0, 2.8, -0.35);
  lahoriGate.add(archBackdrop);

  const mainArchTrim = new THREE.Mesh(
    new THREE.TorusGeometry(2.05, 0.22, 10, 28, Math.PI),
    makranaMarbleMat
  );
  mainArchTrim.position.set(0, 3.55, 1.55);
  lahoriGate.add(mainArchTrim);

  const mainArchGold = new THREE.Mesh(
    new THREE.TorusGeometry(1.86, 0.06, 8, 28, Math.PI),
    brassGoldMat
  );
  mainArchGold.position.set(0, 3.55, 1.66);
  lahoriGate.add(mainArchGold);

  // White marble inlay panel framing the Pishtaq
  const pishtaqFrame = new THREE.Mesh(new THREE.BoxGeometry(5.85, 0.22, 3.45), makranaMarbleMat);
  pishtaqFrame.position.set(0, 9.65, 0.1);
  lahoriGate.add(pishtaqFrame);

  // Flanking arched gallery niches on both wings (2 tiers)
  for (const side of [-1, 1]) {
    for (const dx of [3.9, 6.2]) {
      for (const dy of [1.8, 5.2]) {
        const niche = new THREE.Mesh(new THREE.BoxGeometry(1.25, 2.2, 0.45), darkArchRecessMat);
        niche.position.set(side * dx, dy, 1.42);
        lahoriGate.add(niche);

        const nicheArch = new THREE.Mesh(
          new THREE.TorusGeometry(0.62, 0.09, 8, 16, Math.PI),
          makranaMarbleMat
        );
        nicheArch.position.set(side * dx, dy + 0.45, 1.58);
        lahoriGate.add(nicheArch);
      }
    }
  }

  // Twin Colossal Octagonal Bastion Towers flanking the Lahori Gate + White Marble Chhatris
  for (const side of [-1, 1]) {
    const tower = new THREE.Group();
    tower.position.set(side * 8.6, 0, 0.6);

    const tBase = new THREE.Mesh(new THREE.CylinderGeometry(2.15, 2.45, 2.4, 8), deepSandstoneMat);
    tBase.position.y = 1.2;
    tower.add(tBase);

    const tShaft = new THREE.Mesh(new THREE.CylinderGeometry(1.92, 2.12, 7.2, 8), redSandstoneMat);
    tShaft.position.y = 6.0;
    tower.add(tShaft);

    const tBand = new THREE.Mesh(new THREE.CylinderGeometry(2.12, 2.02, 0.36, 8), makranaMarbleMat);
    tBand.position.y = 9.55;
    tower.add(tBand);

    const chhatri = buildChhatri(1.08, true);
    chhatri.position.y = 9.7;
    tower.add(chhatri);

    lahoriGate.add(tower);
  }

  // Signature row of 7 miniature white marble chhatri domes crowning the Lahori Gate!
  for (let i = -3; i <= 3; i++) {
    const miniCh = buildChhatri(0.92, false);
    miniCh.position.set(i * 1.42, 9.75, 0.3);
    lahoriGate.add(miniCh);
  }

  // Iconic Waving Ceremonial Flag atop Lahori Gate (Animated GLSL Cloth Shader)
  const flagPole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.075, 4.4, 10), brassGoldMat);
  flagPole.position.set(0, 11.8, 0.6);
  lahoriGate.add(flagPole);

  const flagUniforms = { uTime: { value: 0 } };
  const flagMat = new THREE.ShaderMaterial({
    uniforms: flagUniforms,
    side: THREE.DoubleSide,
    vertexShader: `
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 p = position;
        float wave = sin(uv.x * 7.5 - uTime * 4.2) * 0.18 * uv.x;
        wave += cos(uv.x * 13.0 - uTime * 6.0 + uv.y * 2.0) * 0.06 * uv.x;
        p.z += wave;
        p.y += sin(uv.x * 5.0 - uTime * 3.1) * 0.05 * uv.x;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      void main() {
        // Indian Tricolor saffron, white, emerald green with navy Ashoka Chakra wheel center
        vec3 saffron = vec3(0.96, 0.49, 0.14);
        vec3 white = vec3(0.96, 0.95, 0.92);
        vec3 green = vec3(0.09, 0.50, 0.24);
        vec3 navy = vec3(0.07, 0.14, 0.48);

        vec3 col = white;
        if (vUv.y > 0.666) col = saffron;
        else if (vUv.y < 0.333) col = green;
        else {
          vec2 d = (vUv - vec2(0.5, 0.5)) * vec2(1.5, 1.0);
          float r = length(d);
          if (r < 0.13 && r > 0.095) col = navy;
          else if (r <= 0.095) {
            float a = atan(d.y, d.x);
            float spoke = abs(sin(a * 12.0));
            if (spoke < 0.25 || r < 0.025) col = navy;
          }
        }
        float shade = 0.88 + 0.16 * sin(vUv.x * 8.0);
        gl_FragColor = vec4(col * shade, 1.0);
      }
    `,
  });
  const flagGeo = new THREE.PlaneGeometry(2.35, 1.45, 24, 12);
  flagGeo.translate(1.175, 0, 0);
  const flagMesh = new THREE.Mesh(flagGeo, flagMat);
  flagMesh.position.set(0.04, 13.15, 0.6);
  lahoriGate.add(flagMesh);

  group.add(lahoriGate);

  // =========================================================================
  // 6. South Diwan-i-Aam Royal Arched Pavilion (z = +12.8)
  // =========================================================================
  const southPavilion = new THREE.Group();
  southPavilion.position.set(0, 0, 12.8);

  const pavPlatform = new THREE.Mesh(new THREE.BoxGeometry(16.0, 0.85, 3.8), deepSandstoneMat);
  pavPlatform.position.y = 0.425;
  southPavilion.add(pavPlatform);

  // 7-bay Mughal arched colonnade
  const solidPillars: SolidPillar[] = [];
  for (let i = -3; i <= 3; i++) {
    const px = i * 2.3;
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.62, 5.4, 0.72), redSandstoneMat);
    pillar.position.set(px, 3.55, -1.1);
    southPavilion.add(pillar);

    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.24, 0.88), makranaMarbleMat);
    cap.position.set(px, 6.25, -1.1);
    southPavilion.add(cap);

    if (i < 3) {
      const arch = new THREE.Mesh(
        new THREE.TorusGeometry(1.12, 0.16, 8, 18, Math.PI),
        redSandstoneMat
      );
      arch.position.set(px + 1.15, 5.15, -1.1);
      southPavilion.add(arch);
    }
  }

  // Pavilion roof cornice + central white marble royal throne canopy
  const pavRoof = new THREE.Mesh(new THREE.BoxGeometry(16.4, 0.9, 4.2), redSandstoneMat);
  pavRoof.position.y = 6.85;
  southPavilion.add(pavRoof);

  const pavBackWall = new THREE.Mesh(new THREE.BoxGeometry(15.6, 6.2, 0.8), deepSandstoneMat);
  pavBackWall.position.set(0, 3.8, 1.4);
  southPavilion.add(pavBackWall);

  // 3 chhatri domes crowning the Diwan-i-Aam pavilion
  for (const cx of [-5.8, 0, 5.8]) {
    const domeCh = buildChhatri(cx === 0 ? 1.05 : 0.82, true);
    domeCh.position.set(cx, 7.3, 0);
    southPavilion.add(domeCh);
  }

  group.add(southPavilion);

  // =========================================================================
  // 7. Flanking East & West Fortified Sandstone Rampart Walls + Instanced Merlons
  // =========================================================================
  for (const xSign of [-1, 1]) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(1.8, 6.4, 24.4), redSandstoneMat);
    wall.position.set(xSign * 12.6, 3.2, 0);
    group.add(wall);

    const cornice = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.34, 24.8), makranaMarbleMat);
    cornice.position.set(xSign * 12.6, 6.45, 0);
    group.add(cornice);

    // Recessed sandstone arcade bays along the inner wall face
    for (let z = -9; z <= 9; z += 3.6) {
      const bay = new THREE.Mesh(new THREE.BoxGeometry(0.45, 3.8, 2.2), darkArchRecessMat);
      bay.position.set(xSign * 11.65, 2.2, z);
      group.add(bay);
    }
  }

  // Instanced Mughal Lotus Merlons crowning East, West & Lahori ramparts
  const merlonGeo = new THREE.ConeGeometry(0.42, 0.92, 4);
  const merlonPositions: Array<[number, number, number]> = [];
  for (let z = -11.4; z <= 11.4; z += 1.2) {
    merlonPositions.push([-12.0, 7.05, z]);
    merlonPositions.push([12.0, 7.05, z]);
  }
  for (let x = -7.6; x <= 7.6; x += 1.1) {
    merlonPositions.push([x, 8.65, -11.45]);
  }
  const merlonInst = new THREE.InstancedMesh(merlonGeo, redSandstoneMat, merlonPositions.length);
  const _dummy = new THREE.Object3D();
  merlonPositions.forEach(([mx, my, mz], i) => {
    _dummy.position.set(mx, my, mz);
    _dummy.rotation.set(0, Math.PI / 4, 0);
    _dummy.scale.set(1, 1, 0.6);
    _dummy.updateMatrix();
    merlonInst.setMatrixAt(i, _dummy.matrix);
  });
  merlonInst.computeBoundingSphere();
  group.add(merlonInst);

  // =========================================================================
  // 8. Instanced Charbagh Cypress Trees (Composite multi-part foliage & trunks)
  // =========================================================================
  const cypressCoords: Array<[number, number]> = [
    [-5.4, -4.8], [5.4, -4.8], [-5.4, -9.2], [5.4, -9.2],
    [-9.6, -4.8], [9.6, -4.8], [-9.6, -9.2], [9.6, -9.2],
    [-5.4, 4.8], [5.4, 4.8], [-5.4, 9.2], [5.4, 9.2],
    [-9.6, 4.8], [9.6, 4.8], [-9.6, 9.2], [9.6, 9.2],
  ];
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x452d1d, roughness: 0.9 });
  const foliageMat = new THREE.MeshStandardMaterial({ color: 0x224a2b, roughness: 0.82 });
  const trunkInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.08, 0.13, 0.9, 8),
    trunkMat,
    cypressCoords.length
  );
  const foliageInst = new THREE.InstancedMesh(
    new THREE.ConeGeometry(0.55, 3.4, 10),
    foliageMat,
    cypressCoords.length
  );
  const _tint = new THREE.Color();
  cypressCoords.forEach(([tx, tz], i) => {
    const s = 0.88 + (i % 4) * 0.08;
    _dummy.position.set(tx, 0.55, tz);
    _dummy.rotation.set(0, i * 0.7, 0);
    _dummy.scale.set(s, s, s);
    _dummy.updateMatrix();
    trunkInst.setMatrixAt(i, _dummy.matrix);

    _dummy.position.set(tx, 2.35 * s, tz);
    _dummy.updateMatrix();
    foliageInst.setMatrixAt(i, _dummy.matrix);
    _tint.setHSL(0.36 + (i % 3) * 0.015, 0.42, 0.18 + (i % 4) * 0.025);
    foliageInst.setColorAt(i, _tint);

    solidPillars.push({ x: tx, z: tz, r: 0.55, maxY: 4.0, isColumn: true });
  });
  trunkInst.computeBoundingSphere();
  foliageInst.computeBoundingSphere();
  group.add(trunkInst, foliageInst);

  // =========================================================================
  // 9. Four Ornate Brass Mughal Mashaal Fire Torches with Living GLSL Flames
  // =========================================================================
  const brazierLights: THREE.PointLight[] = [];
  const flameUniformsList: Array<{ uTime: { value: number } }> = [];

  const torchVert = `
    uniform float uTime;
    uniform float uSeed;
    varying float vH;
    varying vec3 vNormal;
    varying vec3 vWorldPos;
    void main() {
      vec3 p = position;
      vH = clamp((p.y + 0.5) / 1.0, 0.0, 1.0);
      float sway = pow(vH, 1.2);
      p.x += sin(uTime * 6.5 + p.y * 5.0 + uSeed) * 0.08 * sway;
      p.z += cos(uTime * 5.8 + p.y * 4.5 - uSeed) * 0.08 * sway;
      vec4 wp = modelMatrix * vec4(p, 1.0);
      vWorldPos = wp.xyz;
      vNormal = normalize(mat3(modelMatrix) * normal);
      gl_Position = projectionMatrix * viewMatrix * wp;
    }
  `;
  const torchFrag = `
    uniform float uTime;
    uniform float uSeed;
    varying float vH;
    varying vec3 vNormal;
    varying vec3 vWorldPos;
    void main() {
      vec3 V = normalize(cameraPosition - vWorldPos);
      float facing = pow(clamp(abs(dot(normalize(vNormal), V)), 0.0, 1.0), 1.5);
      float flick = 0.82 + 0.18 * sin(uTime * 9.0 + vH * 7.5 + uSeed);
      vec3 col = mix(vec3(1.0, 0.94, 0.65), vec3(1.0, 0.48, 0.08), smoothstep(0.05, 0.55, vH));
      col = mix(col, vec3(0.90, 0.16, 0.02), smoothstep(0.55, 0.96, vH));
      float a = (1.0 - smoothstep(0.56, 1.0, vH)) * smoothstep(0.0, 0.12, vH) * facing * flick;
      if (a < 0.01) discard;
      gl_FragColor = vec4(col * 1.9, a * 0.88);
    }
  `;

  const torchCoords: Array<[number, number]> = [
    [-3.75, -3.75],
    [3.75, -3.75],
    [-3.75, 3.75],
    [3.75, 3.75],
  ];

  torchCoords.forEach(([tx, tz], idx) => {
    const mashaal = new THREE.Group();
    mashaal.position.set(tx, 0, tz);

    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.48, 0.44, 8), deepSandstoneMat);
    ped.position.y = 0.22;
    mashaal.add(ped);

    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, 1.25, 12), brassGoldMat);
    shaft.position.y = 1.04;
    mashaal.add(shaft);

    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.18, 0.34, 14), bronzeMat);
    bowl.position.y = 1.72;
    mashaal.add(bowl);

    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.04, 8, 20), brassGoldMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 1.88;
    mashaal.add(rim);

    const uTime = { value: 0 };
    flameUniformsList.push({ uTime });
    const fMat = new THREE.ShaderMaterial({
      uniforms: { uTime, uSeed: { value: idx * 2.1 } },
      vertexShader: torchVert,
      fragmentShader: torchFrag,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.98, 12, 8, true), fMat);
    flame.position.y = 2.34;
    mashaal.add(flame);

    if (idx === 0 || idx === 3) {
      const pLight = new THREE.PointLight(0xff9a3e, 4.6, 19.0, 1.35);
      pLight.position.set(tx, 2.45, tz);
      pLight.userData.baseIntensity = 4.6;
      group.add(pLight);
      brazierLights.push(pLight);
    }

    group.add(mashaal);
    solidPillars.push({ x: tx, z: tz, r: 0.62, maxY: 2.5, isColumn: false });
  });

  // =========================================================================
  // 10. Mood Presets & Custom PMREM Environment Map
  // =========================================================================
  function setMood(mood: 'sanctum' | 'golden' | 'moonlit'): void {
    if (mood === 'golden') {
      skyUniforms.uZenithColor.value.set(0x281c45);
      skyUniforms.uMidSkyColor.value.set(0x9a483c);
      skyUniforms.uHorizonColor.value.set(0xffb454);
      skyUniforms.uStarIntensity.value = 0.12;
      waterUniforms.uDeepColor.value.set(0x164758);
      waterUniforms.uGlowColor.value.set(0xffbc66);
    } else if (mood === 'moonlit') {
      skyUniforms.uZenithColor.value.set(0x060a18);
      skyUniforms.uMidSkyColor.value.set(0x132240);
      skyUniforms.uHorizonColor.value.set(0x41608e);
      skyUniforms.uStarIntensity.value = 1.25;
      waterUniforms.uDeepColor.value.set(0x091f35);
      waterUniforms.uGlowColor.value.set(0x88bfff);
    } else {
      // 'sanctum' — royal Indian crimson dusk
      skyUniforms.uZenithColor.value.set(0x161433);
      skyUniforms.uMidSkyColor.value.set(0x6e3748);
      skyUniforms.uHorizonColor.value.set(0xf0934b);
      skyUniforms.uStarIntensity.value = 0.42;
      waterUniforms.uDeepColor.value.set(0x0f3b4d);
      waterUniforms.uGlowColor.value.set(0xf0a65a);
    }
  }

  function createEnvironment(glRenderer: THREE.WebGLRenderer): THREE.Texture {
    const pmremGen = new THREE.PMREMGenerator(glRenderer);
    pmremGen.compileEquirectangularShader();
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0x2d1b1a);
    const boxGeo = new THREE.BoxGeometry(1, 1, 1);
    const addPanel = (
      colorHex: number,
      intensity: number,
      pos: [number, number, number],
      scl: [number, number, number]
    ) => {
      const mat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(colorHex).multiplyScalar(intensity),
      });
      const m = new THREE.Mesh(boxGeo, mat);
      m.position.fromArray(pos);
      m.scale.fromArray(scl);
      envScene.add(m);
    };
    addPanel(0xffd2a0, 2.6, [0, 11, 0], [18, 1, 18]);
    addPanel(0xffa452, 3.1, [-8, 4, -14], [14, 4, 2]);
    addPanel(0xd87b64, 2.0, [10, 4, 10], [12, 4, 2]);
    addPanel(0x8f4131, 1.3, [0, -4.5, 0], [20, 1, 20]);
    const tex = pmremGen.fromScene(envScene, 0.04).texture;
    boxGeo.dispose();
    pmremGen.dispose();
    return tex;
  }

  function update(elapsed: number): void {
    skyUniforms.uTime.value = elapsed;
    waterUniforms.uTime.value = elapsed;
    flagUniforms.uTime.value = elapsed;
    for (let i = 0; i < flameUniformsList.length; i++) {
      flameUniformsList[i].uTime.value = elapsed;
    }
    for (let i = 0; i < brazierLights.length; i++) {
      const baseInt = brazierLights[i].userData.baseIntensity || 4.6;
      brazierLights[i].intensity =
        baseInt +
        Math.sin(elapsed * 6.0 + i * 1.9) * 0.35 +
        Math.cos(elapsed * 9.8 + i) * 0.2;
    }
  }

  const bounds: ArenaBounds = {
    minX: -11.0,
    maxX: 11.0,
    minY: 0.42,
    maxY: 13.5,
    minZ: -11.2,
    maxZ: 11.2,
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
