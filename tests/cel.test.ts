import assert from 'node:assert/strict';
import { test } from 'node:test';
import { calculateSegment, summarizePitcher } from '../src/features/cel/domain/calculate';
import { classifyScore, penalties } from '../src/features/cel/domain/rules';
import type { InningSegment } from '../src/features/cel/domain/types';
import { addEvent, addInheritedRun, addPitcher, closeSegment, createGame, removeEvent, setErrorReaches, setFirstBatter, setOtherReaches, setOuts, startSegment, teamInningOuts } from '../src/features/game/domain/game';
import { validateGameForCompletion, validateSegment } from '../src/features/game/domain/validation';
import { officialFixtures, importOfficialGame, importOfficialTeam, officialTunasFixtures } from '../src/features/game/domain/officialGames';
import { buildSeries, chartGeometry } from '../src/features/cel/domain/chart';

test('the agreed scoring table sums to 100 per role', () => {
  for (const role of ['starter', 'reliever'] as const) assert.equal(Object.values(penalties[role]).reduce((sum, value) => sum + value, 0), 100);
});

const initial: InningSegment = { id: 'one', pitcherId: 'pitcher', inning: 1, closed: false, outs: 2, firstBatter: 'notRetired', events: [{ id: 'a', kind: 'single' }, { id: 'b', kind: 'walk' }] };

test('penalties differ by role and accumulate independently', () => {
  assert.equal(calculateSegment(initial, 'starter').points, 60);
  assert.equal(calculateSegment(initial, 'reliever').points, 55);
});

test('zero outs is provisional until the segment closes', () => {
  const noOuts = { ...initial, outs: 0 };
  assert.equal(calculateSegment(noOuts, 'starter').points, 60);
  assert.equal(calculateSegment({ ...noOuts, closed: true }, 'starter').points, 0);
});

test('negative scores and classification boundaries remain exact', () => {
  const segment = { ...initial, firstBatter: 'out' as const, events: Array.from({ length: 6 }, (_, i) => ({ id: String(i), kind: 'walk' as const })) };
  assert.equal(calculateSegment(segment, 'starter').points, -20);
  assert.equal(classifyScore('starter', 89.999), 'effective');
  assert.equal(classifyScore('starter', 90), 'dominant');
  assert.equal(classifyScore('reliever', 55), 'risk');
  assert.equal(classifyScore('reliever', 54.99), 'critical');
});

test('an exempt first batter does not incur a penalty', () => {
  assert.equal(calculateSegment({ ...initial, firstBatter: 'exempt', events: [] }, 'starter').points, 100);
});

test('a closed zero-out third segment is part of the CEL denominator', () => {
  let game = createGame({ homeTeam: 'A', awayTeam: 'B', date: '2026-12-24', competition: '' });
  const added = addPitcher(game, { name: 'Starter', role: 'starter', team: 'home', number: '1' });
  game = added.game;
  for (const inning of [1, 2, 3]) {
    const current = startSegment(game, added.pitcher.id, inning)!;
    game = setFirstBatter(current.game, current.segment.id, inning === 3 ? 'notRetired' : 'out');
    if (inning === 3) game = addEvent(game, current.segment.id, 'single');
    game = setOuts(game, current.segment.id, inning === 3 ? 0 : 3);
    game = closeSegment(game, current.segment.id);
  }
  assert.equal(summarizePitcher(game, added.pitcher).cel?.toFixed(1), '66.7');
});

test('pitchers sharing an inning cannot exceed three outs and inherited runs are linked', () => {
  let game = createGame({ homeTeam: 'A', awayTeam: 'B', date: '2026-12-24', competition: '' });
  const starter = addPitcher(game, { name: 'Starter', role: 'starter', team: 'home', number: '' });
  const relief = addPitcher(starter.game, { name: 'Reliever', role: 'reliever', team: 'home', number: '' });
  const first = startSegment(relief.game, starter.pitcher.id, 1)!;
  game = setFirstBatter(first.game, first.segment.id, 'out');
  game = addEvent(game, first.segment.id, 'single');
  game = closeSegment(setOuts(game, first.segment.id, 1), first.segment.id);
  const second = startSegment(game, relief.pitcher.id, 1)!;
  game = setOuts(second.game, second.segment.id, 3);
  assert.equal(teamInningOuts(game, 'home', 1), 1);
  game = setOuts(game, second.segment.id, 2);
  assert.equal(teamInningOuts(game, 'home', 1), 3);
  game = addInheritedRun(game, second.segment.id, first.segment.id);
  assert.equal(summarizePitcher(game, starter.pitcher).points, 84);
  assert.equal(summarizePitcher(game, relief.pitcher).points, 96);
  game = removeEvent(game, second.segment.id, 'earnedRun');
  assert.equal(summarizePitcher(game, starter.pitcher).points, 90);
  assert.equal(summarizePitcher(game, relief.pitcher).points, 100);
});

