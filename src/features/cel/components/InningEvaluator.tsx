import { useState } from 'react';
import { Pressable, useWindowDimensions } from 'react-native';
import { Check, ChevronLeft, ChevronRight, Minus, Plus, Play, RotateCcw } from '@tamagui/lucide-icons';
import { Button, Text, XStack, YStack } from 'tamagui';
import { ActionButton, Badge, Body, Heading, Panel, SectionTitle, Segmented } from '../../../shared/ui';
import { palette } from '../../../shared/theme/tokens';
import { EventCounter } from './EventCounter';
import { calculateSegment, formatCel, formatInnings, summarizePitcher } from '../domain/calculate';
import { penalties, roleLabels } from '../domain/rules';
import { eventKinds, type FirstBatterResult, type Game, type Pitcher } from '../domain/types';
import { addEvent, addInheritedRun, closeSegment, findPitcher, findSegment, inheritedRunCandidates, removeEvent, reopenSegment, setErrorReaches, setEventCount, setFirstBatter, setOtherReaches, setOuts, startSegment, teamInningOuts } from '../../game/domain/game';
import { responsibleEarnedRuns, runnerOpportunities, validateSegment } from '../../game/domain/validation';

export function InningEvaluator({ game, pitcher, inning, captureMode, onCaptureMode, onInning, onSubstitute, onChange }: {
  game: Game; pitcher: Pitcher; inning: number; captureMode: 'live' | 'aggregate'; onCaptureMode: (mode: 'live' | 'aggregate') => void; onInning: (inning: number) => void; onSubstitute: () => void; onChange: (game: Game) => void;
}) {
  const { width, fontScale } = useWindowDimensions();
  const accessibilityLayout = width / fontScale < 320;
  const capture = captureMode;
  const [message, setMessage] = useState('');
  const [showInherited, setShowInherited] = useState(false);
  const [showOther, setShowOther] = useState(false);
  const segment = findSegment(game, pitcher.id, inning);
  const score = segment && calculateSegment(segment, pitcher.role);
  const summary = summarizePitcher(game, pitcher);
  const editable = game.status === 'active' && !!segment && !segment.closed;
  const maxOuts = 3 - teamInningOuts(game, pitcher.team, inning, segment?.id);
  const weights = penalties[pitcher.role];
  const maxInning = Math.max(9, inning, ...game.segments.map((item) => item.inning));
  const previousPitchers = segment ? inheritedRunCandidates(game, segment.id) : [];
  const teamOuts = teamInningOuts(game, pitcher.team, inning);
  const halfInningFinished = teamOuts === 3;
  const earnedRunAvailable = segment ? responsibleEarnedRuns(game, segment) < runnerOpportunities(segment) : false;
  const issues = segment ? validateSegment(game, segment) : [];
  const columns = width >= 1050 ? 2 : 1;

  function selectInning(value: number) { setMessage(''); setShowInherited(false); onInning(Math.max(1, value)); }

  function start() {
    setMessage('');
    const incompleteInning = game.segments.find((item) => item.inning < inning && findPitcher(game, item.pitcherId)?.team === pitcher.team && teamInningOuts(game, pitcher.team, item.inning) < 3);
    if (incompleteInning) { setMessage(`Completa los tres outs del inning ${incompleteInning.inning} antes de comenzar esta entrada.`); return; }
    let next = game;
    const active = next.segments.filter((item) => !item.closed && item.inning <= inning && findPitcher(next, item.pitcherId)?.team === pitcher.team && item.id !== segment?.id);
    for (const item of active) {
      const problems = validateSegment(next, item);
      if (problems.length) {
        setMessage(`${findPitcher(next, item.pitcherId)?.name ?? 'Lanzador anterior'} · Inning ${item.inning}: ${problems[0]}`);
        return;
      }
      next = closeSegment(next, item.id);
    }
    const result = startSegment(next, pitcher.id, inning);
    if (!result) { setMessage('Esta media entrada ya tiene tres outs. Selecciona la siguiente.'); return; }
    onChange(result.game);
  }

  function recordOut(outs: number) {
    if (!segment) return;
    onChange(setOuts(game, segment.id, outs));
  }

  function finish() {
    if (!segment) return;
    if (issues.length) { setMessage(issues[0]); return; }
    onChange(closeSegment(game, segment.id)); setMessage('');
  }

  const firstOptions: { value: FirstBatterResult; label: string; description: string }[] = [
    { value: 'out', label: 'Retirado', description: 'Sin descuento' },
    { value: 'notRetired', label: 'No retirado', description: `−${weights.firstBatter} pts` },
    { value: 'exempt', label: 'Exento', description: 'Error / intencional / sin turno completo' },
    { value: 'pending', label: 'Pendiente', description: 'Por registrar' },
  ];

  return <Panel gap={18}>
    <SectionTitle title="Registro de la entrada" description={`${pitcher.name} · ${roleLabels[pitcher.role]}`} action={<Badge classification={score?.classification ?? null} />} />
    <XStack gap={10} flexWrap="wrap" alignItems="center" justifyContent="space-between">
      <XStack alignItems="center" gap={8}>
        <Button width={44} height={44} backgroundColor={palette.surfaceAlt} borderColor={palette.border} borderWidth={1} borderRadius={11} icon={<ChevronLeft size={19} />} color={palette.text} disabled={inning <= 1} onPress={() => selectInning(inning - 1)} accessibilityLabel="Inning anterior" />
        <YStack alignItems="center" minWidth={74}><Text fontSize={13} color={palette.mutedText}>Inning</Text><Text fontSize={26} fontWeight="800" color={palette.text}>{inning}</Text></YStack>
        <Button width={44} height={44} backgroundColor={palette.surfaceAlt} borderColor={palette.border} borderWidth={1} borderRadius={11} icon={<ChevronRight size={19} />} color={palette.text} onPress={() => selectInning(inning + 1)} accessibilityLabel="Inning siguiente" />
      </XStack>
      <YStack flex={1} minWidth={200}><Segmented value={capture} label="Modo de registro" onChange={onCaptureMode} options={[{ value: 'live', label: 'En directo' }, { value: 'aggregate', label: 'Por cantidades' }]} /></YStack>
    </XStack>
    <XStack flexWrap="wrap" gap={6}>
      {Array.from({ length: maxInning }, (_, index) => index + 1).map((value) => {
        const entry = findSegment(game, pitcher.id, value);
        const active = value === inning;
        return <Button key={value} height={39} minWidth={38} paddingHorizontal={10} borderRadius={10} backgroundColor={active ? palette.primary : entry ? palette.primaryLight : palette.surfaceAlt} color={active ? '#FFFFFF' : entry ? palette.primary : palette.mutedText}
          borderWidth={active ? 0 : 1} borderColor={palette.border} fontSize={13} fontWeight={active ? '700' : '500'} onPress={() => selectInning(value)} accessibilityState={{ selected: active }} accessibilityLabel={`Inning ${value}${entry ? ' registrado' : ''}`}>{String(value)}</Button>;
      })}
    </XStack>
    <XStack gap={12} flexDirection={accessibilityLayout ? "column" : "row"} flexWrap="wrap">
      <YStack flex={1} minWidth={130} borderRadius={15} padding={14} backgroundColor={palette.primaryLight} gap={4}><Text color={palette.primary} fontSize={12} fontWeight="700">Puntos del inning</Text><XStack alignItems="baseline" gap={4}><Text fontSize={36} fontWeight="800" color={score && score.points < 0 ? palette.red : palette.primary}>{score?.points ?? '—'}</Text><Text fontSize={13} color={palette.primary}>/ 100</Text></XStack>{score && <Text fontSize={12} color={palette.secondaryText}>{score.penalty} puntos descontados</Text>}</YStack>
      <YStack flex={1} minWidth={130} borderRadius={15} padding={14} backgroundColor={palette.surfaceAlt} borderColor={palette.border} borderWidth={1} gap={4}><Text color={palette.secondaryText} fontSize={12} fontWeight="700">CEL acumulado</Text><XStack alignItems="baseline" gap={3}><Text fontSize={36} fontWeight="800" color={palette.text}>{formatCel(summary.cel)}</Text><Text color={palette.mutedText} fontSize={13}>{summary.cel !== null ? '%' : ''}</Text></XStack><Text color={palette.mutedText} fontSize={12}>{formatInnings(summary.outs)} IP · {summary.segmentsPlayed} evaluadas</Text></YStack>
    </XStack>
    {!segment ? <YStack backgroundColor={palette.surfaceAlt} padding={22} borderRadius={16} alignItems="center" gap={10}>
      <Heading size={17}>Inning {inning} sin registrar</Heading><Body muted>El lanzador comienza con 100 puntos.</Body>
      {teamOuts > 0 && !halfInningFinished && <Body>Entra con {teamOuts} de 3 outs registrados. Le quedan hasta {3 - teamOuts} outs en este inning.</Body>}
      <ActionButton icon={Play} onPress={start} disabled={game.status === 'completed' || maxOuts <= 0}>Iniciar entrada</ActionButton>
    </YStack> : <>
      <YStack gap={9}>
        <XStack justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={4}><Text fontSize={15} color={palette.text} fontWeight="700">Primer bateador</Text><Text fontSize={12} color={palette.mutedText}>−{weights.firstBatter} pts si no lo retira</Text></XStack>
        <XStack flexWrap="wrap" gap={8}>
          {firstOptions.map((option) => { const selected = segment.firstBatter === option.value; return <Pressable key={option.value} style={{ flex: 1, minWidth: accessibilityLayout ? 120 : 105 }} accessibilityRole="button" disabled={!editable} accessibilityState={{ selected, disabled: !editable }} onPress={() => onChange(setFirstBatter(game, segment.id, option.value))}>
            <YStack minHeight={59} padding={10} borderRadius={12} backgroundColor={selected ? palette.primaryLight : palette.surfaceAlt} borderColor={selected ? '#8DBCB6' : palette.border} borderWidth={1} alignItems="center" gap={4}>
              <Text color={selected ? palette.primary : palette.text} fontSize={13} fontWeight="700">{option.label}</Text><Text color={palette.mutedText} fontSize={11} textAlign="center">{option.description}</Text>
            </YStack>
          </Pressable>; })}
        </XStack>
      </YStack>
      <YStack gap={8}>
        <XStack justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={4}><Text fontSize={15} color={palette.text} fontWeight="700">Outs de este lanzador</Text><Text fontSize={12} color={palette.mutedText}>{teamInningOuts(game, pitcher.team, inning)} de 3 en la entrada</Text></XStack>
        <XStack gap={8}>{[0, 1, 2, 3].map((outs) => <Button key={outs} flex={1} height={44} borderRadius={11} backgroundColor={segment.outs === outs ? palette.primary : palette.surfaceAlt} borderColor={palette.border} borderWidth={1} color={segment.outs === outs ? '#FFFFFF' : palette.text}
          disabled={!editable || outs > maxOuts} disabledStyle={{ opacity: 0.4 }} onPress={() => recordOut(outs)} accessibilityLabel={`${outs} outs`} accessibilityState={{ selected: segment.outs === outs }}>{String(outs)}</Button>)}</XStack>
      </YStack>
      <YStack gap={9}>
        <XStack justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={4}><Text fontSize={15} color={palette.text} fontWeight="700">Acciones penalizadas</Text><Text fontSize={12} color={palette.mutedText}>{segment.events.length} registradas</Text></XStack>
        {halfInningFinished && editable && capture === 'live' && <Body size={12}>Media entrada terminada. Usa «Por cantidades» para corregir acciones anteriores. Puedes registrar las carreras anotadas antes del tercer out.</Body>}
        {Array.from({ length: Math.ceil(eventKinds.length / columns) }, (_, row) => <XStack key={row} gap={9}>
          {eventKinds.slice(row * columns, row * columns + columns).map((kind) => <EventCounter key={kind} kind={kind} count={score?.counts[kind] ?? 0} weight={weights[kind]} aggregate={capture === 'aggregate'} disabled={!editable} addDisabled={capture === 'live' && (kind === 'earnedRun' ? !earnedRunAvailable : halfInningFinished)}
            onAdd={() => onChange(addEvent(game, segment.id, kind, capture === 'live'))} onRemove={() => onChange(removeEvent(game, segment.id, kind))} onSet={(count) => onChange(setEventCount(game, segment.id, kind, count))} />)}
        </XStack>)}
        {editable && capture === 'live' && !earnedRunAvailable && <Body size={12}>Para registrar una carrera limpia propia, registra primero cómo llegó el corredor a base. Las carreras de corredores que dejó otro lanzador se anotan como heredadas.</Body>}
      </YStack>
      <ActionButton variant="quiet" onPress={() => setShowOther(!showOther)}>{showOther ? 'Ocultar otros embasados' : `Otros embasados (${(segment.otherReaches ?? 0) + (segment.errorReaches ?? 0)})`}</ActionButton>
      {showOther && <YStack backgroundColor={palette.surfaceAlt} borderRadius={13} padding={12} gap={8}>
        <Text color={palette.text} fontSize={15} fontWeight="600">Otros embasados · sin descuento</Text>
        <Body size={12}>Registra las llegadas a base que no aparecen en los contadores de arriba. Los errores defensivos e interferencias se anotan aparte porque esos corredores no generan carreras limpias propias.</Body>
        <XStack alignItems="center" justifyContent="space-between" gap={8}>
          <Text color={palette.secondaryText} fontSize={13} flex={1}>Base intencional u otra llegada legal</Text>
          <XStack alignItems="center" gap={7}>
            <Button height={44} width={44} padding={0} icon={Minus} disabled={!editable || (segment.otherReaches ?? 0) === 0} accessibilityLabel="Quitar otro embasado" onPress={() => onChange(setOtherReaches(game, segment.id, (segment.otherReaches ?? 0) - 1))} />
            <Text fontSize={20} fontWeight="700" minWidth={24} textAlign="center">{segment.otherReaches ?? 0}</Text>
            <Button height={44} width={44} padding={0} icon={Plus} disabled={!editable || (capture === 'live' && halfInningFinished) || (segment.otherReaches ?? 0) === 99} accessibilityLabel="Añadir otro embasado" onPress={() => onChange(setOtherReaches(game, segment.id, (segment.otherReaches ?? 0) + 1))} />
          </XStack>
        </XStack>
        <XStack alignItems="center" justifyContent="space-between" gap={8}>
          <Text color={palette.secondaryText} fontSize={13} flex={1}>Error defensivo o interferencia</Text>
          <XStack alignItems="center" gap={7}>
            <Button height={44} width={44} padding={0} icon={Minus} disabled={!editable || (segment.errorReaches ?? 0) === 0} accessibilityLabel="Quitar embasado por error" onPress={() => onChange(setErrorReaches(game, segment.id, (segment.errorReaches ?? 0) - 1))} />
            <Text fontSize={20} fontWeight="700" minWidth={24} textAlign="center">{segment.errorReaches ?? 0}</Text>
            <Button height={44} width={44} padding={0} icon={Plus} disabled={!editable || (capture === 'live' && halfInningFinished) || (segment.errorReaches ?? 0) === 99} accessibilityLabel="Añadir embasado por error" onPress={() => onChange(setErrorReaches(game, segment.id, (segment.errorReaches ?? 0) + 1))} />
          </XStack>
        </XStack>
      </YStack>
      }
      {previousPitchers.length > 0 && editable && <YStack gap={8}>
        <ActionButton variant="secondary" onPress={() => setShowInherited(!showInherited)}>Registrar carrera heredada</ActionButton>
        {showInherited && <YStack backgroundColor={palette.surfaceAlt} borderRadius={13} padding={12} gap={8}><Body>Selecciona el lanzador que dejó al corredor en base. Se aplicará el descuento a ambos.</Body>{previousPitchers.map((item) => <ActionButton key={item.id} variant="secondary" onPress={() => { onChange(addInheritedRun(game, segment.id, item.id)); setShowInherited(false); }}>{findPitcher(game, item.pitcherId)?.name}</ActionButton>)}</YStack>}
      </YStack>}
      {score?.forcedZero && <Text color={palette.red} fontSize={13}>Salida sin outs: esta entrada se evalúa con 0 puntos.</Text>}
      {editable && issues.length > 0 && <YStack backgroundColor={palette.amberLight} borderRadius={12} padding={12} gap={5}><Text color={palette.amber} fontWeight="700" fontSize={13}>Antes de cerrar la entrada</Text>{issues.map((issue) => <Text key={issue} color={palette.amber} fontSize={13} lineHeight={18}>{issue}</Text>)}</YStack>}
      {segment.closed ? <YStack gap={8}>
        <Text color={palette.green} fontSize={13}>{halfInningFinished ? 'Entrada cerrada' : 'Actuación cerrada'}</Text>
        {!halfInningFinished && <Body>Inning {inning} · {teamOuts} de 3 outs. El siguiente lanzador continúa en esta misma entrada.</Body>}
        <XStack gap={8} flexWrap="wrap" alignItems="center">
          {game.status === 'active' && <ActionButton variant="secondary" icon={RotateCcw} onPress={() => onChange(reopenSegment(game, segment.id))}>Corregir</ActionButton>}
          {halfInningFinished ? <ActionButton variant="secondary" onPress={() => selectInning(inning + 1)}>Siguiente inning</ActionButton> : <ActionButton onPress={onSubstitute}>Cambiar lanzador</ActionButton>}
        </XStack>
      </YStack> : <ActionButton icon={Check} onPress={finish} disabled={game.status === 'completed'}>{halfInningFinished ? 'Cerrar entrada' : 'Cerrar actuación'}</ActionButton>}
    </>}
    {message && <Text color={palette.red} fontSize={13} lineHeight={19}>{message}</Text>}
  </Panel>;
}
