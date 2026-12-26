import { useMemo, useState } from 'react';
import { Pressable } from 'react-native';
import { Download } from '@tamagui/lucide-icons';
import Svg, { Circle, G, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import { Button, Text, XStack, YStack } from 'tamagui';
import { ActionButton, Body, Panel, SectionTitle, Segmented } from '../../../shared/ui';
import { palette } from '../../../shared/theme/tokens';
import { exportFile } from '../../../shared/storage/exportFile';
import type { Game } from '../domain/types';
import { buildSeries, chartGeometry, chartSvg, type ChartMode, type ChartPoint } from '../domain/chart';
import { calculateSegment, formatCel, summarizePitcher } from '../domain/calculate';
import { eventDetails, penalties, roleLabels } from '../domain/rules';

export function PerformanceChart({ game, selectedPitcherId, mode, scope, onMode, onScope }: { game: Game; selectedPitcherId?: string; mode: ChartMode; scope: 'team' | 'individual'; onMode: (mode: ChartMode) => void; onScope: (scope: 'team' | 'individual') => void }) {
  const [selected, setSelected] = useState<ChartPoint | null>(null);
  const [showDetail, setShowDetail] = useState(false);
  const [width, setWidth] = useState(700);
  const [exportError, setExportError] = useState(false);
  const pitcher = game.pitchers.find((candidate) => candidate.id === selectedPitcherId && (!game.evaluationTeam || candidate.team === game.evaluationTeam));
  const series = useMemo(() => {
    const team = game.evaluationTeam ?? pitcher?.team ?? 'home';
    const pitcherIds = scope === 'team' ? game.pitchers.filter((candidate) => candidate.team === team).map((candidate) => candidate.id) : pitcher ? [pitcher.id] : [];
    return buildSeries(game, pitcherIds, mode);
  }, [game, pitcher, scope, mode]);
  const height = 264;
  const geometry = chartGeometry(series, Math.max(270, width), height);
  const active = selected && series.flatMap((line) => line.points).find((point) => point.segment.id === selected.segment.id);
  const focused = active ?? series.find((line) => line.pitcher.id === selectedPitcherId)?.points.at(-1) ?? series[0]?.points.at(-1);
  const focusedScore = focused ? calculateSegment(focused.segment, focused.pitcher.role) : null;

  async function download() {
    setExportError(false);
    try { await exportFile('CEL-evolucion.svg', chartSvg(game, series, mode), 'image/svg+xml'); }
    catch { setExportError(true); }
  }

  return <Panel gap={13}>
    <SectionTitle title="Evolución del CEL" description={scope === 'team' ? 'Actuaciones de todos los lanzadores del equipo' : pitcher ? `${pitcher.name} · ${roleLabels[pitcher.role]}` : 'Selecciona un lanzador'} action={<ActionButton variant="secondary" icon={Download} onPress={download} disabled={!series.length}>Gráfico</ActionButton>} />
    <XStack flexWrap="wrap" gap={8} alignItems="center">
      <YStack minWidth={220} flex={1}><Segmented label="Modo del gráfico" value={mode} onChange={(value) => { onMode(value); setSelected(null); }} options={[{ value: 'inning', label: 'Por inning' }, { value: 'cumulative', label: 'Acumulado' }]} /></YStack>
      <YStack minWidth={220} flex={1}><Segmented label="Lanzadores del gráfico" value={scope} onChange={(value) => { onScope(value); setSelected(null); }} options={[{ value: 'team', label: 'Equipo' }, { value: 'individual', label: 'Individual' }]} /></YStack>

    </XStack>
    {series.length ? <>
      <YStack minWidth={0} onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
        <Svg width="100%" height={height} viewBox={`0 0 ${geometry.width} ${height}`} accessibilityLabel="Gráfico del CEL por inning">
          {geometry.yTicks.map((tick) => <G key={tick}>
            <Line x1={geometry.left} x2={geometry.width - geometry.right} y1={geometry.y(tick)} y2={geometry.y(tick)} stroke={tick === 100 ? '#B8CBC9' : palette.border} strokeWidth={1} strokeDasharray={tick === 100 ? '5 4' : undefined} />
            <SvgText x={geometry.left - 9} y={geometry.y(tick) + 4} textAnchor="end" fontSize={11} fill={palette.mutedText}>{tick}</SvgText>
          </G>)}
          {geometry.xTicks.map((tick) => <G key={tick}>
            <Line x1={geometry.x(tick)} x2={geometry.x(tick)} y1={geometry.top} y2={height - geometry.bottom} stroke={palette.border} strokeWidth={0.55} strokeDasharray="2 5" />
            <SvgText x={geometry.x(tick)} y={height - 9} textAnchor="middle" fill={palette.mutedText} fontSize={11}>{tick}</SvgText>
          </G>)}
          {focused && <Line x1={geometry.x(focused.segment.inning)} x2={geometry.x(focused.segment.inning)} y1={geometry.top} y2={height - geometry.bottom} stroke={palette.borderStrong} strokeWidth={1.4} />}
          {series.map((line) => <Path key={line.pitcher.id} d={geometry.path(line)} fill="none" stroke={line.color} strokeWidth={2.8} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={line.pitcher.role === 'reliever' ? '7 4' : undefined} />)}
          {series.flatMap((line) => line.points.map((point) => {
            const cx = geometry.pointX(point), cy = geometry.y(point.value);
            const isFocused = focused?.segment.id === point.segment.id;
            return <G key={point.segment.id}>
              {isFocused && <Circle cx={cx} cy={cy} r={11} fill={line.color} opacity={0.15} />}
              {line.pitcher.role === 'starter' ? <Circle cx={cx} cy={cy} r={5} stroke="#FFFFFF" strokeWidth={1.6} fill={line.color} /> : <Rect x={cx - 4.8} y={cy - 4.8} width={9.6} height={9.6} rx={1} rotation={45} originX={cx} originY={cy} stroke="#FFFFFF" strokeWidth={1.6} fill={line.color} />}
              <Circle cx={cx} cy={cy} r={12} fill="transparent" onPress={() => setSelected(point)} accessibilityLabel={`${point.pitcher.name}, inning ${point.segment.inning}, ${formatCel(point.value)} puntos`} />
            </G>;
          }))}
        </Svg>
        <XStack justifyContent="flex-end"><Text color={palette.mutedText} fontSize={11}>Inning</Text></XStack>
      </YStack>
      <YStack gap={6}>
        {series.map((line) => {
          const isSelected = focused?.pitcher.id === line.pitcher.id;
          return <Pressable key={line.pitcher.id} accessibilityRole="button" accessibilityLabel={`Seleccionar ${line.pitcher.name}, ${roleLabels[line.pitcher.role]}`} accessibilityState={{ selected: isSelected }} onPress={() => setSelected(line.points.at(-1) ?? null)} style={({ pressed }) => ({ opacity: pressed ? 0.72 : 1 })}>
            <XStack minHeight={44} paddingVertical={8} paddingHorizontal={12} borderRadius={10} borderWidth={1} borderColor={isSelected ? line.color : palette.border} backgroundColor={isSelected ? `${line.color}13` : palette.surfaceAlt} alignItems="center" gap={10}>
              <YStack width={10} height={10} flexShrink={0} backgroundColor={line.color} borderRadius={line.pitcher.role === 'starter' ? 10 : 2} transform={line.pitcher.role === 'reliever' ? [{ rotate: '45deg' }] : undefined} />
              <Text flex={1} minWidth={0} fontSize={13} color={palette.text} fontWeight="600">{line.pitcher.name}</Text>
              <Text flexShrink={0} fontSize={13} color={line.color} fontWeight="700">{formatCel(summarizePitcher(game, line.pitcher).cel)}%</Text>
            </XStack>
          </Pressable>;
        })}
      </YStack>
      {focused && <ActionButton variant="quiet" onPress={() => setShowDetail(!showDetail)}>{showDetail ? 'Ocultar detalle' : `Detalle · Inning ${focused.segment.inning}`}</ActionButton>}
      {showDetail && focused && focusedScore && <YStack backgroundColor={palette.surfaceAlt} borderRadius={14} gap={10} padding={12}>
        <XStack justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={8}>
          <YStack gap={2}><Text color={palette.text} fontWeight="700" fontSize={14}>{focused.pitcher.name} · Inning {focused.segment.inning}</Text><Text color={palette.mutedText} fontSize={12}>{roleLabels[focused.pitcher.role]} · {focused.segment.closed ? 'Entrada cerrada' : 'En curso'}</Text></YStack>
          <Text color={focused.color} fontWeight="800" fontSize={24}>{formatCel(focused.value)}{mode === 'cumulative' ? '%' : ' pts'}</Text>
        </XStack>
        <XStack gap={8} flexWrap="wrap">
          {focusedScore.firstBatterPenalty > 0 && <Text color={palette.red} fontSize={12}>Primer bateador −{focusedScore.firstBatterPenalty}</Text>}
          {Object.entries(focusedScore.counts).filter(([, count]) => count > 0).map(([kind, count]) => <Text key={kind} color={palette.secondaryText} fontSize={12}>{eventDetails[kind as keyof typeof eventDetails].label} ×{count} (−{penalties[focused.pitcher.role][kind as keyof typeof eventDetails] * count})</Text>)}
          {!focusedScore.penalty && !focusedScore.forcedZero && <Text color={palette.green} fontSize={12}>Sin penalizaciones</Text>}
          {focusedScore.forcedZero && <Text color={palette.red} fontSize={12}>Salida sin retirar a ningún bateador: 0 puntos</Text>}
        </XStack>
        <Text fontSize={12} color={palette.mutedText} fontWeight="600">Entradas de {focused.pitcher.name}</Text>
        <XStack flexWrap="wrap" gap={5}>
          {series.find((line) => line.pitcher.id === focused.pitcher.id)?.points.map((point) => <Button key={point.segment.id} height={44} minWidth={44} borderRadius={9} paddingHorizontal={8} onPress={() => setSelected(point)} backgroundColor={point.segment.id === focused.segment.id ? palette.primary : palette.surface} borderColor={palette.border} color={point.segment.id === focused.segment.id ? '#FFFFFF' : palette.primary} fontSize={13} accessibilityState={{ selected: point.segment.id === focused.segment.id }}>{String(point.segment.inning)}</Button>)}
        </XStack>

      </YStack>}
    </> : <YStack height={245} justifyContent="center" alignItems="center" gap={8}><Text fontSize={16} color={palette.secondaryText} fontWeight="700">Aún no hay innings evaluados</Text><Body muted>Registra una entrada para ver su evolución.</Body></YStack>}
    {exportError && <Text color={palette.red} fontSize={13}>No se pudo exportar el gráfico. Vuelve a intentarlo.</Text>}
  </Panel>;
}
