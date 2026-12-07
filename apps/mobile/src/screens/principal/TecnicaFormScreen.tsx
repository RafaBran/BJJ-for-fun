import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, TextInput, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Heading } from '@/components/ui/heading';
import { Text } from '@/components/ui/text';
import { BotaoPrincipal } from '../../components/BotaoPrincipal';
import { Campo } from '../../components/Campo';
import { Chip } from '../../components/Chip';
import { api, ApiError } from '../../api/client';
import type { TecnicaDetalhe } from '../../api/tipos';
import { useApi } from '../../hooks/useApi';
import type { TecnicasParams } from '../../navigation/tipos';

type Props = NativeStackScreenProps<TecnicasParams, 'TecnicaForm'>;

const CATEGORIAS = [
  { valor: 'GUARDA', rotulo: 'Guarda' },
  { valor: 'PASSAGEM', rotulo: 'Passagem' },
  { valor: 'FINALIZACAO', rotulo: 'Finalização' },
  { valor: 'QUEDA', rotulo: 'Queda' },
  { valor: 'DEFESA', rotulo: 'Defesa' },
  { valor: 'OUTRA', rotulo: 'Outra' },
] as const;

const NIVEIS = [
  { valor: 'BASICO', rotulo: 'Básico' },
  { valor: 'INTERMEDIARIO', rotulo: 'Intermediário' },
  { valor: 'AVANCADO', rotulo: 'Avançado' },
] as const;

type Categoria = (typeof CATEGORIAS)[number]['valor'];
type Nivel = (typeof NIVEIS)[number]['valor'];

// Criar ou editar uma técnica do catálogo. Os passos são digitados um por linha.
export function TecnicaFormScreen({ route, navigation }: Props) {
  const { tecnicaId } = route.params;
  const existente = useApi<TecnicaDetalhe>(tecnicaId ? `/tecnicas/${tecnicaId}` : null);

  const [nome, setNome] = useState('');
  const [categoria, setCategoria] = useState<Categoria>('GUARDA');
  const [nivel, setNivel] = useState<Nivel | null>(null);
  const [posicaoOrigem, setPosicaoOrigem] = useState('');
  const [posicaoDestino, setPosicaoDestino] = useState('');
  const [descricao, setDescricao] = useState('');
  const [passos, setPassos] = useState('');
  const [observacoes, setObservacoes] = useState('');
  const [carregado, setCarregado] = useState(!tecnicaId);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  // Preenche o formulário ao editar, uma única vez, quando a técnica chega.
  useEffect(() => {
    const t = existente.dados;
    if (!t || carregado) return;
    setNome(t.nome);
    setCategoria(t.categoria as Categoria);
    setNivel((t.nivel as Nivel | null) ?? null);
    setPosicaoOrigem(t.posicaoOrigem ?? '');
    setPosicaoDestino(t.posicaoDestino ?? '');
    setDescricao(t.descricao ?? '');
    setPassos(t.passos.join('\n'));
    setObservacoes(t.observacoes ?? '');
    setCarregado(true);
  }, [existente.dados, carregado]);

  async function salvar() {
    setErro(null);
    setEnviando(true);
    const corpo = {
      nome: nome.trim(),
      categoria,
      nivel,
      posicaoOrigem: posicaoOrigem.trim() || null,
      posicaoDestino: posicaoDestino.trim() || null,
      descricao: descricao.trim() || null,
      passos: passos
        .split('\n')
        .map((p) => p.trim())
        .filter(Boolean),
      observacoes: observacoes.trim() || null,
    };
    try {
      if (tecnicaId) {
        await api(`/tecnicas/${tecnicaId}`, { method: 'PATCH', body: corpo });
      } else {
        await api('/tecnicas', { method: 'POST', body: corpo });
      }
      navigation.goBack();
    } catch (e) {
      setErro(e instanceof ApiError ? e.message : 'Não foi possível salvar a técnica');
    } finally {
      setEnviando(false);
    }
  }

  if (tecnicaId && !carregado) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <ScrollView className="flex-1 bg-background" contentContainerStyle={{ padding: 20, paddingBottom: 40, gap: 24 }}>
      <Heading size="xl">{tecnicaId ? 'Editar técnica' : 'Nova técnica'}</Heading>

      <Campo rotulo="Nome" placeholder="Ex.: Armlock da guarda fechada" value={nome} onChangeText={setNome} />

      <View className="gap-2">
        <Text size="sm" className="font-semibold text-foreground">Categoria</Text>
        <View className="flex-row flex-wrap gap-2">
          {CATEGORIAS.map((c) => (
            <Chip key={c.valor} label={c.rotulo} selecionado={categoria === c.valor} onPress={() => setCategoria(c.valor)} />
          ))}
        </View>
      </View>

      <View className="gap-2">
        <Text size="sm" className="font-semibold text-foreground">Nível</Text>
        <View className="flex-row flex-wrap gap-2">
          {NIVEIS.map((n) => (
            <Chip key={n.valor} label={n.rotulo} selecionado={nivel === n.valor} onPress={() => setNivel(nivel === n.valor ? null : n.valor)} />
          ))}
        </View>
      </View>

      <Campo rotulo="Posição de origem" dica="Opcional." value={posicaoOrigem} onChangeText={setPosicaoOrigem} />
      <Campo rotulo="Posição de destino" dica="Opcional." value={posicaoDestino} onChangeText={setPosicaoDestino} />
      <Campo rotulo="Descrição" dica="Opcional." value={descricao} onChangeText={setDescricao} />
      <View className="gap-1.5">
        <Text className="text-sm font-semibold text-foreground">Passos</Text>
        <Text size="xs" className="text-muted-foreground">Um passo por linha.</Text>
        <TextInput
          className="min-h-32 rounded-xl bg-card p-3 text-base text-foreground"
          placeholderTextColor="#9ca3af"
          multiline
          textAlignVertical="top"
          value={passos}
          onChangeText={setPassos}
        />
      </View>
      <Campo rotulo="Observações" dica="Opcional." value={observacoes} onChangeText={setObservacoes} />

      {erro ? (
        <View className="rounded-2xl bg-destructive/15 p-4">
          <Text className="text-destructive">{erro}</Text>
        </View>
      ) : null}

      <BotaoPrincipal
        label={enviando ? 'Salvando...' : 'Salvar técnica'}
        onPress={salvar}
        disabled={enviando || nome.trim().length < 2}
      />
    </ScrollView>
  );
}
