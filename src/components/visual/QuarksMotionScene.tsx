import React, { useEffect, useImperativeHandle, useRef } from 'react';
import {
  AdditiveBlending,
  CanvasTexture,
  Color,
  MeshBasicMaterial,
  NormalBlending,
  PerspectiveCamera,
  Scene,
  WebGLRenderer,
} from 'three';
import {
  BatchedRenderer,
  Bezier,
  ColorOverLife,
  ColorRange,
  ConstantValue,
  DonutEmitter,
  Gradient,
  IntervalValue,
  OrbitOverLife,
  ParticleSystem,
  PiecewiseBezier,
  RenderMode,
  SizeOverLife,
  SphereEmitter,
  Vector3 as QuarksVector3,
  Vector4 as QuarksVector4,
} from 'three.quarks';
import {
  getQuarksMotionPreset,
  type QuarksMotionPreset,
  type QuarksMotionVariant,
} from '@/lib/quarks-motion-presets';

export interface QuarksMotionSceneHandle {
  triggerBurst: () => void;
}

interface QuarksMotionSceneProps {
  variant: QuarksMotionVariant;
  interactive?: boolean;
  onReady?: () => void;
  onWebGLError?: () => void;
}

function createSoftParticleTexture(isLightSurface: boolean): CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const half = size / 2;
    const gradient = ctx.createRadialGradient(half, half, 0, half, half, half);
    if (isLightSurface) {
      gradient.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
      gradient.addColorStop(0.35, 'rgba(255, 255, 255, 0.65)');
      gradient.addColorStop(0.75, 'rgba(255, 255, 255, 0.16)');
      gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
    } else {
      gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
      gradient.addColorStop(0.28, 'rgba(255, 255, 255, 0.85)');
      gradient.addColorStop(0.65, 'rgba(255, 255, 255, 0.25)');
      gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
    }
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);
  }
  const texture = new CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

function buildOrbitalStream(
  preset: QuarksMotionPreset,
  material: MeshBasicMaterial,
  tone: 'amber' | 'emerald',
  phaseOffsetZ: number
): ParticleSystem {
  const primary = tone === 'amber' ? preset.colors.amberCore.rgb : preset.colors.emeraldAccent.rgb;
  const secondary = tone === 'amber' ? preset.colors.amberSoft.rgb : preset.colors.emeraldSoft.rgb;
  const isLight = preset.surfaceMode === 'light_editorial';
  const maxAlpha = isLight ? 0.52 : 0.92;

  const system = new ParticleSystem({
    duration: 6,
    looping: true,
    prewarm: true,
    startLife: new IntervalValue(2.8, 4.8),
    startSpeed: new IntervalValue(0.18, 0.45),
    startSize:
      preset.id === 'editorial_hero'
        ? new IntervalValue(0.12, 0.28)
        : new IntervalValue(0.08, 0.20),
    startColor: new ColorRange(
      new QuarksVector4(primary[0], primary[1], primary[2], maxAlpha),
      new QuarksVector4(secondary[0], secondary[1], secondary[2], maxAlpha * 0.78)
    ),
    worldSpace: false,
    emissionOverTime: new ConstantValue(
      tone === 'amber' ? preset.ambientParticleCount : Math.max(8, Math.round(preset.ambientParticleCount * 0.65))
    ),
    shape: new DonutEmitter({
      radius: tone === 'amber' ? preset.orbitRadius : preset.orbitRadius * 0.74,
      donutRadius: preset.donutRadius,
      arc: Math.PI * 2,
      thickness: 0.85,
      speed: new ConstantValue(1),
    }),
    material,
    renderMode: RenderMode.BillBoard,
    behaviors: [
      new OrbitOverLife(
        new IntervalValue(tone === 'amber' ? 0.35 : -0.45, tone === 'amber' ? 0.62 : -0.25),
        new QuarksVector3(0.25, 0.92, 0.18).normalize()
      ),
      new SizeOverLife(
        new PiecewiseBezier([[new Bezier(0.25, 0.95, 1.0, 0.0), 0]])
      ),
      new ColorOverLife(
        new Gradient(
          [
            [new QuarksVector3(primary[0], primary[1], primary[2]), 0],
            [new QuarksVector3(secondary[0], secondary[1], secondary[2]), 0.55],
            [new QuarksVector3(primary[0], primary[1], primary[2]), 1],
          ],
          [
            [0, 0],
            [maxAlpha, 0.2],
            [maxAlpha * 0.85, 0.75],
            [0, 1],
          ]
        )
      ),
    ],
  });

  system.emitter.position.set(0, 0, phaseOffsetZ);
  return system;
}

