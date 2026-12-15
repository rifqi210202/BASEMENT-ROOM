import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  ARCHITECTURAL_ANNOTATIONS,
  BASEMENT_DIMS,
  CAMERA_PRESETS,
  CameraPreset,
} from '../scene/basementSpecs';
import {
  BasementModelStats,
  BuiltBasementModel,
  buildBasementModel,
} from '../scene/buildBasementModel';

export interface LayerVisibility {
  terrain: boolean;
  mep: boolean;
  lighting: boolean;
  props: boolean;
  annotations: boolean;
}

export type LightingPreset = 'studio' | 'interior';

export interface BasementViewportHandle {
  getExportRoot: () => THREE.Group | null;
  resetCamera: () => void;
}

interface BasementViewportProps {
  activeCameraId: string;
  cameraRequestNonce: number;
  layers: LayerVisibility;
  lightingMode: LightingPreset;
  onModelReady: (stats: BasementModelStats, handle: BasementViewportHandle) => void;
}

interface ProjectedPin {
  id: string;
  title: string;
  subtitle: string;
  x: number;
  y: number;
  visible: boolean;
}

// Module-scope scratch vectors to avoid per-frame GC allocations
const _projVec = new THREE.Vector3();
const _targetPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();

function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

/**
 * Generates a soft studio radial contact shadow texture placed directly under the diorama block.
 */
