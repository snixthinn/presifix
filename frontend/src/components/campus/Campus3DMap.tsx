import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Pause, Play, RotateCcw } from 'lucide-react';

export interface CampusBuildingNode {
  code: string;
  name: string;
  subtitle: string;
  floorsLabel: string;
  x: number;
  z: number;
  w: number;
  h: number;
  d: number;
  shape?: 'box' | 'dome' | 'twin';
  accent: string;
}

export const PRESIDENT_CAMPUS_NODES: CampusBuildingNode[] = [
  {
    code: 'PU-A',
    name: 'Building A — Main Campus & Rectorate',
    subtitle: 'Rectorate, Business & Law, Charles Himawan Auditorium',
    floorsLabel: '5 Floors · 19 Rooms',
    x: 0,
    z: 0,
    w: 4.4,
    h: 3.4,
    d: 2.6,
    shape: 'twin',
    accent: '#16449b',
  },
  {
    code: 'ENG',
    name: 'Building B — Computing & Engineering',
    subtitle: 'CS Labs, AI Lab, IoT & Electrical Labs',
    floorsLabel: '3 Floors · 10 Rooms',
    x: -5.4,
    z: -1.4,
    w: 3.5,
    h: 2.35,
    d: 2.4,
    shape: 'box',
    accent: '#0284c7',
  },
  {
    code: 'LIB',
    name: 'Adam Kurniawan Library',
    subtitle: 'Main Reading Hall, BI Corner & Collaboration Pods',
    floorsLabel: '3 Floors · 8 Rooms',
    x: 5.2,
    z: -1.1,
    w: 3.2,
    h: 2.15,
    d: 2.5,
    shape: 'box',
    accent: '#0d9488',
  },
  {
    code: 'SCI',
    name: 'Fabrication & Engineering Lab Block',
    subtitle: 'FabLab, CNC Machining, Robotics & Mechatronics',
    floorsLabel: '2 Floors · 5 Rooms',
    x: -5.6,
    z: 3.3,
    w: 3.3,
    h: 1.75,
    d: 2.2,
    shape: 'box',
    accent: '#2563eb',
  },
  {
    code: 'PUCC',
    name: 'President University Convention Center',
    subtitle: 'Plenary Hall, VIP Lounge & Exhibition Concourse',
    floorsLabel: '1 Floor · 4 Rooms',
    x: 5.1,
    z: 3.3,
    w: 3.2,
    h: 1.9,
    d: 3.2,
    shape: 'dome',
    accent: '#c28e27',
  },
  {
    code: 'SBH',
    name: 'Student Boarding House (SBH)',
    subtitle: 'Freshmen Residential Wings A & B, Study Lounge',
    floorsLabel: '2 Floors · 5 Rooms',
    x: -3.2,
    z: -5.6,
    w: 3.2,
    h: 2.1,
    d: 1.9,
    shape: 'box',
    accent: '#4f46e5',
  },
  {
    code: 'NBH',
    name: 'New Boarding House (NBH)',
    subtitle: 'Upper-Year Student Housing & Co-Working Hub',
    floorsLabel: '2 Floors · 5 Rooms',
    x: 3.2,
    z: -5.6,
    w: 3.2,
    h: 2.1,
    d: 1.9,
    shape: 'box',
    accent: '#6366f1',
  },
  {
    code: 'SPT',
    name: 'Sports & Student Activity Complex',
    subtitle: 'Indoor Futsal/Basketball Court, Gym & Club Secretariat',
    floorsLabel: '1 Floor · 5 Rooms',
    x: 0,
    z: 4.9,
    w: 4.1,
    h: 1.45,
    d: 2.2,
    shape: 'box',
    accent: '#059669',
  },
];

interface Campus3DMapProps {
  selectedCode: string;
  onSelectBuilding?: (code: string) => void;
  heightClassName?: string;
}

