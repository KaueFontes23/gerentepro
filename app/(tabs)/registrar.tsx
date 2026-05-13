import { useEffect, useState } from 'react';
import { db, auth } from '../../firebaseConfig';
import {
  doc,
  setDoc,
  collection,
  onSnapshot,
} from 'firebase/firestore';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  ActivityIndicator,
  TouchableOpacity,
  ScrollView,
  Alert,
} from 'react-native';
import { Calendar, DateData, LocaleConfig } from 'react-native-calendars'; // Import LocaleConfig
import Checkbox from 'expo-checkbox';
import { useRouter } from 'expo-router';


// Configuração do LocaleConfig para português (pt-BR)
LocaleConfig.locales['pt-br'] = {
  monthNames: [
    'Janeiro',
    'Fevereiro',
    'Março',
    'Abril',
    'Maio',
    'Junho',
    'Julho',
    'Agosto',
    'Setembro',
    'Outubro',
    'Novembro',
    'Dezembro',
  ],
  monthNamesShort: [
    'Jan',
    'Fev',
    'Mar',
    'Abr',
    'Mai',
    'Jun',
    'Jul',
    'Ago',
    'Set',
    'Out',
    'Nov',
    'Dez',
  ],
  dayNames: [
    'Domingo',
    'Segunda-feira',
    'Terça-feira',
    'Quarta-feira',
    'Quinta-feira',
    'Sexta-feira',
    'Sábado',
  ],
  dayNamesShort: ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'],
  today: 'Hoje',
};
LocaleConfig.defaultLocale = 'pt-br';

type Funcionario = {
  id: string;
  nome: string;
};

type TurnosConfigurados = Record<string, { valor: number; ativo: boolean; nome: string }>;

