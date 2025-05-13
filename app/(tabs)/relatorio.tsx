import React, { useEffect, useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Picker } from '@react-native-picker/picker';
import { db, auth } from '../../firebaseConfig';
import { collection, doc, getDoc, getDocs } from 'firebase/firestore';
import { captureRef } from 'react-native-view-shot';
import ViewShot from 'react-native-view-shot';

import * as Sharing from 'expo-sharing';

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
  const [dataInicial, setDataInicial] = useState('');
  const [dataFinal, setDataFinal] = useState('');
  const [relatorio, setRelatorio] = useState<{
    diasTrabalhados: string[];
    totalTurnos: number;
    totalDescontos: number;
    totalLiquido: number;
  } | null>(null);
  const [carregando, setCarregando] = useState(false);
  const viewRef = useRef<View>(null);

  useEffect(() => {
    const carregarFuncionarios = async () => {
      const user = auth.currentUser;
      if (!user) return;

      const funcionariosRef = collection(db, 'usuarios', user.uid, 'funcionarios');
      const snapshot = await getDocs(funcionariosRef);
      const lista: Funcionario[] = snapshot.docs.map(doc => ({
        id: doc.id,
        ...(doc.data() as Omit<Funcionario, 'id'>),
      }));
      setFuncionarios(lista);
    };

    carregarFuncionarios();
  }, []);

  const formatarData = (data: string) => {
    let novaData = data.replace(/\D/g, '');
    if (novaData.length <= 2) {
      novaData = novaData.replace(/(\d{2})/, '$1');
    } else if (novaData.length <= 4) {
      novaData = novaData.replace(/(\d{2})(\d{2})/, '$1-$2');
    } else if (novaData.length <= 8) {
      novaData = novaData.replace(/(\d{2})(\d{2})(\d{4})/, '$1-$2-$3');
    }
    return novaData;
  };

  const parseData = (data: string) => {
    const [dia, mes, ano] = data.split('-').map(Number);
    return new Date(ano, mes - 1, dia);
  };

  const gerarRelatorio = async () => {
    if (!funcionarioSelecionado || !dataInicial || !dataFinal) {
      Alert.alert('Erro', 'Preencha todos os campos.');
      return;
    }

    setCarregando(true);
    const user = auth.currentUser;
    if (!user) return;

        const funcionarioRef = doc(db, 'usuarios', user.uid, 'funcionarios', funcionarioSelecionado);
        const funcionarioSnap = await getDoc(funcionarioRef);
            if (funcionarioSnap.exists()) {
            setDadosFuncionario({
                id: funcionarioSnap.id,
                ...(funcionarioSnap.data() as Omit<Funcionario, 'id'>),
            });
            }


    try {
      const registrosRef = doc(db, 'usuarios', user.uid, 'registros', funcionarioSelecionado);
      const registrosSnap = await getDoc(registrosRef);
      const registrosData = registrosSnap.exists() ? registrosSnap.data().registros || {} : {};

      const descontosRef = doc(db, 'usuarios', user.uid, 'descontosRegistrados', funcionarioSelecionado);
      const descontosSnap = await getDoc(descontosRef);
      const descontosData = descontosSnap.exists() ? descontosSnap.data() : {};

      const dataIni = parseData(dataInicial);
      const dataFin = parseData(dataFinal);

      let diasTrabalhados: string[] = [];
      let totalTurnos = 0;
      let totalDescontos = 0;

      for (const data in registrosData) {
        const dataAtual = parseData(data);
        if (dataAtual >= dataIni && dataAtual <= dataFin) {
          diasTrabalhados.push(data);
          totalTurnos += registrosData[data].total || 0;
        }
      }

      for (const data in descontosData) {
        const dataAtual = parseData(data);
        if (dataAtual >= dataIni && dataAtual <= dataFin) {
          totalDescontos += parseFloat(descontosData[data].valor) || 0;
        }
      }

      const totalLiquido = totalTurnos + totalDescontos;

      setRelatorio({
        diasTrabalhados,
        totalTurnos,
        totalDescontos,
        totalLiquido,
      });
    } catch (error) {
      console.error('Erro ao gerar relatório:', error);
      Alert.alert('Erro', 'Não foi possível gerar o relatório.');
    } finally {
      setCarregando(false);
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

      <Text style={styles.label}>Data Inicial</Text>
      <TextInput
        style={styles.input}
        value={dataInicial}
        onChangeText={text => setDataInicial(formatarData(text))}
        placeholder="DD-MM-AAAA"
        keyboardType="number-pad"
      />

      <Text style={styles.label}>Data Final</Text>
      <TextInput
        style={styles.input}
        value={dataFinal}
        onChangeText={text => setDataFinal(formatarData(text))}
        placeholder="DD-MM-AAAA"
        keyboardType="number-pad"
      />

      <TouchableOpacity style={styles.botao} onPress={gerarRelatorio} disabled={carregando}>
        <Text style={styles.botaoTexto}>
          {carregando ? 'Gerando...' : 'Gerar Relatório'}
        </Text>
      </TouchableOpacity>

      {relatorio && (
        <>
          <>
  <ViewShot style={styles.relatorioContainer} ref={viewRef} options={{ format: 'png', quality: 1 }}>
    <Text style={styles.titulo}>Relatório de Pagamento</Text>

    <View style={styles.secao}>
      <Text style={styles.subtitulo}>Período Trabalhado</Text>
      <Text style={styles.texto}>Dias: {relatorio.diasTrabalhados.join(', ')}</Text>
      <Text style={styles.texto}>Total de Turnos: R$ {relatorio.totalTurnos.toFixed(2)}</Text>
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
        {dadosFuncionario.pix && <Text style={styles.texto}>Chave Pix: {dadosFuncionario.pix}</Text>}
        {dadosFuncionario.banco && <Text style={styles.texto}>Banco: {dadosFuncionario.banco}</Text>}
        {dadosFuncionario.telefone && <Text style={styles.texto}>Telefone: {dadosFuncionario.telefone}</Text>}
      </View>
    )}

    <Text style={styles.rodape}>Relatório gerado por @GerentePro</Text>
  </ViewShot>

  <TouchableOpacity style={styles.botao} onPress={compartilharRelatorio}>
    <Text style={styles.botaoTexto}>Compartilhar Relatório</Text>
  </TouchableOpacity>
</>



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
    marginTop: 10,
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
  subtitulo: {
  fontSize: 17,
  fontWeight: '600',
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
  color: '#D62828', // vermelho suave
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

});
