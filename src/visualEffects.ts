import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

export type QualityPreset = 'ultra' | 'high' | 'performance';
export type AtmosphereMood = 'sanctum' | 'golden' | 'moonlit';
export type ArenaId = 'cathedral' | 'monument' | 'redfort' | 'olympic';

interface ActiveShockwave {
  mesh: THREE.Mesh;
  mat: THREE.ShaderMaterial;
  age: number;
  duration: number;
  maxScale: number;
}

interface ActiveSparkBurst {
  points: THREE.Points;
  mat: THREE.PointsMaterial;
  velocities: Float32Array;
  age: number;
  duration: number;
}

export function detectSoftwareWebGL(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

export class VisualEffectsSystem {
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private renderer: THREE.WebGLRenderer;
  private isSoftwareGl: boolean;

  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;

  private quality: QualityPreset = 'ultra';
  private mood: AtmosphereMood = 'sanctum';
  private arena: ArenaId = 'cathedral';

  // Atmospheric dust motes & rising golden embers
  private dustPoints: THREE.Points;
  private dustUniforms: {
    uTime: { value: number };
    uColorA: { value: THREE.Color };
    uColorB: { value: THREE.Color };
    uOpacity: { value: number };
  };

  // Volumetric light shafts (god rays)
  private lightShaftsGroup: THREE.Group;
  private shaftUniforms: {
    uTime: { value: number };
    uColor: { value: THREE.Color };
    uIntensity: { value: number };
  };

  // Dynamic capture shockwave rings & glowing sparks
  private fxGroup: THREE.Group;
  private activeShockwaves: ActiveShockwave[] = [];
  private activeSparks: ActiveSparkBurst[] = [];
  private shockwaveGeo: THREE.PlaneGeometry;

  // Tactical 3D Hint arc & marker
  private hintGroup: THREE.Group;
  private hintPulseUniforms: { uTime: { value: number } };

  constructor(
    scene: THREE.Scene,
    camera: THREE.PerspectiveCamera,
    renderer: THREE.WebGLRenderer,
    isSoftwareGl: boolean
  ) {
    this.scene = scene;
    this.camera = camera;
    this.renderer = renderer;
    this.isSoftwareGl = isSoftwareGl;

    this.fxGroup = new THREE.Group();
    this.fxGroup.name = 'Cinematic_VFX_Group';
    this.scene.add(this.fxGroup);

    this.hintGroup = new THREE.Group();
    this.hintGroup.name = 'Tactical_Hint_Group';
    this.scene.add(this.hintGroup);
    this.hintPulseUniforms = { uTime: { value: 0 } };

    this.shockwaveGeo = new THREE.PlaneGeometry(1, 1);
    this.shockwaveGeo.rotateX(-Math.PI / 2);

    // 1. Setup Post-Processing Composer (skipped cleanly on software WebGL)
    if (!this.isSoftwareGl) {
      this.setupPostProcessing();
    }

    // 2. Build Floating Atmospheric Motes & Rising Hearth Embers
    this.dustUniforms = {
      uTime: { value: 0 },
      uColorA: { value: new THREE.Color(0xffc978) },
      uColorB: { value: new THREE.Color(0xb4d0ff) },
      uOpacity: { value: 0.72 },
    };
    this.dustPoints = this.createAtmosphericParticles();
    this.scene.add(this.dustPoints);

    // 3. Build Volumetric Light Shafts
    this.shaftUniforms = {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(0xffe1b0) },
      uIntensity: { value: 0.14 },
    };
    this.lightShaftsGroup = this.createVolumetricLightShafts();
    this.scene.add(this.lightShaftsGroup);

    this.applyQualityPreset(this.isSoftwareGl ? 'performance' : 'ultra');
  }

  private setupPostProcessing(): void {
    try {
      const composer = new EffectComposer(this.renderer);
      const renderPass = new RenderPass(this.scene, this.camera);
      composer.addPass(renderPass);

      // Subtle cinematic bloom tailored for firelight, stained glass, golden trims, and shatter flashes
      const bloomPass = new UnrealBloomPass(
        new THREE.Vector2(window.innerWidth, window.innerHeight),
        0.34, // strength
        0.48, // radius
        0.86  // threshold
      );
      composer.addPass(bloomPass);

      const outputPass = new OutputPass();
      composer.addPass(outputPass);

      this.composer = composer;
      this.bloomPass = bloomPass;
    } catch {
      this.composer = null;
      this.bloomPass = null;
    }
  }

  private createAtmosphericParticles(): THREE.Points {
    const count = 260;
    const positions = new Float32Array(count * 3);
    const seeds = new Float32Array(count * 3); // [phase, size, isEmber]

    for (let i = 0; i < count; i++) {
      const isEmber = i < 95 ? 1.0 : 0.0;
      if (isEmber > 0.5) {
        // Rising embers clustered around flanking fire braziers & board perimeter
        const side = i % 2 === 0 ? -1 : 1;
        positions[i * 3] = side * (3.65 + (Math.random() - 0.5) * 1.9);
        positions[i * 3 + 1] = 0.8 + Math.random() * 4.8;
        positions[i * 3 + 2] = (Math.random() - 0.5) * 4.8;
      } else {
        // Drifting sunlit dust motes across the nave & above the chessboard
        positions[i * 3] = (Math.random() - 0.5) * 11.5;
        positions[i * 3 + 1] = 0.9 + Math.random() * 6.2;
        positions[i * 3 + 2] = (Math.random() - 0.5) * 13.5;
      }

      seeds[i * 3] = Math.random() * Math.PI * 2;
      seeds[i * 3 + 1] = isEmber > 0.5 ? 12 + Math.random() * 14 : 9 + Math.random() * 12;
      seeds[i * 3 + 2] = isEmber;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 3));

    const mat = new THREE.ShaderMaterial({
      uniforms: this.dustUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `
        attribute vec3 aSeed;
        uniform float uTime;
        varying float vIsEmber;
        varying float vAlpha;

        void main() {
          vec3 p = position;
          float phase = aSeed.x;
          float sz = aSeed.y;
          vIsEmber = aSeed.z;

          if (vIsEmber > 0.5) {
            float cycle = fract((p.y - 0.8 + uTime * 0.42 + phase) / 4.8);
            p.y = 0.85 + cycle * 4.8;
            p.x += sin(uTime * 1.6 + phase * 3.0 + cycle * 5.0) * 0.35;
            p.z += cos(uTime * 1.3 + phase * 2.0 + cycle * 4.0) * 0.35;
            vAlpha = sin(cycle * 3.14159) * (0.65 + 0.35 * sin(uTime * 6.0 + phase * 10.0));
          } else {
            p.x += sin(uTime * 0.28 + phase) * 0.45;
            p.y += cos(uTime * 0.22 + phase * 1.3) * 0.25;
            p.z += sin(uTime * 0.24 - phase * 0.7) * 0.45;
            vAlpha = 0.32 + 0.28 * sin(uTime * 1.1 + phase * 4.0);
          }

          vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
          gl_PointSize = clamp(sz * (4.2 / max(1.0, -mvPos.z)), 1.5, 16.0);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        uniform vec3 uColorA;
        uniform vec3 uColorB;
        uniform float uOpacity;
        varying float vIsEmber;
        varying float vAlpha;

        void main() {
          vec2 uv = gl_PointCoord - 0.5;
          float d = length(uv);
          if (d > 0.5) discard;
          float glow = pow(1.0 - d * 2.0, 2.2);
          vec3 col = mix(uColorB, uColorA, vIsEmber);
          gl_FragColor = vec4(col * (1.15 + vIsEmber * 0.75), glow * vAlpha * uOpacity);
        }
      `,
    });

    const pts = new THREE.Points(geo, mat);
    pts.frustumCulled = false;
    pts.renderOrder = 8;
    return pts;
  }

  private createVolumetricLightShafts(): THREE.Group {
    const grp = new THREE.Group();
    grp.name = 'Volumetric_Light_Shafts';

    const shaftMat = new THREE.ShaderMaterial({
      uniforms: this.shaftUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vNormal;
        varying vec3 vWorldPos;
        void main() {
          vUv = uv;
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          vNormal = normalize(mat3(modelMatrix) * normal);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uColor;
        uniform float uIntensity;
        varying vec2 vUv;
        varying vec3 vNormal;
        varying vec3 vWorldPos;

        void main() {
          vec3 V = normalize(cameraPosition - vWorldPos);
          float edgeSoft = pow(abs(dot(normalize(vNormal), V)), 1.75);
          float vFade = smoothstep(0.0, 0.28, vUv.y) * (1.0 - smoothstep(0.68, 1.0, vUv.y));
          float shimmer = 0.88 + 0.12 * sin(vUv.x * 18.0 + uTime * 0.55);
          float alpha = edgeSoft * vFade * shimmer * uIntensity;
          if (alpha < 0.002) discard;
          gl_FragColor = vec4(uColor, alpha);
        }
      `,
    });

    const configs = [
      { pos: [-2.6, 5.1, -3.2], rot: [0.22, 0.1, -0.34], rTop: 0.45, rBot: 2.35, h: 9.2 },
      { pos: [2.8, 5.2, -1.6], rot: [0.16, -0.1, 0.36], rTop: 0.45, rBot: 2.25, h: 9.2 },
      { pos: [0.0, 5.5, -5.8], rot: [0.34, 0, 0], rTop: 0.75, rBot: 2.9, h: 10.0 },
    ];

    for (const c of configs) {
      const geo = new THREE.CylinderGeometry(c.rTop, c.rBot, c.h, 20, 1, true);
      const mesh = new THREE.Mesh(geo, shaftMat);
      mesh.position.set(c.pos[0], c.pos[1], c.pos[2]);
      mesh.rotation.set(c.rot[0], c.rot[1], c.rot[2]);
      mesh.renderOrder = 6;
      grp.add(mesh);
    }

    return grp;
  }

  /**
   * Spawns a dramatic expanding marble shockwave ring + molten gold sparks on capture shatter / checkmate.
   */
  public spawnImpactShockwave(
    worldPos: THREE.Vector3,
    isCheckmate = false
  ): void {
    if (this.quality === 'performance') return;

    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uProgress: { value: 0 },
        uColor: { value: new THREE.Color(isCheckmate ? 0xff5a45 : 0xffbe52) },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uProgress;
        uniform vec3 uColor;
        varying vec2 vUv;
        void main() {
          float r = length(vUv - 0.5) * 2.0;
          float ringPos = 0.25 + uProgress * 0.72;
          float width = mix(0.22, 0.05, uProgress);
          float band = smoothstep(ringPos - width, ringPos, r) * (1.0 - smoothstep(ringPos, ringPos + width * 0.7, r));
          float fade = pow(1.0 - uProgress, 1.65);
          float alpha = band * fade * 0.92;
          if (alpha < 0.005) discard;
          gl_FragColor = vec4(uColor * 2.2, alpha);
        }
      `,
    });

    const mesh = new THREE.Mesh(this.shockwaveGeo, mat);
    mesh.position.set(worldPos.x, worldPos.y + 0.018, worldPos.z);
    mesh.renderOrder = 14;
    this.fxGroup.add(mesh);

    this.activeShockwaves.push({
      mesh,
      mat,
      age: 0,
      duration: isCheckmate ? 1.15 : 0.78,
      maxScale: isCheckmate ? 2.45 : 1.55,
    });

    // Molten / arcane golden impact sparks flying radially outward
    const sparkCount = isCheckmate ? 44 : 26;
    const posArr = new Float32Array(sparkCount * 3);
    const velArr = new Float32Array(sparkCount * 3);
    for (let i = 0; i < sparkCount; i++) {
      posArr[i * 3] = worldPos.x + (Math.random() - 0.5) * 0.12;
      posArr[i * 3 + 1] = worldPos.y + 0.15 + Math.random() * 0.22;
      posArr[i * 3 + 2] = worldPos.z + (Math.random() - 0.5) * 0.12;

      const ang = Math.random() * Math.PI * 2;
      const spd = 1.2 + Math.random() * 2.4;
      velArr[i * 3] = Math.cos(ang) * spd;
      velArr[i * 3 + 1] = 1.4 + Math.random() * 2.4;
      velArr[i * 3 + 2] = Math.sin(ang) * spd;
    }
    const sGeo = new THREE.BufferGeometry();
    sGeo.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
    const sMat = new THREE.PointsMaterial({
      color: isCheckmate ? 0xff7048 : 0xffd268,
      size: 0.055,
      transparent: true,
      opacity: 1.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const pts = new THREE.Points(sGeo, sMat);
    pts.renderOrder = 15;
    this.fxGroup.add(pts);

    this.activeSparks.push({
      points: pts,
      mat: sMat,
      velocities: velArr,
      age: 0,
      duration: isCheckmate ? 1.1 : 0.85,
    });
  }

  /**
   * Renders an elegant glowing 3D parabolic arc + destination beacon for the tactical Hint feature.
   */
  public showTacticalHint(fromPos: THREE.Vector3, toPos: THREE.Vector3): void {
    this.clearTacticalHint();

    const mid = new THREE.Vector3(
      (fromPos.x + toPos.x) * 0.5,
      Math.max(fromPos.y, toPos.y) + 0.48 + fromPos.distanceTo(toPos) * 0.16,
      (fromPos.z + toPos.z) * 0.5
    );
    const startLift = new THREE.Vector3(fromPos.x, fromPos.y + 0.08, fromPos.z);
    const endLift = new THREE.Vector3(toPos.x, toPos.y + 0.06, toPos.z);
    const curve = new THREE.QuadraticBezierCurve3(startLift, mid, endLift);

    const tubeGeo = new THREE.TubeGeometry(curve, 32, 0.016, 8, false);
    const tubeMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: this.hintPulseUniforms.uTime,
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        varying vec2 vUv;
        void main() {
          float flow = 0.55 + 0.45 * sin(vUv.x * 16.0 - uTime * 7.5);
          vec3 col = mix(vec3(0.28, 0.88, 0.68), vec3(1.0, 0.86, 0.36), vUv.x);
          gl_FragColor = vec4(col * 1.85, flow * 0.88);
        }
      `,
    });
    const arcMesh = new THREE.Mesh(tubeGeo, tubeMat);
    arcMesh.renderOrder = 16;
    this.hintGroup.add(arcMesh);

    // Glowing source & destination rings
    const ringGeo = new THREE.RingGeometry(0.115, 0.155, 32);
    ringGeo.rotateX(-Math.PI / 2);
    const srcRing = new THREE.Mesh(
      ringGeo,
      new THREE.MeshBasicMaterial({
        color: 0x45e0a8,
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    srcRing.position.set(fromPos.x, fromPos.y + 0.018, fromPos.z);
    this.hintGroup.add(srcRing);

    const dstRing = new THREE.Mesh(
      ringGeo,
      new THREE.MeshBasicMaterial({
        color: 0xf7d45c,
        transparent: true,
        opacity: 0.95,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    dstRing.position.set(toPos.x, toPos.y + 0.018, toPos.z);
    this.hintGroup.add(dstRing);
  }

  public clearTacticalHint(): void {
    while (this.hintGroup.children.length > 0) {
      const child = this.hintGroup.children[0] as THREE.Mesh;
      this.hintGroup.remove(child);
      if (child.geometry) child.geometry.dispose();
      if (child.material && !Array.isArray(child.material)) {
        child.material.dispose();
      }
    }
  }

  public applyQualityPreset(preset: QualityPreset): QualityPreset {
    this.quality = preset;
    if (preset === 'ultra') {
      this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
      this.dustPoints.visible = true;
      this.dustUniforms.uOpacity.value = 0.78;
      this.lightShaftsGroup.visible = true;
      if (this.bloomPass) {
        this.bloomPass.enabled = !this.isSoftwareGl;
        this.bloomPass.strength = 0.36;
        this.bloomPass.radius = 0.50;
      }
    } else if (preset === 'high') {
      this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 1.5));
      this.dustPoints.visible = true;
      this.dustUniforms.uOpacity.value = 0.58;
      this.lightShaftsGroup.visible = true;
      if (this.bloomPass) {
        this.bloomPass.enabled = !this.isSoftwareGl;
        this.bloomPass.strength = 0.22;
        this.bloomPass.radius = 0.38;
      }
    } else {
      this.renderer.setPixelRatio(1);
      this.dustPoints.visible = false;
      this.lightShaftsGroup.visible = false;
      if (this.bloomPass) {
        this.bloomPass.enabled = false;
      }
    }
    return this.quality;
  }

  public getQualityPreset(): QualityPreset {
    return this.quality;
  }

  public setArenaAndMood(arena: ArenaId, mood: AtmosphereMood): void {
    this.arena = arena;
    this.mood = mood;

    if (mood === 'golden') {
      this.shaftUniforms.uColor.value.set(arena === 'redfort' ? 0xffb366 : 0xffc978);
      this.shaftUniforms.uIntensity.value = arena === 'olympic' ? 0.14 : 0.16;
      this.dustUniforms.uColorA.value.set(0xffb84d);
      this.dustUniforms.uColorB.value.set(0xffe4a8);
    } else if (mood === 'moonlit') {
      this.shaftUniforms.uColor.value.set(0x88b8ff);
      this.shaftUniforms.uIntensity.value = arena === 'olympic' ? 0.15 : 0.12;
      this.dustUniforms.uColorA.value.set(0xffaa55);
      this.dustUniforms.uColorB.value.set(0xa4ccff);
    } else if (arena === 'redfort') {
      this.shaftUniforms.uColor.value.set(0xffbf7a);
      this.shaftUniforms.uIntensity.value = 0.15;
      this.dustUniforms.uColorA.value.set(0xffaa44);
      this.dustUniforms.uColorB.value.set(0xffd7a8);
    } else if (arena === 'olympic') {
      this.shaftUniforms.uColor.value.set(0xd8e8ff);
      this.shaftUniforms.uIntensity.value = 0.15;
      this.dustUniforms.uColorA.value.set(0xffc055);
      this.dustUniforms.uColorB.value.set(0xdcebff);
    } else {
      // 'sanctum' for cathedral / monument
      this.shaftUniforms.uColor.value.set(arena === 'monument' ? 0xffd596 : 0xdde8ff);
      this.shaftUniforms.uIntensity.value = arena === 'monument' ? 0.14 : 0.11;
      this.dustUniforms.uColorA.value.set(0xffbd58);
      this.dustUniforms.uColorB.value.set(0xcbdcff);
    }
  }

  public update(dt: number, elapsed: number): void {
    this.dustUniforms.uTime.value = elapsed;
    this.shaftUniforms.uTime.value = elapsed;
    this.hintPulseUniforms.uTime.value = elapsed;

    // Step shockwave rings
    for (let i = this.activeShockwaves.length - 1; i >= 0; i--) {
      const sw = this.activeShockwaves[i];
      sw.age += dt;
      const u = Math.min(1, sw.age / sw.duration);
      sw.mat.uniforms.uProgress.value = u;
      const sc = 0.25 + sw.maxScale * (1 - Math.pow(1 - u, 2.2));
      sw.mesh.scale.set(sc, 1, sc);
      if (u >= 1) {
        this.fxGroup.remove(sw.mesh);
        sw.mat.dispose();
        this.activeShockwaves.splice(i, 1);
      }
    }

    // Step impact sparks
    for (let i = this.activeSparks.length - 1; i >= 0; i--) {
      const sp = this.activeSparks[i];
      sp.age += dt;
      const u = Math.min(1, sp.age / sp.duration);
      const posAttr = sp.points.geometry.attributes.position as THREE.BufferAttribute;
      for (let j = 0; j < posAttr.count; j++) {
        sp.velocities[j * 3 + 1] -= 7.8 * dt;
        const nx = posAttr.getX(j) + sp.velocities[j * 3] * dt;
        const ny = Math.max(0.79, posAttr.getY(j) + sp.velocities[j * 3 + 1] * dt);
        const nz = posAttr.getZ(j) + sp.velocities[j * 3 + 2] * dt;
        posAttr.setXYZ(j, nx, ny, nz);
      }
      posAttr.needsUpdate = true;
      sp.mat.opacity = Math.max(0, 1 - u * u);
      if (u >= 1) {
        this.fxGroup.remove(sp.points);
        sp.points.geometry.dispose();
        sp.mat.dispose();
        this.activeSparks.splice(i, 1);
      }
    }
  }

  public onResize(width: number, height: number): void {
    if (this.composer) {
      this.composer.setSize(width, height);
    }
    if (this.bloomPass) {
      this.bloomPass.resolution.set(width, height);
    }
  }

  public render(forceDirect = false): void {
    if (
      !forceDirect &&
      this.composer &&
      this.bloomPass &&
      this.bloomPass.enabled &&
      !this.isSoftwareGl
    ) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }
}
