import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  Switch,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ScrollView,
  StatusBar
} from 'react-native';
import { db, auth } from '../../firebaseConfig';
import { Picker } from '@react-native-picker/picker';
import {
  doc,
  setDoc,
  deleteDoc,
  collection,
  onSnapshot
} from 'firebase/firestore';
import { useRouter } from 'expo-router';
import { FontAwesome5 } from '@expo/vector-icons';

type Funcionario = {
  id: string;
  nome: string;
};

export default function Configu() {
  
  const [turnos, setTurnos] = useState<{ [key: string]: { nome: string; ativo: boolean; valor: string } }>({
    primeiro: { nome: '1º Turno', ativo: false, valor: '' },
    segundo: { nome: '2º Turno', ativo: false, valor: '' },
    terceiro: { nome: '3º Turno', ativo: false, valor: '' },
  });

  const [funcionarios, setFuncionarios] = useState<Funcionario[]>([]);
  const [funcionarioSelecionado, setFuncionarioSelecionado] = useState('');
  const [originalTurnos, setOriginalTurnos] = useState({});
  const dadosOriginaisRef = useRef({});

  const router = useRouter();

  useEffect(() => {
    const user = auth.currentUser;
    if (!user) return;

    const ref = doc(db, 'usuarios', user.uid, 'configuracoes', 'turnos');
    const funcionariosRef = collection(db, 'usuarios', user.uid, 'funcionarios');

    // Listener em tempo real para os turnos
    const unsubscribeTurnos = onSnapshot(ref, (snap) => {
      if (snap.exists()) {
        const dados = snap.data();
        if (dados?.turnos) {
          setTurnos(dados.turnos);
          setOriginalTurnos(dados.turnos);
          dadosOriginaisRef.current = dados.turnos;
        }
      }
    }, (error) => {
      console.error('Erro na escuta de turnos:', error);
    });

    // Listener em tempo real para os funcionários
    const unsubscribeFuncionarios = onSnapshot(funcionariosRef, (querySnapshot) => {
      const lista = querySnapshot.docs.map(doc => ({
        id: doc.id,
        nome: doc.data().nome,
      }));
      setFuncionarios(lista);
    }, (error) => {
      console.error('Erro na escuta de funcionários:', error);
    });

    // Cleanup
    return () => {
      unsubscribeTurnos();
      unsubscribeFuncionarios();
    };
  }, []);

  const handleToggle = (key: string) => {
    setTurnos(prev => ({
      ...prev,
      [key]: { ...prev[key], ativo: !prev[key].ativo }
    }));
  };

  const handleChangeNome = (key: string, nome: string) => {
    setTurnos(prev => ({
      ...prev,
      [key]: { ...prev[key], nome }
    }));
  };

  const handleChangeValor = (key: string, valor: string) => {
    setTurnos(prev => ({
      ...prev,
      [key]: { ...prev[key], valor }
    }));
  };

  const adicionarTurno = () => {
    const novoId = `turno_${Date.now()}`;
    setTurnos(prev => ({
      ...prev,
      [novoId]: { nome: '', ativo: false, valor: '' }
    }));
  };

  const handleDeleteTurno = (key: string) => {
    setTurnos(prev => {
      const newTurnos = { ...prev };
      delete newTurnos[key];
      return newTurnos;
    });
  };

  const salvarConfiguracoes = async () => {
    const user = auth.currentUser;
    if (!user) {
      Alert.alert('Erro', 'Usuário não autenticado.');
      return;
    }

    try {
      const ref = doc(db, 'usuarios', user.uid, 'configuracoes', 'turnos');
      const algumAtivo = Object.values(turnos).some(t => t.ativo && t.valor && t.nome);
      if (!algumAtivo) {
        Alert.alert('Aviso', 'Adicione ao menos um turno ativo com nome e valor.');
        return;
      }

      await setDoc(ref, { turnos });
      dadosOriginaisRef.current = turnos;
      setOriginalTurnos(turnos);
      alert('Configurações salvas com sucesso!');
    } catch (error) {
      console.error('Erro ao salvar configurações:', error);
    }
  };

  const confirmDeleteTurno = (key: string) => {
    Alert.alert(
      "Confirmar exclusão",
      "Tem certeza que deseja excluir este turno?",
      [
        { text: "Cancelar", style: "cancel" },
        { text: "Excluir", style: "destructive", onPress: () => handleDeleteTurno(key) }
      ]
    );
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#1989d4" />

      <View style={styles.turnoContainer}>
        <View style={styles.row}>
          <Text style={styles.turnoTitulo}>Turnos</Text>
          <TouchableOpacity onPress={adicionarTurno} style={styles.addButton}>
            <Text style={styles.addButtonText}>＋</Text>
          </TouchableOpacity>
        </View>

        {Object.entries(turnos).map(([key, turno]) => (
          <View key={key} style={styles.turnoBox}>
            <View style={styles.row}>
              <TextInput
                style={styles.nomeInput}
                placeholder={`Nome do turno`}
                value={turno.nome}
                onChangeText={(nome) => handleChangeNome(key, nome)}
              />
              <Switch value={turno.ativo} onValueChange={() => handleToggle(key)} />
            </View>

            {turno.ativo && (
              <TextInput
                style={styles.input}
                placeholder="Valor do turno (ex: 70)"
                keyboardType="numeric"
                value={turno.valor}
                onChangeText={(valor) => handleChangeValor(key, valor)}
              />
            )}

            <View style={styles.deleteContainer}>
              <TouchableOpacity onPress={() => confirmDeleteTurno(key)} style={styles.deleteButton}>
                <FontAwesome5 name="trash" size={16} color="#093153" />
              </TouchableOpacity>
            </View>
          </View>
        ))}
      </View>

      <View style={styles.turnoContainer}>
        <Text style={styles.turnoTitulo}>Excluir Funcionário</Text>
        <Picker
          selectedValue={funcionarioSelecionado}
          onValueChange={(itemValue) => setFuncionarioSelecionado(itemValue)}
          style={{ backgroundColor: '#f1f1f1', borderRadius: 8, marginBottom: 16 }}
        >
          <Picker.Item label="Selecione um funcionário" value="" />
          {funcionarios.map((func) => (
            <Picker.Item key={func.id} label={func.nome} value={func.id} />
          ))}
        </Picker>

        {funcionarioSelecionado !== '' && (
          <TouchableOpacity
  style={[styles.button, { backgroundColor: '#FF4C4C' }]}
  onPress={() => {
    const funcionario = funcionarios.find(f => f.id === funcionarioSelecionado);
    Alert.alert(
      "Confirmar exclusão",
      `Tem certeza que deseja excluir o funcionário ${funcionario?.nome}? Essa ação é Irreversível!`,
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Excluir",
          style: "destructive",
          onPress: async () => {
            const user = auth.currentUser;
            if (!user) return;
            try {
              // Excluir funcionário
              await deleteDoc(doc(db, "usuarios", user.uid, "funcionarios", funcionarioSelecionado));
              
              // Excluir documentos relacionados nas outras coleções
              const outrasColecoes = ["descontosRegistrados", "registros"];
              await Promise.all(
                outrasColecoes.map((colecao) =>
                  deleteDoc(doc(db, "usuarios", user.uid, colecao, funcionarioSelecionado))
                )
              );

              setFuncionarios(prev => prev.filter(f => f.id !== funcionarioSelecionado));
              setFuncionarioSelecionado('');
              Alert.alert("Sucesso", "Funcionário excluído com sucesso!");
            } catch (error) {
              console.error("Erro ao excluir funcionário:", error);
              Alert.alert("Erro", "Não foi possível excluir o funcionário.");
            }
          }
        }
      ]
    );
  }}
>
  <Text style={styles.buttonText}>Excluir Funcionário</Text>
</TouchableOpacity>

        )}
      </View>

      <TouchableOpacity style={styles.button} onPress={salvarConfiguracoes}>
        <Text style={styles.buttonText}>Salvar Configurações</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 20,
    backgroundColor: '#eceaea',
    flexGrow: 1,
  },
  turnoContainer: {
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
  turnoTitulo: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#093153',
    marginBottom: 12,
  },
  turnoBox: {
    backgroundColor: '#f9f9f9',
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  nomeInput: {
    flex: 1,
    borderBottomWidth: 1,
    borderBottomColor: '#ccc',
    marginRight: 8,
  },
  input: {
    marginTop: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#ccc',
    padding: 4,
  },
  addButton: {
    backgroundColor: '#1989d4',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  addButtonText: {
    color: '#fff',
    fontSize: 18,
  },
  button: {
    backgroundColor: '#1989d4',
    padding: 12,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 5,
  },
  buttonText: {
    color: '#fff',
    fontWeight: 'bold',
  },
  deleteContainer: {
    alignItems: 'flex-end',
    marginTop: 8,
  },
  deleteButton: {
    padding: 6,
  },
});
