import React, { useEffect, useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
} from 'react-native';
import { Picker } from '@react-native-picker/picker';
import { db, auth } from '../../firebaseConfig';
import { collection, doc, onSnapshot } from 'firebase/firestore';
import { captureRef } from 'react-native-view-shot';
import ViewShot from 'react-native-view-shot';
import { Calendar, LocaleConfig } from 'react-native-calendars';
import * as Clipboard from 'expo-clipboard';
import { Feather } from '@expo/vector-icons';
import * as Sharing from 'expo-sharing';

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
  pix?: string;
  banco?: string;
  telefone?: string;
};

export default function Relatorio() {
  const [funcionarios, setFuncionarios] = useState<Funcionario[]>([]);
  const [funcionarioSelecionado, setFuncionarioSelecionado] = useState('');
  const [dadosFuncionario, setDadosFuncionario] = useState<Funcionario | null>(null);
  const [datasSelecionadas, setDatasSelecionadas] = useState<{ [date: string]: { selected: boolean; selectedColor: string } }>({});
  const [relatorio, setRelatorio] = useState<{
    diasTrabalhados: string[];
    totalTurnos: number;
    totalDescontos: number;
    totalLiquido: number;
  } | null>(null);
  const [carregando, setCarregando] = useState(false);
  const viewRef = useRef<View>(null);

  const copiarPix = async (pix: string) => {
    await Clipboard.setStringAsync(pix);
    Alert.alert('Copiado', 'Chave Pix copiada para a área de transferência.');
  };

  // Carregar funcionários em tempo real
  useEffect(() => {
    const user = auth.currentUser;
    if (!user) return;

    const funcionariosRef = collection(db, 'usuarios', user.uid, 'funcionarios');
    const unsubscribe = onSnapshot(funcionariosRef, (snapshot) => {
      const lista: Funcionario[] = snapshot.docs.map(doc => ({
        id: doc.id,
        ...(doc.data() as Omit<Funcionario, 'id'>),
      }));
      setFuncionarios(lista);
    });

    return () => unsubscribe();
  }, []);

  const toggleDataSelecionada = (date: any) => {
    const dataStr = date.dateString; // YYYY-MM-DD
    setDatasSelecionadas(prev => {
      const newSelected = { ...prev };
      if (newSelected[dataStr]) {
        delete newSelected[dataStr];
      } else {
        newSelected[dataStr] = { selected: true, selectedColor: '#1989d4' };
      }
      return newSelected;
    });
  };

  // Converter YYYY-MM-DD -> DD-MM-AAAA
  const formatarDataParaRelatorio = (dataISO: string) => {
    const [ano, mes, dia] = dataISO.split('-');
    return `${dia}-${mes}-${ano}`;
  };

  // Atualizar relatório em tempo real conforme dados mudam
  useEffect(() => {
    if (!funcionarioSelecionado || Object.keys(datasSelecionadas).length === 0) {
      setDadosFuncionario(null);
      setRelatorio(null);
      return;
    }

    const user = auth.currentUser;
    if (!user) return;

    setCarregando(true);

    const funcionarioRef = doc(db, 'usuarios', user.uid, 'funcionarios', funcionarioSelecionado);
    const registrosRef = doc(db, 'usuarios', user.uid, 'registros', funcionarioSelecionado);
    const descontosRef = doc(db, 'usuarios', user.uid, 'descontosRegistrados', funcionarioSelecionado);

    let registrosDataAtual: any = {};
    let descontosDataAtual: any = {};

    // Atualiza relatório combinando os dados atuais
    const updateRelatorio = () => {
      let diasTrabalhados: string[] = [];
      let totalTurnos = 0;
      let totalDescontos = 0;

      const datasFormatadas = Object.keys(datasSelecionadas).map(formatarDataParaRelatorio);

      for (const data of datasFormatadas) {
        if (registrosDataAtual[data]) {
          diasTrabalhados.push(data);
          totalTurnos += registrosDataAtual[data].total || 0;
        }
        if (descontosDataAtual[data]) {
          totalDescontos += parseFloat(descontosDataAtual[data].valor) || 0;
        }
      }

      const totalLiquido = totalTurnos + totalDescontos;

      setRelatorio({
        diasTrabalhados,
        totalTurnos,
        totalDescontos,
        totalLiquido,
      });
      setCarregando(false);
    };

    const unsubFuncionario = onSnapshot(funcionarioRef, (docSnap) => {
      if (docSnap.exists()) {
        setDadosFuncionario({
          id: docSnap.id,
          ...(docSnap.data() as Omit<Funcionario, 'id'>),
        });
      }
    });

    const unsubRegistros = onSnapshot(registrosRef, (docSnap) => {
      registrosDataAtual = docSnap.exists() ? docSnap.data().registros || {} : {};
      updateRelatorio();
    });

    const unsubDescontos = onSnapshot(descontosRef, (docSnap) => {
      descontosDataAtual = docSnap.exists() ? docSnap.data() : {};
      updateRelatorio();
    });

    return () => {
      unsubFuncionario();
      unsubRegistros();
      unsubDescontos();
    };
  }, [funcionarioSelecionado, datasSelecionadas]);

  const gerarRelatorio = () => {
    // Agora o relatório é atualizado automaticamente pelo useEffect acima.
    // Apenas verifica se selecionou algo
    if (!funcionarioSelecionado) {
      Alert.alert('Erro', 'Selecione um funcionário.');
      return;
    }

    if (Object.keys(datasSelecionadas).length === 0) {
      Alert.alert('Erro', 'Selecione ao menos uma data no calendário.');
      return;
    }

    if (!relatorio) {
      Alert.alert('Aguarde', 'Carregando dados do relatório...');
      return;
    }
  };

  const compartilharRelatorio = async () => {
    if (!relatorio) return;

    try {
      await new Promise(resolve => setTimeout(resolve, 500));
      const uri = await captureRef(viewRef, {
        format: 'png',
        quality: 1,
      });

      await Sharing.shareAsync(uri);
    } catch (error) {
      console.error('Erro ao compartilhar:', error);
      Alert.alert('Erro', 'Não foi possível compartilhar o relatório.');
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.caixa}>
        <Text style={styles.label}>Funcionário</Text>
        <View style={styles.pickerContainer}>
          <Picker
            selectedValue={funcionarioSelecionado}
            onValueChange={setFuncionarioSelecionado}
          >
            <Picker.Item label="Selecione..." value="" />
            {funcionarios.map(func => (
              <Picker.Item key={func.id} label={func.nome} value={func.id} />
            ))}
          </Picker>
        </View>
        </View>

<View style={styles.caixa}>
        <Text style={styles.label}>Datas</Text>
        <Calendar
          onDayPress={toggleDataSelecionada}
          markedDates={datasSelecionadas}
          markingType="multi-dot"
          style={{ borderRadius: 16, marginBottom: 12 }}
          theme={{
            selectedDayBackgroundColor: '#093153',
            selectedDayTextColor: '#fff',
            todayTextColor: '#1989d4',
            arrowColor: '#1989d4',
          }}
          enableSwipeMonths={true}
        />
      </View>


      <TouchableOpacity
        style={[styles.botao, { marginTop: 10 }]}
        onPress={gerarRelatorio}
        disabled={carregando}
      >
        <Text style={styles.botaoTexto}>{carregando ? 'Procurando Registros...' : 'Relatório'}</Text>
      </TouchableOpacity>

      {relatorio && (
        <>
          <ViewShot
            style={styles.relatorioContainer}
            ref={viewRef}
            options={{ format: 'png', quality: 1 }}
          >
            <Text style={styles.titulo}>Relatório de Pagamento</Text>

            <View style={styles.secao}>
              <Text style={styles.subtitulo}>Período Trabalhado</Text>
              <Text style={styles.texto}>Dias: {relatorio.diasTrabalhados.join(', ')}</Text>
              <Text style={styles.textoTotal}>Total de Turnos: R$ {relatorio.totalTurnos.toFixed(2)}</Text>
              <Text style={styles.desconto}>Total de Descontos: R$ {relatorio.totalDescontos.toFixed(2)}</Text>
            </View>

            <View style={styles.secaoTotal}>
              <Text style={styles.totalReceber}>Total a Receber</Text>
              <Text style={styles.valorTotal}>R$ {relatorio.totalLiquido.toFixed(2)}</Text>
            </View>

            {dadosFuncionario && (
              <View style={styles.secao}>
                <Text style={styles.subtitulo}>Dados do Funcionário</Text>
                <Text style={styles.texto}>Nome: {dadosFuncionario.nome}</Text>
                {dadosFuncionario.pix && (
                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
                  <Text style={styles.texto}>Chave Pix: {dadosFuncionario.pix}</Text>
                  <TouchableOpacity onPress={() => copiarPix(dadosFuncionario!.pix!)} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6, marginLeft: 6}}>
                    <Feather name="clipboard" size={16} color="#1989d4" />
                  </TouchableOpacity>
                </View>
              )}
                {dadosFuncionario.banco && <Text style={styles.texto}>Banco: {dadosFuncionario.banco}</Text>}
                {dadosFuncionario.telefone && <Text style={styles.texto}>Telefone: {dadosFuncionario.telefone}</Text>}
              </View>
            )}

            <Text style={styles.rodape}>Relatório gerado por @GerentePro</Text>
          </ViewShot>

          <TouchableOpacity style={styles.botaoR} onPress={compartilharRelatorio}>
            <Text style={styles.botaoTexto}>Compartilhar Relatório</Text>
          </TouchableOpacity>
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 20,
    backgroundColor: '#F3F4F6',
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
    botaoR: {
    marginTop: 20,
    backgroundColor: '#1989d4',
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  botaoTexto: {
    color: '#fff',
    fontWeight: 'bold',
  },
  relatorioContainer: {
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 6,
    marginTop: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 5,
  },
  titulo: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 10,
    color: '#1989d4',
  },
  texto: {
    fontSize: 16,
    marginBottom: 6,
    color: '#093153',
  },
    textoTotal: {
    fontSize: 16,
    marginBottom: 6,
    color: '#1989d4',
    fontWeight: 'bold',
  },
  subtitulo: {
    fontSize: 17,
    fontWeight: '600',
    marginTop: 16,
    marginBottom: 8,
    color: '#023047',
  },
  secao: {
    marginBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#ccc',
    paddingBottom: 10,
  },
  desconto: {
    fontSize: 16,
    marginBottom: 6,
    color: '#D62828',
    fontWeight: '500',
  },
  secaoTotal: {
    backgroundColor: '#1989d4',
    padding: 14,
    borderRadius: 8,
    marginTop: 10,
    alignItems: 'center',
  },
  totalReceber: {
    fontSize: 16,
    color: '#fff',
    fontWeight: '600',
  },
  valorTotal: {
    fontSize: 22,
    color: '#fff',
    fontWeight: 'bold',
    marginTop: 4,
  },
  rodape: {
    textAlign: 'center',
    fontSize: 12,
    color: '#888',
    marginTop: 20,
    fontStyle: 'italic',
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
