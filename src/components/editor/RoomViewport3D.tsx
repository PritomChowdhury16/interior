import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  ChevronDown,
  ChevronUp,
  Eye,
  Grid,
  Maximize2,
  Redo2,
  RotateCw,
  Sun,
  Undo2,
} from 'lucide-react';
import type {
  LightingPreset,
  PlacedItem,
  RoomConstraints,
  RoomDimensions,
  RoomFinishes,
} from '../../types/design.ts';
import { clampItemToRoom, getDoorClearanceZone } from '../../lib/spatial.ts';
import {
  buildFurnitureGroup,
  detectSoftwareWebGL,
  getFloorTexture,
} from './threeRoomEngine.ts';

type CameraPreset = 'isometric' | 'eye_level' | 'top_down' | 'window_angle';

interface RoomViewport3DProps {
  dimensions: RoomDimensions;
  constraints: RoomConstraints;
  finishes: RoomFinishes;
  items: PlacedItem[];
  selectedItemId: string | null;
  collidingItemIds: Set<string>;
  readOnly?: boolean;
  compactHero?: boolean;
  viewMode?: '3d' | '2d';
  onChangeViewMode?: (mode: '3d' | '2d') => void;
  onSelectItem?: (id: string | null) => void;
  onMoveItem?: (id: string, x: number, z: number) => void;
  onMoveCommit?: () => void;
  onRotateSelected?: (deltaDeg: number) => void;
  onChangeLighting?: (preset: LightingPreset) => void;
  onUndo?: () => void;
  onRedo?: () => void;
  canUndo?: boolean;
  canRedo?: boolean;
}

const _raycaster = new THREE.Raycaster();
const _pointer = new THREE.Vector2();
const _floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const _hitPoint = new THREE.Vector3();
const _camGoalPos = new THREE.Vector3();
const _camGoalTarget = new THREE.Vector3();

