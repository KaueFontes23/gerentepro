import { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TextInput, ActivityIndicator, ScrollView, Alert, TouchableOpacity } from 'react-native';
import { Picker } from '@react-native-picker/picker';
import { db, auth } from '../../firebaseConfig';
import { collection, doc, getDoc, getDocs, updateDoc, deleteField, setDoc } from 'firebase/firestore';
import { useRouter } from 'expo-router';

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
  const [dataInicial, setDataInicial] = useState('');
  const [dataFinal, setDataFinal] = useState('');
  const [descontos, setDescontos] = useState<RegistroDesconto[]>([]);
  const [turnos, setTurnos] = useState<RegistroTurno[]>([]);
  const [carregando, setCarregando] = useState(false);

  const router = useRouter();

  useEffect(() => {
    const carregarFuncionarios = async () => {
      const user = auth.currentUser;
      if (!user) return;

      const funcionariosRef = collection(db, 'usuarios', user.uid, 'funcionarios');
      const snapshot = await getDocs(funcionariosRef);
      const lista = snapshot.docs.map(doc => ({
        id: doc.id,
        nome: doc.data().nome,
      }));
      setFuncionarios(lista);
    };

    carregarFuncionarios();
  }, []);

  const formatarData = (data: string) => {
    let novaData = data.replace(/\D/g, "");
    if (novaData.length <= 2) {
      novaData = novaData.replace(/(\d{2})/, "$1");
    } else if (novaData.length <= 4) {
      novaData = novaData.replace(/(\d{2})(\d{2})/, "$1-$2");
    } else if (novaData.length <= 8) {
      novaData = novaData.replace(/(\d{2})(\d{2})(\d{4})/, "$1-$2-$3");
    }
    return novaData;
  };

  const handleDataInicialChange = (text: string) => {
    const formatted = formatarData(text);
    setDataInicial(formatted);
  };

  const handleDataFinalChange = (text: string) => {
    const formatted = formatarData(text);
    setDataFinal(formatted);
  };

  const buscarDescontos = async () => {
    if (!funcionarioSelecionado || !dataInicial || !dataFinal) {
      Alert.alert('Erro', 'Selecione o funcionário e informe as datas.');
      return;
    }

    try {
      setCarregando(true);
      const user = auth.currentUser;
      if (!user) return;

      const ref = doc(db, 'usuarios', user.uid, 'descontosRegistrados', funcionarioSelecionado);
      const docSnap = await getDoc(ref);

      if (!docSnap.exists()) {
        setDescontos([]);
        Alert.alert('Aviso', 'Nenhum desconto encontrado.');
        return;
      }

      const dados = docSnap.data();
      const registrosFiltrados: RegistroDesconto[] = [];

      const dataInicialParts = dataInicial.split('-').map(Number);
      const dataFinalParts = dataFinal.split('-').map(Number);
      const dataInicialDate = new Date(dataInicialParts[2], dataInicialParts[1] - 1, dataInicialParts[0]);
      const dataFinalDate = new Date(dataFinalParts[2], dataFinalParts[1] - 1, dataFinalParts[0]);

      Object.entries(dados).forEach(([data, info]: any) => {
        const [dia, mes, ano] = data.split('-').map(Number);
        const dataAtual = new Date(ano, mes - 1, dia);
        if (dataAtual >= dataInicialDate && dataAtual <= dataFinalDate && info?.motivo && info?.valor) {
          registrosFiltrados.push({
            data,
            motivo: info.motivo,
            valor: info.valor,
          });
        }
      });

      setDescontos(registrosFiltrados);
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
      Alert.alert('Erro', 'Erro ao carregar os dados.');
    } finally {
      setCarregando(false);
    }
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

              setDescontos((prev) => prev.filter(d => d.data !== dataDesconto));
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

 const buscarTurnos = async () => {
  if (!funcionarioSelecionado || !dataInicial || !dataFinal) {
    Alert.alert('Erro', 'Selecione o funcionário e informe as datas.');
    return;
  }

  try {
    setCarregando(true);
    const user = auth.currentUser;
    if (!user) return;

    const ref = doc(db, 'usuarios', user.uid, 'registros', funcionarioSelecionado);
    const docSnap = await getDoc(ref);

    if (!docSnap.exists()) {
      setTurnos([]);
      Alert.alert('Aviso', 'Nenhum turno encontrado.');
      return;
    }

    const dados = docSnap.data();
    const registros = dados.registros || {}; // acessa o campo 'registros' corretamente
    const registrosFiltrados: RegistroTurno[] = [];

    const dataInicialParts = dataInicial.split('-').map(Number);
    const dataFinalParts = dataFinal.split('-').map(Number);
    const dataInicialDate = new Date(dataInicialParts[2], dataInicialParts[1] - 1, dataInicialParts[0]);
    const dataFinalDate = new Date(dataFinalParts[2], dataFinalParts[1] - 1, dataFinalParts[0]);

    Object.entries(registros).forEach(([data, info]: any) => {
      const [dia, mes, ano] = data.split('-').map(Number);
      const dataAtual = new Date(ano, mes - 1, dia);

      if (dataAtual >= dataInicialDate && dataAtual <= dataFinalDate) {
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
  } catch (error) {
    console.error('Erro ao carregar turnos:', error);
    Alert.alert('Erro', 'Erro ao carregar os turnos.');
  } finally {
    setCarregando(false);
  }
};


  const excluirTurno = async (dataTurno: string) => {
    const user = auth.currentUser;
    if (!user) return;
  
    console.log('Usuário logado:', user.uid);
  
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
              
              // Verificar o caminho da referência
              console.log('Ref Firestore para exclusão:', ref.path);
  
              const snapshot = await getDoc(ref);
              if (!snapshot.exists()) {
                Alert.alert('Erro', 'Turno não encontrado no banco de dados.');
                console.log('Documento não encontrado:', ref.path);
                return;
              }
  
              // Verificando conteúdo do campo que será excluído
              console.log('Campo a excluir:', dataTurno);
              console.log('Conteúdo antes da exclusão:', snapshot.data());
  
              // Usar setDoc com um campo vazio para garantir a exclusão
              await updateDoc(ref, {
                [`registros.${dataTurno}`]: deleteField()
              });
  
              // Verificando o estado após a exclusão
              const docAtualizado = await getDoc(ref);
              console.log('Conteúdo após a exclusão:', docAtualizado.data());
  
              // Atualizando o estado do frontend
              setTurnos((prev) => prev.filter(t => t.data !== dataTurno));
              Alert.alert('Sucesso', 'Turno excluído com sucesso.');
              console.log('Turno excluído:', dataTurno);
  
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

        <Text style={styles.label}>Data Inicial</Text>
        <TextInput
          style={styles.input}
          placeholder="DD-MM-AAAA"
          keyboardType="number-pad"
          value={dataInicial}
          onChangeText={handleDataInicialChange}
        />

        <Text style={styles.label}>Data Final</Text>
        <TextInput
          style={styles.input}
          placeholder="DD-MM-AAAA"
          keyboardType="number-pad"
          value={dataFinal}
          onChangeText={handleDataFinalChange}
        />
  </View>
  <View style={styles.caixa}>
        <Text style={styles.titulo}>Descontos</Text>
        <Text style={styles.botao} onPress={buscarDescontos}>
          Buscar Descontos
        </Text>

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
        <Text style={styles.botao} onPress={buscarTurnos}>
          Buscar Turnos
        </Text>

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
    backgroundColor: '#F3F4F6',
    borderRadius: 20,
    padding: 20,
    marginBottom: 20,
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