function buildInteractiveBurst(
  preset: QuarksMotionPreset,
  material: MeshBasicMaterial
): ParticleSystem {
  const amber = preset.colors.amberSoft.rgb;
  const emerald = preset.colors.emeraldSoft.rgb;

  const system = new ParticleSystem({
    duration: 1.6,
    looping: false,
    prewarm: false,
    startLife: new IntervalValue(0.65, 1.35),
    startSpeed: new IntervalValue(1.4, 3.4),
    startSize: new IntervalValue(0.08, 0.22),
    startColor: new ColorRange(
      new QuarksVector4(amber[0], amber[1], amber[2], 0.95),
      new QuarksVector4(emerald[0], emerald[1], emerald[2], 0.95)
    ),
    worldSpace: true,
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [
      {
        time: 0,
        count: new ConstantValue(preset.burstCount),
        cycle: 1,
        interval: 0.01,
        probability: 1,
      },
    ],
    shape: new SphereEmitter({
      radius: 0.35,
      arc: Math.PI * 2,
      thickness: 1,
      speed: new ConstantValue(1),
    }),
    material,
    renderMode: RenderMode.BillBoard,
    behaviors: [
      new SizeOverLife(
        new PiecewiseBezier([[new Bezier(1.0, 0.85, 0.35, 0.0), 0]])
      ),
      new ColorOverLife(
        new Gradient(
          [
            [new QuarksVector3(amber[0], amber[1], amber[2]), 0],
            [new QuarksVector3(emerald[0], emerald[1], emerald[2]), 0.65],
            [new QuarksVector3(emerald[0], emerald[1], emerald[2]), 1],
          ],
          [
            [1, 0],
            [0.85, 0.35],
            [0, 1],
          ]
        )
      ),
    ],
  });

  system.stop();
  return system;
}

export const QuarksMotionScene = React.forwardRef<
  QuarksMotionSceneHandle,
  QuarksMotionSceneProps
