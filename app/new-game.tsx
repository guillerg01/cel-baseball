import { useState } from 'react';
import { useWindowDimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowLeft, Plus } from '@tamagui/lucide-icons';
import { Text, XStack, YStack } from 'tamagui';
import { Page } from '../src/shared/ui/Page';
import { ActionButton, Body, Field, Heading, Panel } from '../src/shared/ui';
import { palette } from '../src/shared/theme/tokens';
import { createGame } from '../src/features/game/domain/game';
import { useGames } from '../src/features/game/state/GameContext';

export default function NewGameScreen() {
  const router = useRouter();
  const { width, fontScale } = useWindowDimensions();
  const { addGame, newGameDraft, updateNewGameDraft, loading } = useGames();
  const draft = newGameDraft ?? { homeTeam: '', awayTeam: '', date: new Date().toISOString().slice(0, 10), competition: '' };
  const { homeTeam, awayTeam, date, competition } = draft;
  const setHomeTeam = (value: string) => updateNewGameDraft({ ...draft, homeTeam: value });
  const setAwayTeam = (value: string) => updateNewGameDraft({ ...draft, awayTeam: value });
  const setDate = (value: string) => updateNewGameDraft({ ...draft, date: value });
  const setCompetition = (value: string) => updateNewGameDraft({ ...draft, competition: value });
  const [error, setError] = useState('');
  function submit() {
    if (loading) return;
    if (!homeTeam.trim() || !awayTeam.trim()) { setError('Introduce los nombres de ambos equipos.'); return; }
    if (homeTeam.trim().toLowerCase() === awayTeam.trim().toLowerCase()) { setError('Los equipos deben ser diferentes.'); return; }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(new Date(date).getTime()) || new Date(date).toISOString().slice(0, 10) !== date) { setError('Utiliza una fecha válida en formato AAAA-MM-DD.'); return; }
    addGame(createGame({ homeTeam: homeTeam.trim(), awayTeam: awayTeam.trim(), date, competition: competition.trim(), evaluationTeam: 'home' }));
    router.replace('/');
  }
  if (loading) return <Page><Body>Recuperando borrador...</Body></Page>;
  return <Page><YStack width="100%" maxWidth={740} alignSelf="center" gap={20}>
    <XStack alignSelf="flex-start"><ActionButton variant="quiet" icon={<ArrowLeft size={17}/>} onPress={() => router.navigate('/')}>Volver</ActionButton></XStack>
    <YStack gap={7}><Heading size={30}>Nuevo partido</Heading><Body>Registra tu equipo y el rival para evaluar la actuación de tus lanzadores.</Body></YStack>
    <Panel gap={19}><Heading size={19}>Datos del encuentro</Heading><XStack gap={12} flexDirection={width / fontScale < 500 ? "column" : "row"}><Field label="Mi equipo" placeholder="Ej. Las Tunas" value={homeTeam} onChangeText={setHomeTeam} /><Field label="Equipo contrario" placeholder="Ej. Granma" value={awayTeam} onChangeText={setAwayTeam} /></XStack><Field label="Fecha (AAAA-MM-DD)" value={date} onChangeText={setDate} /><Field label="Torneo o competición (opcional)" placeholder="Serie Nacional de Béisbol" value={competition} onChangeText={setCompetition} />{error && <Text color={palette.red}>{error}</Text>}<ActionButton icon={<Plus size={18}/>} onPress={submit}>Crear partido</ActionButton></Panel>
  </YStack></Page>;
}