function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, size * 0.14, size / 2, size / 2, size * 0.5);
  grad.addColorStop(0.0, 'rgba(32, 38, 48, 0.36)');
  grad.addColorStop(0.55, 'rgba(32, 38, 48, 0.16)');
  grad.addColorStop(1.0, 'rgba(32, 38, 48, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function BasementViewport({
  activeCameraId,
  cameraRequestNonce,
  layers,
  lightingMode,
  onModelReady,
}: BasementViewportProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);
  const [pins, setPins] = useState<ProjectedPin[]>([]);

  // Refs to interact with the single-mounted Three.js instance without re-creating WebGL
  const onModelReadyRef = useRef(onModelReady);
  onModelReadyRef.current = onModelReady;

  const layersRef = useRef(layers);
  layersRef.current = layers;

  const sceneApiRef = useRef<{
    applyLayers: (l: LayerVisibility) => void;
    applyLighting: (mode: LightingPreset) => void;
    moveToPreset: (preset: CameraPreset) => void;
    requestRender: () => void;
  } | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const initialPreset = CAMERA_PRESETS[0];

    const scene = new THREE.Scene();
    const studioBg = new THREE.Color(0xf2f4f8);
    const interiorBg = new THREE.Color(0x1b2029);
    scene.background = studioBg.clone();
    scene.fog = new THREE.Fog(0xf2f4f8, 72, 165);

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const camera = new THREE.PerspectiveCamera(initialPreset.fov, width / height, 0.25, 260);
    camera.position.set(...initialPreset.position);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: false,
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.96;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const handleContextRestored = () => {
      setContextLost(false);
      requestRender();
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    // Mandatory Studio PBR Environment Map via RoomEnvironment
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.52;
    pmremGenerator.dispose();

    // --- BALANCED STUDIO + BASEMENT INTERIOR LIGHTING RIG (≤ 1 shadow caster) ---
    // Warm architectural key sun light matching mockup shadow direction
    const keyLight = new THREE.DirectionalLight(0xfff5e4, 1.48);
    keyLight.position.set(22, 34, 18);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.near = 6;
    keyLight.shadow.camera.far = 95;
    keyLight.shadow.camera.left = -28;
    keyLight.shadow.camera.right = 28;
    keyLight.shadow.camera.top = 28;
    keyLight.shadow.camera.bottom = -28;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.03;
    scene.add(keyLight);

    // Cool sky / warm ground HemisphereLight fill
    const hemiLight = new THREE.HemisphereLight(0xd5e3f5, 0x6b5845, 0.72);
    scene.add(hemiLight);

    // Subtle rim / fill light from the ramp-west side to reveal concrete formwork & soil strata
    const fillLight = new THREE.DirectionalLight(0xd2e0f0, 0.52);
    fillLight.position.set(-28, 16, -18);
    scene.add(fillLight);

    // 4 warm interior basement LED bounce point lights (gives authentic warm interior glow around lift & MEP corridor)
    const interiorLights: THREE.PointLight[] = [];
    const lightPositions: Array<[number, number, number]> = [
      [-6.5, 2.9, 3.0],
      [-6.5, 2.9, -9.5],
      [1.8, 2.8, -8.8],
      [5.5, 2.8, -10.0],
    ];
    for (const [lx, ly, lz] of lightPositions) {
      const pl = new THREE.PointLight(0xffe6b8, 5.2, 16, 1.6);
      pl.position.set(lx, ly, lz);
      scene.add(pl);
      interiorLights.push(pl);
    }

    // Soft radial contact grounding shadow under the diorama block
    const contactShadowTex = createContactShadowTexture();
    const contactPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(46, 46),
      new THREE.MeshBasicMaterial({
        map: contactShadowTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.72,
      })
    );
    contactPlane.rotation.x = -Math.PI / 2;
    contactPlane.position.set(-3.0, BASEMENT_DIMS.soilBottomY - 0.06, -1.2);
    scene.add(contactPlane);

    // Build the full 3D Basement B1 model
    const maxAnisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const builtModel: BuiltBasementModel = buildBasementModel(maxAnisotropy);
    scene.add(builtModel.rootGroup);

    // Pre-warm shaders on GPU devices (skipped on software WebGL per threejs skill)
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // OrbitControls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...initialPreset.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.075;
    controls.minDistance = 6.5;
    controls.maxDistance = 88;
    controls.maxPolarAngle = Math.PI * 0.485;
    controls.update();

    // Smooth camera transition state (canceled on arrival or user orbit start)
    let isTransitioning = false;
    let targetFov = initialPreset.fov;
    let lastTime = performance.now();

    const updateAnnotations = () => {
      if (!layersRef.current.annotations) {
        setPins((prev) => (prev.length === 0 ? prev : []));
        return;
      }
      const w = renderer.domElement.clientWidth;
      const h = renderer.domElement.clientHeight;
      const nextPins: ProjectedPin[] = ARCHITECTURAL_ANNOTATIONS.map((ann) => {
        _projVec.set(ann.anchor[0], ann.anchor[1], ann.anchor[2]).project(camera);
        const visible = _projVec.z >= -1 && _projVec.z <= 1;
        return {
          id: ann.id,
          title: ann.title,
          subtitle: ann.subtitle,
          x: (_projVec.x * 0.5 + 0.5) * w,
          y: (-_projVec.y * 0.5 + 0.5) * h,
          visible,
        };
      });
      setPins(nextPins);
    };

    // Coalesced on-demand renderer with software-WebGL afterDraw pacing
    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) return;
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } else {
        frameId = window.setTimeout(cb, 80);
      }
    };

    const requestRender = () => {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = window.requestAnimationFrame(() => {
        if (disposed) return;
        renderDirty = false;

        const now = performance.now();
        const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
        lastTime = now;

        let needsMoreFrames = false;

        if (isTransitioning) {
          if (isSoftwareGl) {
            // Immediate crisp snap on software WebGL so preset switches never lag
            camera.position.copy(_targetPos);
            controls.target.copy(_targetLook);
            camera.fov = targetFov;
            camera.updateProjectionMatrix();
            isTransitioning = false;
          } else {
            const lambda = 7.5;
            camera.position.x = THREE.MathUtils.damp(camera.position.x, _targetPos.x, lambda, dt);
            camera.position.y = THREE.MathUtils.damp(camera.position.y, _targetPos.y, lambda, dt);
            camera.position.z = THREE.MathUtils.damp(camera.position.z, _targetPos.z, lambda, dt);
            controls.target.x = THREE.MathUtils.damp(controls.target.x, _targetLook.x, lambda, dt);
            controls.target.y = THREE.MathUtils.damp(controls.target.y, _targetLook.y, lambda, dt);
            controls.target.z = THREE.MathUtils.damp(controls.target.z, _targetLook.z, lambda, dt);
            camera.fov = THREE.MathUtils.damp(camera.fov, targetFov, lambda, dt);
            camera.updateProjectionMatrix();

            const posErr = camera.position.distanceTo(_targetPos);
            const tgtErr = controls.target.distanceTo(_targetLook);
            if (posErr < 0.04 && tgtErr < 0.04 && Math.abs(camera.fov - targetFov) < 0.08) {
              camera.position.copy(_targetPos);
              controls.target.copy(_targetLook);
              camera.fov = targetFov;
              camera.updateProjectionMatrix();
              isTransitioning = false;
            } else {
              needsMoreFrames = true;
            }
          }
        }

        const damped = controls.update();
        if (damped && !isSoftwareGl) {
          needsMoreFrames = true;
        }

        renderer.render(scene, camera);
        updateAnnotations();

        const done = () => {
          if (disposed) return;
          renderBusy = false;
          if (renderDirty || needsMoreFrames) {
            requestRender();
          }
        };

        if (isSoftwareGl) {
          afterDraw(done);
        } else {
          done();
        }
      });
    };

    const onControlStart = () => {
      isTransitioning = false;
    };
    const onControlChange = () => {
      requestRender();
    };
    controls.addEventListener('start', onControlStart);
    controls.addEventListener('change', onControlChange);

    const onResize = () => {
      if (!container || disposed) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };
    window.addEventListener('resize', onResize);

    const applyLayers = (l: LayerVisibility) => {
      builtModel.layers.terrain.visible = l.terrain;
      builtModel.layers.mep.visible = l.mep;
      builtModel.layers.lighting.visible = l.lighting;
      builtModel.layers.props.visible = l.props;
      requestRender();
    };

    const applyLighting = (mode: LightingPreset) => {
      if (mode === 'studio') {
        scene.background = studioBg.clone();
        if (scene.fog instanceof THREE.Fog) scene.fog.color.copy(studioBg);
        keyLight.intensity = 1.48;
        hemiLight.intensity = 0.72;
        fillLight.intensity = 0.52;
        scene.environmentIntensity = 0.52;
        contactPlane.visible = true;
        interiorLights.forEach((pl) => {
          pl.intensity = 5.2;
        });
      } else {
        scene.background = interiorBg.clone();
        if (scene.fog instanceof THREE.Fog) scene.fog.color.copy(interiorBg);
        keyLight.intensity = 0.42;
        hemiLight.intensity = 0.3;
        fillLight.intensity = 0.22;
        scene.environmentIntensity = 0.28;
        contactPlane.visible = false;
        interiorLights.forEach((pl) => {
          pl.intensity = 10.5;
        });
      }
      requestRender();
    };

    const moveToPreset = (preset: CameraPreset) => {
      _targetPos.set(...preset.position);
      _targetLook.set(...preset.target);
      targetFov = preset.fov;
      isTransitioning = true;
      lastTime = performance.now();
      requestRender();
    };

    sceneApiRef.current = {
      applyLayers,
      applyLighting,
      moveToPreset,
      requestRender,
    };

    // Initial layer & lighting sync + first render
    applyLayers(layersRef.current);
    applyLighting(lightingMode);

    onModelReadyRef.current(builtModel.stats, {
      getExportRoot: () => builtModel.rootGroup,
      resetCamera: () => moveToPreset(CAMERA_PRESETS[0]),
    });

    requestRender();

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      controls.removeEventListener('start', onControlStart);
      controls.removeEventListener('change', onControlChange);
      controls.dispose();
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);

      builtModel.dispose();
      contactPlane.geometry.dispose();
      (contactPlane.material as THREE.Material).dispose();
      contactShadowTex.dispose();
      envTarget.dispose();
      renderer.dispose();

      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      sceneApiRef.current = null;
    };
    // Mount WebGL canvas once per component lifecycle
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync layer toggles without remounting WebGL
  useEffect(() => {
    sceneApiRef.current?.applyLayers(layers);
  }, [layers]);

  // Sync lighting preset without remounting WebGL
  useEffect(() => {
    sceneApiRef.current?.applyLighting(lightingMode);
  }, [lightingMode]);

  // Sync camera preset changes
  useEffect(() => {
    if (cameraRequestNonce === 0) return;
    const preset = CAMERA_PRESETS.find((p) => p.id === activeCameraId);
    if (preset) {
      sceneApiRef.current?.moveToPreset(preset);
    }
  }, [activeCameraId, cameraRequestNonce]);

  return (
    <div className="relative w-full h-full overflow-hidden">
      {/* Isolated empty mount container for WebGLRenderer */}
      <div
        ref={mountRef}
        data-testid="basement-webgl-container"
        className="w-full h-full cursor-grab active:cursor-grabbing"
      />

      {/* Optional projected 3D architectural annotation pins */}
      {layers.annotations && pins.length > 0 && (
        <div
          className="pointer-events-none absolute inset-0 overflow-hidden z-10"
          aria-label="Anotasi dimensi arsitektur"
        >
          {pins.map(
            (pin) =>
              pin.visible && (
                <div
                  key={pin.id}
                  style={{
                    transform: `translate(${Math.round(pin.x)}px, ${Math.round(pin.y)}px) translate(-50%, -100%)`,
                  }}
                  className="absolute top-0 left-0 bg-white/95 border border-slate-300 shadow-sm px-2.5 py-1.5 rounded-md max-w-[210px]"
                >
                  <div className="text-[11px] font-semibold text-slate-900 leading-tight whitespace-nowrap">
                    {pin.title}
                  </div>
                  <div className="text-[10px] font-mono-tabular text-slate-600 leading-tight mt-0.5 whitespace-nowrap">
                    {pin.subtitle}
                  </div>
                </div>
              )
          )}
        </div>
      )}

      {/* Graceful fallback if WebGL context is lost */}
      {contextLost && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-100 text-slate-800 p-6">
          <div className="max-w-md text-center bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
            <h2 className="text-base font-semibold text-slate-900">Konteks WebGL Terputus</h2>
            <p className="mt-2 text-sm text-slate-600">
              Mesin grafis 3D sedang memulihkan tampilan. Muat ulang halaman jika pratinjau tidak kembali otomatis.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
