import { useMemo, useState } from 'react';
import { Linking } from 'react-native';
import { useRouter } from 'expo-router';
import { ExternalLink } from '@tamagui/lucide-icons';
import { Text, XStack, YStack } from 'tamagui';
import { Page } from '../src/shared/ui/Page';
import { ActionButton, Body, Field, Heading, Panel } from '../src/shared/ui';
import { palette } from '../src/shared/theme/tokens';
import { useGames } from '../src/features/game/state/GameContext';
import { importOfficialTeam, officialTunasFixtures, officialSourceUrl } from '../src/features/game/domain/officialGames';
import type { TeamSide } from '../src/features/cel/domain/types';
import catalog from '../src/features/game/domain/seriesCatalog.json';
import records from '../src/features/game/domain/tunasOfficialRecords.json';

const pageSize = 20;
const fixturesById = new Map(officialTunasFixtures.map((fixture) => [fixture.id, fixture]));
const normalize = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export default function NationalSeriesScreen() {
  const router = useRouter();
  const { loadOfficialGame, loading } = useGames();
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [inningDetail, setInningDetail] = useState<number | null>(null);
  const matches = useMemo(() => {
    const search = normalize(query.trim());
    return [...catalog].reverse().filter((item) => normalize(`${item.homeTeam} ${item.awayTeam} ${item.date}`).includes(search));
  }, [query]);
  const pageCount = Math.max(1, Math.ceil(matches.length / pageSize));

  function load(id: number, team: TeamSide) {
    const fixture = fixturesById.get(id);
    if (!fixture) return;
    loadOfficialGame(importOfficialTeam(fixture, team));
    router.navigate('/');
  }

  return <Page>
    <Heading size={26}>Las Tunas · 65.ª Serie</Heading>
    <Body>{catalog.length} partidos con marcador publicado · {officialTunasFixtures.length} con datos CEL verificados</Body>
    <Field label="Buscar partido" placeholder="Rival o fecha" value={query} onChangeText={(value) => { setQuery(value); setPage(0); setSelected(null); setInningDetail(null); }} />
    {matches.slice(page * pageSize, (page + 1) * pageSize).map((item) => {
      const ready = fixturesById.has(item.id);
      const record = records[String(item.id) as keyof typeof records];
      const isExpanded = selected === item.id;
      return <Panel key={item.id} gap={8}>
        <Text fontSize={12} color={palette.mutedText}>{item.date}</Text>
        <Heading size={17}>{item.awayTeam} {item.score.away} – {item.score.home} {item.homeTeam}</Heading>
        <Text fontSize={12} color={ready ? palette.green : palette.mutedText}>{ready ? 'Datos de lanzadores disponibles' : 'Registro CEL pendiente de comprobación'}</Text>
        {ready && <ActionButton disabled={loading} onPress={() => load(item.id, item.homeTeam === 'Las Tunas' ? 'home' : 'away')}>Cargar partido</ActionButton>}
        <ActionButton variant="secondary" onPress={() => { setSelected(isExpanded ? null : item.id); setInningDetail(null); }}>{isExpanded ? 'Ocultar registro' : 'Consultar registro oficial'}</ActionButton>
        {isExpanded && <YStack gap={10}>
          {!ready && <Body size={13}>El registro publicado requiere revisión para asignar todos los descuentos por inning.</Body>}
          {record?.pitching.length ? <>
            <Heading size={15}>Pitcheo de Las Tunas</Heading>
            {record.pitching.map((row, index) => <YStack key={index} gap={3} borderBottomWidth={1} borderBottomColor={palette.border} paddingBottom={8}>
              <Text color={palette.text} fontSize={14} fontWeight="600">{row.name}</Text>
              <Body size={12}>{Math.floor(row.outs / 3)}.{row.outs % 3} IP · {row.H} H · {row.C} C · {row.CL} CL</Body>
              <Body size={12}>{row.BB} BB · {row.BI} BI · {row.DB} DB · {row.WP} WP · {row.BK} BK</Body>
            </YStack>)}
          </> : <Body size={13}>La fuente no publica una tabla de pitcheo para este encuentro.</Body>}
          {!!record?.innings.length && <>
            <Heading size={15}>Jugadas por inning</Heading>
            <XStack flexWrap="wrap" gap={6}>{record.innings.map((entry) => <ActionButton key={entry.inning} variant={inningDetail === entry.inning ? 'primary' : 'secondary'} onPress={() => setInningDetail(inningDetail === entry.inning ? null : entry.inning)}>{String(entry.inning)}</ActionButton>)}</XStack>
            {record.innings.find((entry) => entry.inning === inningDetail)?.plays.map((play, index) => <Body key={index} size={12}>{play}</Body>)}
          </>}
        </YStack>}
        <ActionButton variant="quiet" icon={ExternalLink} onPress={() => void Linking.openURL(officialSourceUrl(item.id))}>Ver datos oficiales</ActionButton>
      </Panel>;
    })}
    {matches.length === 0 && <Body>No se encontraron partidos.</Body>}
    {pageCount > 1 && <XStack alignItems="center" justifyContent="space-between" gap={8} flexWrap="wrap">
      <ActionButton variant="secondary" disabled={page === 0} onPress={() => setPage(page - 1)}>Anterior</ActionButton>
      <Body size={12}>{page + 1} / {pageCount}</Body>
      <ActionButton variant="secondary" disabled={page + 1 >= pageCount} onPress={() => setPage(page + 1)}>Siguiente</ActionButton>
    </XStack>}
    <ActionButton variant="quiet" onPress={() => void Linking.openURL('https://www.beisbolcubano.cu/general/calendario')}>Calendario oficial</ActionButton>
  </Page>;
}
