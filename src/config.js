/**
 * Centralized configuration and palette for Nautilus Thermopile.
 */
export const CONFIG = Object.freeze({
  title: 'Nautilus Thermopile',

  // Loop & timing
  maxDeltaTime: 0.05, // Clamp dt to 50ms to prevent simulation spikes
  maxDpr: 2,          // Cap devicePixelRatio for sharp yet fast rendering

  // Environment layer counts (Phase 2)
  ambientParticleCount: 64,
  bubbleCount: 48,

  // Cinematic sci-fi palette: dark navy, cyan, orange, red
  colors: Object.freeze({
    bgTop: '#071b32',
    bgMid: '#041020',
    bgAbyss: '#020814',
    bgBottom: '#01040a',
    cyan: '#38e0f8',
    orange: '#ff7a3d',
    red: '#ef4444',
    grid: 'rgba(56, 224, 248, 0.04)',
    spiral: 'rgba(226, 178, 92, 0.22)',
    thermalGlow: 'rgba(255, 122, 61, 0.16)',
    particle: 'rgba(138, 228, 245, 0.45)',
    debugBg: 'rgba(4, 12, 20, 0.72)',
    debugText: '#8fd8ec',
  }),

  // Feature flags
  defaults: Object.freeze({
    showDebug: true,
  }),
});
