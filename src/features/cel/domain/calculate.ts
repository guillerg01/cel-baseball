import { eventKinds, type Classification, type EventKind, type Game, type InningSegment, type Pitcher, type PitcherRole } from './types';
import { classifyScore, penalties, STARTING_POINTS } from './rules';

export type EventCounts = Record<EventKind, number>;

export function countEvents(segment: InningSegment): EventCounts {
  const counts = Object.fromEntries(eventKinds.map((kind) => [kind, 0])) as EventCounts;
  for (const event of segment.events) counts[event.kind] += 1;
  return counts;
}

export interface SegmentScore {
  points: number;
  rawPoints: number;
  penalty: number;
  firstBatterPenalty: number;
  counts: EventCounts;
  forcedZero: boolean;
  classification: Classification;
}

export function calculateSegment(segment: InningSegment, role: PitcherRole): SegmentScore {
  const counts = countEvents(segment);
  const weights = penalties[role];
  const firstBatterPenalty = segment.firstBatter === 'notRetired' ? weights.firstBatter : 0;
  const penalty = eventKinds.reduce((total, kind) => total + counts[kind] * weights[kind], firstBatterPenalty);
  const rawPoints = STARTING_POINTS - penalty;
  const forcedZero = segment.closed && segment.outs === 0;
  const points = forcedZero ? 0 : rawPoints;
  return { points, rawPoints, penalty, firstBatterPenalty, counts, forcedZero, classification: classifyScore(role, points) };
}

export interface PitcherSummary {
  points: number;
  possiblePoints: number;
  cel: number | null;
  segmentsPlayed: number;
  outs: number;
  penalty: number;
  classification: Classification | null;
  provisional: boolean;
}

export function pitcherSegments(game: Game, pitcherId: string): InningSegment[] {
  return game.segments.filter((segment) => segment.pitcherId === pitcherId).sort((a, b) => a.inning - b.inning);
}

export function summarizePitcher(game: Game, pitcher: Pitcher): PitcherSummary {
  const segments = pitcherSegments(game, pitcher.id);
  const scores = segments.map((segment) => calculateSegment(segment, pitcher.role));
  const points = scores.reduce((sum, score) => sum + score.points, 0);
  const possiblePoints = segments.length * STARTING_POINTS;
  const cel = segments.length ? (points / possiblePoints) * 100 : null;
  return {
    points, possiblePoints, cel, segmentsPlayed: segments.length,
    outs: segments.reduce((sum, segment) => sum + segment.outs, 0),
    penalty: scores.reduce((sum, score) => sum + score.penalty, 0),
    classification: cel === null ? null : classifyScore(pitcher.role, cel),
    provisional: segments.some((segment) => !segment.closed),
  };
}

export function formatCel(cel: number | null): string {
  if (cel === null) return '—';
  return cel.toFixed(1).replace('.', ',');
}

export function formatInnings(outs: number): string {
  return `${Math.floor(outs / 3)}.${outs % 3}`;
}
