import { useState } from 'react';
import { useRouter } from 'expo-router';
import { CheckCircle, Download, Play, Users } from '@tamagui/lucide-icons';
import { Linking, useWindowDimensions } from 'react-native';
import { Text, XStack, YStack } from 'tamagui';
import { Page } from '../../../shared/ui/Page';
import { ActionButton, Badge, Body, Heading, Panel, Segmented } from '../../../shared/ui';
import { palette } from '../../../shared/theme/tokens';
import { exportFile } from '../../../shared/storage/exportFile';
import { InningEvaluator } from '../../cel/components/InningEvaluator';
import { PerformanceChart } from '../../cel/components/PerformanceChart';
import type { Game, Pitcher } from '../../cel/domain/types';
import { formatCel, formatInnings, pitcherSegments, summarizePitcher } from '../../cel/domain/calculate';
import { roleLabels } from '../../cel/domain/rules';
import { completeGame, findPitcher, reopenGame, teamInningOuts, teamName } from '../domain/game';
import { validateGameForCompletion } from '../domain/validation';
import { gameCsv } from '../domain/export';
import { PitcherRoster } from './PitcherRoster';
import { useGames } from '../state/GameContext';
import { useKeyboardVisible } from '../../../shared/ui/useKeyboardVisible';
import type { GameView, MatchSection } from '../../../shared/storage/gameRepository';

function initialSelection(game: Game): { pitcherId?: string; inning: number } {
  const open = [...game.segments].reverse().find((segment) => !segment.closed && findPitcher(game, segment.pitcherId)?.team === 'home')
    ?? [...game.segments].reverse().find((segment) => !segment.closed) ?? game.segments.at(-1);
  return open ? { pitcherId: open.pitcherId, inning: open.inning } : { pitcherId: game.pitchers[0]?.id, inning: 1 };
}

function gameDate(date: string) {
  const [year, month, day] = date.split('-');
  return year && month && day ? `${day}/${month}/${year}` : date;
}

function Metric({ label, value, detail }: { label: string; value: string; detail: string }) {
  return <YStack flex={1} minWidth={0} gap={4}>
    <Text color={palette.mutedText} fontSize={12}>{label}</Text>
    <Text color={palette.text} fontSize={23} fontWeight="700">{value}</Text>
    <Text color={palette.secondaryText} fontSize={12}>{detail}</Text>
  </YStack>;
}

