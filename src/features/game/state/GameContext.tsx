import { createContext, useCallback, useContext, useEffect, useRef, useState, type PropsWithChildren } from 'react';
import type { Game } from '../../cel/domain/types';
import { readGames, persistGames, type SavedGames, type GameView, type NewGameDraft, type PitcherDraft } from '../../../shared/storage/gameRepository';

interface GameContextValue extends SavedGames {
  loading: boolean;
  storageError: boolean;
  saving: boolean;
  game: Game | undefined;
  selectGame: (id: string) => void;
  addGame: (game: Game) => void;
  loadOfficialGame: (game: Game) => void;
  updateGame: (game: Game) => void;
  deleteGame: (id: string) => void;
  updateView: (id: string, view: GameView) => void;
  updateNewGameDraft: (draft: NewGameDraft | undefined) => void;
  updatePitcherDraft: (id: string, draft: PitcherDraft | undefined) => void;
  retrySave: () => void;
}

const GameContext = createContext<GameContextValue | null>(null);

export function GameProvider({ children }: PropsWithChildren) {
  const [state, setState] = useState<SavedGames>({ games: [], selectedGameId: null });
  const current = useRef(state);
  const [loading, setLoading] = useState(true);
  const [storageError, setStorageError] = useState(false);
  const [saving, setSaving] = useState(false);
  const storageReady = useRef(false);
  const writeQueue = useRef(Promise.resolve());
  const writeRevision = useRef(0);

  const enqueueSave = useCallback((snapshot: SavedGames) => {
    if (!storageReady.current) return;
    const revision = ++writeRevision.current;
    setSaving(true);
    writeQueue.current = writeQueue.current.catch(() => undefined).then(() => persistGames(snapshot)).then(() => {
      if (revision === writeRevision.current) { setStorageError(false); setSaving(false); }
    }).catch(() => {
      if (revision === writeRevision.current) { setStorageError(true); setSaving(false); }
    });
  }, []);

  const commit = useCallback((update: (previous: SavedGames) => SavedGames) => {
    const next = update(current.current);
    current.current = next;
    setState(next);
    enqueueSave(next);
  }, [enqueueSave]);

  useEffect(() => {
    let active = true;
    readGames().then((saved) => {
      if (!active) return;
      if (saved) {
        const games = saved.games.filter((game) => !game.demo);
        const next = { ...saved, games, selectedGameId: games.some((game) => game.id === saved.selectedGameId) ? saved.selectedGameId : games[0]?.id ?? null };
        current.current = next;
        setState(next);
      }
      storageReady.current = true;
    }).catch(() => {
      if (active) setStorageError(true);
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const selectGame = useCallback((id: string) => commit((previous) => ({ ...previous, selectedGameId: id })), [commit]);
  const addGame = useCallback((game: Game) => commit((previous) => ({ ...previous, games: [game, ...previous.games], selectedGameId: game.id, newGameDraft: undefined })), [commit]);
  const loadOfficialGame = useCallback((game: Game) => commit((previous) => {
    const existing = previous.games.find((item) => item.reference?.sourceId === game.reference?.sourceId && item.evaluationTeam === game.evaluationTeam);
    if (existing) return { ...previous, selectedGameId: existing.id };
    return { ...previous, games: [game, ...previous.games], selectedGameId: game.id };
  }), [commit]);
  const updateGame = useCallback((game: Game) => commit((previous) => ({ ...previous, games: previous.games.map((item) => item.id === game.id ? game : item) })), [commit]);
  const updateView = useCallback((id: string, view: GameView) => commit((previous) => ({ ...previous, views: { ...previous.views, [id]: view } })), [commit]);
  const updateNewGameDraft = useCallback((draft: NewGameDraft | undefined) => commit((previous) => ({ ...previous, newGameDraft: draft })), [commit]);
  const updatePitcherDraft = useCallback((id: string, draft: PitcherDraft | undefined) => commit((previous) => {
    const pitcherDrafts = { ...previous.pitcherDrafts };
    if (draft) pitcherDrafts[id] = draft;
    else delete pitcherDrafts[id];
    return { ...previous, pitcherDrafts };
  }), [commit]);

  const deleteGame = useCallback((id: string) => commit((previous) => {
    const games = previous.games.filter((game) => game.id !== id);
    const views = { ...previous.views };
    const pitcherDrafts = { ...previous.pitcherDrafts };
    delete views[id];
    delete pitcherDrafts[id];
    return { ...previous, games, views, pitcherDrafts, selectedGameId: previous.selectedGameId === id ? games[0]?.id ?? null : previous.selectedGameId };
  }), [commit]);

  return <GameContext.Provider value={{ ...state, loading, storageError, saving, game: state.games.find((game) => game.id === state.selectedGameId), selectGame, addGame, loadOfficialGame, updateGame, deleteGame, updateView, updateNewGameDraft, updatePitcherDraft, retrySave: () => enqueueSave(current.current) }}>{children}</GameContext.Provider>;
}

export function useGames(): GameContextValue {
  const value = useContext(GameContext);
  if (!value) throw new Error('GameProvider is required');
  return value;
}
