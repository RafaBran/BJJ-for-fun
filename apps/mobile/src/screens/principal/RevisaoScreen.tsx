import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, View } from 'react-native';
import { Button, ButtonText } from '@/components/ui/button';
import { Heading } from '@/components/ui/heading';
import { Text } from '@/components/ui/text';
import { BotaoPrincipal } from '../../components/BotaoPrincipal';
import { api, ApiError } from '../../api/client';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApi } from '../../hooks/useApi';
import type { PerguntaRevisao, ResultadoResposta } from '../../api/tipos';
import { Icone } from '../../components/Icone';

// Revisão ativa (RF-81 a RF-83): perguntas curtas sobre o catálogo.
export function RevisaoScreen() {
  const insets = useSafeAreaInsets();
  const { dados, erro, carregando, recarregar } = useApi<{ perguntas: PerguntaRevisao[] }>('/revisao/perguntas?quantidade=5');
  const [indice, setIndice] = useState(0);
  const [escolhida, setEscolhida] = useState<string | null>(null);
  const [resultado, setResultado] = useState<ResultadoResposta | null>(null);
  const [acertos, setAcertos] = useState(0);
  const [enviando, setEnviando] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);

  const perguntas = dados?.perguntas ?? [];
  const atual = perguntas[indice];

  async function responder() {
    if (!atual || !escolhida) return;
    setEnviando(true);
    setAviso(null);
    try {
      const r = await api<ResultadoResposta>('/revisao/respostas', {
        method: 'POST',
        body: { tipo: atual.tipo, tecnicaId: atual.tecnicaId, resposta: escolhida },
      });
      setResultado(r);
      if (r.correta) setAcertos((n) => n + 1);
    } catch (e) {
      setAviso(e instanceof ApiError ? e.message : 'Não foi possível enviar a resposta');
    } finally {
      setEnviando(false);
    }
  }

  function proxima() {
    setIndice((i) => i + 1);
    setEscolhida(null);
    setResultado(null);
  }

  function reiniciar() {
    setIndice(0);
    setAcertos(0);
    setEscolhida(null);
    setResultado(null);
    recarregar();
  }

  if (carregando && !dados) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (perguntas.length === 0) {
    return (
      <View className="flex-1 items-center justify-center gap-3 bg-background p-8">
        <Icone nome="school-outline" tamanho={44} tom="neutro" />
        <Text className="text-center text-muted-foreground">
          {erro ?? 'Ainda não há perguntas. O catálogo precisa de técnicas com posição ou pré-requisito.'}
        </Text>
      </View>
    );
  }

  if (!atual) {
    const percentual = Math.round((acertos / perguntas.length) * 100);
    return (
      <View className="flex-1 justify-center gap-6 bg-background p-8">
        <View className="items-center gap-3">
          <View className="h-24 w-24 items-center justify-center rounded-full bg-primary-container">
            <Text className="text-3xl font-bold text-on-primary-container">{percentual}%</Text>
          </View>
          <Heading size="xl" className="text-center">Revisão concluída</Heading>
          <Text className="text-center text-muted-foreground">
            {acertos} de {perguntas.length} certas.
          </Text>
        </View>
        <Button className="h-14 rounded-full" onPress={reiniciar}>
          <ButtonText className="text-base font-semibold">Nova revisão</ButtonText>
        </Button>
      </View>
    );
  }

  const progresso = (indice + (resultado ? 1 : 0)) / perguntas.length;

  return (
    <ScrollView className="flex-1 bg-background" contentContainerStyle={{ padding: 20, paddingTop: insets.top + 20, paddingBottom: 40 + insets.bottom, gap: 20 }}>
      <View className="gap-3">
        <View className="flex-row items-center justify-between">
          <Text size="sm" className="font-semibold uppercase text-muted-foreground">
            Pergunta {indice + 1} de {perguntas.length}
          </Text>
          <Text size="sm" className="text-muted-foreground">{acertos} certas</Text>
        </View>
        <View className="h-1.5 overflow-hidden rounded-full bg-muted">
          <View className="h-full rounded-full bg-primary" style={{ width: `${progresso * 100}%` }} />
        </View>
      </View>

      <View className="rounded-2xl bg-card p-5">
        <Heading size="md">{atual.enunciado}</Heading>
      </View>

      <View className="gap-3">
        {atual.opcoes.map((opcao) => {
          const selecionada = escolhida === opcao.valor;
          return (
            <Pressable
              key={opcao.valor}
              disabled={!!resultado}
              onPress={() => setEscolhida(opcao.valor)}
              className={`flex-row items-center justify-between rounded-2xl border-2 p-4 ${
                selecionada ? 'border-primary bg-primary-container' : 'border-transparent bg-card'
              }`}
            >
              <Text className={`flex-1 font-medium ${selecionada ? 'text-on-primary-container' : 'text-foreground'}`}>
                {opcao.rotulo}
              </Text>
              {selecionada ? <Icone nome="checkmark-circle" tamanho={22} tom="primario" /> : null}
            </Pressable>
          );
        })}
      </View>

      {resultado ? (
        <View className={`gap-1 rounded-2xl p-4 ${resultado.correta ? 'bg-success/15' : 'bg-destructive/15'}`}>
          <Text className={`font-bold ${resultado.correta ? 'text-success' : 'text-destructive'}`}>
            {resultado.correta ? 'Certa!' : 'Não foi dessa vez.'}
          </Text>
          <Text size="sm" className="text-foreground">Resposta: {resultado.gabarito}</Text>
        </View>
      ) : null}

      {aviso ? <Text className="text-destructive">{aviso}</Text> : null}

      {resultado ? (
        <Button className="h-14 rounded-full" onPress={proxima}>
          <ButtonText className="text-base font-semibold">
            {indice + 1 < perguntas.length ? 'Próxima' : 'Ver resultado'}
          </ButtonText>
        </Button>
      ) : (
        <BotaoPrincipal label={enviando ? "Enviando..." : "Responder"} onPress={responder} disabled={!escolhida || enviando} />
      )}
    </ScrollView>
  );
}
