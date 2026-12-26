import { useState } from 'react';
import { Slot, usePathname, useRouter } from 'expo-router';
import { BookOpen, CalendarDays, CheckCircle, Ellipsis, Play, Plus, Radio } from '@tamagui/lucide-icons';
import { StatusBar } from 'expo-status-bar';
import { Image, Modal, Pressable, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, TamaguiProvider, Text, XStack, YStack } from 'tamagui';
import config from '../tamagui.config';
import { GameProvider, useGames } from '../src/features/game/state/GameContext';
import { ActionButton } from '../src/shared/ui';
import { palette } from '../src/shared/theme/tokens';
import { completeGame, reopenGame } from '../src/features/game/domain/game';
import { validateGameForCompletion } from '../src/features/game/domain/validation';
import { useKeyboardVisible } from '../src/shared/ui/useKeyboardVisible';

const navigationItems = [
  { path: '/' as const, label: 'Partido', icon: Radio },
  { path: '/history' as const, label: 'Historial', icon: CalendarDays },
  { path: '/national-series' as const, label: '65.ª Serie Nacional', icon: CalendarDays },
  { path: '/methodology' as const, label: 'Metodología', icon: BookOpen },
];

function Navigation() {
  const router = useRouter();
  const pathname = usePathname();
  const { width, fontScale } = useWindowDimensions();
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmFinish, setConfirmFinish] = useState(false);
  const [completionError, setCompletionError] = useState<string | null>(null);
  const { game, views, updateGame, updateView } = useGames();
  function closeMenu() {
    setMenuOpen(false);
    setConfirmFinish(false);
    setCompletionError(null);
  }
  function finishGame() {
    if (!game) return;
    const issue = validateGameForCompletion(game);
    setCompletionError(issue);
    if (issue) return;
    updateGame(completeGame(game));
    updateView(game.id, { pitcherId: game.pitchers[0]?.id, inning: 1, ...views?.[game.id], section: 'summary' });
    closeMenu();
  }
  const keyboardVisible = useKeyboardVisible();
  const wide = width >= 1050;
  const compact = width / fontScale < 320;
  if (keyboardVisible) return null;
  return <YStack backgroundColor={palette.surface} borderBottomColor={palette.border} borderBottomWidth={1}>
    <XStack maxWidth={1460} width="100%" alignSelf="center" minHeight={56} paddingHorizontal={wide ? 28 : 12} alignItems="center" gap={8} justifyContent="space-between">
      <Pressable onPress={() => router.navigate('/')} accessibilityRole="button" accessibilityLabel="Inicio CEL Béisbol" style={{flexShrink: 1}}>
        <XStack alignItems="center" gap={7}>
          <Image source={require('../assets/icon.png')} style={{ width: 36, height: 36, borderRadius: 10 }} accessibilityIgnoresInvertColors />
          <Text color={palette.text} fontSize={17} fontWeight="700" letterSpacing={-0.5}>{compact ? 'CEL' : 'CEL B\u00e9isbol'}</Text>
        </XStack>
      </Pressable>
      <XStack gap={8} alignItems="center">
        <ActionButton onPress={() => router.push('/new-game')} icon={<Plus size={18} />} paddingHorizontal={compact ? 9 : 12}>{wide ? 'Nuevo partido' : 'Nuevo'}</ActionButton>
        <Button width={44} height={44} padding={0} borderRadius={12} backgroundColor={menuOpen ? palette.primaryLight : palette.surfaceAlt} borderWidth={0} color={palette.primary} icon={<Ellipsis size={24}/>} accessibilityLabel="Abrir menú" accessibilityState={{expanded: menuOpen}} onPress={() => setMenuOpen(true)}/>
      </XStack>
    </XStack>
    <Modal visible={menuOpen} transparent animationType="fade" onRequestClose={closeMenu}>
      <View style={{flex: 1}}>
        <Pressable accessibilityRole="button" accessibilityLabel="Cerrar menú" onPress={closeMenu} style={{position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: 'rgba(0,0,0,0.16)'}} />
        <SafeAreaView edges={['top','right']} style={{alignItems: 'flex-end'}} pointerEvents="box-none">
          <YStack marginTop={62} marginRight={12} width={Math.min(width - 24, 300)} maxWidth="92%" backgroundColor={palette.surface} borderColor={palette.border} borderWidth={1} borderRadius={16} padding={8} gap={3}>
            {navigationItems.map(({ path, label, icon: Icon }) => <Button key={path} minHeight={48} height="auto" paddingVertical={10} justifyContent="flex-start" borderWidth={0} borderRadius={10} backgroundColor={pathname === path ? palette.primaryLight : palette.surface} color={pathname === path ? palette.primary : palette.text} icon={<Icon size={20}/>} onPress={() => { closeMenu(); router.navigate(path); }} accessibilityState={{selected: pathname === path}}>{label}</Button>)}
            {pathname === '/' && game && (confirmFinish ? <YStack gap={8} padding={8}>
              <Text fontSize={14} color={palette.text}>¿Finalizar este partido?</Text>
              {completionError && <Text fontSize={13} color={palette.red}>{completionError}</Text>}
              <ActionButton variant="danger" onPress={finishGame}>Confirmar</ActionButton>
              <ActionButton variant="quiet" onPress={() => { setConfirmFinish(false); setCompletionError(null); }}>Cancelar</ActionButton>
            </YStack> : <Button minHeight={48} height="auto" paddingVertical={10} justifyContent="flex-start" borderWidth={0} borderRadius={10} backgroundColor={palette.surface} color={game.status === 'active' ? palette.red : palette.primary} icon={game.status === 'active' ? <CheckCircle size={20}/> : <Play size={20}/>} onPress={() => { if (game.status === 'active') setConfirmFinish(true); else { updateGame(reopenGame(game)); closeMenu(); } }}>{game.status === 'active' ? 'Finalizar partido' : 'Reabrir partido'}</Button>)}
          </YStack>
        </SafeAreaView>
      </View>
    </Modal>
  </YStack>;
}

export default function RootLayout() {
  return <TamaguiProvider config={config} defaultTheme="light"><GameProvider>
    <StatusBar style="dark" />
    <SafeAreaView style={{ flex: 1, backgroundColor: palette.surface }} edges={['top', 'right', 'left', 'bottom']}>
      <YStack flex={1} backgroundColor={palette.background}><Navigation /><YStack flex={1} minHeight={0}><Slot /></YStack></YStack>
    </SafeAreaView>
  </GameProvider></TamaguiProvider>;
}
