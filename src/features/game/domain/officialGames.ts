import type { EventKind, FirstBatterResult, Game, Pitcher, TeamSide } from '../../cel/domain/types';
import { eventKinds } from '../../cel/domain/types';
import { createGame, createId } from './game';
import { officialFixtures } from './officialFixtures';
import tunasFixtures from './tunasFixtures.json';

export interface OfficialFixture {
  id: number;
  homeTeam: string;
  awayTeam: string;
  date: string;
  score: { home: number; away: number };
  pitchers: Pitcher[];
  segments: { id: string; pitcherId: string; inning: number; outs: number; firstBatter: FirstBatterResult; otherReaches: number; errorReaches: number; counts: Record<EventKind, number> }[];
  inherited: { fromId: string; toId: string; count: number }[];
}

export { officialFixtures };
export const officialTunasFixtures = tunasFixtures as OfficialFixture[];

export function officialSourceUrl(id: number) {
  return `https://www.beisbolcubano.cu/estadisticas/BoxScore?idJuego=${id}`;
}

export function restoreOfficialContext(game: Game): Game {
  if (!game.reference || game.segments.every((segment) => segment.errorReaches !== undefined)) return game;
  const fixture = officialFixtures.find((item) => item.id === game.reference?.sourceId);
  if (!fixture) return game;
  return { ...game, segments: game.segments.map((segment) => {
    if (segment.errorReaches !== undefined) return segment;
    const pitcher = game.pitchers.find((item) => item.id === segment.pitcherId);
    const original = fixture.pitchers.find((item) => item.team === pitcher?.team && item.number === pitcher?.number);
    const originalSegment = fixture.segments.find((item) => item.pitcherId === original?.id && item.inning === segment.inning);
    return { ...segment, otherReaches: originalSegment?.otherReaches ?? segment.otherReaches ?? 0, errorReaches: originalSegment?.errorReaches ?? 0 };
  }) };
}

export function importOfficialGame(fixture: OfficialFixture): Game {
  const game = createGame({ homeTeam: fixture.homeTeam, awayTeam: fixture.awayTeam, date: fixture.date, competition: '65.ª Serie Nacional de Béisbol' });
  const pitchers = fixture.pitchers.map((pitcher) => ({ ...pitcher, id: createId() }));
  const pitcherIds = new Map(fixture.pitchers.map((pitcher, index) => [pitcher.id, pitchers[index].id]));
  const segments = fixture.segments.map((segment) => ({
    id: createId(), pitcherId: pitcherIds.get(segment.pitcherId)!, inning: segment.inning, outs: segment.outs,
    firstBatter: segment.firstBatter, otherReaches: segment.otherReaches, errorReaches: segment.errorReaches, closed: true,
    events: eventKinds.flatMap((kind) => Array.from({ length: segment.counts[kind] }, () => ({ id: createId(), kind, inheritedRunId: undefined as string | undefined }))),
  }));
  const segmentIds = new Map(fixture.segments.map((segment, index) => [segment.id, segments[index]]));
  for (const inherited of fixture.inherited) {
    const source = segmentIds.get(inherited.fromId)!;
    const receiver = segmentIds.get(inherited.toId)!;
    const sourceRuns = source.events.filter((event) => event.kind === 'earnedRun' && !event.inheritedRunId);
    for (let index = 0; index < inherited.count; index++) {
      const inheritedRunId = createId();
      sourceRuns[index].inheritedRunId = inheritedRunId;
      receiver.events.push({ id: createId(), kind: 'earnedRun', inheritedRunId });
    }
  }
  return { ...game, pitchers, segments, status: 'completed', reference: {
    sourceId: fixture.id, url: officialSourceUrl(fixture.id), score: fixture.score,
    notes: fixture.id === 19 ? 'En el cuarto inning alto, el primer bateador del relevista no completó su turno (out de un corredor). Se dejó exento de la penalización.' : fixture.id === 9 ? 'La única carrera sucia del abridor local se atribuyó a la primera entrada por el error registrado en esa media entrada.' : undefined,
  } };
}

export function importOfficialTeam(fixture: OfficialFixture, team: TeamSide): Game {
  const game = importOfficialGame(fixture);
  const pitchers = game.pitchers.filter((pitcher) => pitcher.team === team);
  const pitcherIds = new Set(pitchers.map((pitcher) => pitcher.id));
  return { ...game, evaluationTeam: team, pitchers, segments: game.segments.filter((segment) => pitcherIds.has(segment.pitcherId)) };
}
