export type PitcherRole = 'starter' | 'reliever';
export type TeamSide = 'home' | 'away';
export type FirstBatterResult = 'pending' | 'out' | 'notRetired' | 'exempt';

export const eventKinds = [
  'single', 'double', 'triple', 'homeRun', 'earnedRun', 'walk',
  'hitByPitch', 'wildPitch', 'balk',
] as const;

export type EventKind = (typeof eventKinds)[number];

export interface RecordedEvent {
  id: string;
  kind: EventKind;
  inheritedRunId?: string;
}

export interface Pitcher {
  id: string;
  name: string;
  role: PitcherRole;
  team: TeamSide;
  number: string;
}

export interface InningSegment {
  id: string;
  pitcherId: string;
  inning: number;
  outs: number;
  firstBatter: FirstBatterResult;
  otherReaches?: number;
  errorReaches?: number;
  events: RecordedEvent[];
  closed: boolean;
}

export interface Game {
  id: string;
  homeTeam: string;
  awayTeam: string;
  date: string;
  competition: string;
  status: 'active' | 'completed';
  pitchers: Pitcher[];
  segments: InningSegment[];
  createdAt: string;
  updatedAt: string;
  evaluationTeam?: TeamSide;
  demo?: boolean;
  reference?: { sourceId: number; url: string; score: { home: number; away: number }; notes?: string };
}

export type Classification = 'dominant' | 'effective' | 'risk' | 'critical';
