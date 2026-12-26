import type { PropsWithChildren } from 'react';
import { ScrollView, useWindowDimensions } from 'react-native';
import { YStack } from 'tamagui';

export function Page({ children }: PropsWithChildren) {
  const { width } = useWindowDimensions();
  return <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 24 }} keyboardShouldPersistTaps="handled">
    <YStack width="100%" maxWidth={1460} alignSelf="center" paddingHorizontal={width >= 960 ? 28 : 15} paddingTop={width >= 960 ? 24 : 12} gap={14}>{children}</YStack>
  </ScrollView>;
}
