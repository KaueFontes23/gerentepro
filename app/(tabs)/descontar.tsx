import { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, ActivityIndicator, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { db, auth } from '../../firebaseConfig';
import { collection, getDocs, doc, setDoc, onSnapshot } from 'firebase/firestore';
import { Calendar, LocaleConfig } from 'react-native-calendars';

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

export default function RegistrarDesconto() {
  const [funcionarios, setFuncionarios] = useState<Funcionario[]>([]);
  const [funcionariosSelecionados, setFuncionariosSelecionados] = useState<Funcionario[]>([]);
  const [datasSelecionadas, setDatasSelecionadas] = useState<string[]>([]);
  const [motivo, setMotivo] = useState('');
  const [valor, setValor] = useState('');
  const [carregando, setCarregando] = useState(false);
  const [mensagem, setMensagem] = useState('');

  const inverterFormatoData = (data: string): string => {
    const [ano, mes, dia] = data.split("-");
    return `${dia}-${mes}-${ano}`;
  };

  const router = useRouter();

  useEffect(() => {
    const user = auth.currentUser;
    if (!user) return;

    const funcionariosRef = collection(db, 'usuarios', user.uid, 'funcionarios');

    const unsubscribe = onSnapshot(funcionariosRef, (snapshot) => {
      const lista = snapshot.docs.map(doc => ({
        id: doc.id,
        nome: doc.data().nome,
      }));
      setFuncionarios(lista);
    });

    return () => unsubscribe();
  }, []);

  const alternarSelecaoFuncionario = (func: Funcionario) => {
    const jaSelecionado = funcionariosSelecionados.some(f => f.id === func.id);
    if (jaSelecionado) {
      setFuncionariosSelecionados(prev => prev.filter(f => f.id !== func.id));
    } else {
      setFuncionariosSelecionados(prev => [...prev, func]);
    }
  };

  const alternarDataSelecionada = (data: string) => {
    if (datasSelecionadas.includes(data)) {
      setDatasSelecionadas(prev => prev.filter(d => d !== data));
    } else {
      setDatasSelecionadas(prev => [...prev, data]);
    }
  };

  const gerarMarcacoesDatas = () => {
    const marcacoes: { [key: string]: any } = {};
    datasSelecionadas.forEach(data => {
      marcacoes[data] = {
        selected: true,
        selectedColor: '#1989d4',
      };
    });
    return marcacoes;
  };

  const registrarDesconto = async () => {
    if (funcionariosSelecionados.length === 0 || datasSelecionadas.length === 0 || !motivo || !valor) {
      setMensagem('Preencha todos os campos e selecione pelo menos um funcionário e uma data.');
      return;
    }

    try {
      setCarregando(true);
      const user = auth.currentUser;
      if (!user) return;

      for (const func of funcionariosSelecionados) {
        const descontoRef = doc(db, 'usuarios', user.uid, 'descontosRegistrados', func.id);

        const descontoPorData: { [data: string]: any } = {};
        datasSelecionadas.forEach(data => {
          const dataFormatada = inverterFormatoData(data);
          descontoPorData[dataFormatada] = {
            motivo,
            valor: `-${parseFloat(valor).toFixed(2)}`,
          };
        });

        await setDoc(
          descontoRef,
          descontoPorData,
          { merge: true }
        );
      }

      setMensagem('Desconto registrado com sucesso!');
      setMotivo('');
      setValor('');
      setFuncionariosSelecionados([]);
      setDatasSelecionadas([]);
    } catch (error) {
      console.error('Erro ao registrar desconto:', error);
      setMensagem('Erro ao salvar o desconto.');
    } finally {
      setCarregando(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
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
          onDayPress={(day) => alternarDataSelecionada(day.dateString)}
          markedDates={gerarMarcacoesDatas()}
          theme={{
            selectedDayBackgroundColor: '#093153',
            selectedDayTextColor: '#fff',
            todayTextColor: '#1989d4',
            arrowColor: '#1989d4',
          }}
        />
      </View>

      <View style={styles.caixa}>
        <Text style={styles.label}>Motivo</Text>
        <TextInput
          style={styles.input}
          value={motivo}
          onChangeText={setMotivo}
          placeholder="Ex: Refrigerante"
        />

        <Text style={styles.label}>Valor</Text>
        <TextInput
          style={styles.input}
          value={valor}
          onChangeText={setValor}
          placeholder="Ex: 5.00"
          keyboardType="numeric"
        />
      </View>

      <TouchableOpacity style={styles.botao} onPress={registrarDesconto} disabled={carregando}>
        <Text style={styles.botaoTexto}>
          {carregando ? 'Salvando...' : 'Registrar'}
        </Text>
      </TouchableOpacity>

      {mensagem ? <Text style={styles.mensagem}>{mensagem}</Text> : null}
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
  input: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 12,
    padding: 20,
    marginBottom: 12,
    backgroundColor: '#fff',
  },
  botao: {
    backgroundColor: '#1989d4',
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
        shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 5,
  },
  botaoTexto: {
    color: '#fff',
    fontWeight: 'bold',
  },
  mensagem: {
    marginTop: 16,
    fontSize: 16,
    textAlign: 'center',
    color: '#1989d4',
  },
  voltarButton: {
    backgroundColor: '#ccc',
    padding: 12,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 10,
  },
  voltarButtonText: {
    color: '#093153',
    fontWeight: 'bold',
    fontSize: 15,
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
});
