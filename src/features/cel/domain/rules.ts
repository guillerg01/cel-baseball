import type { Classification, EventKind, PitcherRole } from './types';

export const METHODOLOGY_VERSION = '1.0';
export const STARTING_POINTS = 100;

export const penalties: Record<PitcherRole, Record<EventKind | 'firstBatter', number>> = {
  starter: {
    firstBatter: 10, single: 10, double: 12, triple: 15, homeRun: 20,
    earnedRun: 6, walk: 20, hitByPitch: 3, wildPitch: 3, balk: 1,
  },
  reliever: {
    firstBatter: 15, single: 8, double: 10, triple: 13, homeRun: 18,
    earnedRun: 4, walk: 22, hitByPitch: 5, wildPitch: 4, balk: 1,
  },
};

export const eventDetails: Record<EventKind, { label: string; short: string; description: string }> = {
  single: { label: 'Sencillo', short: '1B', description: 'Hit de una base' },
  double: { label: 'Doble', short: '2B', description: 'Hit de dos bases' },
  triple: { label: 'Triple', short: '3B', description: 'Hit de tres bases' },
  homeRun: { label: 'Jonrón', short: 'HR', description: 'Cuadrangular permitido' },
  earnedRun: { label: 'Carrera limpia', short: 'CL', description: 'Carrera imputada al lanzador' },
  walk: { label: 'Base por bolas', short: 'BB', description: 'Excluye bases intencionales' },
  hitByPitch: { label: 'Pelotazo', short: 'DB', description: 'Golpeado por lanzamiento' },
  wildPitch: { label: 'Wild pitch', short: 'WP', description: 'Lanzamiento descontrolado' },
  balk: { label: 'Balk', short: 'BK', description: 'Infracción del lanzador' },
};

export const roleLabels: Record<PitcherRole, string> = { starter: 'Abridor', reliever: 'Relevista' };

export const thresholds: Record<PitcherRole, { dominant: number; effective: number; risk: number }> = {
  starter: { dominant: 90, effective: 75, risk: 50 },
  reliever: { dominant: 85, effective: 70, risk: 55 },
};

export const classificationLabels: Record<Classification, string> = {
  dominant: 'Dominante', effective: 'Efectivo', risk: 'Riesgo', critical: 'Crítico',
};

export function classifyScore(role: PitcherRole, score: number): Classification {
  const limits = thresholds[role];
  if (score >= limits.dominant) return 'dominant';
  if (score >= limits.effective) return 'effective';
  if (score >= limits.risk) return 'risk';
  return 'critical';
}
