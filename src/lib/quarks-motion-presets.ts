export type QuarksMotionVariant = 'editorial_hero' | 'motion_explainer_21';

export interface QuarksColorStop {
  hex: string;
  rgb: readonly [number, number, number];
}

export interface QuarksMotionPreset {
  id: QuarksMotionVariant;
  title: string;
  subtitle: string;
  badge: string;
  surfaceMode: 'light_editorial' | 'dark_slate';
  blendingMode: 'normal' | 'additive';
  ambientParticleCount: number;
  orbitRadius: number;
  donutRadius: number;
  burstCount: number;
  colors: {
    amberCore: QuarksColorStop;
    amberSoft: QuarksColorStop;
    emeraldAccent: QuarksColorStop;
    emeraldSoft: QuarksColorStop;
  };
}

export const QUARKS_MOTION_PRESETS: Record<QuarksMotionVariant, QuarksMotionPreset> = {
  editorial_hero: {
    id: 'editorial_hero',
    title: 'Editorial Ambient Motion',
    subtitle: 'Partikel 3D amber-emas dan zamrud halus di panggung utama Fixprom.',
    badge: 'Three.Quarks 3D',
    surfaceMode: 'light_editorial',
    blendingMode: 'normal',
    ambientParticleCount: 16,
    orbitRadius: 3.1,
    donutRadius: 0.75,
    burstCount: 14,
    colors: {
      amberCore: { hex: '#D97706', rgb: [0.85, 0.47, 0.02] },
      amberSoft: { hex: '#F59E0B', rgb: [0.96, 0.62, 0.04] },
      emeraldAccent: { hex: '#059669', rgb: [0.02, 0.59, 0.41] },
      emeraldSoft: { hex: '#10B981', rgb: [0.06, 0.73, 0.51] },
    },
  },
  motion_explainer_21: {
    id: 'motion_explainer_21',
    title: '21 — Motion Graphic Explainer Live',
    subtitle: 'Simulasi aliran orbital zamrud-amber ala Vox, Kurzgesagt, Fern & 3Blue1Brown bertenaga Three.Quarks.',
    badge: '3D Live VFX',
    surfaceMode: 'dark_slate',
    blendingMode: 'additive',
    ambientParticleCount: 24,
    orbitRadius: 2.3,
    donutRadius: 0.45,
    burstCount: 28,
    colors: {
      amberCore: { hex: '#F59E0B', rgb: [0.96, 0.62, 0.04] },
      amberSoft: { hex: '#FCD34D', rgb: [0.99, 0.83, 0.30] },
      emeraldAccent: { hex: '#10B981', rgb: [0.06, 0.73, 0.51] },
      emeraldSoft: { hex: '#34D399', rgb: [0.20, 0.83, 0.60] },
    },
  },
};

export function getQuarksMotionPreset(variant: QuarksMotionVariant): QuarksMotionPreset {
  return QUARKS_MOTION_PRESETS[variant];
}

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function supportsWebGL(): boolean {
  if (typeof document === 'undefined') {
    return false;
  }
  try {
    const canvas = document.createElement('canvas');
    return Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'));
  } catch {
    return false;
  }
}

export function shouldEnableQuarksWebGL(): boolean {
  return !prefersReducedMotion() && supportsWebGL();
}
