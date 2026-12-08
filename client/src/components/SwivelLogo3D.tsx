import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { BrandingSettings } from '@shared/types';

interface SwivelLogo3DProps {
  branding: BrandingSettings;
  accentColor: string;
  sizePx?: number;
}

function DefaultChristmasEmblem({ accentColor }: { accentColor: string }) {
  return (
    <svg viewBox="0 0 260 260" className="h-full w-full drop-shadow-[0_12px_28px_rgba(0,0,0,0.55)]">
      <defs>
        <linearGradient id="goldRim" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="45%" stopColor={accentColor} />
          <stop offset="100%" stopColor="#b45309" />
        </linearGradient>
        <radialGradient id="medallionBg" cx="35%" cy="30%" r="75%">
          <stop offset="0%" stopColor="#991b1b" />
          <stop offset="65%" stopColor="#450a0a" />
          <stop offset="100%" stopColor="#1c0505" />
        </radialGradient>
        <linearGradient id="treeGrad" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#34d399" />
          <stop offset="55%" stopColor="#059669" />
          <stop offset="100%" stopColor="#064e3b" />
        </linearGradient>
      </defs>

      {/* Outer ornamental gold ring */}
      <circle cx="130" cy="130" r="118" fill="url(#medallionBg)" stroke="url(#goldRim)" strokeWidth="8" />
      <circle cx="130" cy="130" r="105" fill="none" stroke="url(#goldRim)" strokeWidth="1.5" strokeDasharray="5 6" opacity="0.75" />

      {/* Top Star */}
      <path
        d="M130 34 L137 52 L156 52 L141 63 L146 81 L130 70 L114 81 L119 63 L104 52 L123 52 Z"
        fill="url(#goldRim)"
      />

      {/* Layered Christmas Tree */}
      <path d="M130 68 L175 118 L85 118 Z" fill="url(#treeGrad)" />
      <path d="M130 96 L186 150 L74 150 Z" fill="url(#treeGrad)" />
      <path d="M130 124 L196 184 L64 184 Z" fill="url(#treeGrad)" />

      {/* Trunk */}
      <rect x="118" y="184" width="24" height="22" rx="4" fill="#78350f" stroke="#f59e0b" strokeWidth="1.5" />

      {/* Decorative Baubles */}
      <circle cx="114" cy="112" r="5.5" fill="#fef08a" />
      <circle cx="148" cy="136" r="6" fill="#f87171" />
      <circle cx="106" cy="158" r="6" fill="#38bdf8" />
      <circle cx="156" cy="170" r="6.5" fill="#fde047" />
      <circle cx="128" cy="144" r="5" fill="#ffffff" opacity="0.9" />
    </svg>
  );
}

function GlbViewer({
  url,
  spinStyle,
  speedSec,
  sizePx,
}: {
  url: string;
  spinStyle: BrandingSettings['logoSpinStyle'];
  speedSec: number;
  sizePx: number;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    setError(false);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
    camera.position.set(0, 0.3, 4.2);

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setSize(sizePx, sizePx);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    el.innerHTML = '';
    el.appendChild(renderer.domElement);

    const ambient = new THREE.AmbientLight(0xffffff, 1.3);
    const keyLight = new THREE.DirectionalLight(0xffe8b0, 2.2);
    keyLight.position.set(4, 6, 5);
    const rimLight = new THREE.DirectionalLight(0x93c5fd, 1.1);
    rimLight.position.set(-4, 2, -4);
    scene.add(ambient, keyLight, rimLight);

    let modelGroup: THREE.Group | null = null;
    const loader = new GLTFLoader();
    loader.load(
      url,
      (gltf) => {
        const root = gltf.scene;
        const box = new THREE.Box3().setFromObject(root);
        const center = box.getCenter(new THREE.Vector3());
        const dim = box.getSize(new THREE.Vector3());
        const maxDim = Math.max(dim.x, dim.y, dim.z) || 1;
        const scale = 2.2 / maxDim;

        root.position.sub(center);
        const wrapper = new THREE.Group();
        wrapper.add(root);
        wrapper.scale.setScalar(scale);
        scene.add(wrapper);
        modelGroup = wrapper;
      },
      undefined,
      () => setError(true)
    );

    let rafId = 0;
    const startTime = performance.now();
    const tick = (now: number) => {
      const elapsedSec = (now - startTime) / 1000;
      if (modelGroup) {
        const cycle = (elapsedSec / Math.max(2, speedSec)) * Math.PI * 2;
        if (spinStyle === 'swivel-pendulum') {
          modelGroup.rotation.y = Math.sin(cycle) * 0.6;
          modelGroup.rotation.x = Math.cos(cycle) * 0.08;
        } else {
          modelGroup.rotation.y = cycle;
          modelGroup.rotation.x = Math.sin(cycle) * 0.08;
        }
      }
      renderer.render(scene, camera);
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      renderer.dispose();
      el.innerHTML = '';
    };
  }, [url, spinStyle, speedSec, sizePx]);

  if (error) {
    return (
      <div className="flex h-full w-full items-center justify-center rounded-full border border-amber-400/40 bg-black/30 p-4 text-center text-xs text-amber-200">
        Gagal memuat model 3D GLB.
      </div>
    );
  }

  return <div ref={containerRef} style={{ width: sizePx, height: sizePx }} />;
}

