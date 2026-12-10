import * as THREE from 'three';
import type { ArenaBounds, MonumentalArenaHandle, SolidPillar } from './monumentalArena';

/**
 * Generates mowed emerald Olympic championship field texture with crisp athletic field markings.
 */
function createOlympicFieldTexture(maxAniso: number): THREE.CanvasTexture {
  const size = 1024;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  // Alternating mowed stadium turf stripes
  const stripes = 16;
  const sh = size / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#246636' : '#2c7640';
    ctx.fillRect(0, i * sh, size, sh + 1);
  }

  // Subtle turf grass grain
  for (let i = 0; i < 4000; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(190,240,170,0.06)' : 'rgba(12,42,18,0.08)';
    ctx.fillRect(Math.random() * size, Math.random() * size, 2, 3);
  }

  // Crisp painted white stadium field boundary & center circle
  ctx.strokeStyle = 'rgba(246, 248, 252, 0.85)';
  ctx.lineWidth = 5;
  ctx.strokeRect(48, 48, size - 96, size - 96);

  ctx.beginPath();
  ctx.moveTo(48, size * 0.5);
  ctx.lineTo(size - 48, size * 0.5);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(size * 0.5, size * 0.5, 225, 0, Math.PI * 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

/**
 * Generates an 8-lane terracotta red Olympic athletic running track texture with crisp lane stripes.
 */
function createRunningTrackTexture(maxAniso: number): THREE.CanvasTexture {
  const size = 1024;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#9d3b2d';
  ctx.fillRect(0, 0, size, size);

  // Fine tartan rubberized track grit
  for (let i = 0; i < 3600; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(220,120,96,0.09)' : 'rgba(56,16,12,0.12)';
    ctx.fillRect(Math.random() * size, Math.random() * size, 2, 2);
  }

  // Concentric circular lane lines (rendered on polar RingGeometry or Plane)
  const cx = size * 0.5;
  const cy = size * 0.5;
  const innerR = size * 0.355;
  const outerR = size * 0.492;
  const lanes = 7;

  // Inner & outer bright white track border curbs
  ctx.strokeStyle = 'rgba(248, 248, 252, 0.92)';
  ctx.lineWidth = 4;
  for (let l = 0; l <= lanes; l++) {
    const r = innerR + ((outerR - innerR) * l) / lanes;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = l === 0 || l === lanes ? 'rgba(255,255,255,0.92)' : 'rgba(255,255,255,0.62)';
    ctx.lineWidth = l === 0 || l === lanes ? 4 : 2;
    ctx.stroke();
  }

  // Start / finish checkered threshold on East & West straights
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
  ctx.lineWidth = 4;
  for (const angle of [0, Math.PI]) {
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(angle) * innerR, cy + Math.sin(angle) * innerR);
    ctx.lineTo(cx + Math.cos(angle) * outerR, cy + Math.sin(angle) * outerR);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

/**
 * Generates multi-tier stadium grandstand seating & atmospheric spectator mosaic texture.
 */
function createStadiumSeatingTexture(maxAniso: number): THREE.CanvasTexture {
  const w = 1024;
  const h = 256;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#182235';
  ctx.fillRect(0, 0, w, h);

  // Horizontal stepped concrete seating rows
  const rows = 20;
  const rh = h / rows;
  const seatPalette = ['#23488a', '#1d3c74', '#2c5ba8', '#c8a23e', '#d6453a', '#e8edf5'];
  for (let r = 0; r < rows; r++) {
    const y = r * rh;
    ctx.fillStyle = r % 2 === 0 ? '#1b263b' : '#141d2e';
    ctx.fillRect(0, y, w, rh);

    // Individual seat/spectator mosaic dots
    for (let x = 0; x < w; x += 6) {
      // Concrete aisle stairways every 128px
      if (x % 128 < 10) {
        ctx.fillStyle = '#475368';
        ctx.fillRect(x, y + 1, 5, rh - 2);
        continue;
      }
      const rnd = Math.random();
      ctx.fillStyle =
        rnd < 0.68
          ? seatPalette[Math.floor(rnd * 3)]
          : seatPalette[3 + Math.floor(Math.random() * 3)];
      ctx.fillRect(x + 1, y + 3, 4, rh - 5);
    }
  }

  // Glowing golden sponsor/championship ribbon band midway up the bowl
  ctx.fillStyle = '#d4af37';
  ctx.fillRect(0, h * 0.46, w, 6);
  ctx.fillStyle = '#101828';
  ctx.fillRect(0, h * 0.46 + 6, w, 4);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(6, 1);
  tex.anisotropy = maxAniso;
  return tex;
}

/**
 * Generates crisp illuminated Championship Stadium Scoreboard canvas texture.
 */
function createScoreboardTexture(maxAniso: number): THREE.CanvasTexture {
  const w = 1024;
  const h = 256;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#0a1428');
  grad.addColorStop(1, '#122240');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#e5be4b';
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, w - 20, h - 20);

  ctx.fillStyle = '#f5d76e';
  ctx.font = 'bold 54px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('OLYMPIC GRAND ARENA', w * 0.5, 114);

  ctx.fillStyle = '#a7c6f2';
  ctx.font = '600 28px sans-serif';
  ctx.fillText('CHAMPIONSHIP CHESS FIELD  •  LIVE MATCH', w * 0.5, 174);

  // Subtle decorative gold bar
  ctx.fillStyle = '#d4af37';
  ctx.fillRect(w * 0.25, 198, w * 0.5, 4);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

/**
 * Builds the Monumental Olympic Stadium & Championship Field 3D Arena:
 * - Lush mowed emerald championship turf infield encircled by a terracotta 8-lane Olympic running track.
 * - Central brushed-marble & titanium Olympic Podium Chess Stage aligned precisely to y = 0.722.
 * - Multi-tiered sweeping stadium amphitheater seating bowl with cantilevered white-steel canopy roof.
 * - North Monumental Olympic Cauldron Tower with roaring volumetric GLSL Eternal Flame &
 *   5 Interlocking Brushed Metallic Ceremonial Rings suspended on the North Triumphal Portal.
 * - South Illuminated Championship Scoreboard Arch.
 * - 4 Towering Stadium Floodlight Pylons illuminating the arena under a dramatic stadium sky.
 */
export function buildOlympicArena(renderer: THREE.WebGLRenderer): MonumentalArenaHandle {
  const maxAniso = renderer.capabilities.getMaxAnisotropy() || 8;
  const group = new THREE.Group();
  group.name = 'Olympic_Stadium_Arena';

  const fieldTex = createOlympicFieldTexture(maxAniso);
  const trackTex = createRunningTrackTexture(maxAniso);
  const seatingTex = createStadiumSeatingTexture(maxAniso);
  const scoreboardTex = createScoreboardTexture(maxAniso);

  const whiteMarbleMat = new THREE.MeshStandardMaterial({
    color: 0xeaeef5,
    roughness: 0.36,
    metalness: 0.08,
  });

  const stadiumConcreteMat = new THREE.MeshStandardMaterial({
    color: 0x8992a2,
    roughness: 0.78,
    metalness: 0.06,
  });

  const brushedTitaniumMat = new THREE.MeshStandardMaterial({
    color: 0x3b4456,
    roughness: 0.34,
    metalness: 0.82,
  });

  const podiumGoldMat = new THREE.MeshStandardMaterial({
    color: 0xe6be4c,
    roughness: 0.22,
    metalness: 0.92,
  });

  const canopySteelMat = new THREE.MeshStandardMaterial({
    color: 0xd8dfe8,
    roughness: 0.38,
    metalness: 0.45,
  });

  // =========================================================================
  // 1. Open Stadium Dusk / Night Championship Sky Dome
  // =========================================================================
  const skyUniforms = {
    uTime: { value: 0 },
    uZenithColor: { value: new THREE.Color(0x061028) },
    uMidSkyColor: { value: new THREE.Color(0x142c58) },
    uHorizonColor: { value: new THREE.Color(0x5282c4) },
    uSunDir: { value: new THREE.Vector3(0.45, 0.22, -0.86).normalize() },
    uStarIntensity: { value: 0.75 },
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
        float tLow = smoothstep(-0.04, 0.25, h);
        float tHigh = smoothstep(0.18, 0.76, h);
        vec3 col = mix(uHorizonColor, uMidSkyColor, tLow);
        col = mix(col, uZenithColor, tHigh);

        // Stadium sky glow halo around the horizon
        float glow = exp(-abs(h - 0.06) * 8.0) * 0.28;
        col += uHorizonColor * glow;

        float sunDot = max(0.0, dot(dir, normalize(uSunDir)));
        col += vec3(1.0, 0.86, 0.62) * (pow(sunDot, 12.0) * 0.28 + pow(sunDot, 90.0) * 0.45);

        if (h > 0.14 && uStarIntensity > 0.01) {
          vec3 grid = floor(dir * 195.0);
          float rnd = hash31(grid);
          if (rnd > 0.993) {
            float tw = 0.7 + 0.3 * sin(uTime * 2.5 + rnd * 85.0);
            col += vec3(0.88, 0.94, 1.0) * smoothstep(0.14, 0.42, h) * tw * uStarIntensity;
          }
        }
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(62, 36, 24), skyMat);
  skyDome.renderOrder = -10;
  group.add(skyDome);

  // Outer stadium plaza ground apron
  const outerApron = new THREE.Mesh(
    new THREE.CircleGeometry(56, 48),
    new THREE.MeshStandardMaterial({ color: 0x151c2a, roughness: 0.92 })
  );
  outerApron.rotation.x = -Math.PI / 2;
  outerApron.position.y = -0.35;
  group.add(outerApron);

  // =========================================================================
  // 2. Emerald Championship Field & 8-Lane Terracotta Olympic Running Track
  // =========================================================================
  // Terracotta running track disc (outer radius 14.2)
  const trackDisc = new THREE.Mesh(
    new THREE.CircleGeometry(14.4, 72),
    new THREE.MeshStandardMaterial({
      map: trackTex,
      roughness: 0.78,
      metalness: 0.04,
    })
  );
  trackDisc.rotation.x = -Math.PI / 2;
  trackDisc.position.y = -0.02;
  trackDisc.receiveShadow = true;
  group.add(trackDisc);

  // Mowed emerald grass infield inside the running track (slightly raised by 0.02 to prevent Z-fighting)
  const grassField = new THREE.Mesh(
    new THREE.CircleGeometry(9.8, 64),
    new THREE.MeshStandardMaterial({
      map: fieldTex,
      roughness: 0.86,
      metalness: 0.02,
    })
  );
  grassField.rotation.x = -Math.PI / 2;
  grassField.position.y = 0.0;
  grassField.receiveShadow = true;
  group.add(grassField);

  // Clean white athletic track inner curb ring
  const trackCurb = new THREE.Mesh(
    new THREE.TorusGeometry(9.84, 0.09, 8, 72),
    whiteMarbleMat
  );
  trackCurb.rotation.x = Math.PI / 2;
  trackCurb.position.y = 0.04;
  group.add(trackCurb);

  // =========================================================================
  // 3. Central Olympic Championship Chess Stage Podium (Top slab at y = 0.722)
  // =========================================================================
  const stageGroup = new THREE.Group();

  // Wide white-marble ceremonial dais step
  const stepBase = new THREE.Mesh(new THREE.BoxGeometry(5.1, 0.16, 4.9), whiteMarbleMat);
  stepBase.position.y = 0.08;
  stepBase.receiveShadow = true;
  stageGroup.add(stepBase);

  // Dark titanium-slate structural stage pedestal
  const stageCore = new THREE.Mesh(new THREE.BoxGeometry(4.12, 0.44, 3.92), brushedTitaniumMat);
  stageCore.position.y = 0.38;
  stageCore.castShadow = true;
  stageCore.receiveShadow = true;
  stageGroup.add(stageCore);

  // Illuminated golden laurel accents on all 4 corners of the championship podium
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const accent = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.46, 0.26), podiumGoldMat);
      accent.position.set(sx * 2.02, 0.39, sz * 1.92);
      stageGroup.add(accent);
    }
  }

  // Top podium slab precisely at y = 0.722 supporting the chessboard at y = 0.775
  const stageTop = new THREE.Mesh(new THREE.BoxGeometry(4.48, 0.124, 4.28), whiteMarbleMat);
  stageTop.position.y = 0.722 - 0.062;
  stageTop.castShadow = true;
  stageTop.receiveShadow = true;
  stageGroup.add(stageTop);

  const stageGoldTrim = new THREE.Mesh(new THREE.BoxGeometry(4.54, 0.028, 4.34), podiumGoldMat);
  stageGoldTrim.position.y = 0.606;
  stageGroup.add(stageGoldTrim);

  group.add(stageGroup);

  // =========================================================================
  // 4. Sweeping Multi-Tier Olympic Stadium Amphitheater Bowl & Canopy Roof
  // =========================================================================
  const seatingMat = new THREE.MeshStandardMaterial({
    map: seatingTex,
    roughness: 0.76,
    metalness: 0.08,
    side: THREE.DoubleSide,
  });

  // Lower perimeter stadium wall separating the track from spectators
  const trackWall = new THREE.Mesh(
    new THREE.CylinderGeometry(14.5, 14.5, 1.35, 64, 1, true),
    stadiumConcreteMat
  );
  trackWall.position.y = 0.65;
  group.add(trackWall);

  // Sloped Lower & Upper Spectator Grandstand Bowl
  const lowerTier = new THREE.Mesh(
    new THREE.CylinderGeometry(21.2, 14.6, 5.4, 64, 1, true),
    seatingMat
  );
  lowerTier.position.y = 3.9;
  group.add(lowerTier);

  // Mid-tier concourse ring
  const concourseBand = new THREE.Mesh(
    new THREE.TorusGeometry(21.2, 0.38, 8, 64),
    canopySteelMat
  );
  concourseBand.rotation.x = Math.PI / 2;
  concourseBand.position.y = 6.7;
  group.add(concourseBand);

  // Upper grandstand seating bowl
  const upperTier = new THREE.Mesh(
    new THREE.CylinderGeometry(26.0, 21.3, 4.4, 64, 1, true),
    seatingMat
  );
  upperTier.position.y = 9.0;
  group.add(upperTier);

  // Sculptural cantilevered white-steel Olympic Stadium Canopy Roof Ring
  const canopyRoof = new THREE.Mesh(
    new THREE.CylinderGeometry(18.6, 26.8, 1.8, 64, 1, true),
    canopySteelMat
  );
  canopyRoof.position.y = 12.1;
  group.add(canopyRoof);

  const innerCanopyRim = new THREE.Mesh(
    new THREE.TorusGeometry(18.6, 0.24, 10, 64),
    podiumGoldMat
  );
  innerCanopyRim.rotation.x = Math.PI / 2;
  innerCanopyRim.position.y = 12.95;
  group.add(innerCanopyRim);

  // Instanced radial architectural steel canopy ribs supporting the stadium roof
  const ribCount = 24;
  const ribGeo = new THREE.BoxGeometry(0.32, 0.45, 8.6);
  const ribInst = new THREE.InstancedMesh(ribGeo, brushedTitaniumMat, ribCount);
  const _dummy = new THREE.Object3D();
  for (let i = 0; i < ribCount; i++) {
    const a = (i / ribCount) * Math.PI * 2;
    const midR = 22.5;
    _dummy.position.set(Math.cos(a) * midR, 11.95, Math.sin(a) * midR);
    _dummy.rotation.set(0, -a + Math.PI / 2, 0);
    _dummy.updateMatrix();
    ribInst.setMatrixAt(i, _dummy.matrix);
  }
  ribInst.computeBoundingSphere();
  group.add(ribInst);

  // =========================================================================
  // 5. North Monumental Olympic Torch Cauldron & 5 Interlocking Rings Arch
  // =========================================================================
  const solidPillars: SolidPillar[] = [];
  const northMonument = new THREE.Group();
  northMonument.position.set(0, 0, -13.0);

  // Stepped marble ceremonial dais for the Olympic Cauldron
  const cauldronBase = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.8, 0.75, 16), whiteMarbleMat);
  cauldronBase.position.y = 0.375;
  northMonument.add(cauldronBase);

  // Sculpted fluted metallic Olympic Torch Tower
  const towerStem = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 1.15, 6.4, 16), brushedTitaniumMat);
  towerStem.position.y = 3.9;
  northMonument.add(towerStem);

  const goldCollar1 = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.08, 8, 24), podiumGoldMat);
  goldCollar1.rotation.x = Math.PI / 2;
  goldCollar1.position.y = 2.6;
  northMonument.add(goldCollar1);

  const goldCollar2 = new THREE.Mesh(new THREE.TorusGeometry(0.74, 0.08, 8, 24), podiumGoldMat);
  goldCollar2.rotation.x = Math.PI / 2;
  goldCollar2.position.y = 5.4;
  northMonument.add(goldCollar2);

  // Wide flared bronze-and-gold Olympic Cauldron Bowl
  const cauldronBowl = new THREE.Mesh(
    new THREE.CylinderGeometry(1.75, 0.65, 1.15, 24),
    podiumGoldMat
  );
  cauldronBowl.position.y = 7.45;
  northMonument.add(cauldronBowl);

  // Glowing molten hearth core
  const cauldronCore = new THREE.Mesh(
    new THREE.SphereGeometry(1.25, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.5),
    new THREE.MeshStandardMaterial({
      color: 0x3b1204,
      emissive: 0xff6d14,
      emissiveIntensity: 2.6,
      roughness: 0.85,
    })
  );
  cauldronCore.position.y = 7.75;
  northMonument.add(cauldronCore);

  // Massive Roaring Olympic Eternal Flame (Custom Volumetric GLSL Shader)
  const flameUniforms = { uTime: { value: 0 } };
  const cauldronFlameMat = new THREE.ShaderMaterial({
    uniforms: flameUniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    vertexShader: `
      uniform float uTime;
      varying float vH;
      varying vec3 vNormal;
      varying vec3 vWorldPos;
      void main() {
        vec3 p = position;
        vH = clamp((p.y + 1.9) / 3.8, 0.0, 1.0);
        float sway = pow(vH, 1.25);
        p.x += sin(uTime * 5.2 + p.y * 2.2) * 0.34 * sway;
        p.z += cos(uTime * 4.6 + p.y * 2.0) * 0.28 * sway;
        p.y += sin(uTime * 7.2) * 0.14 * sway;
        vec4 wp = modelMatrix * vec4(p, 1.0);
        vWorldPos = wp.xyz;
        vNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying float vH;
      varying vec3 vNormal;
      varying vec3 vWorldPos;
      void main() {
        vec3 V = normalize(cameraPosition - vWorldPos);
        float facing = pow(clamp(abs(dot(normalize(vNormal), V)), 0.0, 1.0), 1.45);
        float flick = 0.84 + 0.16 * sin(uTime * 8.4 + vH * 6.0);
        vec3 core = vec3(1.0, 0.96, 0.72);
        vec3 mid = vec3(1.0, 0.56, 0.12);
        vec3 tip = vec3(0.95, 0.20, 0.03);
        vec3 col = mix(core, mid, smoothstep(0.05, 0.50, vH));
        col = mix(col, tip, smoothstep(0.48, 0.94, vH));
        float a = (1.0 - smoothstep(0.55, 1.0, vH)) * smoothstep(0.0, 0.12, vH) * facing * flick;
        if (a < 0.01) discard;
        gl_FragColor = vec4(col * 2.1, a * 0.92);
      }
    `,
  });

  const eternalFlameOuter = new THREE.Mesh(
    new THREE.ConeGeometry(1.18, 3.8, 18, 12, true),
    cauldronFlameMat
  );
  eternalFlameOuter.position.y = 9.85;
  northMonument.add(eternalFlameOuter);

  const eternalFlameInner = new THREE.Mesh(
    new THREE.ConeGeometry(0.66, 2.75, 14, 10, true),
    cauldronFlameMat
  );
  eternalFlameInner.position.y = 9.45;
  eternalFlameInner.rotation.y = 1.2;
  northMonument.add(eternalFlameInner);

  // Iconic 5 Interlocking Brushed Metallic Ceremonial Rings suspended in front of the North Arch!
  const ringsGroup = new THREE.Group();
  ringsGroup.position.set(0, 4.75, 1.85);
  const ringSpecs: Array<{ x: number; y: number; color: number }> = [
    { x: -2.05, y: 0.42, color: 0x0081c8 }, // Blue
    { x: 0.0, y: 0.42, color: 0x1a1e26 },   // Black
    { x: 2.05, y: 0.42, color: 0xee334e },  // Red
    { x: -1.02, y: -0.42, color: 0xfcb131 }, // Yellow
    { x: 1.02, y: -0.42, color: 0x00a651 },  // Green
  ];
  const ringGeo = new THREE.TorusGeometry(0.84, 0.095, 12, 36);
  for (const rs of ringSpecs) {
    const rMat = new THREE.MeshStandardMaterial({
      color: rs.color,
      roughness: 0.24,
      metalness: 0.78,
      emissive: rs.color,
      emissiveIntensity: 0.16,
    });
    const rMesh = new THREE.Mesh(ringGeo, rMat);
    rMesh.position.set(rs.x, rs.y, 0);
    ringsGroup.add(rMesh);
  }
  northMonument.add(ringsGroup);

  group.add(northMonument);

  // =========================================================================
  // 6. South Illuminated Championship Jumbotron Scoreboard Arch (z = +13.2)
  // =========================================================================
  const southArch = new THREE.Group();
  southArch.position.set(0, 0, 13.2);

  for (const sx of [-4.6, 4.6]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.85, 6.2, 0.85), brushedTitaniumMat);
    leg.position.set(sx, 3.1, 0);
    southArch.add(leg);
  }

  const boardFrame = new THREE.Mesh(new THREE.BoxGeometry(10.4, 2.75, 0.65), brushedTitaniumMat);
  boardFrame.position.set(0, 6.8, 0);
  southArch.add(boardFrame);

  const screenFace = new THREE.Mesh(
    new THREE.PlaneGeometry(9.8, 2.35),
    new THREE.MeshStandardMaterial({
      map: scoreboardTex,
      emissiveMap: scoreboardTex,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.72,
      roughness: 0.25,
    })
  );
  screenFace.position.set(0, 6.8, -0.35);
  screenFace.rotation.y = Math.PI;
  southArch.add(screenFace);

  group.add(southArch);

  // =========================================================================
  // 7. Four Towering Stadium Floodlight Pylons & Dynamic Arena Lighting
  // =========================================================================
  const brazierLights: THREE.PointLight[] = [];
  const lampHeadMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xfff0d4,
    emissiveIntensity: 2.8,
    roughness: 0.15,
  });

  const pylonCoords: Array<[number, number]> = [
    [-11.8, -10.8],
    [11.8, -10.8],
    [-11.8, 10.8],
    [11.8, 10.8],
  ];

  pylonCoords.forEach(([px, pz], idx) => {
    const pylon = new THREE.Group();
    pylon.position.set(px, 0, pz);
    pylon.lookAt(0, 0, 0);

    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.42, 13.5, 10), brushedTitaniumMat);
    mast.position.y = 6.75;
    pylon.add(mast);

    const bankHousing = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.35, 0.45), brushedTitaniumMat);
    bankHousing.position.set(0, 13.6, 0.2);
    bankHousing.rotation.x = 0.42;
    pylon.add(bankHousing);

    const lampGrid = new THREE.Mesh(new THREE.PlaneGeometry(2.55, 1.12), lampHeadMat);
    lampGrid.position.set(0, 13.6, 0.44);
    lampGrid.rotation.x = 0.42;
    pylon.add(lampGrid);

    group.add(pylon);
    solidPillars.push({ x: px, z: pz, r: 0.72, maxY: 14.0, isColumn: true });

    // 2 opposite stadium floodlights + 1 warm cauldron glow keep total light count lean & bright
    if (idx === 0 || idx === 3) {
      const fLight = new THREE.PointLight(0xe6f0ff, 5.2, 28.0, 1.25);
      fLight.position.set(px * 0.75, 10.2, pz * 0.75);
      fLight.userData.baseIntensity = 5.2;
      fLight.userData.isFlood = true;
      group.add(fLight);
      brazierLights.push(fLight);
    }
  });

  // Warm Eternal Flame light at the North Cauldron
  const cauldronLight = new THREE.PointLight(0xff9c3e, 5.4, 22.0, 1.3);
  cauldronLight.position.set(0, 9.2, -12.2);
  cauldronLight.userData.baseIntensity = 5.4;
  cauldronLight.userData.isFlood = false;
  group.add(cauldronLight);
  brazierLights.push(cauldronLight);

  // =========================================================================
  // 8. Mood Presets & Custom PMREM Environment Map
  // =========================================================================
  function setMood(mood: 'sanctum' | 'golden' | 'moonlit'): void {
    if (mood === 'golden') {
      skyUniforms.uZenithColor.value.set(0x1b2b55);
      skyUniforms.uMidSkyColor.value.set(0x635782);
      skyUniforms.uHorizonColor.value.set(0xf5a254);
      skyUniforms.uStarIntensity.value = 0.15;
    } else if (mood === 'moonlit') {
      skyUniforms.uZenithColor.value.set(0x030816);
      skyUniforms.uMidSkyColor.value.set(0x0a1a38);
      skyUniforms.uHorizonColor.value.set(0x284e84);
      skyUniforms.uStarIntensity.value = 1.25;
    } else {
      // 'sanctum' — crisp championship stadium twilight
      skyUniforms.uZenithColor.value.set(0x061028);
      skyUniforms.uMidSkyColor.value.set(0x142c58);
      skyUniforms.uHorizonColor.value.set(0x5282c4);
      skyUniforms.uStarIntensity.value = 0.75;
    }
  }

  function createEnvironment(glRenderer: THREE.WebGLRenderer): THREE.Texture {
    const pmremGen = new THREE.PMREMGenerator(glRenderer);
    pmremGen.compileEquirectangularShader();
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0x162238);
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
    addPanel(0xd8e8ff, 3.0, [-10, 11, -10], [6, 3, 6]);
    addPanel(0xd8e8ff, 3.0, [10, 11, 10], [6, 3, 6]);
    addPanel(0xffaa48, 2.8, [0, 8, -14], [6, 4, 2]);
    addPanel(0x2a6638, 1.1, [0, -4.5, 0], [20, 1, 20]);
    const tex = pmremGen.fromScene(envScene, 0.04).texture;
    boxGeo.dispose();
    pmremGen.dispose();
    return tex;
  }

  function update(elapsed: number): void {
    skyUniforms.uTime.value = elapsed;
    flameUniforms.uTime.value = elapsed;
    for (let i = 0; i < brazierLights.length; i++) {
      const l = brazierLights[i];
      const baseInt = l.userData.baseIntensity || 5.0;
      if (l.userData.isFlood) {
        l.intensity = baseInt;
      } else {
        l.intensity =
          baseInt +
          Math.sin(elapsed * 5.8 + i * 2.1) * 0.45 +
          Math.cos(elapsed * 9.6) * 0.24;
      }
    }
  }

  const bounds: ArenaBounds = {
    minX: -13.2,
    maxX: 13.2,
    minY: 0.42,
    maxY: 13.5,
    minZ: -12.0,
    maxZ: 12.0,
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
