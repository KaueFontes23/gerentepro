import { useEffect, useState } from 'react';
import { db, auth } from '../../firebaseConfig';

import { doc, getDoc, setDoc, collection, getDocs } from 'firebase/firestore';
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
import { Picker } from '@react-native-picker/picker';
import Checkbox from 'expo-checkbox';
import { useRouter } from 'expo-router';

type Funcionario = {
  id: string;
  nome: string;
};

type TurnosConfigurados = Record<string, { valor: number; ativo: boolean; nome: string }>;

// Componente RegistrarTurnos
export default function RegistrarTurnos() {
    const [funcionarios, setFuncionarios] = useState<Funcionario[]>([]);
    const [funcionarioSelecionado, setFuncionarioSelecionado] = useState('');
    const [dataSelecionada, setDataSelecionada] = useState('');
    const [turnosDisponiveis, setTurnosDisponiveis] = useState<TurnosConfigurados>({});
    const [turnosSelecionados, setTurnosSelecionados] = useState<string[]>([]);
    const [carregando, setCarregando] = useState(false);
    const [mensagem, setMensagem] = useState<string | null>(null);
    const [valoresPersonalizados, setValoresPersonalizados] = useState<Record<string, string>>({});

    const router = useRouter();
  
    useEffect(() => {
      const carregarDados = async () => {
        setCarregando(true);
        const user = auth.currentUser;
        if (!user) return;
  
        const funcionariosRef = collection(db, 'usuarios', user.uid, 'funcionarios');
        const snapshot = await getDocs(funcionariosRef);
        const lista: Funcionario[] = snapshot.docs.map(doc => ({
          id: doc.id,
          ...(doc.data() as Omit<Funcionario, 'id'>)
        }));
        setFuncionarios(lista);
  
        const configRef = doc(db, 'usuarios', user.uid, 'configuracoes', 'turnos');
        const configSnap = await getDoc(configRef);
        if (configSnap.exists()) {
          setTurnosDisponiveis(configSnap.data().turnos || {});
        }
  
        setCarregando(false);
      };
  
      carregarDados();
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

    const handleDataChange = (text: string) => {
      const formattedDate = formatarData(text);
      setDataSelecionada(formattedDate);
    };

    const handleRegistro = async () => {
  if (!funcionarioSelecionado || turnosSelecionados.length === 0) {
    setMensagem('Selecione um funcionário e ao menos um turno.');
    return;
  }

  try {
    setCarregando(true);
    const user = auth.currentUser;
    if (!user) return;

    const funcionario = funcionarios.find(f => f.id === funcionarioSelecionado);
    if (!funcionario) {
      setMensagem('Funcionário inválido.');
      return;
    }

    const valores: Record<string, number> = {};
    const nomesTurnos: Record<string, string> = {};  // Armazenar os nomes dos turnos
    let total = 0;

    // Adicionando o nome do turno ao registro
    turnosSelecionados.forEach(turno => {
      const dadosTurno = turnosDisponiveis[turno];
      const valor = parseFloat(valoresPersonalizados[turno]) || 0;
      valores[turno] = valor;
      nomesTurnos[turno] = dadosTurno.nome; // Adiciona o nome do turno
      total += valor;
    });

    const registroRef = doc(
      db,
      'usuarios',
      user.uid,
      'registros',
      funcionarioSelecionado
    );

    await setDoc(registroRef, {
      nome: funcionario.nome,
      registros: {
        [dataSelecionada]: {
          turnosTrabalhados: turnosSelecionados,
          turnosNomes: nomesTurnos,  // Armazenar os nomes dos turnos
          valores,
          total,
        }
      }
    }, { merge: true });

    setMensagem('Registro salvo com sucesso!');
    setTurnosSelecionados([]);
  } catch (error) {
    console.error('Erro ao registrar turnos:', error);
    setMensagem('Erro ao salvar registro.');
  } finally {
    setCarregando(false);
  }
};

  
    return (
      <ScrollView contentContainerStyle={styles.container}>
  
        <Text style={styles.label}>Funcionário</Text>
        <View style={styles.pickerContainer}>
          <Picker
            selectedValue={funcionarioSelecionado}
            onValueChange={(itemValue) => setFuncionarioSelecionado(itemValue)}
          >
            <Picker.Item label="Selecione..." value="" />
            {funcionarios.map((func) => (
              <Picker.Item key={func.id} label={func.nome} value={func.id} />
            ))}
          </Picker>
        </View>
  
        <Text style={styles.label}>Data</Text>
        <TextInput
          style={styles.input}
          value={dataSelecionada}
          onChangeText={handleDataChange}
          placeholder="DD-MM-AAAA"
          keyboardType="number-pad"
        />
  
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
  
        <TouchableOpacity
          style={styles.botao}
          onPress={handleRegistro}
          disabled={carregando}
        >
          <Text style={styles.botaoTexto}>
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
    backgroundColor: '#fff',
  },
  turnosContainer: {
    marginBottom: 16,
  },
  checkboxContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  checkboxLabel: {
    marginLeft: 8,
    fontSize: 14,
    color: '#093153',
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