export function RoomViewport3D({
  dimensions,
  constraints,
  finishes,
  items,
  selectedItemId,
  collidingItemIds,
  readOnly = false,
  compactHero = false,
  viewMode = '3d',
  onChangeViewMode,
  onSelectItem,
  onMoveItem,
  onMoveCommit,
  onRotateSelected,
  onChangeLighting,
  onUndo,
  onRedo,
  canUndo = false,
  canRedo = false,
}: RoomViewport3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [activePreset, setActivePreset] = useState<CameraPreset>('isometric');

  // Latest callbacks & state refs so WebGL renderer stays mounted across React updates
  const stateRef = useRef({
    dimensions,
    constraints,
    finishes,
    items,
    selectedItemId,
    collidingItemIds,
    readOnly,
  });
  stateRef.current = {
    dimensions,
    constraints,
    finishes,
    items,
    selectedItemId,
    collidingItemIds,
    readOnly,
  };

  const callbacksRef = useRef({ onSelectItem, onMoveItem, onMoveCommit });
  callbacksRef.current = { onSelectItem, onMoveItem, onMoveCommit };

  const engineRef = useRef<{
    requestRender: () => void;
    rebuildRoom: () => void;
    rebuildFurniture: () => void;
    applyPreset: (preset: CameraPreset) => void;
  } | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#EAE5DC');
    scene.fog = new THREE.Fog('#EAE5DC', 14, 34);

    const width = container.clientWidth || 800;
    const height = container.clientHeight || 540;
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 80);
    camera.position.set(5.4, 4.4, 5.8);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.maxPolarAngle = Math.PI / 2 - 0.04;
    controls.minDistance = 2.4;
    controls.maxDistance = 16;
    controls.target.set(0, 0.65, 0);

    // 3-Point Architectural Lighting Rig
    const hemiLight = new THREE.HemisphereLight('#F4F6F9', '#D6CCBE', 0.85);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#FFF3E0', 1.65);
    keyLight.position.set(-5.5, 6.8, 3.8);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 22;
    keyLight.shadow.camera.left = -6;
    keyLight.shadow.camera.right = 6;
    keyLight.shadow.camera.top = 6;
    keyLight.shadow.camera.bottom = -6;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#DCE6F0', 0.55);
    rimLight.position.set(5, 4, -5);
    scene.add(rimLight);

    const roomGroup = new THREE.Group();
    const furnitureGroup = new THREE.Group();
    scene.add(roomGroup);
    scene.add(furnitureGroup);

    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let camTransitioning = false;
    let lastTime = performance.now();

    function afterDraw(cb: () => void) {
      try {
        const gl = renderer.getContext() as WebGL2RenderingContext;
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          const st = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (st === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } catch {
        frameId = window.setTimeout(cb, 80);
      }
    }

    function requestRender() {
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        renderDirty = false;
        const now = performance.now();
        const delta = Math.min(0.1, (now - lastTime) / 1000);
        lastTime = now;

        if (camTransitioning) {
          const lambda = 7.5;
          camera.position.x = THREE.MathUtils.damp(camera.position.x, _camGoalPos.x, lambda, delta);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, _camGoalPos.y, lambda, delta);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, _camGoalPos.z, lambda, delta);
          controls.target.x = THREE.MathUtils.damp(controls.target.x, _camGoalTarget.x, lambda, delta);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, _camGoalTarget.y, lambda, delta);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, _camGoalTarget.z, lambda, delta);
          if (
            camera.position.distanceTo(_camGoalPos) < 0.03 &&
            controls.target.distanceTo(_camGoalTarget) < 0.03
          ) {
            camTransitioning = false;
          } else {
            renderDirty = true;
          }
        }

        controls.update();
        renderer.render(scene, camera);
        const done = () => {
          renderBusy = false;
          if (renderDirty) requestRender();
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    }

    function disposeGroup(g: THREE.Group) {
      g.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh || (obj as THREE.LineSegments).isLineSegments) {
          const m = obj as THREE.Mesh;
          m.geometry?.dispose();
          if (Array.isArray(m.material)) {
            m.material.forEach((mat) => mat.dispose());
          } else if (m.material) {
            m.material.dispose();
          }
        }
      });
      while (g.children.length > 0) {
        g.remove(g.children[0]);
      }
    }

    function applyLightingMood() {
      const { finishes: f, dimensions: dim } = stateRef.current;
      if (f.lightingPreset === 'daylight') {
        scene.background = new THREE.Color('#EAE5DC');
        (scene.fog as THREE.Fog).color.set('#EAE5DC');
        keyLight.color.set('#FFF8EE');
        keyLight.intensity = 1.85;
        keyLight.position.set(-dim.width, dim.height * 2.2, dim.depth * 0.8);
        hemiLight.intensity = 0.95;
        renderer.toneMappingExposure = 1.08;
      } else if (f.lightingPreset === 'golden_hour') {
        scene.background = new THREE.Color('#E8E0D4');
        (scene.fog as THREE.Fog).color.set('#E8E0D4');
        keyLight.color.set('#FFCE96');
        keyLight.intensity = 1.75;
        keyLight.position.set(-dim.width * 1.3, dim.height * 1.4, dim.depth * 0.5);
        hemiLight.intensity = 0.72;
        renderer.toneMappingExposure = 1.05;
      } else {
        // evening_warm
        scene.background = new THREE.Color('#272926');
        (scene.fog as THREE.Fog).color.set('#272926');
        keyLight.color.set('#8CA2C4');
        keyLight.intensity = 0.45;
        hemiLight.intensity = 0.42;
        renderer.toneMappingExposure = 1.12;
      }
    }

    function rebuildRoom() {
      disposeGroup(roomGroup);
      applyLightingMood();

      const { dimensions: dim, constraints: con, finishes: fin } = stateRef.current;
      const maxAniso = renderer.capabilities.getMaxAnisotropy();
      const w = dim.width;
      const d = dim.depth;
      const h = dim.height;

      // Exterior architectural stage base
      const plinth = new THREE.Mesh(
        new THREE.BoxGeometry(w + 0.36, 0.16, d + 0.36),
        new THREE.MeshStandardMaterial({ color: '#D4CEC3', roughness: 0.88 })
      );
      plinth.position.y = -0.09;
      plinth.receiveShadow = true;
      roomGroup.add(plinth);

      // Floor slab with procedural texture
      const floorTex = getFloorTexture(fin.floorMaterial, maxAniso);
      floorTex.repeat.set(Math.max(2, Math.round(w / 1.5)), Math.max(2, Math.round(d / 1.5)));
      const floorMat = new THREE.MeshStandardMaterial({
        map: floorTex,
        roughness: fin.floorMaterial === 'honed_travertine' ? 0.46 : 0.62,
        metalness: 0.04,
      });
      const floor = new THREE.Mesh(new THREE.PlaneGeometry(w, d), floorMat);
      floor.rotation.x = -Math.PI / 2;
      floor.position.y = 0;
      floor.receiveShadow = true;
      roomGroup.add(floor);

      // Subtle architectural grid helper over perimeter
      const wallMat = new THREE.MeshStandardMaterial({
        color: fin.wallColor,
        roughness: 0.9,
        metalness: 0.0,
      });
      const trimMat = new THREE.MeshStandardMaterial({
        color: '#E5DFD3',
        roughness: 0.72,
      });
      const frameMat = new THREE.MeshStandardMaterial({
        color: '#2B2C29',
        roughness: 0.35,
        metalness: 0.6,
      });

      const wallThick = 0.12;

      // North Back Wall (-Z)
      const northWall = new THREE.Mesh(new THREE.BoxGeometry(w + wallThick * 2, h, wallThick), wallMat);
      northWall.position.set(0, h / 2, -d / 2 - wallThick / 2);
      northWall.receiveShadow = true;
      northWall.castShadow = !isSoftwareGl;
      roomGroup.add(northWall);

      const northBaseboard = new THREE.Mesh(new THREE.BoxGeometry(w, 0.11, 0.025), trimMat);
      northBaseboard.position.set(0, 0.055, -d / 2 + 0.012);
      roomGroup.add(northBaseboard);

      // West Left Wall (-X)
      const westWall = new THREE.Mesh(new THREE.BoxGeometry(wallThick, h, d + wallThick), wallMat);
      westWall.position.set(-w / 2 - wallThick / 2, h / 2, 0);
      westWall.receiveShadow = true;
      westWall.castShadow = !isSoftwareGl;
      roomGroup.add(westWall);

      const westBaseboard = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.11, d), trimMat);
      westBaseboard.position.set(-w / 2 + 0.012, 0.055, 0);
      roomGroup.add(westBaseboard);

      // Cutaway low architectural curbs on South & East so camera orbit is never obstructed
      const curbMat = new THREE.MeshStandardMaterial({ color: '#DDD7CC', roughness: 0.85 });
      const southCurb = new THREE.Mesh(new THREE.BoxGeometry(w + wallThick * 2, 0.12, wallThick), curbMat);
      southCurb.position.set(0, 0.06, d / 2 + wallThick / 2);
      roomGroup.add(southCurb);

      const eastCurb = new THREE.Mesh(new THREE.BoxGeometry(wallThick, 0.12, d), curbMat);
      eastCurb.position.set(w / 2 + wallThick / 2, 0.06, 0);
      roomGroup.add(eastCurb);

      // Architectural Steel-Mullioned Window Aperture on designated windowWall (west or north)
      const winW = Math.min(2.2, (con.windowWall === 'west' ? d : w) * 0.52);
      const winH = Math.min(1.85, h * 0.62);
      const glassMat = new THREE.MeshPhysicalMaterial({
        color: '#DCE8EC',
        roughness: 0.08,
        metalness: 0.05,
        transparent: true,
        opacity: 0.36,
      });
      const winGroup = new THREE.Group();
      const pane = new THREE.Mesh(new THREE.BoxGeometry(winW, winH, 0.03), glassMat);
      const frameTop = new THREE.Mesh(new THREE.BoxGeometry(winW + 0.08, 0.05, 0.06), frameMat);
      frameTop.position.y = winH / 2;
      const frameBot = new THREE.Mesh(new THREE.BoxGeometry(winW + 0.08, 0.05, 0.06), frameMat);
      frameBot.position.y = -winH / 2;
      const mullionCenter = new THREE.Mesh(new THREE.BoxGeometry(0.035, winH, 0.05), frameMat);
      const frameLeft = new THREE.Mesh(new THREE.BoxGeometry(0.05, winH, 0.06), frameMat);
      frameLeft.position.x = -winW / 2;
      const frameRight = new THREE.Mesh(new THREE.BoxGeometry(0.05, winH, 0.06), frameMat);
      frameRight.position.x = winW / 2;
      winGroup.add(pane, frameTop, frameBot, mullionCenter, frameLeft, frameRight);

      if (con.windowWall === 'west') {
        winGroup.rotation.y = Math.PI / 2;
        winGroup.position.set(-w / 2 + 0.02, h * 0.52, 0);
      } else if (con.windowWall === 'north') {
        winGroup.position.set(0, h * 0.52, -d / 2 + 0.02);
      } else if (con.windowWall === 'east') {
        winGroup.rotation.y = Math.PI / 2;
        winGroup.position.set(w / 2 - 0.01, 0.42, 0);
        winGroup.scale.y = 0.35;
      } else {
        winGroup.position.set(0, 0.42, d / 2 - 0.01);
        winGroup.scale.y = 0.35;
      }
      roomGroup.add(winGroup);

      // Door Clearance Floor Zone Marker (shows architectural swing zone clearly)
      const doorZone = getDoorClearanceZone(dim, con.doorWall);
      const dzW = doorZone.maxX - doorZone.minX;
      const dzD = doorZone.maxZ - doorZone.minZ;
      const dzMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(dzW, dzD),
        new THREE.MeshBasicMaterial({
          color: '#4C6654',
          transparent: true,
          opacity: 0.12,
          depthWrite: false,
        })
      );
      dzMesh.rotation.x = -Math.PI / 2;
      dzMesh.position.set((doorZone.minX + doorZone.maxX) / 2, 0.008, (doorZone.minZ + doorZone.maxZ) / 2);
      roomGroup.add(dzMesh);

      const dzOutline = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(dzW, 0.01, dzD)),
        new THREE.LineBasicMaterial({ color: '#4C6654', transparent: true, opacity: 0.45 })
      );
      dzOutline.position.set((doorZone.minX + doorZone.maxX) / 2, 0.012, (doorZone.minZ + doorZone.maxZ) / 2);
      roomGroup.add(dzOutline);

      requestRender();
    }

    function rebuildFurniture() {
      disposeGroup(furnitureGroup);
      const {
        items: currentItems,
        selectedItemId: selId,
        collidingItemIds: colIds,
        finishes: fin,
      } = stateRef.current;
      const maxAniso = renderer.capabilities.getMaxAnisotropy();

      for (const item of currentItems) {
        const g = buildFurnitureGroup(item, {
          selected: item.id === selId,
          colliding: colIds.has(item.id),
          lampIntensity: fin.lampIntensity,
          maxAnisotropy: maxAniso,
          castShadow: !isSoftwareGl,
        });
        furnitureGroup.add(g);
      }
      requestRender();
    }

    function applyPreset(preset: CameraPreset) {
      const { dimensions: dim } = stateRef.current;
      const span = Math.max(dim.width, dim.depth);
      if (preset === 'isometric') {
        _camGoalPos.set(span * 0.98, span * 0.78, span * 1.05);
        _camGoalTarget.set(0, 0.65, 0);
      } else if (preset === 'eye_level') {
        _camGoalPos.set(dim.width * 0.44, 1.48, dim.depth * 0.72);
        _camGoalTarget.set(-0.2, 0.78, -0.35);
      } else if (preset === 'top_down') {
        _camGoalPos.set(0, span * 1.45, 0.01);
        _camGoalTarget.set(0, 0, 0);
      } else {
        // window_angle
        _camGoalPos.set(-dim.width * 0.35, 1.75, dim.depth * 0.78);
        _camGoalTarget.set(0.2, 0.6, -0.4);
      }
      camTransitioning = true;
      requestRender();
    }

    engineRef.current = {
      requestRender,
      rebuildRoom,
      rebuildFurniture,
      applyPreset,
    };

    // Pointer Selection & Floor-Plane Dragging
    let draggingItemId: string | null = null;
    let dragOffsetX = 0;
    let dragOffsetZ = 0;
    let didDragMove = false;

    const updatePointer = (ev: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      _pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      _pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerDown = (ev: PointerEvent) => {
      if (stateRef.current.readOnly || ev.button !== 0) return;
      updatePointer(ev);
      _raycaster.setFromCamera(_pointer, camera);
      const hits = _raycaster.intersectObjects(furnitureGroup.children, true);
      if (hits.length > 0) {
        const hitId = hits[0].object.userData?.placedItemId as string | undefined;
        if (hitId) {
          callbacksRef.current.onSelectItem?.(hitId);
          const item = stateRef.current.items.find((i) => i.id === hitId);
          if (item && _raycaster.ray.intersectPlane(_floorPlane, _hitPoint)) {
            draggingItemId = hitId;
            dragOffsetX = item.x - _hitPoint.x;
            dragOffsetZ = item.z - _hitPoint.z;
            didDragMove = false;
            controls.enabled = false;
            renderer.domElement.style.cursor = 'grabbing';
          }
          return;
        }
      }
      // Clicked empty room space -> deselect
      if (stateRef.current.selectedItemId) {
        callbacksRef.current.onSelectItem?.(null);
      }
    };

    const onPointerMove = (ev: PointerEvent) => {
      if (!draggingItemId) return;
      updatePointer(ev);
      _raycaster.setFromCamera(_pointer, camera);
      if (_raycaster.ray.intersectPlane(_floorPlane, _hitPoint)) {
        const item = stateRef.current.items.find((i) => i.id === draggingItemId);
        if (!item) return;
        const clamped = clampItemToRoom(
          _hitPoint.x + dragOffsetX,
          _hitPoint.z + dragOffsetZ,
          item.width,
          item.depth,
          item.rotationY,
          stateRef.current.dimensions
        );
        didDragMove = true;
        callbacksRef.current.onMoveItem?.(draggingItemId, clamped.x, clamped.z);
      }
    };

    const onPointerUp = () => {
      if (draggingItemId) {
        if (didDragMove) {
          callbacksRef.current.onMoveCommit?.();
        }
        draggingItemId = null;
        controls.enabled = true;
        renderer.domElement.style.cursor = 'grab';
      }
    };

    const onControlsStart = () => {
      camTransitioning = false;
    };
    const onControlsChange = () => {
      requestRender();
    };

    controls.addEventListener('start', onControlsStart);
    controls.addEventListener('change', onControlsChange);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
      rebuildRoom();
      rebuildFurniture();
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = Math.max(100, entry.contentRect.width);
      const h = Math.max(100, entry.contentRect.height);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    });
    resizeObserver.observe(container);

    rebuildRoom();
    rebuildFurniture();
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }
    requestRender();

    return () => {
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', onControlsStart);
      controls.removeEventListener('change', onControlsChange);
      controls.dispose();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      disposeGroup(roomGroup);
      disposeGroup(furnitureGroup);
      envTex.dispose();
      renderer.dispose();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    engineRef.current?.rebuildRoom();
  }, [dimensions, constraints, finishes]);

  useEffect(() => {
    engineRef.current?.rebuildFurniture();
  }, [items, selectedItemId, collidingItemIds, finishes.lampIntensity]);

  const handlePreset = (preset: CameraPreset) => {
    setActivePreset(preset);
    engineRef.current?.applyPreset(preset);
  };

  return (
    <div className="relative w-full h-full min-h-[360px] bg-[#EAE5DC] overflow-hidden select-none">
      {/* Isolated WebGL canvas mount */}
      <div
        ref={mountRef}
        className="w-full h-full cursor-grab active:cursor-grabbing"
        aria-label="Interactive 3D architectural room viewport"
      />

      {contextLost && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#EAE5DC] text-[#1E1F1C] p-6 text-center">
          <div className="max-w-sm space-y-2">
            <p className="font-semibold">3D Viewport Suspended</p>
            <p className="text-sm text-[#5B5A55]">
              WebGL context was interrupted. Switch to the 2D Floor Plan view or refresh to resume.
            </p>
          </div>
        </div>
      )}

      {/* Minimal top-left spatial spec indicator */}
      <div className="pointer-events-none absolute top-3 left-3 flex items-center gap-2 bg-[#F7F5F0]/95 border border-[#DED8CE] px-3 py-1.5 rounded-lg text-xs text-[#1E1F1C] shadow-sm">
        <span className="font-mono tabular-nums font-medium">
          {dimensions.width.toFixed(1)}m × {dimensions.depth.toFixed(1)}m × {dimensions.height.toFixed(1)}m
        </span>
        <span aria-hidden="true" className="text-[#7C7A72]">·</span>
        <span className="text-[#5B5A55]">{items.length} items</span>
        {!readOnly && (
          <>
            <span aria-hidden="true" className="text-[#7C7A72]">·</span>
            <span className="text-[#4C6654]">Drag items on floor to move</span>
          </>
        )}
      </div>

      {/* Collapsible Bottom Control Dock (Zero Viewport Occlusion) */}
      {!compactHero && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10 flex flex-col items-center max-w-[95%]">
          <button
            type="button"
            onClick={() => setDockCollapsed((v) => !v)}
            className="mb-1.5 inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-[#1E1F1C]/90 text-[#F7F5F0] text-[11px] font-medium hover:bg-[#1E1F1C] transition-colors whitespace-nowrap"
          >
            {dockCollapsed ? (
              <>
                <ChevronUp className="w-3.5 h-3.5" />
                Show Controls
              </>
            ) : (
              <>
                <ChevronDown className="w-3.5 h-3.5" />
                Hide Controls
              </>
            )}
          </button>

          {!dockCollapsed && (
            <div className="flex flex-wrap items-center justify-center gap-2 bg-[#F7F5F0] border border-[#DED8CE] rounded-xl px-3 py-2 shadow-md">
              {/* Camera Presets */}
              <div className="flex items-center gap-1 bg-[#EAE5DC] p-1 rounded-lg">
                {(
                  [
                    ['isometric', 'Isometric'],
                    ['eye_level', 'Eye-Level'],
                    ['top_down', 'Top'],
                    ['window_angle', 'Window'],
                  ] as [CameraPreset, string][]
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => handlePreset(key)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      activePreset === key
                        ? 'bg-white text-[#1E1F1C] shadow-sm'
                        : 'text-[#5B5A55] hover:text-[#1E1F1C]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {/* Lighting Presets */}
              {onChangeLighting && (
                <div className="flex items-center gap-1 bg-[#EAE5DC] p-1 rounded-lg">
                  <Sun className="w-3.5 h-3.5 text-[#5B5A55] ml-1.5 mr-0.5 shrink-0" />
                  {(
                    [
                      ['daylight', 'Day'],
                      ['golden_hour', 'Golden'],
                      ['evening_warm', 'Evening'],
                    ] as [LightingPreset, string][]
                  ).map(([preset, label]) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => onChangeLighting(preset)}
                      className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                        finishes.lightingPreset === preset
                          ? 'bg-white text-[#1E1F1C] shadow-sm'
                          : 'text-[#5B5A55] hover:text-[#1E1F1C]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              )}

              {/* Rotate Selected & Undo/Redo */}
              {!readOnly && (
                <div className="flex items-center gap-1">
                  {selectedItemId && onRotateSelected && (
                    <button
                      type="button"
                      onClick={() => onRotateSelected(45)}
                      title="Rotate selected 45°"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-[#DED8CE] bg-white text-[#1E1F1C] hover:bg-[#EAE5DC] transition-colors whitespace-nowrap shrink-0"
                    >
                      <RotateCw className="w-3.5 h-3.5" />
                      +45°
                    </button>
                  )}
                  {onUndo && (
                    <button
                      type="button"
                      onClick={onUndo}
                      disabled={!canUndo}
                      title="Undo (Ctrl+Z)"
                      className="p-1.5 rounded-lg border border-[#DED8CE] bg-white text-[#1E1F1C] disabled:opacity-40 hover:bg-[#EAE5DC] transition-colors"
                    >
                      <Undo2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                  {onRedo && (
                    <button
                      type="button"
                      onClick={onRedo}
                      disabled={!canRedo}
                      title="Redo (Ctrl+Y)"
                      className="p-1.5 rounded-lg border border-[#DED8CE] bg-white text-[#1E1F1C] disabled:opacity-40 hover:bg-[#EAE5DC] transition-colors"
                    >
                      <Redo2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              )}

              {/* 3D / 2D Plan Switcher */}
              {onChangeViewMode && (
                <div className="flex items-center gap-1 bg-[#EAE5DC] p-1 rounded-lg">
                  <button
                    type="button"
                    onClick={() => onChangeViewMode('3d')}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      viewMode === '3d' ? 'bg-white text-[#1E1F1C] shadow-sm' : 'text-[#5B5A55]'
                    }`}
                  >
                    <Maximize2 className="w-3 h-3" />
                    3D
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeViewMode('2d')}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      viewMode === '2d' ? 'bg-white text-[#1E1F1C] shadow-sm' : 'text-[#5B5A55]'
                    }`}
                  >
                    <Grid className="w-3 h-3" />
                    2D Plan
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {compactHero && (
        <div className="pointer-events-none absolute bottom-3 right-3 bg-[#F7F5F0]/95 border border-[#DED8CE] px-3 py-1.5 rounded-lg text-xs text-[#5B5A55] flex items-center gap-1.5">
          <Eye className="w-3.5 h-3.5 text-[#4C6654]" />
          Drag to orbit · Scroll to zoom
        </div>
      )}
    </div>
  );
}