test('three pitchers may contribute to the same inning before the next inning starts', () => {
  const game = createGame({ homeTeam: 'A', awayTeam: 'B', date: '2026-12-26', competition: '', evaluationTeam: 'home' });
  const starter = addPitcher(game, { name: 'Starter', role: 'starter', team: 'home', number: '1' });
  const relief = addPitcher(starter.game, { name: 'Reliever 1', role: 'reliever', team: 'home', number: '2' });
  const last = addPitcher(relief.game, { name: 'Reliever 2', role: 'reliever', team: 'home', number: '3' });
  const first = startSegment(last.game, starter.pitcher.id, 4)!;
  let next = setFirstBatter(first.game, first.segment.id, 'notRetired');
  next = addEvent(next, first.segment.id, 'single');
  next = closeSegment(next, first.segment.id);
  assert.equal(summarizePitcher(next, starter.pitcher).points, 0);
  assert.equal(startSegment(next, relief.pitcher.id, 5), null);
  const second = startSegment(next, relief.pitcher.id, 4)!;
  next = setFirstBatter(second.game, second.segment.id, 'out');
  next = setOuts(next, second.segment.id, 1);
  next = closeSegment(next, second.segment.id);
  const third = startSegment(next, last.pitcher.id, 4)!;
  next = setFirstBatter(third.game, third.segment.id, 'out');
  next = addInheritedRun(next, third.segment.id, first.segment.id);
  next = setOuts(next, third.segment.id, 3);
  assert.equal(teamInningOuts(next, 'home', 4), 1);
  next = closeSegment(setOuts(next, third.segment.id, 2), third.segment.id);
  assert.equal(teamInningOuts(next, 'home', 4), 3);
  assert.equal(next.segments.filter((segment) => segment.inning === 4).length, 3);
  assert.ok(startSegment(next, last.pitcher.id, 5));
});

test('the first plate outcome can be automatically recorded during live entry', () => {
  const game = createGame({ homeTeam: 'A', awayTeam: 'B', date: '2026-12-24', competition: '' });
  const added = addPitcher(game, { name: 'Starter', role: 'starter', team: 'home', number: '' });
  const current = startSegment(added.game, added.pitcher.id, 1)!;
  const next = addEvent(current.game, current.segment.id, 'single', true);
  assert.equal(next.segments[0].firstBatter, 'notRetired');
  assert.equal(summarizePitcher(next, added.pitcher).points, 80);
});

test('all five complete official matches retain every pitcher, appearance, and inherited run', () => {
  assert.equal(officialFixtures.length, 5);
  for (const fixture of officialFixtures) {
    const game = importOfficialGame(fixture);
    assert.equal(game.status, 'completed');
    assert.equal(game.pitchers.length, fixture.pitchers.length);
    assert.equal(game.segments.length, fixture.segments.length);
    assert.ok(game.segments.length >= 14);
    assert.ok(game.segments.every((segment) => segment.closed && segment.firstBatter !== 'pending'));
    assert.equal(validateGameForCompletion(game), null);
    for (const team of ['home', 'away'] as const) {
      const innings = new Set(game.segments.filter((segment) => game.pitchers.find((pitcher) => pitcher.id === segment.pitcherId)?.team === team).map((segment) => segment.inning));
      for (const inning of innings) assert.equal(teamInningOuts(game, team, inning), 3);
    }
    const inheritedCount = fixture.inherited.reduce((sum, link) => sum + link.count, 0);
    const linked = game.segments.flatMap((segment) => segment.events).filter((event) => event.inheritedRunId);
    assert.equal(linked.length, inheritedCount * 2);
    const series = buildSeries(game, game.pitchers.map((pitcher) => pitcher.id), 'inning');
    assert.equal(series.length, game.pitchers.length);
    const geometry = chartGeometry(series, 310, 264);
    for (const line of series) for (const point of line.points) assert.ok(Number.isFinite(geometry.pointX(point)));
  }
});