export function SwivelLogo3D({ branding, accentColor, sizePx = 280 }: SwivelLogo3DProps) {
  const depth = Math.max(4, Math.min(28, branding.logoDepthPx || 14));
  const sliceCount = Math.min(14, Math.max(6, Math.round(depth / 1.5)));
  const animationName =
    branding.logoSpinStyle === 'swivel-pendulum' ? 'swivelPendulum' : 'swivel360';
  const durationSec = Math.max(2, branding.logoSpinSpeedSec || 8);

  if (branding.logoMode === 'glb-3d' && branding.logoUrl) {
    return (
      <div className="relative flex flex-col items-center justify-center">
        <div
          className="pointer-events-none absolute inset-0 rounded-full blur-3xl opacity-45"
          style={{ background: accentColor }}
        />
        <GlbViewer
          url={branding.logoUrl}
          spinStyle={branding.logoSpinStyle}
          speedSec={durationSec}
          sizePx={sizePx}
        />
      </div>
    );
  }

  const useUploadedImage = branding.logoMode === 'extruded-2d' && Boolean(branding.logoUrl);

  const renderFace = (isBack = false) =>
    useUploadedImage ? (
      <img
        src={branding.logoUrl!}
        alt={branding.eventTitle}
        className="h-full w-full object-contain drop-shadow-[0_10px_25px_rgba(0,0,0,0.45)]"
        style={isBack ? { filter: 'brightness(0.75) contrast(1.1)' } : undefined}
      />
    ) : (
      <DefaultChristmasEmblem accentColor={accentColor} />
    );

  return (
    <div
      className="relative flex flex-col items-center justify-center select-none"
      style={{ perspective: '1200px', width: sizePx, height: sizePx }}
    >
      {/* Ambient Halo Behind 3D Logo */}
      <div
        className="pointer-events-none absolute inset-4 rounded-full opacity-40 blur-3xl"
        style={{ background: accentColor }}
      />

      {/* 3D Extruded Swivel Stage */}
      <div
        className="preserve-3d relative h-full w-full"
        style={{
          animation: `${animationName} ${durationSec}s linear infinite`,
        }}
      >
        {/* Depth Extrusion Slices */}
        {Array.from({ length: sliceCount }).map((_, idx) => {
          const z = -depth / 2 + (idx / (sliceCount - 1)) * depth;
          const isFront = idx === sliceCount - 1;
          const isBack = idx === 0;
          return (
            <div
              key={idx}
              className="absolute inset-0 flex items-center justify-center overflow-hidden rounded-full"
              style={{
                transform: `translateZ(${z.toFixed(2)}px)`,
                opacity: isFront || isBack ? 1 : 0.72,
                filter: isFront
                  ? 'none'
                  : `brightness(${0.35 + (idx / sliceCount) * 0.3}) saturate(1.15)`,
              }}
            >
              {renderFace(isBack)}
              {isFront && (
                <div
                  className="pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/45 to-transparent"
                  style={{ animation: 'shineSweep 4.2s ease-in-out infinite' }}
                />
              )}
            </div>
          );
        })}
      </div>

      {/* Floor / Pedestal Shadow */}
      <div
        className="pointer-events-none -mt-3 h-4 w-3/5 rounded-full bg-black/55 blur-md"
        style={{ transform: 'rotateX(75deg)' }}
      />
    </div>
  );
}
