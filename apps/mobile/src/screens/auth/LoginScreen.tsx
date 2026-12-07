import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Button, ButtonText } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Heading } from '@/components/ui/heading';
import { Text } from '@/components/ui/text';
import { Campo } from '../../components/Campo';
import { BotaoPrincipal } from '../../components/BotaoPrincipal';
import { useAuth } from '../../auth/AuthContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ApiError } from '../../api/client';
import type { AuthParams } from '../../navigation/tipos';

type Props = NativeStackScreenProps<AuthParams, 'Login'>;

export function LoginScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const { entrar } = useAuth();
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function onEntrar() {
    setErro(null);
    setEnviando(true);
    try {
      await entrar(email.trim(), senha);
    } catch (e) {
      setErro(e instanceof ApiError ? e.message : 'Erro inesperado');
    } finally {
      setEnviando(false);
    }
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} className="flex-1 bg-background">
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', paddingHorizontal: 24, paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24, gap: 32 }}>
        <View className="gap-3 rounded-[28px] bg-primary p-7">
          {/* Faixa: a marca do app é a faixa do jiu-jitsu */}
          <View className="h-1.5 w-14 rounded-full bg-white/90" />
          <Heading size="3xl" className="text-primary-foreground">BJJ for fun</Heading>
          <Text className="text-primary-foreground/85">Acompanhe suas aulas, técnicas e sua evolução.</Text>
        </View>

        <View className="gap-5">
          <Campo
            rotulo="E-mail"
            placeholder="voce@exemplo.com"
            autoCapitalize="none"
            keyboardType="email-address"
            value={email}
            onChangeText={setEmail}
          />
          <Campo rotulo="Senha" placeholder="Sua senha" secureTextEntry value={senha} onChangeText={setSenha} />
        </View>

        {erro ? (
          <Card className="border-0 bg-destructive/15 p-4">
            <Text className="text-destructive">{erro}</Text>
          </Card>
        ) : null}

        <View className="gap-3">
          <BotaoPrincipal label={enviando ? "Entrando..." : "Entrar"} onPress={onEntrar} disabled={enviando || !email || !senha} />
          <Button variant="link" onPress={() => navigation.navigate('Cadastro')}>
            <ButtonText className="font-medium">Ainda não tenho conta</ButtonText>
          </Button>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
