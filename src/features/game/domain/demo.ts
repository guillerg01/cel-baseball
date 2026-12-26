import type { EventKind, FirstBatterResult, Game, Pitcher } from '../../cel/domain/types';
import { addEvent, addPitcher, closeSegment, createGame, setFirstBatter, setOuts, startSegment } from './game';

export function createDemoGame(): Game {
  let game = { ...createGame({ homeTeam: 'Las Tunas', awayTeam: 'Granma', competition: 'Partido de demostración', date: new Date().toISOString().slice(0, 10) }), demo: true };
  function register(name: string, role: Pitcher['role'], team: Pitcher['team'], number: string): Pitcher {
    const result = addPitcher(game, { name, role, team, number });
    game = { ...result.game, demo: true };
    return result.pitcher;
  }
  const homeStarter = register('Daniel Ortega', 'starter', 'home', '18');
  const homeReliever = register('Adrián Reyes', 'reliever', 'home', '27');
  const awayStarter = register('Miguel Santos', 'starter', 'away', '41');
  const awayReliever = register('Carlos Medina', 'reliever', 'away', '32');

  function inning(pitcher: Pitcher, number: number, first: FirstBatterResult, events: EventKind[], outs = 3, closed = true) {
    const result = startSegment(game, pitcher.id, number);
    if (!result) return;
    const id = result.segment.id;
    let next = setFirstBatter(result.game, id, first);
    for (const event of events) next = addEvent(next, id, event);
    next = setOuts(next, id, outs);
    if (closed) next = closeSegment(next, id);
    game = { ...next, demo: true };
  }

  inning(homeStarter, 1, 'out', ['single', 'hitByPitch']);
  inning(homeStarter, 2, 'out', []);
  inning(homeStarter, 3, 'out', ['single']);
  inning(homeStarter, 4, 'notRetired', ['single']);
  inning(homeStarter, 5, 'out', []);
  inning(homeStarter, 6, 'out', ['earnedRun', 'double']);
  inning(homeReliever, 7, 'out', ['single'], 2, false);
  inning(awayStarter, 1, 'out', ['walk']);
  inning(awayStarter, 2, 'out', ['single']);
  inning(awayStarter, 3, 'out', []);
  inning(awayStarter, 4, 'notRetired', ['double']);
  inning(awayStarter, 5, 'out', ['single', 'single', 'earnedRun']);
  inning(awayStarter, 6, 'out', []);
  inning(awayReliever, 7, 'notRetired', ['single', 'wildPitch'], 0, false);
  return { ...game, demo: true };
}