export default function Campus3DMap({
  selectedCode,
  onSelectBuilding,
  heightClassName = 'h-[300px] sm:h-[360px]',
}: Campus3DMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const labelRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const selectedRef = useRef(selectedCode);
  const onSelectRef = useRef(onSelectBuilding);
  const autoRotateRef = useRef(true);
  const resetCameraFnRef = useRef<(() => void) | null>(null);

  const [hoveredCode, setHoveredCode] = useState<string | null>(null);
  const [autoRotate, setAutoRotate] = useState(true);
  const [webglFailed, setWebglFailed] = useState(false);

  selectedRef.current = selectedCode;
  onSelectRef.current = onSelectBuilding;
  autoRotateRef.current = autoRotate;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setAutoRotate(false);
      autoRotateRef.current = false;
    }

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch {
      setWebglFailed(true);
      return;
    }

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 260);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x081529, 0.022);

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 120);
    const defaultCamPos = new THREE.Vector3(12.5, 10.2, 13.8);
    const defaultTarget = new THREE.Vector3(0, 0.7, 0);
    camera.position.copy(defaultCamPos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.maxPolarAngle = Math.PI / 2.22;
    controls.minPolarAngle = Math.PI / 7;
    controls.minDistance = 7;
    controls.maxDistance = 28;
    controls.target.copy(defaultTarget);
    controls.update();

    resetCameraFnRef.current = () => {
      camera.position.copy(defaultCamPos);
      controls.target.copy(defaultTarget);
      controls.update();
    };

    // Lighting
    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x0f172a, 1.05);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfffbeb, 1.85);
    sun.position.set(11, 17, 10);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.near = 2;
    sun.shadow.camera.far = 45;
    sun.shadow.camera.left = -12;
    sun.shadow.camera.right = 12;
    sun.shadow.camera.top = 12;
    sun.shadow.camera.bottom = -12;
    sun.shadow.bias = -0.0005;
    scene.add(sun);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.65);
    rimLight.position.set(-12, 8, -10);
    scene.add(rimLight);

    const disposables: Array<{ dispose: () => void }> = [];
    const track = <T extends { dispose: () => void }>(item: T): T => {
      disposables.push(item);
      return item;
    };

    // Ground campus base + blueprint grid
    const groundGeo = track(new THREE.PlaneGeometry(38, 38));
    const groundMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x0b1c36,
        roughness: 0.92,
        metalness: 0.08,
      })
    );
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    const grid = new THREE.GridHelper(28, 28, 0x2563eb, 0x132b4f);
    grid.position.y = 0.015;
    scene.add(grid);

    // Central campus plaza & promenade walkways
    const plazaGeo = track(new THREE.CylinderGeometry(3.5, 3.6, 0.06, 48));
    const plazaMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x132b4f,
        roughness: 0.75,
        metalness: 0.15,
      })
    );
    const plaza = new THREE.Mesh(plazaGeo, plazaMat);
    plaza.position.set(0, 0.03, 0);
    plaza.receiveShadow = true;
    scene.add(plaza);

    const pathMat = track(
      new THREE.MeshStandardMaterial({ color: 0x1e3a6d, roughness: 0.85, metalness: 0.1 })
    );
    const roadXGeo = track(new THREE.BoxGeometry(15.5, 0.04, 0.9));
    const roadX = new THREE.Mesh(roadXGeo, pathMat);
    roadX.position.set(0, 0.02, 1.7);
    roadX.receiveShadow = true;
    scene.add(roadX);

    const roadZGeo = track(new THREE.BoxGeometry(0.9, 0.04, 13.5));
    const roadZ = new THREE.Mesh(roadZGeo, pathMat);
    roadZ.position.set(0, 0.02, -0.5);
    roadZ.receiveShadow = true;
    scene.add(roadZ);

    // Outdoor court beside SPT
    const courtGeo = track(new THREE.BoxGeometry(2.6, 0.05, 1.5));
    const courtMat = track(new THREE.MeshStandardMaterial({ color: 0x065f46, roughness: 0.8 }));
    const court = new THREE.Mesh(courtGeo, courtMat);
    court.position.set(-3.9, 0.025, 5.1);
    court.receiveShadow = true;
    scene.add(court);

    // Stylized Jababeka foliage spheres
    const trunkMat = track(new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.9 }));
    const leafMat = track(new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.8 }));
    const trunkGeo = track(new THREE.CylinderGeometry(0.06, 0.08, 0.35, 8));
    const leafGeo = track(new THREE.DodecahedronGeometry(0.28, 0));
    const treeCoords: Array<[number, number]> = [
      [-2.7, 1.9],
      [2.8, 1.9],
      [-2.8, -2.5],
      [2.7, -2.5],
      [2.9, 4.9],
      [-7.7, 0.9],
      [7.6, 0.9],
    ];
    for (const [tx, tz] of treeCoords) {
      const trunk = new THREE.Mesh(trunkGeo, trunkMat);
      trunk.position.set(tx, 0.18, tz);
      trunk.castShadow = true;
      const crown = new THREE.Mesh(leafGeo, leafMat);
      crown.position.set(tx, 0.5, tz);
      crown.castShadow = true;
      scene.add(trunk, crown);
    }

    // Build interactive 3D buildings
    interface BuildingRecord {
      node: CampusBuildingNode;
      group: THREE.Group;
      hitMesh: THREE.Mesh;
      bodyMat: THREE.MeshStandardMaterial;
      stripMat: THREE.MeshStandardMaterial;
      anchorTopY: number;
    }

    const records: BuildingRecord[] = [];
    const hitMeshes: THREE.Mesh[] = [];

    for (const node of PRESIDENT_CAMPUS_NODES) {
      const group = new THREE.Group();
      group.position.set(node.x, 0, node.z);

      const accentColor = new THREE.Color(node.accent);
      const bodyMat = track(
        new THREE.MeshStandardMaterial({
          color: 0x172b4d,
          roughness: 0.48,
          metalness: 0.25,
        })
      );
      const stripMat = track(
        new THREE.MeshStandardMaterial({
          color: accentColor,
          emissive: accentColor,
          emissiveIntensity: 0.35,
          roughness: 0.35,
          metalness: 0.4,
        })
      );
      const plinthMat = track(
        new THREE.MeshStandardMaterial({
          color: 0x0f1f3a,
          roughness: 0.75,
        })
      );

      // Plinth pad
      const plinthGeo = track(new THREE.BoxGeometry(node.w + 0.35, 0.14, node.d + 0.35));
      const plinth = new THREE.Mesh(plinthGeo, plinthMat);
      plinth.position.y = 0.07;
      plinth.receiveShadow = true;
      group.add(plinth);

      let hitMesh: THREE.Mesh;
      let anchorTopY = node.h + 0.4;

      if (node.shape === 'dome') {
        const baseGeo = track(new THREE.CylinderGeometry(node.w * 0.48, node.w * 0.52, node.h * 0.68, 28));
        const base = new THREE.Mesh(baseGeo, bodyMat);
        base.position.y = 0.14 + (node.h * 0.68) / 2;
        base.castShadow = true;
        base.receiveShadow = true;
        base.userData.code = node.code;

        const domeGeo = track(
          new THREE.SphereGeometry(node.w * 0.45, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2)
        );
        const dome = new THREE.Mesh(domeGeo, stripMat);
        dome.position.y = 0.14 + node.h * 0.68;
        dome.castShadow = true;

        const ringGeo = track(new THREE.TorusGeometry(node.w * 0.47, 0.04, 10, 32));
        const ring = new THREE.Mesh(ringGeo, stripMat);
        ring.rotation.x = Math.PI / 2;
        ring.position.y = 0.14 + node.h * 0.68;

        group.add(base, dome, ring);
        hitMesh = base;
        anchorTopY = 0.14 + node.h * 0.68 + node.w * 0.45 + 0.35;
      } else {
        const mainGeo = track(new THREE.BoxGeometry(node.w, node.h, node.d));
        const mainMesh = new THREE.Mesh(mainGeo, bodyMat);
        mainMesh.position.y = 0.14 + node.h / 2;
        mainMesh.castShadow = true;
        mainMesh.receiveShadow = true;
        mainMesh.userData.code = node.code;
        group.add(mainMesh);
        hitMesh = mainMesh;

        // Architectural horizontal floor bands
        const levels = Math.max(2, Math.round(node.h * 1.15));
        for (let i = 1; i < levels; i++) {
          const bandGeo = track(new THREE.BoxGeometry(node.w + 0.05, 0.06, node.d + 0.05));
          const band = new THREE.Mesh(bandGeo, stripMat);
          band.position.y = 0.14 + (node.h / levels) * i;
          group.add(band);
        }

        // Roof trim crown
        const capGeo = track(new THREE.BoxGeometry(node.w * 0.92, 0.12, node.d * 0.92));
        const cap = new THREE.Mesh(capGeo, stripMat);
        cap.position.y = 0.14 + node.h + 0.06;
        cap.castShadow = true;
        group.add(cap);

        if (node.shape === 'twin') {
          const audGeo = track(new THREE.BoxGeometry(node.w * 0.46, 0.55, node.d * 0.56));
          const aud = new THREE.Mesh(audGeo, stripMat);
          aud.position.y = 0.14 + node.h + 0.38;
          aud.castShadow = true;
          group.add(aud);
          anchorTopY = 0.14 + node.h + 0.85;
        } else {
          anchorTopY = 0.14 + node.h + 0.42;
        }
      }

      scene.add(group);
      hitMeshes.push(hitMesh);
      records.push({ node, group, hitMesh, bodyMat, stripMat, anchorTopY });
    }

    // Selected building floating gold beacon + ground halo ring
    const beaconMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xe4b653,
        emissive: 0xc28e27,
        emissiveIntensity: 0.75,
        roughness: 0.25,
        metalness: 0.7,
      })
    );
    const beaconMesh = new THREE.Mesh(track(new THREE.OctahedronGeometry(0.24, 0)), beaconMat);
    scene.add(beaconMesh);

    const haloMat = track(
      new THREE.MeshBasicMaterial({
        color: 0xe4b653,
        transparent: true,
        opacity: 0.75,
        side: THREE.DoubleSide,
      })
    );
    const haloRing = new THREE.Mesh(track(new THREE.RingGeometry(1.85, 2.08, 48)), haloMat);
    haloRing.rotation.x = -Math.PI / 2;
    haloRing.position.y = 0.16;
    scene.add(haloRing);

    // Raycasting for hover & click
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let hovered: string | null = null;
    let pointerDownPos = { x: 0, y: 0 };

    const updatePointer = (ev: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const handlePointerDown = (ev: PointerEvent) => {
      pointerDownPos = { x: ev.clientX, y: ev.clientY };
    };

    const handlePointerMove = (ev: PointerEvent) => {
      updatePointer(ev);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(hitMeshes, false);
      const code = (hits[0]?.object?.userData?.code as string | undefined) ?? null;
      if (code !== hovered) {
        hovered = code;
        setHoveredCode(code);
        renderer.domElement.style.cursor = code ? 'pointer' : 'grab';
      }
    };

    const handlePointerUp = (ev: PointerEvent) => {
      const moved = Math.hypot(ev.clientX - pointerDownPos.x, ev.clientY - pointerDownPos.y);
      if (moved > 6) return; // Ignore orbit drags
      updatePointer(ev);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(hitMeshes, false);
      const code = hits[0]?.object?.userData?.code as string | undefined;
      if (code && onSelectRef.current) {
        onSelectRef.current(code);
      }
    };

    renderer.domElement.style.cursor = 'grab';
    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    renderer.domElement.addEventListener('pointermove', handlePointerMove);
    renderer.domElement.addEventListener('pointerup', handlePointerUp);

    // ResizeObserver for crisp responsive rendering
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(entry.contentRect.width, 280);
        const h = Math.max(entry.contentRect.height, 220);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    ro.observe(container);

    // Animation loop
    let rafId = 0;
    const clock = new THREE.Clock();
    const targetLook = new THREE.Vector3();
    const projVec = new THREE.Vector3();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();

      const activeCode = selectedRef.current;
      const activeRec =
        records.find((r) => r.node.code === activeCode) || records[0];

      // Smoothly pan OrbitControls target toward selected building (or center when ALL)
      if (activeCode === 'ALL') {
        targetLook.set(0, 0.7, 0);
      } else if (activeRec) {
        targetLook.set(activeRec.node.x * 0.45, 0.85, activeRec.node.z * 0.45);
      }
      controls.target.lerp(targetLook, 0.055);
      controls.autoRotate = autoRotateRef.current;
      controls.autoRotateSpeed = 0.42;
      controls.update();

      // Highlight selected & hovered buildings
      for (const rec of records) {
        const isSelected = activeCode === rec.node.code;
        const isHover = hovered === rec.node.code;
        const targetY = isSelected ? 0.14 : isHover ? 0.08 : 0;
        rec.group.position.y += (targetY - rec.group.position.y) * 0.14;
        rec.bodyMat.color.setHex(isSelected ? 0x1e40af : isHover ? 0x203a68 : 0x172b4d);
        rec.stripMat.emissiveIntensity = isSelected ? 0.9 : isHover ? 0.6 : 0.3;

        // Project 2D screen badge coordinate over building top
        const labelEl = labelRefs.current[rec.node.code];
        if (labelEl) {
          projVec.set(rec.node.x, rec.anchorTopY + rec.group.position.y, rec.node.z);
          projVec.project(camera);
          const cw = container.clientWidth;
          const ch = container.clientHeight;
          const px = (projVec.x * 0.5 + 0.5) * cw;
          const py = (-projVec.y * 0.5 + 0.5) * ch;
          const visible = projVec.z < 1 && px > 18 && px < cw - 18 && py > 16 && py < ch - 18;
          labelEl.style.opacity = visible ? '1' : '0';
          labelEl.style.pointerEvents = visible ? 'auto' : 'none';
          labelEl.style.transform = `translate3d(${px}px, ${py}px, 0) translate(-50%, -100%)`;
        }
      }

      // Animate gold beacon over selected building (or PU-A when ALL)
      const beaconTarget = activeCode === 'ALL' ? records[0] : activeRec;
      if (beaconTarget) {
        const bob = prefersReduced ? 0 : Math.sin(t * 2.1) * 0.14;
        beaconMesh.position.set(
          beaconTarget.node.x,
          beaconTarget.anchorTopY + 0.48 + bob,
          beaconTarget.node.z
        );
        if (!prefersReduced) {
          beaconMesh.rotation.y = t * 1.1;
        }
        beaconMesh.visible = true;
        haloRing.position.set(beaconTarget.node.x, 0.16, beaconTarget.node.z);
        const pulseScale = prefersReduced ? 1 : 0.94 + Math.sin(t * 2.2) * 0.08;
        haloRing.scale.set(pulseScale, pulseScale, 1);
        haloRing.visible = activeCode !== 'ALL';
      }

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointermove', handlePointerMove);
      renderer.domElement.removeEventListener('pointerup', handlePointerUp);
      controls.dispose();
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const activeNode =
    PRESIDENT_CAMPUS_NODES.find((b) => b.code === (hoveredCode || selectedCode)) ||
    PRESIDENT_CAMPUS_NODES[0];

  if (webglFailed) {
    return (
      <div className="rounded-xl border border-[var(--ff-border)] bg-[var(--ff-obsidian)] text-white p-5">
        <p className="font-mono-code text-xs text-[#e4b653]">3D Campus Preview unavailable on this device</p>
        <p className="text-xs text-slate-300 mt-1">
          Use the building tabs above to inspect President University classrooms and facilities.
        </p>
      </div>
    );
  }

  return (
    <div className="relative rounded-xl overflow-hidden border border-slate-800 bg-[var(--ff-obsidian)] shadow-[var(--ff-shadow-card)] select-none">
      {/* 3D WebGL Canvas Mount */}
      <div ref={containerRef} className={`w-full ${heightClassName} relative`}>
        {/* Projected Floating Building Pins */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          {PRESIDENT_CAMPUS_NODES.map((b) => {
            const isSelected = selectedCode === b.code;
            const isHovered = hoveredCode === b.code;
            return (
              <button
                key={b.code}
                ref={(el) => {
                  labelRefs.current[b.code] = el;
                }}
                type="button"
                onClick={() => onSelectBuilding?.(b.code)}
                className={`absolute left-0 top-0 px-2 py-0.5 rounded-md text-[10px] font-mono-code font-semibold transition-colors shadow-md cursor-pointer border ${
                  isSelected
                    ? 'bg-[#e4b653] text-[#081529] border-amber-200 z-20'
                    : isHovered
                      ? 'bg-[var(--ff-accent)] text-white border-sky-300 z-10'
                      : 'bg-[#081529]/85 text-slate-200 border-white/15 hover:border-[#e4b653]/60'
                }`}
                style={{ opacity: 0 }}
              >
                {b.code}
              </button>
            );
          })}
        </div>
      </div>

      {/* Top Overlay Controls */}
      <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2 pointer-events-none">
        <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-[#081529]/80 backdrop-blur-md border border-white/12 text-[11px] text-slate-200">
          <span className="font-mono-code font-semibold text-[#e4b653]">3D CAMPUS</span>
          <span className="hidden sm:inline text-slate-400">· Drag to rotate · Scroll to zoom · Click building</span>
        </div>

        <div className="flex items-center gap-1.5 pointer-events-auto">
          <button
            type="button"
            onClick={() => setAutoRotate((v) => !v)}
            aria-label={autoRotate ? 'Pause 3D rotation' : 'Resume 3D rotation'}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#081529]/85 hover:bg-[#0f2240] backdrop-blur-md border border-white/15 text-[11px] font-mono-code text-slate-200 cursor-pointer transition-colors"
          >
            {autoRotate ? <Pause className="w-3 h-3 text-[#e4b653]" /> : <Play className="w-3 h-3 text-emerald-400" />}
            <span className="hidden sm:inline">{autoRotate ? 'Auto-orbit' : 'Paused'}</span>
          </button>
          <button
            type="button"
            onClick={() => resetCameraFnRef.current?.()}
            aria-label="Reset 3D camera view"
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#081529]/85 hover:bg-[#0f2240] backdrop-blur-md border border-white/15 text-[11px] font-mono-code text-slate-200 cursor-pointer transition-colors"
          >
            <RotateCcw className="w-3 h-3 text-sky-300" />
            <span className="hidden sm:inline">Reset</span>
          </button>
        </div>
      </div>

      {/* Bottom Selected Building Readout */}
      <div className="px-4 py-2.5 bg-[#061020]/95 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 min-w-0">
          <span className="px-2 py-0.5 rounded bg-[#e4b653] text-[#081529] font-mono-code text-[10.5px] font-bold shrink-0">
            {selectedCode === 'ALL' && !hoveredCode ? 'JBB' : activeNode.code}
          </span>
          <span className="font-semibold text-white truncate">
            {selectedCode === 'ALL' && !hoveredCode
              ? 'President University — Jababeka Campus Overview'
              : activeNode.name}
          </span>
        </div>
        <span className="text-[11px] font-mono-code text-slate-300">
          {selectedCode === 'ALL' && !hoveredCode ? 'Click any 3D block to inspect' : activeNode.floorsLabel}
        </span>
      </div>
    </div>
  );
}
