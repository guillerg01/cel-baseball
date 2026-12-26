import type { Game, InningSegment, Pitcher } from './types';
import { calculateSegment, pitcherSegments } from './calculate';
import { chartColors } from '../../../shared/theme/tokens';

export type ChartMode = 'inning' | 'cumulative';

export interface ChartPoint {
  segment: InningSegment;
  pitcher: Pitcher;
  value: number;
  color: string;
}

export interface ChartSeries {
  pitcher: Pitcher;
  color: string;
  points: ChartPoint[];
}

export function buildSeries(game: Game, pitcherIds: string[], mode: ChartMode): ChartSeries[] {
  return game.pitchers.filter((pitcher) => pitcherIds.includes(pitcher.id)).map((pitcher) => {
    const color = chartColors[game.pitchers.indexOf(pitcher) % chartColors.length];
    let sum = 0;
    const points = pitcherSegments(game, pitcher.id).map((segment, index) => {
      const points = calculateSegment(segment, pitcher.role).points;
      sum += points;
      return { segment, pitcher, color, value: mode === 'inning' ? points : sum / (index + 1) };
    });
    return { pitcher, color, points };
  }).filter((series) => series.points.length > 0);
}

export function chartGeometry(series: ChartSeries[], width: number, height: number) {
  const left = 35, right = 25, top = 20, bottom = 34;
  const points = series.flatMap((line) => line.points);
  const lastInning = Math.max(9, ...points.map((point) => point.segment.inning));
  const min = Math.min(0, Math.floor(Math.min(0, ...points.map((point) => point.value)) / 20) * 20);
  const plotWidth = width - left - right;
  const plotHeight = height - top - bottom;
  const x = (inning: number) => left + (inning - 1) / (lastInning - 1) * plotWidth;
  const y = (value: number) => top + (100 - value) / (100 - min) * plotHeight;
  const step = 20 * Math.max(1, Math.ceil((100 - min) / 120));
  const yTicks = [100];
  for (let value = 100 - step; value >= min; value -= step) yTicks.push(value);
  if (yTicks[yTicks.length - 1] !== min) yTicks.push(min);
  const xTicks = Array.from({ length: lastInning }, (_, index) => index + 1).filter((inning) => lastInning <= 15 || inning === 1 || inning === lastInning || inning % 2 === 0);
  // Separate overlapping marks within the same inning, while retaining their exact scores.
  const offsets = new Map<string, number>();
  const maxOffset = Math.min(12, plotWidth / (lastInning - 1) * 0.32);
  for (const inning of new Set(points.map((point) => point.segment.inning))) {
    const group = points.filter((point) => point.segment.inning === inning).sort((a, b) => a.value - b.value);
    let cluster: ChartPoint[] = [];
    function separate() {
      if (cluster.length > 1) cluster.forEach((point, index) => offsets.set(point.segment.id, -maxOffset + 2 * maxOffset * index / (cluster.length - 1)));
    }
    for (const point of group) {
      if (cluster.length && Math.abs(y(point.value) - y(cluster.at(-1)!.value)) >= 22) { separate(); cluster = []; }
      cluster.push(point);
    }
    separate();
  }
  const pointX = (point: ChartPoint) => x(point.segment.inning) + (offsets.get(point.segment.id) ?? 0);
  function path(line: ChartSeries) {
    return line.points.map((point, index) => {
      const command = index === 0 || point.segment.inning > line.points[index - 1].segment.inning + 1 ? 'M' : 'L';
      return `${command}${pointX(point).toFixed(2)},${y(point.value).toFixed(2)}`;
    }).join(' ');
  }
  return { left, right, top, bottom, x, y, pointX, lastInning, yTicks, xTicks, path, width, height };
}

function escapeXml(value: string) {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export function chartSvg(game: Game, series: ChartSeries[], mode: ChartMode): string {
  const width = 1000, height = 520, titleHeight = 86, graphHeight = 320;
  const geometry = chartGeometry(series, width - 56, graphHeight);
  const lines = geometry.yTicks.map((tick) => `<line x1="${geometry.left}" y1="${geometry.y(tick)}" x2="${geometry.width - geometry.right}" y2="${geometry.y(tick)}" stroke="#DDE5EA"/><text x="${geometry.left - 10}" y="${geometry.y(tick) + 4}" text-anchor="end" fill="#536773" font-size="13">${tick}</text>`).join('');
  const innings = geometry.xTicks.map((tick) => `<text x="${geometry.x(tick)}" y="${graphHeight - 8}" text-anchor="middle" fill="#536773" font-size="13">${tick}</text>`).join('');
  const paths = series.map((line) => `<path d="${geometry.path(line)}" stroke="${line.color}" fill="none" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"${line.pitcher.role === 'reliever' ? ' stroke-dasharray="7 4"' : ''}/>${line.points.map((point) => `<circle cx="${geometry.pointX(point)}" cy="${geometry.y(point.value)}" r="5" fill="${line.color}" stroke="#fff" stroke-width="2"/>`).join('')}`).join('');
  const legends = series.map((line, index) => `<g transform="translate(${28 + (index % 3) * 312},${430 + Math.floor(index / 3) * 25})"><circle cx="5" cy="5" r="5" fill="${line.color}"/><text x="17" y="10" font-size="13" fill="#14242F">${escapeXml(line.pitcher.name)}</text></g>`).join('');
  const fullHeight = height + Math.max(0, Math.ceil(series.length / 3) - 3) * 25;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${fullHeight}" viewBox="0 0 ${width} ${fullHeight}"><rect width="100%" height="100%" fill="#fff"/><g font-family="Arial, sans-serif"><text x="28" y="35" font-size="25" font-weight="bold" fill="#14242F">${escapeXml(game.homeTeam)} vs ${escapeXml(game.awayTeam)}</text><text x="28" y="61" font-size="15" fill="#536773">${mode === 'inning' ? 'Puntuación por inning' : 'CEL acumulado'} · ${escapeXml(game.date)}${game.demo ? ' · Demostración' : ''}</text><g transform="translate(28,${titleHeight})">${lines}${innings}${paths}</g>${legends}</g></svg>`;
}
