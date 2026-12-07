import type { ComponentProps } from 'react';
import { View } from 'react-native';
import { Input, InputField } from '@/components/ui/input';
import { Text } from '@/components/ui/text';

type Props = Omit<ComponentProps<typeof InputField>, 'className'> & { rotulo: string; dica?: string };

// Rótulo acima do campo, com altura confortável e borda visível.
export function Campo({ rotulo, dica, ...props }: Props) {
  return (
    <View className="gap-1.5">
      <Text className="text-sm font-semibold text-foreground">{rotulo}</Text>
      <Input className="h-12 rounded-xl border-border bg-card">
        <InputField className="px-1 text-base text-foreground" placeholderTextColor="#9ca3af" {...props} />
      </Input>
      {dica ? <Text size="xs" className="text-muted-foreground">{dica}</Text> : null}
    </View>
  );
}