export function GameDashboard({ game, onChange }: { game: Game; onChange: (game: Game) => void }) {
  const { views, updateView, saving, storageError } = useGames();
  const selection: GameView = views?.[game.id] ?? { ...initialSelection(game), section: 'summary' };
  const section = selection.section;
  const router = useRouter();
  function setSection(value: MatchSection) { updateView(game.id, { ...selection, section: value }); }
  const [exportError, setExportError] = useState(false);
  const [completionError, setCompletionError] = useState<string | null>(null);
  const [confirmFinish, setConfirmFinish] = useState(false);
  const { width, fontScale } = useWindowDimensions();
  const accessibilityLayout = width / fontScale < 320;
  const keyboardVisible = useKeyboardVisible();
  const pitcher = game.pitchers.find((item) => item.id === selection.pitcherId);
  const summary = pitcher && summarizePitcher(game, pitcher);
  const currentInning = Math.max(1, ...game.segments.map((segment) => segment.inning));
  const evaluated = game.segments.filter((segment) => segment.closed).length;

  function choosePitcher(pitcher: Pitcher) {
    const entries = pitcherSegments(game, pitcher.id);
    const latest = entries.at(-1);
    const teamInning = Math.max(1, ...game.segments.filter((segment) => findPitcher(game, segment.pitcherId)?.team === pitcher.team).map((segment) => segment.inning));
    const nextInning = latest?.inning ?? (teamInningOuts(game, pitcher.team, teamInning) >= 3 ? teamInning + 1 : teamInning);
    updateView(game.id, { ...selection, pitcherId: pitcher.id, inning: nextInning, section: 'record' });
  }

  async function download() {
    setExportError(false);
    try { await exportFile(`CEL-${game.date}.csv`, gameCsv(game), 'text/csv;charset=utf-8'); }
    catch { setExportError(true); }
  }

  function changeStatus() {
    if (game.status === 'completed') { setCompletionError(null); onChange(reopenGame(game)); return; }
    const issue = validateGameForCompletion(game);
    setCompletionError(issue);
    if (!issue) { onChange(completeGame(game)); setSection('summary'); setConfirmFinish(false); }
  }

  return <YStack flex={1}>
    {!keyboardVisible && <YStack backgroundColor={palette.surface} borderBottomWidth={1} borderBottomColor={palette.border} paddingHorizontal={width >= 960 ? 28 : 14} paddingTop={12} paddingBottom={10} gap={10}>
      <YStack width="100%" maxWidth={1050} alignSelf="center" gap={9}>
        <XStack alignItems="center" justifyContent="space-between" gap={8} flexWrap="wrap">
          <Text fontSize={12} color={palette.mutedText}>{gameDate(game.date)}{game.reference ? ' · Prueba oficial' : game.demo ? ' · Demostración' : ''}</Text>
          <Text color={game.status === 'active' ? palette.green : palette.mutedText} fontSize={12} fontWeight="600">{game.status === 'active' ? '● En curso' : 'Finalizado'}</Text>
        </XStack>
        <Heading size={width >= 960 ? 26 : 21}>{game.homeTeam} <Text color={palette.mutedText} fontWeight="400">vs.</Text> {game.awayTeam}</Heading>
        <XStack alignItems="center" justifyContent="space-between" flexWrap="wrap" gap={8}>
          <Text fontSize={12} color={storageError ? palette.red : palette.mutedText}>{storageError ? 'Guardado pendiente' : saving ? 'Guardando…' : 'Guardado en el dispositivo'}</Text>
          <ActionButton variant="quiet" onPress={game.status === 'active' ? () => setConfirmFinish(true) : () => router.push('/new-game')}>{game.status === 'active' ? 'Finalizar' : 'Nuevo partido'}</ActionButton>
        </XStack>
        {confirmFinish && game.status === 'active' && <YStack gap={8}>
          <Body>Finalizar la evaluación y conservar el partido en el historial.</Body>
          <ActionButton onPress={changeStatus}>Confirmar</ActionButton>
          <ActionButton variant="quiet" onPress={() => { setConfirmFinish(false); setCompletionError(null); }}>Cancelar</ActionButton>
          {completionError && <Text fontSize={13} color={palette.amber}>{completionError}</Text>}
        </YStack>}
        <Segmented<MatchSection> label="Secciones del partido" value={section} onChange={setSection} options={[
          {value:'summary',label:'Resumen'}, {value:'record',label:'Registro'}, {value:'pitchers',label:'Lanzadores'}, {value:'chart',label:'Gráficos'}
        ]} />
      </YStack>
    </YStack>}
    <Page key={section}>
      <YStack width="100%" maxWidth={1050} alignSelf="center" gap={14}>
        {section === 'summary' && <>
          <Panel gap={14}>
            <XStack flexDirection={accessibilityLayout ? "column" : "row"} alignItems={accessibilityLayout ? "flex-start" : "center"} justifyContent="space-between" gap={8}>
              <YStack flex={1} minWidth={0} gap={4}><Text color={palette.mutedText} fontSize={12}>CEL del lanzador seleccionado</Text><Heading size={20}>{pitcher?.name ?? 'Sin lanzador'}</Heading>{pitcher && <Body size={13}>{teamName(game,pitcher.team)} · {roleLabels[pitcher.role]}</Body>}</YStack>
              <Badge classification={summary?.classification ?? null}/>
            </XStack>
            <XStack alignItems="baseline" gap={5}><Text color={palette.primary} fontSize={44} fontWeight="800" letterSpacing={-1.4}>{formatCel(summary?.cel ?? null)}</Text>{summary?.cel != null && <Text color={palette.primary} fontSize={20}>%</Text>}</XStack>
            <XStack flexDirection={accessibilityLayout ? "column" : "row"} gap={12} borderTopWidth={1} borderTopColor={palette.border} paddingTop={14}>
              <Metric label="Inning" value={String(currentInning)} detail={`${evaluated} tramos cerrados`}/>
              <Metric label="Lanzadores" value={String(game.pitchers.length)} detail={game.evaluationTeam ? "Mi equipo" : "Ambos equipos"}/>
              <Metric label="Entradas" value={summary ? formatInnings(summary.outs) : '—'} detail="IP del lanzador"/>
            </XStack>
            <ActionButton onPress={() => setSection(pitcher ? 'record' : 'pitchers')}>{pitcher ? 'Abrir registro' : 'Registrar lanzadores'}</ActionButton>
            {pitcher && <ActionButton variant="quiet" onPress={() => setSection('pitchers')}>Cambiar lanzador</ActionButton>}
          </Panel>
          {game.reference && <Panel gap={8}><Heading size={17}>Resultado oficial · {game.reference.score.home} – {game.reference.score.away}</Heading><Body size={13}>{game.reference.notes || 'Partido completo importado.'}</Body><ActionButton variant="quiet" onPress={() => void Linking.openURL(game.reference!.url)}>Ver fuente</ActionButton></Panel>}
          {pitcher && summary && <Panel gap={10}><Heading size={17}>Detalle del cálculo</Heading>
            <XStack justifyContent="space-between"><Body>Puntos obtenidos</Body><Text color={palette.text} fontWeight="700">{summary.points} / {summary.possiblePoints}</Text></XStack>
            <XStack justifyContent="space-between"><Body>Penalizaciones</Body><Text color={palette.red} fontWeight="700">−{summary.penalty} pts</Text></XStack>
            <XStack justifyContent="space-between"><Body>Estado del cálculo</Body><Text color={summary.provisional ? palette.amber : palette.green} fontSize={13} fontWeight="700">{summary.provisional ? 'Provisional' : 'Cerrado'}</Text></XStack>
          </Panel>}
          <Panel gap={10}><Heading size={17}>Gestión del partido</Heading><ActionButton variant="secondary" icon={Download} disabled={!game.segments.length} onPress={download}>Exportar CSV</ActionButton><ActionButton variant="secondary" icon={game.status === 'active' ? CheckCircle : Play} onPress={changeStatus}>{game.status === 'active' ? 'Finalizar partido' : 'Reabrir partido'}</ActionButton>{game.status === 'completed' && <ActionButton onPress={() => router.push('/new-game')}>Registrar otro partido</ActionButton>}{exportError && <Text color={palette.red}>No se pudo exportar el archivo.</Text>}{completionError && <Text color={palette.amber} fontSize={13}>{completionError}</Text>}</Panel>
        </>}
        {section === 'record' && (pitcher ? <>
          <ActionButton variant="secondary" icon={Users} onPress={() => setSection('pitchers')}>Cambiar lanzador</ActionButton>
          <InningEvaluator key={pitcher.id} game={game} pitcher={pitcher} inning={selection.inning} captureMode={selection.captureMode ?? 'live'} onCaptureMode={(captureMode) => updateView(game.id, { ...selection, captureMode })} onInning={(inning) => updateView(game.id, { ...selection, inning })} onSubstitute={() => setSection('pitchers')} onChange={(nextGame) => { setCompletionError(null); onChange(nextGame); }} />
        </> : <Panel gap={12}><Heading size={18}>Registra un lanzador</Heading><Body>Selecciona el equipo y el rol para comenzar.</Body><ActionButton onPress={() => setSection('pitchers')}>Añadir lanzador</ActionButton></Panel>)}
        {section === 'pitchers' && <PitcherRoster game={game} selectedId={selection.pitcherId} onSelect={choosePitcher} onChange={onChange}/>}
        {section === 'chart' && <PerformanceChart game={game} selectedPitcherId={selection.pitcherId} mode={selection.chartMode ?? 'inning'} scope={selection.chartScope ?? 'team'} onMode={(chartMode) => updateView(game.id, { ...selection, chartMode })} onScope={(chartScope) => updateView(game.id, { ...selection, chartScope })} />}
      </YStack>
    </Page>
  </YStack>;
}

export function DashboardScreen() {
  const { game, loading, storageError, updateGame, retrySave, newGameDraft } = useGames();
  const router = useRouter();
  if (loading) return <YStack flex={1} alignItems="center" justifyContent="center"><Body>Recuperando el registro...</Body></YStack>;
  return <YStack flex={1}>
    {storageError && <YStack padding={10} backgroundColor={palette.amberLight}><Text color={palette.amber} textAlign="center" fontSize={13}>El almacenamiento local no está disponible. Los cambios de esta sesión pueden no guardarse.</Text><ActionButton variant="quiet" onPress={retrySave}>Reintentar guardado</ActionButton></YStack>}
    {newGameDraft && <YStack padding={8} backgroundColor={palette.surface}><ActionButton variant="quiet" onPress={() => router.push('/new-game')}>Continuar nuevo partido guardado</ActionButton></YStack>}
    {game ? <GameDashboard key={game.id} game={game} onChange={updateGame} /> : <Page><Panel alignItems="center" padding={36}><Heading>Tu primer partido</Heading><Body muted>Crea un partido y comienza a evaluar a los lanzadores.</Body><ActionButton onPress={() => router.push('/new-game')}>Crear partido</ActionButton></Panel></Page>}
  </YStack>;
}
