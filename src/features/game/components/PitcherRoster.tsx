import { useState } from 'react';
import { Pressable, useWindowDimensions } from 'react-native';
import { ChevronRight, Plus, UserRound } from '@tamagui/lucide-icons';
import { Text, XStack, YStack } from 'tamagui';
import { ActionButton, Badge, Body, Field, Panel, SectionTitle, Segmented } from '../../../shared/ui';
import { chartColors, palette } from '../../../shared/theme/tokens';
import { formatCel, formatInnings, summarizePitcher } from '../../cel/domain/calculate';
import { roleLabels } from '../../cel/domain/rules';
import type { Game, Pitcher, PitcherRole, TeamSide } from '../../cel/domain/types';
import { addPitcher, teamName } from '../domain/game';
import { useGames } from '../state/GameContext';
import type { PitcherDraft } from '../../../shared/storage/gameRepository';

export function PitcherRoster({ game, selectedId, onSelect, onChange }: {
  game: Game; selectedId?: string; onSelect: (pitcher: Pitcher) => void; onChange: (game: Game) => void;
}) {
  const { width, fontScale } = useWindowDimensions();
  const accessibilityLayout = width / fontScale < 320;
  const { pitcherDrafts, updatePitcherDraft } = useGames();
  const draft: PitcherDraft = pitcherDrafts?.[game.id] ?? { name: '', number: '', team: game.evaluationTeam ?? 'home', role: game.pitchers.some((pitcher) => pitcher.team === (game.evaluationTeam ?? 'home') && pitcher.role === 'starter') ? 'reliever' : 'starter', formOpen: game.pitchers.length === 0 };
  const { formOpen, name, number, team, role } = draft;
  const changeDraft = (patch: Partial<PitcherDraft>) => updatePitcherDraft(game.id, { ...draft, ...patch });
  const setFormOpen = (value: boolean) => changeDraft({ formOpen: value });
  const setName = (value: string) => changeDraft({ name: value });
  const setNumber = (value: string) => changeDraft({ number: value });
  const setRole = (value: PitcherRole) => changeDraft({ role: value });
  const [error, setError] = useState('');

  function submit() {
    if (!name.trim()) { setError('Escribe el nombre del lanzador.'); return; }
    if (role === 'starter' && game.pitchers.some((pitcher) => pitcher.team === team && pitcher.role === 'starter')) {
      setError('Este equipo ya tiene un abridor registrado.'); return;
    }
    const result = addPitcher(game, { name, role, team, number: number.trim() });
    onChange(result.game);
    onSelect(result.pitcher);
    updatePitcherDraft(game.id, undefined); setError('');
  }

  return <Panel gap={15}>
    <SectionTitle title="Lanzadores" description={`${game.pitchers.length} registrados`} action={game.status === 'active' && <ActionButton variant="secondary" icon={Plus} onPress={() => setFormOpen(!formOpen)}>Añadir</ActionButton>} />
    {formOpen && game.status === 'active' && <YStack backgroundColor={palette.surfaceAlt} borderColor={palette.border} borderWidth={1} borderRadius={14} padding={13} gap={12}>
      <Field label="Nombre del lanzador" value={name} onChangeText={(value) => { setName(value); setError(''); }} placeholder="Ej. Luis Pérez" />
      <Field label="Dorsal (opcional)" keyboardType="number-pad" maxLength={3} value={number} onChangeText={setNumber} placeholder="27" />
      {!game.evaluationTeam && <><Text fontSize={13} color={palette.text} fontWeight="600">Equipo</Text>
      <Segmented label="Equipo del lanzador" value={team} onChange={(value: TeamSide) => { changeDraft({ team: value, role: game.pitchers.some((pitcher) => pitcher.team === value && pitcher.role === 'starter') ? 'reliever' : 'starter' }); setError(''); }} options={[{ value: 'home', label: game.homeTeam }, { value: 'away', label: game.awayTeam }]} /></>}
      <Text fontSize={13} color={palette.text} fontWeight="600">Rol</Text>
      <Segmented label="Rol del lanzador" value={role} onChange={(value) => { setRole(value); setError(''); }} options={[{ value: 'starter', label: 'Abridor' }, { value: 'reliever', label: 'Relevista' }]} />
      {error ? <Text color={palette.red} fontSize={13}>{error}</Text> : null}
      <ActionButton onPress={submit}>Registrar lanzador</ActionButton>
    </YStack>}
    {game.pitchers.length === 0 && !formOpen && <YStack alignItems="center" padding={20} gap={8}><UserRound size={27} color={palette.mutedText} /><Body muted>Registra un lanzador para comenzar.</Body></YStack>}
    {(game.evaluationTeam ? [game.evaluationTeam] : ['home', 'away'] as const).map((side) => {
      const pitchers = game.pitchers.filter((pitcher) => pitcher.team === side);
      if (!pitchers.length) return null;
      return <YStack key={side} gap={7}>
        <Text color={palette.mutedText} fontSize={12} fontWeight="700" textTransform="uppercase" letterSpacing={0.6}>{teamName(game, side)} · {game.evaluationTeam ? 'Mi equipo' : side === 'home' ? 'Local' : 'Visitante'}</Text>
        <YStack borderRadius={15} backgroundColor={palette.surfaceAlt} overflow="hidden">{pitchers.map((pitcher, index) => {
          const summary = summarizePitcher(game, pitcher);
          const selected = pitcher.id === selectedId;
          const color = chartColors[game.pitchers.indexOf(pitcher) % chartColors.length];
          return <Pressable key={pitcher.id} accessibilityRole="button" accessibilityLabel={`${pitcher.name}, ${roleLabels[pitcher.role]}, CEL ${formatCel(summary.cel)}`} accessibilityState={{ selected }} onPress={() => onSelect(pitcher)} style={({ pressed }) => ({ opacity: pressed ? 0.72 : 1 })}>
            <XStack paddingVertical={13} paddingHorizontal={12} backgroundColor={selected ? palette.primaryLight : palette.surfaceAlt} borderBottomWidth={index < pitchers.length - 1 ? 1 : 0} borderBottomColor={palette.border} gap={10} alignItems="center" flexWrap={accessibilityLayout ? "wrap" : "nowrap"} minHeight={78}>
              <YStack alignItems="center" justifyContent="center" width={40} height={40} borderRadius={12} backgroundColor={`${color}18`}><Text fontSize={15} fontWeight="800" color={color}>{pitcher.number || pitcher.name[0].toUpperCase()}</Text></YStack>
              <YStack flex={1} minWidth={accessibilityLayout ? 160 : 0} gap={4}>
                <Text fontSize={15} color={palette.text} fontWeight="600">{pitcher.name}</Text>
                <Text fontSize={12} color={palette.secondaryText}>{roleLabels[pitcher.role]} · {formatInnings(summary.outs)} IP</Text>
                <Badge classification={summary.classification} />
              </YStack>
              <YStack alignItems="flex-end" gap={4}><Text color={color} fontSize={19} fontWeight="700">{formatCel(summary.cel)}{summary.cel === null ? '' : '%'}</Text><ChevronRight size={16} color={selected ? palette.primary : palette.mutedText} /></YStack>
            </XStack>
          </Pressable>;
        })}</YStack>
      </YStack>;
    })}
  </Panel>;
}
