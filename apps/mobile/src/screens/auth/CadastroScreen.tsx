import { useEffect, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Button, ButtonText } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Heading } from '@/components/ui/heading';
import { Text } from '@/components/ui/text';
import { Campo } from '../../components/Campo';
import { BotaoPrincipal } from '../../components/BotaoPrincipal';
import { api, ApiError } from '../../api/client';
import type { Instituicao } from '../../api/tipos';
import type { AuthParams } from '../../navigation/tipos';

type Props = NativeStackScreenProps<AuthParams, 'Cadastro'>;

export function CadastroScreen({ navigation }: Props) {
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [instituicoes, setInstituicoes] = useState<Instituicao[]>([]);
  const [instituicaoId, setInstituicaoId] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [sucesso, setSucesso] = useState<string | null>(null);

  useEffect(() => {
    api<Instituicao[]>('/instituicoes')
      .then(setInstituicoes)
      .catch((e) => setErro(e instanceof ApiError ? e.message : 'Não foi possível carregar as instituições'));
  }, []);

  const podeEnviar = !enviando && !!nome && !!email && senha.length >= 8 && !!instituicaoId;

  async function onCadastrar() {
    if (!instituicaoId) return;
    setErro(null);
    setEnviando(true);
    try {
      const resposta = await api<{ mensagem: string }>('/auth/cadastro', {
        method: 'POST',
        body: { nome, email, senha, instituicaoId },
      });
      setSucesso(resposta.mensagem);
    } catch (e) {
      setErro(e instanceof ApiError ? e.message : 'Erro inesperado');
    } finally {
      setEnviando(false);
    }
  }

  if (sucesso) {
    return (
      <View className="flex-1 justify-center gap-6 bg-background p-8">
        <View className="items-center gap-3">
          <View className="h-20 w-20 items-center justify-center rounded-full bg-success/15">
            <Text className="text-4xl text-success">✓</Text>
          </View>
          <Heading size="xl" className="text-center">Cadastro enviado</Heading>
          <Text className="text-center text-muted-foreground">{sucesso}</Text>
        </View>
        <Button className="h-14 rounded-full" onPress={() => navigation.navigate('Login')}>
          <ButtonText className="text-base font-semibold">Voltar para o login</ButtonText>
        </Button>
      </View>
    );
  }

  return (
    <ScrollView className="flex-1 bg-background" contentContainerStyle={{ padding: 24, paddingBottom: 40, gap: 32 }}>
      <View className="gap-2 pt-2">
        <Heading size="2xl">Criar sua conta</Heading>
        <Text className="text-muted-foreground">
          Depois do cadastro, o professor da sua instituição aprova seu acesso.
        </Text>
      </View>

      <View className="gap-3">
        <Text className="text-sm font-semibold uppercase text-muted-foreground">Instituição</Text>
        {instituicoes.length === 0 && !erro ? (
          <Text className="text-muted-foreground">Carregando instituições...</Text>
        ) : null}
        {instituicoes.map((i) => {
          const selecionada = instituicaoId === i.id;
          return (
            <Pressable
              key={i.id}
              onPress={() => setInstituicaoId(i.id)}
              className={`flex-row items-center justify-between rounded-2xl border-2 p-4 ${
                selecionada ? 'border-primary bg-primary-container' : 'border-transparent bg-card'
              }`}
            >
              <Text className={`font-semibold ${selecionada ? 'text-on-primary-container' : 'text-foreground'}`}>
                {i.nome}
              </Text>
              <View
                className={`h-6 w-6 items-center justify-center rounded-full border-2 ${
                  selecionada ? 'border-primary bg-primary' : 'border-input'
                }`}
              >
                {selecionada ? <Text className="text-xs font-bold text-primary-foreground">✓</Text> : null}
              </View>
            </Pressable>
          );
        })}
      </View>

      <View className="gap-5">
        <Text className="text-sm font-semibold uppercase text-muted-foreground">Seus dados</Text>
        <Campo rotulo="Nome completo" placeholder="Como o professor vai te reconhecer" value={nome} onChangeText={setNome} />
        <Campo
          rotulo="E-mail"
          placeholder="voce@exemplo.com"
          autoCapitalize="none"
          keyboardType="email-address"
          value={email}
          onChangeText={setEmail}
        />
        <Campo
          rotulo="Senha"
          placeholder="Mínimo de 8 caracteres"
          dica="Use pelo menos 8 caracteres."
          secureTextEntry
          value={senha}
          onChangeText={setSenha}
        />
      </View>

      {erro ? (
        <Card className="border-0 bg-destructive/15 p-4">
          <Text className="text-destructive">{erro}</Text>
        </Card>
      ) : null}

      <View className="gap-3">
        <BotaoPrincipal label={enviando ? "Enviando..." : "Criar conta"} onPress={onCadastrar} disabled={!podeEnviar} />
        <Button variant="link" onPress={() => navigation.goBack()}>
          <ButtonText className="font-medium">Já tenho conta</ButtonText>
        </Button>
      </View>
    </ScrollView>
  );
}
