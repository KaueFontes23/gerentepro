import { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, ScrollView, Alert, TouchableOpacity } from 'react-native';
import { Picker } from '@react-native-picker/picker';
import { db, auth } from '../../firebaseConfig';
import { collection, doc, getDocs, updateDoc, deleteField, onSnapshot } from 'firebase/firestore';
import { useRouter } from 'expo-router';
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

type RegistroDesconto = {
  data: string;
  motivo: string;
  valor: string;
};

type RegistroTurno = {
  data: string;
  descricao: string;
  valor: string;
};

export default function VisualizarDescontos() {
  const [funcionarios, setFuncionarios] = useState<Funcionario[]>([]);
  const [funcionarioSelecionado, setFuncionarioSelecionado] = useState('');
  const [datasSelecionadas, setDatasSelecionadas] = useState<{ [key: string]: { selected: boolean; selectedColor: string } }>({});
  const [descontos, setDescontos] = useState<RegistroDesconto[]>([]);
  const [turnos, setTurnos] = useState<RegistroTurno[]>([]);
  const [carregando, setCarregando] = useState(false);

  const router = useRouter();

useEffect(() => {
  const user = auth.currentUser;
  if (!user) return;

  const funcionariosRef = collection(db, 'usuarios', user.uid, 'funcionarios');

  // Escuta em tempo real
  const unsubscribe = onSnapshot(funcionariosRef, (snapshot) => {
    const lista = snapshot.docs.map(doc => ({
      id: doc.id,
      nome: doc.data().nome,
    }));
    setFuncionarios(lista);
  }, (error) => {
    console.error('Erro ao escutar funcionarios:', error);
  });

  // Cleanup da escuta
  return () => unsubscribe();
}, []);


  // Escuta em tempo real descontos para funcionário e datas selecionadas
  useEffect(() => {
    if (!funcionarioSelecionado || Object.keys(datasSelecionadas).length === 0) {
      setDescontos([]);
      return;
    }

    setCarregando(true);
    const user = auth.currentUser;
    if (!user) return;

    const ref = doc(db, 'usuarios', user.uid, 'descontosRegistrados', funcionarioSelecionado);

    const unsubscribe = onSnapshot(ref, (docSnap) => {
      if (!docSnap.exists()) {
        setDescontos([]);
        setCarregando(false);
        return;
      }

      const dados = docSnap.data();
      const registrosFiltrados: RegistroDesconto[] = [];

      const datasSelecionadasFormatadas = Object.keys(datasSelecionadas).map(formatarDataCalendar);

      Object.entries(dados).forEach(([data, info]: any) => {
        if (datasSelecionadasFormatadas.includes(data) && info?.motivo && info?.valor) {
          registrosFiltrados.push({
            data,
            motivo: info.motivo,
            valor: info.valor,
          });
        }
      });

      setDescontos(registrosFiltrados);
      setCarregando(false);
    }, (error) => {
      console.error('Erro no listener de descontos:', error);
      setCarregando(false);
    });

    return () => unsubscribe();
  }, [funcionarioSelecionado, datasSelecionadas]);

  // Escuta em tempo real turnos para funcionário e datas selecionadas
  useEffect(() => {
    if (!funcionarioSelecionado || Object.keys(datasSelecionadas).length === 0) {
      setTurnos([]);
      return;
    }

    setCarregando(true);
    const user = auth.currentUser;
    if (!user) return;

    const ref = doc(db, 'usuarios', user.uid, 'registros', funcionarioSelecionado);

    const unsubscribe = onSnapshot(ref, (docSnap) => {
      if (!docSnap.exists()) {
        setTurnos([]);
        setCarregando(false);
        return;
      }

      const dados = docSnap.data();
      const registros = dados.registros || {};
      const registrosFiltrados: RegistroTurno[] = [];

      const datasSelecionadasFormatadas = Object.keys(datasSelecionadas).map(formatarDataCalendar);

      Object.entries(registros).forEach(([data, info]: any) => {
        if (datasSelecionadasFormatadas.includes(data)) {
          const turnosNomes = info.turnosNomes || {};
          const turnosComNome = info.turnosTrabalhados
            ?.map((turnoId: string) => turnosNomes[turnoId] || turnoId)
            .join(', ') || 'Sem descrição';

          registrosFiltrados.push({
            data,
            descricao: turnosComNome,
            valor: info.total || 0,
          });
        }
      });

      setTurnos(registrosFiltrados);
      setCarregando(false);
    }, (error) => {
      console.error('Erro no listener de turnos:', error);
      setCarregando(false);
    });

    return () => unsubscribe();
  }, [funcionarioSelecionado, datasSelecionadas]);

  // Recebe 'YYYY-MM-DD' e converte para 'DD-MM-YYYY'
  const formatarDataCalendar = (dateString: string) => {
    const parts = dateString.split('-');
    return `${parts[2]}-${parts[1]}-${parts[0]}`;
  };

  // Manipula seleção múltipla no calendário
  const onDayPress = (day: { dateString: string }) => {
    const date = day.dateString;
    setDatasSelecionadas(prev => {
      const newSelected = { ...prev };
      if (newSelected[date]) {
        // Se já estava selecionada, desmarca
        delete newSelected[date];
      } else {
        // Marca a data
        newSelected[date] = { selected: true, selectedColor: '#1989d4' };
      }
      return newSelected;
    });
  };

  const excluirDesconto = async (dataDesconto: string) => {
    const user = auth.currentUser;
    if (!user) return;

    Alert.alert(
      'Confirmar Exclusão',
      `Deseja excluir o desconto do dia ${dataDesconto}?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: async () => {
            try {
              const ref = doc(db, 'usuarios', user.uid, 'descontosRegistrados', funcionarioSelecionado);
              await updateDoc(ref, {
                [dataDesconto]: deleteField()
              });

              // O estado vai atualizar automaticamente pelo listener
              Alert.alert('Sucesso', 'Desconto excluído com sucesso.');
            } catch (error) {
              console.error('Erro ao excluir:', error);
              Alert.alert('Erro', 'Erro ao excluir o desconto.');
            }
          },
        },
      ]
    );
  };

  const excluirTurno = async (dataTurno: string) => {
    const user = auth.currentUser;
    if (!user) return;

    Alert.alert(
      'Confirmar Exclusão',
      `Deseja excluir o turno do dia ${dataTurno}?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: async () => {
            try {
              const ref = doc(db, 'usuarios', user.uid, 'registros', funcionarioSelecionado);

              await updateDoc(ref, {
                [`registros.${dataTurno}`]: deleteField()
              });

              // O estado vai atualizar automaticamente pelo listener
              Alert.alert('Sucesso', 'Turno excluído com sucesso.');
            } catch (error) {
              console.error('Erro ao excluir turno:', error);
              Alert.alert('Erro', 'Erro ao excluir o turno.');
            }
          },
        },
      ]
    );
  };