export default function RegistrarTurnos() {
  const [funcionarios, setFuncionarios] = useState<Funcionario[]>([]);
  const [funcionariosSelecionados, setFuncionariosSelecionados] = useState<Funcionario[]>([]);
  const [datasSelecionadas, setDatasSelecionadas] = useState<string[]>([]); // agora array de datas
  const [turnosDisponiveis, setTurnosDisponiveis] = useState<TurnosConfigurados>({});
  const [turnosSelecionados, setTurnosSelecionados] = useState<string[]>([]);
  const [carregando, setCarregando] = useState(false);
  const [mensagem, setMensagem] = useState<string | null>(null);
  const [valoresPersonalizados, setValoresPersonalizados] = useState<Record<string, string>>({});

  const router = useRouter();

  const alternarSelecaoFuncionario = (func: Funcionario) => {
    const jaSelecionado = funcionariosSelecionados.some(f => f.id === func.id);
    if (jaSelecionado) {
      setFuncionariosSelecionados(prev => prev.filter(f => f.id !== func.id));
    } else {
      setFuncionariosSelecionados(prev => [...prev, func]);
    }
  };

  // Função para marcar datas selecionadas no calendário
  const marcarDatas = () => {
    const marks: Record<string, any> = {};
    datasSelecionadas.forEach(date => {
      marks[date] = { selected: true, selectedColor: '#1989d4' };
    });
    return marks;
  };

  // Ao clicar numa data, alterna seleção
  const onDayPress = (day: DateData) => {
    const dateString = day.dateString; // formato "YYYY-MM-DD"
    if (datasSelecionadas.includes(dateString)) {
      // Remove data da seleção
      setDatasSelecionadas(prev => prev.filter(d => d !== dateString));
    } else {
      // Adiciona data na seleção
      setDatasSelecionadas(prev => [...prev, dateString]);
    }
  };

  const handleRegistro = async () => {
    if (funcionariosSelecionados.length === 0 || turnosSelecionados.length === 0 || datasSelecionadas.length === 0) {
      setMensagem('Selecione ao menos um funcionário, um turno e uma data.');
      return;
    }

    try {
      setCarregando(true);
      const user = auth.currentUser;
      if (!user) return;

      const valores: Record<string, number> = {};
      const nomesTurnos: Record<string, string> = {};
      let total = 0;

      turnosSelecionados.forEach(turno => {
        const dadosTurno = turnosDisponiveis[turno];
        const valor = parseFloat(valoresPersonalizados[turno]) || 0;
        valores[turno] = valor;
        nomesTurnos[turno] = dadosTurno.nome;
        total += valor;
      });

      // Salvar para cada funcionário e para cada data selecionada
      await Promise.all(funcionariosSelecionados.map(async (funcionario) => {
        const registroRef = doc(
          db,
          'usuarios',
          user.uid,
          'registros',
          funcionario.id
        );

        // Prepara o objeto com todas as datas selecionadas e seus dados
        const registrosPorData: Record<string, any> = {};
        datasSelecionadas.forEach(data => {
  const [ano, mes, dia] = data.split('-'); // '2025-05-01' => ['2025', '05', '01']
  const dataFormatada = `${dia}-${mes}-${ano}`; // '01-05-2025'

  registrosPorData[dataFormatada] = {
    turnosTrabalhados: turnosSelecionados,
    turnosNomes: nomesTurnos,
    valores,
    total,
  };
});


        await setDoc(registroRef, {
          nome: funcionario.nome,
          registros: registrosPorData
        }, { merge: true });
      }));

      setMensagem('Registros salvos com sucesso!');
      setTurnosSelecionados([]);
      setFuncionariosSelecionados([]);
      setDatasSelecionadas([]);
    } catch (error) {
      console.error('Erro ao registrar turnos:', error);
      setMensagem('Erro ao salvar registros.');
    } finally {
      setCarregando(false);
    }
  };

  useEffect(() => {
    const user = auth.currentUser;
    if (!user) return;

    setCarregando(true);

    const unsubFuncs = onSnapshot(
      collection(db, 'usuarios', user.uid, 'funcionarios'),
      snapshot => {
        const lista: Funcionario[] = snapshot.docs.map(doc => ({
          id: doc.id,
          ...(doc.data() as Omit<Funcionario, 'id'>)
        }));
        setFuncionarios(lista);
        setCarregando(false);
      }
    );

    const unsubTurnos = onSnapshot(
      doc(db, 'usuarios', user.uid, 'configuracoes', 'turnos'),
      docSnap => {
        if (docSnap.exists()) {
          setTurnosDisponiveis(docSnap.data().turnos || {});
        }
      }
    );

    return () => {
      unsubFuncs();
      unsubTurnos();
    };
  }, []);

 return (
    <ScrollView contentContainerStyle={styles.container}>
      {/* restante do JSX */}
      <View style={styles.caixa}>
        <Text style={styles.label}>Funcionários</Text>
        <View style={styles.botoesContainer}>
          {funcionarios.map((func) => {
            const selecionado = funcionariosSelecionados.some(f => f.id === func.id);
            return (
              <TouchableOpacity
                key={func.id}
                style={[styles.botaoFuncionario, selecionado && styles.botaoSelecionado]}
                onPress={() => alternarSelecaoFuncionario(func)}
              >
                <Text style={styles.botaoTexto}>
                  {selecionado ? '✓ ' : ''}{func.nome}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
</View>
<View style={styles.caixa}>
        <Text style={styles.label}>Datas</Text>
        <Calendar
          onDayPress={onDayPress}
          markedDates={marcarDatas()}
          markingType={'multi-dot'}
          style={{ borderRadius: 16, marginBottom: 12 }}
          theme={{
            selectedDayBackgroundColor: '#093153',
            selectedDayTextColor: '#fff',
            todayTextColor: '#1989d4',
            arrowColor: '#1989d4',
          }}
        />
      </View>

      <View style={styles.caixa}>
        <Text style={styles.label}>Turnos</Text>
        <View style={styles.turnosContainer}>
          {Object.entries(turnosDisponiveis)
            .filter(([_, dados]) => dados.ativo)
            .map(([turno, dados]) => {
              const isSelecionado = turnosSelecionados.includes(turno);
              return (
                <View key={turno} style={{ marginBottom: 12 }}>
                  <View style={styles.checkboxContainer}>
                    <Checkbox
                      value={isSelecionado}
                      onValueChange={() => {
                        setTurnosSelecionados((prev) => {
                          if (isSelecionado) {
                            const updated = prev.filter((t) => t !== turno);
                            const novosValores = { ...valoresPersonalizados };
                            delete novosValores[turno];
                            setValoresPersonalizados(novosValores);
                            return updated;
                          } else {
                            setValoresPersonalizados((prev) => ({
                              ...prev,
                              [turno]: dados.valor.toString(),
                            }));
                            return [...prev, turno];
                          }
                        });
                      }}
                      color={isSelecionado ? '#219EBC' : undefined}
                    />
                    <Text style={styles.checkboxLabel}>{dados.nome}</Text>
                  </View>

                  {isSelecionado && (
                    <TextInput
                      style={styles.input}
                      keyboardType="numeric"
                      value={valoresPersonalizados[turno]}
                      onChangeText={(text) =>
                        setValoresPersonalizados((prev) => ({
                          ...prev,
                          [turno]: text,
                        }))
                      }
                      placeholder={`Valor para ${turno}`}
                    />
                  )}
                </View>
              );
            })}
        </View>
      </View>

      <TouchableOpacity
        style={styles.botao}
        onPress={handleRegistro}
        disabled={carregando}
      >
        <Text style={styles.botaoTextob}>
          {carregando ? 'Salvando...' : 'Registrar'}
        </Text>
      </TouchableOpacity>

      {mensagem && <Text style={styles.mensagem}>{mensagem}</Text>}

    </ScrollView>
  );

}

const styles = StyleSheet.create({
  container: {
    padding: 20,
    backgroundColor: '#F3F4F6',
    borderRadius: 20,
  },
  titulo: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 16,
    textAlign: 'center',
    color: '#093153',
  },
  label: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 6,
    color: '#093153',
  },
  pickerContainer: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 12,
    padding: 2,
    marginBottom: 12,
    backgroundColor: '#fff',
  },
  input: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 12,
    padding: 20,
    marginBottom: 12,
    fontSize: 16,
    backgroundColor: '#fff',
  },
  caixa: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 5,
  },
  botoesContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 12,
  },
  botaoFuncionario: {
    padding: 10,
    backgroundColor: '#ddd',
    borderRadius: 8,
    margin: 4,
  },
  botaoSelecionado: {
    backgroundColor: '#1989d4',
  },
  botaoTexto: {
    color: '#fff',
    fontWeight: 'bold',
  },
    botaoTextob: {
    color: '#fff',
    fontWeight: 'bold',
  },
  turnosContainer: {
    marginTop: 8,
  },
  checkboxContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  checkboxLabel: {
    marginLeft: 8,
    fontSize: 16,
    color: '#093153',
  },
  botao: {
    backgroundColor: '#1989d4',
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
    marginBottom: 12,
        shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 5,
  },
  mensagem: {
    fontSize: 16,
    color: '#1989d4',
    marginTop: 8,
    textAlign: 'center',
  },
});
