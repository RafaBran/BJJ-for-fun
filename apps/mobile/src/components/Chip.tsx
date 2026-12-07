import { Pressable } from 'react-native';
import { Text } from '@/components/ui/text';

// Opção selecionável em formato de pílula (tipo de bloco, status, técnica).
export function Chip({ label, selecionado, onPress }: { label: string; selecionado: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      className={`rounded-full border px-3.5 py-2 active:opacity-80 ${
        selecionado ? 'border-primary bg-primary' : 'border-input bg-card'
      }`}
    >
      <Text size="sm" className={`font-semibold ${selecionado ? 'text-primary-foreground' : 'text-foreground'}`}>
        {label}
      </Text>
    </Pressable>
  );
}
