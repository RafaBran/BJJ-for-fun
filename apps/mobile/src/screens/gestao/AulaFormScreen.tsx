import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Heading } from '@/components/ui/heading';
import { Text } from '@/components/ui/text';
import { BotaoPrincipal } from '../../components/BotaoPrincipal';
import { Campo } from '../../components/Campo';
import { Chip } from '../../components/Chip';
import { api, ApiError } from '../../api/client';
import { useApi } from '../../hooks/useApi';
import type { GestaoParams } from '../../navigation/gestao';

type Props = NativeStackScreenProps<GestaoParams, 'AulaForm'>;
type TipoBloco = 'AQUECIMENTO' | 'TECNICA' | 'DRILL' | 'ROLA' | 'FECHAMENTO';
type Tecnica = { id: string; nome: string; categoria: string };
type Bloco = { tipo: TipoBloco; descricao: string; duracaoMin: string; tecnicaIds: string[] };
type AulaApi = {
  id: string;
  data: string;
  duracaoMin: number | null;
  status: 'PLANEJADA' | 'REALIZADA';
  observacoes: string | null;
  blocos: { tipo: TipoBloco; descricao: string | null; duracaoMin: number | null; tecnicas: { tecnica: Tecnica }[] }[];
};

const TIPOS: { valor: TipoBloco; rotulo: string }[] = [
  { valor: 'AQUECIMENTO', rotulo: 'Aquecimento' },
  { valor: 'TECNICA', rotulo: 'Técnica' },
  { valor: 'DRILL', rotulo: 'Drill' },
  { valor: 'ROLA', rotulo: 'Rola' },
  { valor: 'FECHAMENTO', rotulo: 'Fechamento' },
];

// Data no formato AAAA-MM-DD, como o teclado do celular entrega.
const hojeISO = () => new Date().toISOString().slice(0, 10);

