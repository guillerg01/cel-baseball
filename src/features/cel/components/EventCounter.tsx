import { useWindowDimensions } from 'react-native';
import { Minus, Plus } from '@tamagui/lucide-icons';
import { Button, Input, Text, XStack, YStack } from 'tamagui';
import type { EventKind } from '../domain/types';
import { eventDetails } from '../domain/rules';
import { palette } from '../../../shared/theme/tokens';

export function EventCounter({ kind, count, weight, disabled, addDisabled, aggregate, onAdd, onRemove, onSet }: {
  kind: EventKind; count: number; weight: number; disabled: boolean; addDisabled?: boolean; aggregate: boolean;
  onAdd: () => void; onRemove: () => void; onSet: (count: number) => void;
}) {
  const detail = eventDetails[kind];
  const { width, fontScale } = useWindowDimensions();
  const accessibilityLayout = width / fontScale < 320;
  return <XStack flex={1} minWidth={0} borderBottomWidth={1} borderBottomColor={palette.border} paddingVertical={9} gap={8} alignItems={accessibilityLayout ? "flex-start" : "center"} flexDirection={accessibilityLayout ? "column" : "row"}>
    <YStack flex={1} minWidth={0} gap={3}>
      <Text color={palette.text} fontSize={14} fontWeight="600">{detail.label}</Text>
      <Text fontSize={12} color={palette.mutedText}>−{weight} pts por acción{count > 0 ? ` · −${count * weight} pts` : ''}</Text>
    </YStack>
    <XStack alignItems="center" justifyContent="space-between" gap={4}>
      <Button chromeless width={42} height={44} borderRadius={10} padding={0} backgroundColor={palette.surface} borderColor={palette.border} borderWidth={1} color={palette.secondaryText}
        icon={<Minus size={17} />} accessibilityLabel={`Quitar ${detail.label}`} disabled={disabled || count === 0} disabledStyle={{ opacity: 0.4 }} onPress={onRemove} />
      {aggregate ? <Input width={44} height={42} paddingHorizontal={3} fontSize={18} fontWeight="700" textAlign="center" keyboardType="number-pad" value={String(count)} accessibilityLabel={`Cantidad de ${detail.label}`} editable={!disabled} backgroundColor={palette.surface} color={palette.text} borderColor={palette.border} borderRadius={8}
        onChangeText={(value) => { const number = Number(value); if (/^\d{0,2}$/.test(value) && Number.isInteger(number)) onSet(number); }} /> : <Text fontSize={23} fontWeight="800" color={palette.text}>{count}</Text>}
      <Button width={42} height={44} borderRadius={10} padding={0} backgroundColor={palette.primary} color="#FFFFFF" icon={<Plus size={17} />} accessibilityLabel={`Añadir ${detail.label}`} disabled={disabled || addDisabled || count >= 99} disabledStyle={{ opacity: 0.4 }} onPress={onAdd} />
    </XStack>
  </XStack>;
}
