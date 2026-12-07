import { Button, ButtonText } from '@/components/ui/button';

type Props = { label: string; onPress: () => void; disabled?: boolean };

// Botão principal em pílula. Desabilitado vira um bloco cinza com texto legível,
// em vez de ser apagado com opacidade (que deixava o texto com pouco contraste).
export function BotaoPrincipal({ label, onPress, disabled }: Props) {
  return (
    <Button
      className={`h-14 rounded-full data-[disabled=true]:opacity-100 ${disabled ? 'bg-muted' : 'bg-primary'}`}
      onPress={onPress}
      isDisabled={disabled}
    >
      <ButtonText className={`text-base font-semibold ${disabled ? 'text-muted-foreground' : 'text-primary-foreground'}`}>
        {label}
      </ButtonText>
    </Button>
  );
}
