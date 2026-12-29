/**
 * Centralized configuration and palette for Nautilus Thermopile.
 */
export const CONFIG = Object.freeze({
  title: 'Nautilus Thermopile',

  // Loop & timing
  maxDeltaTime: 0.05, // Clamp dt to 50ms to prevent simulation spikes
  maxDpr: 2,          // Cap devicePixelRatio for sharp yet fast rendering

  // Ambient placeholder layer (Phase 1 visual heartbeat)
  ambientParticleCount: 42,

  // Visual palette
  colors: Object.freeze({
    bgTop: '#0b2033',
    bgMid: '#071321',
    bgBottom: '#03080f',
    grid: 'rgba(95, 209, 230, 0.06)',
    spiral: 'rgba(226, 178, 92, 0.22)',
    thermalGlow: 'rgba(255, 122, 61, 0.16)',
    particle: 'rgba(147, 212, 232, 0.38)',
    debugBg: 'rgba(4, 12, 20, 0.72)',
    debugText: '#8fd8ec',
  }),

  // Feature flags
  defaults: Object.freeze({
    showDebug: true,
  }),
});
