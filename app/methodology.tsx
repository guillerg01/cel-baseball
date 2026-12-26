import { Text, XStack, YStack } from 'tamagui';
import { Page } from '../src/shared/ui/Page';
import { Badge, Body, Heading, Panel } from '../src/shared/ui';
import { palette } from '../src/shared/theme/tokens';
import { eventKinds, type Classification } from '../src/features/cel/domain/types';
import { eventDetails, METHODOLOGY_VERSION, penalties, thresholds } from '../src/features/cel/domain/rules';

export default function MethodologyScreen() {
  const rows = [{ kind: 'firstBatter' as const, label: 'No retirar al primer bateador' }, ...eventKinds.map((kind) => ({ kind, label: eventDetails[kind].label }))];
  const classifications: Classification[] = ['dominant', 'effective', 'risk', 'critical'];
  function range(role: 'starter' | 'reliever', classification: Classification) {
    const limits = thresholds[role];
    if (classification === 'dominant') return `${limits.dominant}–100`;
    if (classification === 'effective') return `${limits.effective}–<${limits.dominant}`;
    if (classification === 'risk') return `${limits.risk}–<${limits.effective}`;
    return `<${limits.risk}`;
  }
  return <Page><YStack gap={7}><Heading size={30}>Metodología CEL</Heading><Body>Coeficiente de Efectividad del Lanzador · Versión {METHODOLOGY_VERSION}</Body></YStack>
    <Panel><Heading>Reglas de puntuación</Heading><Body>Cada lanzador comienza cada inning o tramo con 100 puntos. Se descuentan los eventos registrados y, si sale sin conseguir ningún out, el tramo cerrado vale 0 puntos. Los resultados pueden ser negativos.</Body><YStack backgroundColor={palette.primaryLight} padding={15} borderRadius={13}><Text color={palette.primary} fontSize={17} fontWeight="700">CEL = puntos obtenidos ÷ tramos evaluados</Text><Body size={12}>Se calcula sobre las entradas o tramos evaluados y se muestra con un decimal.</Body></YStack>
      <XStack backgroundColor={palette.navy} padding={12} borderRadius={9} gap={6}><Text flex={1} color="#FFFFFF" fontWeight="700">Acción</Text><Text width={70} textAlign="center" color="#FFFFFF" fontWeight="700" fontSize={12}>Abridor</Text><Text width={70} textAlign="center" color="#FFFFFF" fontWeight="700" fontSize={12}>Relevista</Text></XStack>
      {rows.map((row, index) => <XStack key={row.kind} padding={11} backgroundColor={index % 2 === 0 ? palette.surfaceAlt : palette.surface} borderRadius={8} alignItems="center" gap={5}><Text flex={1} color={palette.text} fontSize={14}>{row.label}</Text><Text width={70} textAlign="center" color={palette.red} fontSize={14} fontWeight="700">−{penalties.starter[row.kind]}</Text><Text width={70} textAlign="center" color={palette.red} fontSize={14} fontWeight="700">−{penalties.reliever[row.kind]}</Text></XStack>)}
    </Panel><Panel><Heading>Interpretación</Heading><XStack paddingHorizontal={4} gap={7}><Text flex={1} color={palette.mutedText} fontSize={12}>Clasificación</Text><Text width={88} color={palette.mutedText} fontSize={12} textAlign="center">Abridor</Text><Text width={88} color={palette.mutedText} fontSize={12} textAlign="center">Relevista</Text></XStack>{classifications.map((classification) => <XStack key={classification} alignItems="center" gap={7} padding={8} backgroundColor={palette.surfaceAlt} borderRadius={10}><YStack flex={1}><Badge classification={classification}/></YStack><Text width={88} textAlign="center" color={palette.text} fontSize={13}>{range('starter', classification)}</Text><Text width={88} textAlign="center" color={palette.text} fontSize={13}>{range('reliever', classification)}</Text></XStack>)}</Panel>
    <Panel><Heading>Criterios de anotación</Heading><Body>• Sencillo, doble, triple y jonrón son resultados excluyentes. La carrera limpia se registra adicionalmente.</Body><Body>• El primer bateador se evalúa en cada inning. Los errores defensivos y las bases intencionales quedan exentos de esa penalización.</Body><Body>• La carrera limpia de un corredor heredado se descuenta al lanzador que lo dejó en base y al relevista que la permitió.</Body><Body>• Cada tramo de un lanzador que comparte inning recibe sus propios 100 puntos iniciales. Si sale sin outs, su tramo de 0 puntos cuenta en el promedio.</Body><Body>• Una carrera limpia puede anotarse con dos outs. Debe corresponder a un corredor que llegó legalmente a base y anotó antes del tercer out válido para el marcador. Registra las llegadas sin penalización en su propio contador.</Body><Body muted size={12}>Reglas acordadas para la aplicación del CEL. Ponderaciones propuestas por Carlos Manuel Bacallao Colino, pendientes de validación científico-deportiva.</Body></Panel>
  </Page>;
}