test('two outs and a run on a single and double are valid, but unsupported runs are rejected', () => {
  const game = createGame({ homeTeam: 'A', awayTeam: 'B', date: '2026-12-24', competition: '' });
  const added = addPitcher(game, { name: 'Starter', role: 'starter', team: 'home', number: '' });
  const current = startSegment(added.game, added.pitcher.id, 1)!;
  const segmentId = current.segment.id;
  let next = setFirstBatter(current.game, segmentId, 'out');
  next = setOuts(next, segmentId, 2);
  next = addEvent(next, segmentId, 'earnedRun');
  assert.equal(validateSegment(next, next.segments[0]).length, 1);
  assert.equal(closeSegment(next, segmentId).segments[0].closed, false);
  next = addEvent(next, segmentId, 'double');
  next = addEvent(next, segmentId, 'single');
  assert.deepEqual(validateSegment(next, next.segments[0]), []);
  next = setOuts(next, segmentId, 3);
  assert.equal(addEvent(next, segmentId, 'single', true), next);
  assert.equal(closeSegment(next, segmentId).segments[0].closed, true);
});

test('unpenalized baserunners can support an earned run and a balk without changing CEL directly', () => {
  const game = createGame({ homeTeam: 'A', awayTeam: 'B', date: '2026-12-24', competition: '' });
  const added = addPitcher(game, { name: 'Starter', role: 'starter', team: 'home', number: '' });
  const current = startSegment(added.game, added.pitcher.id, 1)!;
  let next = setFirstBatter(current.game, current.segment.id, 'exempt');
  next = addEvent(next, current.segment.id, 'earnedRun');
  next = addEvent(next, current.segment.id, 'balk');
  assert.ok(validateSegment(next, next.segments[0]).length > 0);
  next = setErrorReaches(next, current.segment.id, 1);
  assert.equal(validateSegment(next, next.segments[0]).length, 1);
  next = setOtherReaches(next, current.segment.id, 1);
  assert.deepEqual(validateSegment(next, next.segments[0]), []);
  assert.equal(calculateSegment(next.segments[0], 'starter').points, 93);
});

test('individual pitcher evaluation can finish a partial appearance without opponent pitching data', () => {
  const game = createGame({ homeTeam: 'A', awayTeam: 'B', date: '2026-12-24', competition: '', evaluationTeam: 'home' });
  assert.throws(() => addPitcher(game, { name: 'Opponent', role: 'starter', team: 'away', number: '' }));
  const added = addPitcher(game, { name: 'Reliever', role: 'reliever', team: 'home', number: '12' });
  const current = startSegment(added.game, added.pitcher.id, 7)!;
  let next = setFirstBatter(current.game, current.segment.id, 'out');
  next = addEvent(next, current.segment.id, 'single');
  next = setOuts(next, current.segment.id, 2);
  next = closeSegment(next, current.segment.id);
  assert.equal(validateGameForCompletion(next), null);
  const series = buildSeries(next, [added.pitcher.id], 'inning');
  assert.equal(series.length, 1);
  assert.equal(series[0].points[0].value, 92);
});

test('every imported Las Tunas fixture contains only the evaluated team and valid segments', () => {
  assert.ok(officialTunasFixtures.length > 0);
  for (const fixture of officialTunasFixtures) {
    const side = fixture.homeTeam === 'Las Tunas' ? 'home' : 'away';
    const game = importOfficialTeam(fixture, side);
    assert.equal(game.evaluationTeam, side);
    assert.ok(game.pitchers.every((pitcher) => pitcher.team === side));
    assert.equal(validateGameForCompletion(game), null, String(fixture.id));
    for (const segment of game.segments) {
      assert.ok(teamInningOuts(game, side, segment.inning) <= 3);
    }
  }
});