return (
  <ScrollView contentContainerStyle={styles.scrollContainer}>
    <View style={styles.caixa}>
      <Text style={styles.label}>Funcionário</Text>
      <View style={styles.pickerContainer}>
        <Picker
          selectedValue={funcionarioSelecionado}
          onValueChange={(itemValue) => setFuncionarioSelecionado(itemValue)}
        >
          <Picker.Item label="Selecione um funcionário" value="" />
          {funcionarios.map((func) => (
            <Picker.Item key={func.id} label={func.nome} value={func.id} />
          ))}
        </Picker>
      </View>
    </View>

    <View style={styles.caixa}>
      <Text style={styles.label}>Datas</Text>
      <Calendar
        onDayPress={onDayPress}
        markedDates={datasSelecionadas}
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
      <Text style={styles.titulo}>Descontos</Text>

      {carregando ? (
        <ActivityIndicator size="large" color="#093153" style={{ marginTop: 20 }} />
      ) : (
        descontos.map((desconto, index) => (
          <View key={index} style={styles.descontoItem}>
            <Text style={styles.descontoTexto}>Data: {desconto.data}</Text>
            <Text style={styles.descontoTexto}>Motivo: {desconto.motivo}</Text>
            <Text style={styles.descontoTexto}>Valor: R$ {desconto.valor}</Text>
            <TouchableOpacity
              style={styles.botaoExcluir}
              onPress={() => excluirDesconto(desconto.data)}
            >
              <Text style={styles.textoExcluir}>Excluir</Text>
            </TouchableOpacity>
          </View>
        ))
      )}
    </View>

    <View style={styles.caixa}>
      <Text style={styles.titulo}>Turnos</Text>

      {carregando ? (
        <ActivityIndicator size="large" color="#093153" style={{ marginTop: 20 }} />
      ) : (
        turnos.map((turno, index) => (
          <View key={index} style={styles.descontoItem}>
            <Text style={styles.descontoTexto}>Data: {turno.data}</Text>
            <Text style={styles.descontoTexto}>Descrição: {turno.descricao}</Text>
            <Text style={styles.descontoTexto}>Valor: R$ {turno.valor}</Text>
            <TouchableOpacity
              style={styles.botaoExcluir}
              onPress={() => excluirTurno(turno.data)}
            >
              <Text style={styles.textoExcluir}>Excluir</Text>
            </TouchableOpacity>
          </View>
        ))
      )}
    </View>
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
  input: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 12,
    padding: 20,
    marginBottom: 12,
    backgroundColor: '#fff',
  },
  pickerContainer: {
    backgroundColor: '#fff',
    borderRadius: 12,
    borderColor: '#ccc',
    borderWidth: 1,
    marginBottom: 12,
  },
  botao: {
    backgroundColor: '#1989d4',
    padding: 12,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 10,
    color: '#fff',
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 16,
    
  },
  descontoItem: {
    backgroundColor: '#fff',
    padding: 12,
    borderRadius: 8,
    marginBottom: 10,
    borderLeftWidth: 4,
    borderLeftColor: '#093153',
  },
  descontoTexto: {
    fontSize: 16,
    color: '#093153',
  },
  botaoExcluir: {
    marginTop: 8,
    backgroundColor: '#FF4D4D',
    padding: 8,
    borderRadius: 6,
    alignItems: 'center',
  },
  textoExcluir: {
    color: '#fff',
    fontWeight: 'bold',
  },
  scrollContainer: {
    padding: 16,
    backgroundColor: '#E5E7EB',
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
});