>(function QuarksMotionScene({ variant, interactive = false, onReady, onWebGLError }, ref) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const burstSystemRef = useRef<ParticleSystem | null>(null);
  const pointerOffsetRef = useRef({ x: 0, y: 0 });

  useImperativeHandle(
    ref,
    () => ({
      triggerBurst: () => {
        const system = burstSystemRef.current;
        if (!system) return;
        system.emitter.position.set(
          pointerOffsetRef.current.x * 1.4,
          pointerOffsetRef.current.y * 0.9,
          0.35
        );
        system.restart();
      },
    }),
    []
  );

  useEffect(() => {
    const container = hostRef.current;
    if (!container) return;

    const preset = getQuarksMotionPreset(variant);
    let renderer: WebGLRenderer;
    try {
      renderer = new WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      onWebGLError?.();
      return;
    }

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 180);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    renderer.setClearColor(new Color(0x000000), 0);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.appendChild(renderer.domElement);

    const scene = new Scene();
    const camera = new PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(0, 0, preset.id === 'editorial_hero' ? 7.5 : 5.4);

    const texture = createSoftParticleTexture(preset.surfaceMode === 'light_editorial');
    const particleMaterial = new MeshBasicMaterial({
      map: texture,
      transparent: true,
      depthWrite: false,
      blending: preset.blendingMode === 'additive' ? AdditiveBlending : NormalBlending,
    });

    const batchRenderer = new BatchedRenderer();
    scene.add(batchRenderer);

    const amberSystem = buildOrbitalStream(preset, particleMaterial, 'amber', 0);
    const emeraldSystem = buildOrbitalStream(preset, particleMaterial, 'emerald', -0.4);
    const burstSystem = buildInteractiveBurst(preset, particleMaterial);

    scene.add(amberSystem.emitter);
    scene.add(emeraldSystem.emitter);
    scene.add(burstSystem.emitter);

    batchRenderer.addSystem(amberSystem);
    batchRenderer.addSystem(emeraldSystem);
    batchRenderer.addSystem(burstSystem);
    burstSystemRef.current = burstSystem;

    // Seed initial subtle burst on dark explainer preview
    if (preset.id === 'motion_explainer_21') {
      burstSystem.restart();
    }

    let isVisible = true;
    let observer: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(
        (entries) => {
          isVisible = entries[0]?.isIntersecting ?? true;
        },
        { threshold: 0.05 }
      );
      observer.observe(container);
    }

    let resizeObserver: ResizeObserver | null = null;
    const handleResize = () => {
      if (!container) return;
      const nextW = Math.max(container.clientWidth, 1);
      const nextH = Math.max(container.clientHeight, 1);
      camera.aspect = nextW / nextH;
      camera.updateProjectionMatrix();
      renderer.setSize(nextW, nextH, false);
    };
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(handleResize);
      resizeObserver.observe(container);
    }

    const handlePointerMove = (e: PointerEvent) => {
      if (!interactive || !container) return;
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      pointerOffsetRef.current = {
        x: ((e.clientX - rect.left) / rect.width - 0.5) * 2,
        y: -(((e.clientY - rect.top) / rect.height) - 0.5) * 2,
      };
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (!interactive) return;
      handlePointerMove(e);
      burstSystem.emitter.position.set(
        pointerOffsetRef.current.x * 1.6,
        pointerOffsetRef.current.y * 0.9,
        0.35
      );
      burstSystem.restart();
    };

    if (interactive) {
      container.addEventListener('pointermove', handlePointerMove, { passive: true });
      container.addEventListener('pointerdown', handlePointerDown);
    }

    let rafId = 0;
    let lastTime = performance.now();
    const animate = (now: number) => {
      rafId = window.requestAnimationFrame(animate);
      if (!isVisible) {
        lastTime = now;
        return;
      }
      const delta = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      // Subtle parallax drift toward pointer
      const targetX = pointerOffsetRef.current.x * (interactive ? 0.35 : 0.12);
      const targetY = pointerOffsetRef.current.y * (interactive ? 0.25 : 0.08);
      camera.position.x += (targetX - camera.position.x) * 0.06;
      camera.position.y += (targetY - camera.position.y) * 0.06;
      camera.lookAt(0, 0, 0);

      batchRenderer.update(delta);
      renderer.render(scene, camera);
    };
    rafId = window.requestAnimationFrame(animate);
    onReady?.();

    return () => {
      window.cancelAnimationFrame(rafId);
      observer?.disconnect();
      resizeObserver?.disconnect();
      if (interactive) {
        container.removeEventListener('pointermove', handlePointerMove);
        container.removeEventListener('pointerdown', handlePointerDown);
      }
      burstSystemRef.current = null;
      batchRenderer.deleteSystem(amberSystem);
      batchRenderer.deleteSystem(emeraldSystem);
      batchRenderer.deleteSystem(burstSystem);
      amberSystem.dispose();
      emeraldSystem.dispose();
      burstSystem.dispose();
      particleMaterial.dispose();
      texture.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [interactive, onReady, onWebGLError, variant]);

  return (
    <div
      ref={hostRef}
      className={`w-full h-full ${interactive ? 'cursor-pointer' : ''}`}
      aria-hidden="true"
    />
  );
});

export default QuarksMotionScene;
