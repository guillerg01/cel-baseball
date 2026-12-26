import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable } from 'react-native';
import { CalendarDays, ChevronRight, Plus } from '@tamagui/lucide-icons';
import { Text, XStack, YStack } from 'tamagui';
import { Page } from '../src/shared/ui/Page';
import { ActionButton, Body, Heading, Panel } from '../src/shared/ui';
import { palette } from '../src/shared/theme/tokens';
import { useGames } from '../src/features/game/state/GameContext';

export default function HistoryScreen() {
  const { games, selectGame, loading, deleteGame } = useGames();
  const [pendingDelete, setPendingDelete] = useState<string | null>(null);
  const router = useRouter();
  return <Page><XStack justifyContent="space-between" alignItems="center" gap={12} flexWrap="wrap"><YStack gap={7}><Heading size={30}>Historial de partidos</Heading><Body>Consulta las evaluaciones guardadas en este dispositivo.</Body></YStack><ActionButton icon={<Plus size={18}/>} onPress={() => router.push('/new-game')}>Nuevo partido</ActionButton></XStack>
    {loading ? <Body>Cargando...</Body> : games.length ? games.map((game) => <Panel key={game.id} gap={12}>
      <Pressable accessibilityRole="button" onPress={() => { selectGame(game.id); router.navigate('/'); }} accessibilityLabel={`Abrir ${game.homeTeam} contra ${game.awayTeam}`} style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}>
        <XStack alignItems="center" gap={10}>
          <CalendarDays color={palette.primary} size={22}/>
          <YStack flex={1} minWidth={0} gap={5}>
            <Heading size={17}>{game.homeTeam} vs. {game.awayTeam}</Heading>
            <Body size={12}>{game.date} · {game.pitchers.length} lanzadores · {game.segments.length} tramos</Body>
            <Text color={game.status === 'active' ? palette.green : palette.secondaryText} fontSize={12} fontWeight="600">{game.status === 'active' ? 'En curso' : 'Finalizado'}</Text>
          </YStack>
          <ChevronRight size={19} color={palette.mutedText}/>
        </XStack>
      </Pressable>
      {pendingDelete === game.id ? <YStack gap={10}>
        <Body>¿Eliminar este partido y todos sus registros?</Body>
        <ActionButton variant="danger" onPress={() => { deleteGame(game.id); setPendingDelete(null); }}>Confirmar eliminación</ActionButton>
        <ActionButton variant="secondary" onPress={() => setPendingDelete(null)}>Cancelar</ActionButton>
      </YStack> : <ActionButton variant="quiet" onPress={() => setPendingDelete(game.id)}>Eliminar partido</ActionButton>}
    </Panel>) : <Panel><Body muted>Aún no hay partidos registrados.</Body></Panel>}
  </Page>;
}
