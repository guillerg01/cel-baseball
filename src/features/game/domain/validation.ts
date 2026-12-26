import { countEvents } from '../../cel/domain/calculate';
import type { Game, InningSegment } from '../../cel/domain/types';

export function runnerOpportunities(segment: InningSegment): number {
  const counts = countEvents(segment);
  return counts.single + counts.double + counts.triple + counts.homeRun + counts.walk + counts.hitByPitch + (segment.otherReaches ?? 0);
}

function totalReaches(segment: InningSegment): number {
  return runnerOpportunities(segment) + (segment.errorReaches ?? 0);
}

function isInheritedFromEarlier(game: Game, segment: InningSegment, linkId: string) {
  const index = game.segments.findIndex((item) => item.id === segment.id);
  return game.segments.slice(0, index).some((item) => item.events.some((event) => event.inheritedRunId === linkId));
}

export function responsibleEarnedRuns(game: Game, segment: InningSegment): number {
  return segment.events.filter((event) => event.kind === 'earnedRun' && (!event.inheritedRunId || !isInheritedFromEarlier(game, segment, event.inheritedRunId))).length;
}

export function availableInheritedRuns(game: Game, segment: InningSegment): number {
  const outgoing = segment.events.filter((event) => event.inheritedRunId && !isInheritedFromEarlier(game, segment, event.inheritedRunId)).length;
  const minimumScored = Math.max(responsibleEarnedRuns(game, segment), countEvents(segment).homeRun);
  return Math.max(0, Math.min(3 - outgoing, runnerOpportunities(segment) - minimumScored));
}

export function validateSegment(game: Game, segment: InningSegment): string[] {
  const issues: string[] = [];
  const opportunities = runnerOpportunities(segment);
  const counts = countEvents(segment);
  if (segment.firstBatter === 'pending') issues.push('Registra el resultado del primer bateador.');
  if (segment.firstBatter === 'out' && segment.outs === 0) issues.push('Si retiró al primer bateador, debe tener al menos un out.');
  if (segment.firstBatter === 'notRetired' && opportunities === 0) issues.push('Registra cómo alcanzó base el primer bateador, incluso si fue una jugada sin penalización.');
  if (segment.outs === 0 && totalReaches(segment) === 0 && !segment.events.length) issues.push('Registra una actuación real antes de cerrar este tramo.');
  if (responsibleEarnedRuns(game, segment) > opportunities) issues.push('Las carreras limpias propias superan los corredores que llegaron a base. Revisa las acciones, otras llegadas a base y las carreras heredadas.');

  const pitcher = game.pitchers.find((item) => item.id === segment.pitcherId);
  const previous = game.segments.slice(0, game.segments.findIndex((item) => item.id === segment.id))
    .filter((item) => item.inning === segment.inning && game.pitchers.find((candidate) => candidate.id === item.pitcherId)?.team === pitcher?.team);
  if (segment.inning <= 9 && totalReaches(segment) === 0 && !previous.some((item) => totalReaches(item) > 0)) {
    if (counts.balk) issues.push('Un balk requiere un corredor en base. Comprueba el contexto de la jugada.');
    if (counts.wildPitch) issues.push('El wild pitch debe permitir un avance de corredor o que el bateador alcance primera tras un tercer strike.');
  }
  return issues;
}

export function validateGameForCompletion(game: Game): string | null {
  if (!game.segments.length) return 'Registra al menos una entrada antes de finalizar el partido.';
  for (const segment of game.segments) {
    const issue = validateSegment(game, segment)[0];
    const pitcher = game.pitchers.find((item) => item.id === segment.pitcherId);
    if (issue) return `${pitcher?.name ?? 'Lanzador'} · Inning ${segment.inning}: ${issue}`;
  }

  if (game.evaluationTeam) {
    if (!game.segments.some((segment) => game.pitchers.some((pitcher) => pitcher.id === segment.pitcherId && pitcher.team === game.evaluationTeam))) {
      return "Registra una actuación de tu equipo antes de finalizar.";
    }
    return null;
  }

  const finalInning = Math.max(...game.segments.map((segment) => segment.inning));
  for (const team of ['home', 'away'] as const) {
    const teamSegments = game.segments.filter((segment) => game.pitchers.find((pitcher) => pitcher.id === segment.pitcherId)?.team === team);
    if (!teamSegments.length) return 'Registra los lanzadores de ambos equipos antes de finalizar.';
    for (let inning = 1; inning < finalInning; inning++) {
      const outs = teamSegments.filter((segment) => segment.inning === inning).reduce((sum, segment) => sum + segment.outs, 0);
      if (outs !== 3) return `${team === 'home' ? game.homeTeam : game.awayTeam} · Inning ${inning}: faltan outs o actuaciones por registrar.`;
    }
  }
  const topOuts = game.segments.filter((segment) => segment.inning === finalInning && game.pitchers.find((pitcher) => pitcher.id === segment.pitcherId)?.team === 'home').reduce((sum, segment) => sum + segment.outs, 0);
  if (topOuts !== 3) return `${game.homeTeam} · Inning ${finalInning}: la parte alta debe tener tres outs.`;
  return null;
}
