import { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, ActivityIndicator, ScrollView, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { db, auth } from '../../firebaseConfig';
import { collection, getDocs, doc, setDoc } from 'firebase/firestore';

type Funcionario = {
  id: string;
  nome: string;
};

export default function RegistrarDesconto() {
  const [funcionarios, setFuncionarios] = useState<Funcionario[]>([]);
  const [funcionariosSelecionados, setFuncionariosSelecionados] = useState<Funcionario[]>([]);
  const [dataSelecionada, setDataSelecionada] = useState('');
  const [motivo, setMotivo] = useState('');
  const [valor, setValor] = useState('');
  const [carregando, setCarregando] = useState(false);
  const [mensagem, setMensagem] = useState('');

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

  const alternarSelecaoFuncionario = (func: Funcionario) => {
    const jaSelecionado = funcionariosSelecionados.some(f => f.id === func.id);
    if (jaSelecionado) {
      setFuncionariosSelecionados(prev => prev.filter(f => f.id !== func.id));
    } else {
      setFuncionariosSelecionados(prev => [...prev, func]);
    }
  };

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

  const handleDataChange = (text: string) => {
    const formattedDate = formatarData(text);
    setDataSelecionada(formattedDate);
  };

  const registrarDesconto = async () => {
    if (funcionariosSelecionados.length === 0 || !dataSelecionada || !motivo || !valor) {
      setMensagem('Preencha todos os campos e selecione pelo menos um funcionário.');
      return;
    }

    try {
      setCarregando(true);
      const user = auth.currentUser;
      if (!user) return;

      for (const func of funcionariosSelecionados) {
        const descontoRef = doc(db, 'usuarios', user.uid, 'descontosRegistrados', func.id);

        await setDoc(
          descontoRef,
          {
            [dataSelecionada]: {
              motivo,
              valor: `-${parseFloat(valor).toFixed(2)}`,
            },
          },
          { merge: true }
        );
      }

      setMensagem('Desconto registrado com sucesso!');
      setMotivo('');
      setValor('');
      setFuncionariosSelecionados([]);
    } catch (error) {
      console.error('Erro ao registrar desconto:', error);
      setMensagem('Erro ao salvar o desconto.');
    } finally {
      setCarregando(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>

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

      <Text style={styles.label}>Data</Text>
      <TextInput
        style={styles.input}
        placeholder="DD-MM-AAAA"
        keyboardType="number-pad"
        value={dataSelecionada}
        onChangeText={handleDataChange}
      />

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
});
