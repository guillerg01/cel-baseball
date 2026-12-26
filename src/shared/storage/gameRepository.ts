import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Game, PitcherRole, TeamSide } from '../../features/cel/domain/types';

const KEY = '@cel-baseball/games/v1';

export interface SavedGames {
  games: Game[];
  selectedGameId: string | null;
  views?: Record<string, GameView>;
  newGameDraft?: NewGameDraft;
  pitcherDrafts?: Record<string, PitcherDraft>;
}

export type MatchSection = 'summary' | 'record' | 'pitchers' | 'chart';
export interface GameView {
  pitcherId?: string;
  inning: number;
  section: MatchSection;
  chartMode?: 'inning' | 'cumulative';
  chartScope?: 'team' | 'individual';
  captureMode?: 'live' | 'aggregate';
}
export interface NewGameDraft { homeTeam: string; awayTeam: string; date: string; competition: string }
export interface PitcherDraft { name: string; number: string; team: TeamSide; role: PitcherRole; formOpen: boolean }

export async function readGames(): Promise<SavedGames | null> {
  const value = await AsyncStorage.getItem(KEY);
  if (!value) return null;
  const parsed = JSON.parse(value) as SavedGames;
  if (!Array.isArray(parsed.games)) throw new Error('Invalid saved game data');
  return parsed;
}

export async function persistGames(state: SavedGames): Promise<void> {
  await AsyncStorage.setItem(KEY, JSON.stringify(state));
}
