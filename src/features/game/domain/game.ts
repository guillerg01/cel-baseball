import type { EventKind, FirstBatterResult, Game, InningSegment, Pitcher, RecordedEvent, TeamSide } from '../../cel/domain/types';
import { countEvents } from '../../cel/domain/calculate';
import { availableInheritedRuns, responsibleEarnedRuns, runnerOpportunities, validateGameForCompletion, validateSegment } from './validation';

let idSequence = 0;
export function createId(): string {
  idSequence += 1;
  return `${Date.now().toString(36)}-${idSequence.toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function createGame(input: Pick<Game, 'homeTeam' | 'awayTeam' | 'date' | 'competition' | 'evaluationTeam'>): Game {
  const now = new Date().toISOString();
  return { ...input, id: createId(), status: 'active', pitchers: [], segments: [], createdAt: now, updatedAt: now };
}

function touch(game: Game): Game { return { ...game, updatedAt: new Date().toISOString() }; }

export function addPitcher(game: Game, input: Omit<Pitcher, 'id'>): { game: Game; pitcher: Pitcher } {
  if (game.evaluationTeam && input.team !== game.evaluationTeam) throw new Error('Pitcher must belong to the evaluated team');
  const pitcher = { ...input, name: input.name.trim(), id: createId() };
  return { game: touch({ ...game, pitchers: [...game.pitchers, pitcher] }), pitcher };
}

export function teamName(game: Game, side: TeamSide): string {
  return side === 'home' ? game.homeTeam : game.awayTeam;
}

export function findPitcher(game: Game, id: string): Pitcher | undefined {
  return game.pitchers.find((pitcher) => pitcher.id === id);
}

export function findSegment(game: Game, pitcherId: string, inning: number): InningSegment | undefined {
  return game.segments.find((segment) => segment.pitcherId === pitcherId && segment.inning === inning);
}

export function teamInningOuts(game: Game, team: TeamSide, inning: number, exceptId?: string): number {
  return game.segments.reduce((sum, segment) => sum + (
    segment.id !== exceptId && segment.inning === inning && findPitcher(game, segment.pitcherId)?.team === team ? segment.outs : 0
  ), 0);
}

export function startSegment(game: Game, pitcherId: string, inning: number): { game: Game; segment: InningSegment } | null {
  const existing = findSegment(game, pitcherId, inning);
  if (existing) return { game, segment: existing };
  const pitcher = findPitcher(game, pitcherId);
  if (!pitcher || game.status === 'completed' || !Number.isInteger(inning) || inning < 1 || teamInningOuts(game, pitcher.team, inning) >= 3) return null;
  const previousInnings = new Set(game.segments.filter((segment) => segment.inning < inning && findPitcher(game, segment.pitcherId)?.team === pitcher.team).map((segment) => segment.inning));
  if ([...previousInnings].some((previous) => teamInningOuts(game, pitcher.team, previous) < 3)) return null;
  const segment: InningSegment = { id: createId(), pitcherId, inning, outs: 0, firstBatter: 'pending', otherReaches: 0, errorReaches: 0, events: [], closed: false };
  return { game: touch({ ...game, segments: [...game.segments, segment] }), segment };
}

function updateSegment(game: Game, id: string, update: (segment: InningSegment) => InningSegment): Game {
  if (game.status === 'completed') return game;
  return touch({ ...game, segments: game.segments.map((segment) => segment.id === id ? update(segment) : segment) });
}

export function setFirstBatter(game: Game, segmentId: string, result: FirstBatterResult): Game {
  return updateSegment(game, segmentId, (segment) => ({ ...segment, firstBatter: result }));
}

export function setOtherReaches(game: Game, segmentId: string, count: number): Game {
  if (!Number.isInteger(count) || count < 0 || count > 99) return game;
  return updateSegment(game, segmentId, (segment) => ({ ...segment, otherReaches: count }));
}

export function setErrorReaches(game: Game, segmentId: string, count: number): Game {
  if (!Number.isInteger(count) || count < 0 || count > 99) return game;
  return updateSegment(game, segmentId, (segment) => ({ ...segment, errorReaches: count }));
}

export function setOuts(game: Game, segmentId: string, outs: number): Game {
  const segment = game.segments.find((item) => item.id === segmentId);
  const pitcher = segment && findPitcher(game, segment.pitcherId);
  if (!segment || !pitcher || !Number.isInteger(outs) || outs < 0 || outs > 3 - teamInningOuts(game, pitcher.team, segment.inning, segmentId)) return game;
  return updateSegment(game, segmentId, (item) => ({ ...item, outs }));
}

const batterEvents: EventKind[] = ['single', 'double', 'triple', 'homeRun', 'walk', 'hitByPitch'];

export function addEvent(game: Game, segmentId: string, kind: EventKind, live = false): Game {
  const segment = game.segments.find((item) => item.id === segmentId);
  const pitcher = segment && findPitcher(game, segment.pitcherId);
  if (live && segment && pitcher && kind !== 'earnedRun' && teamInningOuts(game, pitcher.team, segment.inning) >= 3) return game;
  if (live && segment && kind === 'earnedRun' && responsibleEarnedRuns(game, segment) >= runnerOpportunities(segment)) return game;
  const event: RecordedEvent = { id: createId(), kind };
  return updateSegment(game, segmentId, (segment) => ({
    ...segment,
    events: [...segment.events, event],
    firstBatter: live && segment.firstBatter === 'pending' && segment.outs === 0 && batterEvents.includes(kind) ? 'notRetired' : segment.firstBatter,
  }));
}

export function removeEvent(game: Game, segmentId: string, kind: EventKind): Game {
  if (game.status === 'completed') return game;
  const segment = game.segments.find((item) => item.id === segmentId);
  const record = segment && [...segment.events].reverse().find((event) => event.kind === kind);
  if (!record) return game;
  return touch({ ...game, segments: game.segments.map((item) => ({
    ...item,
    events: item.events.filter((event) => event.id !== record.id && (!record.inheritedRunId || event.inheritedRunId !== record.inheritedRunId)),
  })) });
}

export function setEventCount(game: Game, segmentId: string, kind: EventKind, count: number): Game {
  if (!Number.isInteger(count) || count < 0 || count > 99 || game.status === 'completed') return game;
  const segment = game.segments.find((item) => item.id === segmentId);
  if (!segment) return game;
  const previous = countEvents(segment)[kind];
  let next = game;
  for (let index = previous; index < count; index++) next = addEvent(next, segmentId, kind);
  for (let index = count; index < previous; index++) next = removeEvent(next, segmentId, kind);
  return next;
}

export function inheritedRunCandidates(game: Game, segmentId: string): InningSegment[] {
  const index = game.segments.findIndex((segment) => segment.id === segmentId);
  const current = game.segments[index];
  const pitcher = current && findPitcher(game, current.pitcherId);
  if (!current || pitcher?.role !== 'reliever') return [];
  return game.segments.slice(0, index).filter((segment) => segment.inning === current.inning && findPitcher(game, segment.pitcherId)?.team === pitcher.team && availableInheritedRuns(game, segment) > 0);
}

export function addInheritedRun(game: Game, segmentId: string, sourceSegmentId: string): Game {
  if (game.status === 'completed' || !inheritedRunCandidates(game, segmentId).some((segment) => segment.id === sourceSegmentId)) return game;
  const inheritedRunId = createId();
  return touch({ ...game, segments: game.segments.map((segment) => segment.id === segmentId || segment.id === sourceSegmentId
    ? { ...segment, events: [...segment.events, { id: createId(), kind: 'earnedRun', inheritedRunId }] } : segment) });
}

export function closeSegment(game: Game, segmentId: string): Game {
  const segment = game.segments.find((item) => item.id === segmentId);
  if (!segment || validateSegment(game, segment).length) return game;
  return updateSegment(game, segmentId, (segment) => ({ ...segment, closed: true }));
}

export function reopenSegment(game: Game, segmentId: string): Game {
  return updateSegment(game, segmentId, (segment) => ({ ...segment, closed: false }));
}

export function completeGame(game: Game): Game {
  if (validateGameForCompletion(game)) return game;
  return touch({ ...game, status: 'completed', segments: game.segments.map((segment) => ({ ...segment, closed: true })) });
}

export function reopenGame(game: Game): Game { return touch({ ...game, status: 'active' }); }