// Criar ou editar uma aula: data, situação, blocos e técnicas usadas em cada bloco.
export function AulaFormScreen({ route, navigation }: Props) {
  const { turmaId, aulaId } = route.params;
  const aulas = useApi<AulaApi[]>(`/turmas/${turmaId}/aulas`);
  const catalogo = useApi<Tecnica[]>('/tecnicas');
  const existente = aulaId ? (aulas.dados ?? []).find((a) => a.id === aulaId) : undefined;

  const [data, setData] = useState(hojeISO());
  const [duracao, setDuracao] = useState('');
  const [status, setStatus] = useState<'PLANEJADA' | 'REALIZADA'>('PLANEJADA');
  const [observacoes, setObservacoes] = useState('');
  const [blocos, setBlocos] = useState<Bloco[]>([]);
  const [carregado, setCarregado] = useState(!aulaId);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  // Preenche o formulário ao editar, uma única vez, quando a aula chega.
  useEffect(() => {
    if (!existente || carregado) return;
    setData(existente.data.slice(0, 10));
    setDuracao(existente.duracaoMin?.toString() ?? '');
    setStatus(existente.status);
    setObservacoes(existente.observacoes ?? '');
    setBlocos(
      existente.blocos.map((b) => ({
        tipo: b.tipo,
        descricao: b.descricao ?? '',
        duracaoMin: b.duracaoMin?.toString() ?? '',
        tecnicaIds: b.tecnicas.map((t) => t.tecnica.id),
      })),
    );
    setCarregado(true);
  }, [existente, carregado]);

  function atualizarBloco(i: number, parcial: Partial<Bloco>) {
    setBlocos((atual) => atual.map((b, idx) => (idx === i ? { ...b, ...parcial } : b)));
  }

  function alternarTecnica(i: number, tecnicaId: string) {
    const b = blocos[i];
    const ids = b.tecnicaIds.includes(tecnicaId)
      ? b.tecnicaIds.filter((id) => id !== tecnicaId)
      : [...b.tecnicaIds, tecnicaId];
    atualizarBloco(i, { tecnicaIds: ids });
  }

  async function salvar() {
    setErro(null);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(data)) {
      setErro('Use a data no formato AAAA-MM-DD.');
      return;
    }
    setEnviando(true);
    const corpo = {
      data: new Date(`${data}T12:00:00`).toISOString(),
      duracaoMin: duracao ? Number(duracao) : null,
      status,
      observacoes: observacoes || null,
      blocos: blocos.map((b) => ({
        tipo: b.tipo,
        descricao: b.descricao || null,
        duracaoMin: b.duracaoMin ? Number(b.duracaoMin) : null,
        tecnicaIds: b.tecnicaIds,
      })),
    };
    try {
      if (aulaId) {
        await api(`/aulas/${aulaId}`, { method: 'PUT', body: corpo });
      } else {
        await api(`/turmas/${turmaId}/aulas`, { method: 'POST', body: corpo });
      }
      navigation.goBack();
    } catch (e) {
      setErro(e instanceof ApiError ? e.message : 'Não foi possível salvar a aula');
    } finally {
      setEnviando(false);
    }
  }

  if (aulaId && !carregado) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <ScrollView className="flex-1 bg-background" contentContainerStyle={{ padding: 20, paddingBottom: 40, gap: 24 }}>
      <Heading size="xl">{aulaId ? 'Editar aula' : 'Nova aula'}</Heading>

      <View className="gap-5">
        <Campo rotulo="Data" placeholder="AAAA-MM-DD" value={data} onChangeText={setData} />
        <Campo rotulo="Duração (min)" placeholder="Ex.: 60" keyboardType="number-pad" value={duracao} onChangeText={setDuracao} />
        <View className="gap-2">
          <Text size="sm" className="font-semibold text-foreground">Situação</Text>
          <View className="flex-row gap-2">
            <Chip label="Planejada" selecionado={status === 'PLANEJADA'} onPress={() => setStatus('PLANEJADA')} />
            <Chip label="Realizada" selecionado={status === 'REALIZADA'} onPress={() => setStatus('REALIZADA')} />
          </View>
        </View>
        <Campo rotulo="Observações" dica="Opcional." value={observacoes} onChangeText={setObservacoes} />
      </View>

      <View className="gap-4">
        <View className="flex-row items-center justify-between">
          <Text size="sm" className="font-semibold uppercase text-muted-foreground">Blocos ({blocos.length})</Text>
          <Chip
            label="+ Bloco"
            selecionado={false}
            onPress={() => setBlocos((a) => [...a, { tipo: 'TECNICA', descricao: '', duracaoMin: '', tecnicaIds: [] }])}
          />
        </View>

        {blocos.map((b, i) => (
          <View key={i} className="gap-3 rounded-2xl bg-card p-4">
            <View className="flex-row flex-wrap gap-2">
              {TIPOS.map((t) => (
                <Chip key={t.valor} label={t.rotulo} selecionado={b.tipo === t.valor} onPress={() => atualizarBloco(i, { tipo: t.valor })} />
              ))}
            </View>
            <Campo rotulo="Descrição" value={b.descricao} onChangeText={(v) => atualizarBloco(i, { descricao: v })} />
            <Campo rotulo="Duração (min)" keyboardType="number-pad" value={b.duracaoMin} onChangeText={(v) => atualizarBloco(i, { duracaoMin: v })} />
            <Text size="sm" className="font-semibold text-foreground">Técnicas</Text>
            <View className="flex-row flex-wrap gap-2">
              {(catalogo.dados ?? []).map((t) => (
                <Chip key={t.id} label={t.nome} selecionado={b.tecnicaIds.includes(t.id)} onPress={() => alternarTecnica(i, t.id)} />
              ))}
            </View>
            <Chip label="Remover bloco" selecionado={false} onPress={() => setBlocos((a) => a.filter((_, idx) => idx !== i))} />
          </View>
        ))}
      </View>

      {erro ? (
        <View className="rounded-2xl bg-destructive/15 p-4">
          <Text className="text-destructive">{erro}</Text>
        </View>
      ) : null}

      <BotaoPrincipal label={enviando ? 'Salvando...' : 'Salvar aula'} onPress={salvar} disabled={enviando} />
    </ScrollView>
  );
}
