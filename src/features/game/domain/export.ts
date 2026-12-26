import type { Game } from '../../cel/domain/types';
import { eventKinds } from '../../cel/domain/types';
import { calculateSegment, formatCel, summarizePitcher } from '../../cel/domain/calculate';
import { classificationLabels, eventDetails, METHODOLOGY_VERSION, roleLabels } from '../../cel/domain/rules';
import { findPitcher, teamName } from './game';

function csvRow(values: (number | string)[]): string {
  return values.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(';');
}

export function gameCsv(game: Game): string {
  const header = ['Partido', 'Fecha', 'Equipo', 'Lanzador', 'Rol', 'Inning', 'Outs', 'Primer bateador', ...eventKinds.map((kind) => eventDetails[kind].label), 'Otros embasados sin penalización', 'Embasados por error o interferencia', 'Penalización', 'Puntos', 'Estado de entrada', 'CEL final', 'Clasificación', 'Versión'];
  const rows = game.segments.flatMap((segment) => {
    const pitcher = findPitcher(game, segment.pitcherId);
    if (!pitcher) return [];
    const score = calculateSegment(segment, pitcher.role);
    const summary = summarizePitcher(game, pitcher);
    const firstLabels = { pending: 'Pendiente', out: 'Retirado', notRetired: 'No retirado', exempt: 'Exento' };
    return [csvRow([`${game.homeTeam} vs ${game.awayTeam}`, game.date, teamName(game, pitcher.team), pitcher.name, roleLabels[pitcher.role], segment.inning, segment.outs, firstLabels[segment.firstBatter], ...eventKinds.map((kind) => score.counts[kind]), segment.otherReaches ?? 0, segment.errorReaches ?? 0, score.penalty, score.points, segment.closed ? 'Cerrada' : 'En curso', formatCel(summary.cel), summary.classification ? classificationLabels[summary.classification] : '', METHODOLOGY_VERSION])];
  });
  return '\uFEFF' + [csvRow(header), ...rows].join('\r\n');
}
