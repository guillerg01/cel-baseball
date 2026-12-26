import { type ReactNode } from 'react';
import { useWindowDimensions } from 'react-native';
import { Button, Input, Text, XStack, YStack, type ButtonProps, type InputProps, type YStackProps } from 'tamagui';
import { palette, classificationStyle } from '../theme/tokens';
import { classificationLabels } from '../../features/cel/domain/rules';
import type { Classification } from '../../features/cel/domain/types';

export function Panel({ children, ...props }: YStackProps) {
  return <YStack backgroundColor={palette.surface} borderColor={palette.border} borderWidth={1} borderRadius={16} padding={16} gap={14} {...props}>{children}</YStack>;
}

export function Heading({ children, size = 20 }: { children: ReactNode; size?: number }) {
  return <Text color={palette.text} textAlign="left" fontSize={size} fontWeight="700" lineHeight={Math.ceil(size * 1.3)}>{children}</Text>;
}

export function Body({ children, muted = false, size = 14 }: { children: ReactNode; muted?: boolean; size?: number }) {
  return <Text color={muted ? palette.mutedText : palette.secondaryText} textAlign="left" fontSize={size} lineHeight={Math.ceil(size * 1.5)}>{children}</Text>;
}

type ActionButtonProps = Omit<ButtonProps, 'variant'> & { variant?: 'primary' | 'secondary' | 'quiet' | 'danger' };
export function ActionButton({ variant = 'primary', children, ...props }: ActionButtonProps) {
  const primary = variant === 'primary';
  const destructive = variant === 'danger';
  const color = primary ? '#FFFFFF' : destructive ? palette.red : palette.primary;
  const backgroundColor = primary ? palette.primary : destructive ? palette.redLight : variant === 'secondary' ? palette.surface : palette.primaryLight;
  return <Button height="auto" minHeight={44} paddingVertical={10} paddingHorizontal={15} borderRadius={12} borderWidth={variant === 'secondary' ? 1 : 0} borderColor={palette.borderStrong}
    backgroundColor={backgroundColor}
    color={color} fontWeight="700" fontSize={14} pressStyle={{ opacity: 0.75 }} hoverStyle={{ opacity: 0.9 }}
    disabledStyle={{ opacity: 0.42 }} focusStyle={{ backgroundColor, borderColor: palette.primaryDark, borderWidth: 2 }} {...props}>{children}</Button>;
}

export function Field({ label, ...props }: InputProps & { label: string }) {
  return <YStack gap={7} flex={1} minWidth={0}>
    <Text color={palette.text} fontSize={13} fontWeight="600">{label}</Text>
    <Input accessibilityLabel={label} height={45} backgroundColor={palette.surfaceAlt} borderRadius={11} borderColor={palette.border} color={palette.text}
      placeholderTextColor={palette.placeholderText} fontSize={15} focusStyle={{ borderColor: palette.primary, borderWidth: 1.5 }} {...props} />
  </YStack>;
}

export function Badge({ classification }: { classification: Classification | null }) {
  if (!classification) return <XStack alignSelf="flex-start" backgroundColor={palette.surfaceAlt} borderColor={palette.border} borderWidth={1} paddingHorizontal={10} paddingVertical={5} borderRadius={20}><Text color={palette.mutedText} fontSize={12}>Sin evaluar</Text></XStack>;
  const theme = classificationStyle[classification];
  return <XStack alignSelf="flex-start" backgroundColor={theme.background} paddingHorizontal={11} paddingVertical={6} borderRadius={20} alignItems="center" gap={6}>
    <YStack width={7} height={7} borderRadius={10} backgroundColor={theme.color} />
    <Text fontSize={12} fontWeight="700" color={theme.color}>{classificationLabels[classification]}</Text>
  </XStack>;
}

export function SectionTitle({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return <XStack alignItems="center" justifyContent="space-between" gap={12} flexWrap="wrap">
    <YStack flex={1} minWidth={140} gap={3}><Heading>{title}</Heading>{description && <Body muted>{description}</Body>}</YStack>{action}
  </XStack>;
}

export function Segmented<T extends string>({ options, value, onChange, label }: { options: { value: T; label: string }[]; value: T; onChange: (value: T) => void; label: string }) {
  const { width, fontScale } = useWindowDimensions();
  const wrap = width / fontScale < 320 && options.length > 2;
  return <XStack backgroundColor="#E9E9EE" padding={3} borderRadius={11} gap={2} flexWrap={wrap ? "wrap" : "nowrap"} accessibilityLabel={label}>
    {options.map((option) => <Button key={option.value} flex={1} flexBasis={wrap ? "46%" : 0} minHeight={44} height="auto" paddingVertical={8} borderRadius={8} minWidth={0} paddingHorizontal={3} borderWidth={0} backgroundColor={value === option.value ? palette.surface : 'transparent'}
      color={value === option.value ? palette.primary : palette.secondaryText} fontSize={12} fontWeight={value === option.value ? '700' : '500'}
      pressStyle={{ opacity: 0.75 }} accessibilityState={{ selected: value === option.value }} onPress={() => onChange(option.value)}>{option.label}</Button>)}
  </XStack>;
}
