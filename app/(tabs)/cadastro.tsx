import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, ScrollView, StatusBar } from 'react-native';
import { db, auth } from '../../firebaseConfig';
import { collection, addDoc, setDoc, doc } from 'firebase/firestore';
import { useRouter } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons'; // Importando ícones do Material Icons

export default function Cadastro() {
  const [nome, setNome] = useState('');
  const [pix, setPix] = useState('');
  const [banco, setBanco] = useState('');
  const [funcao, setFuncao] = useState('');
  const [telefone, setTelefone] = useState('');

  const router = useRouter();

  const formatarTelefone = (text: string) => {
    const cleaned = text.replace(/\D/g, '');
    const match = cleaned.match(/^(\d{0,2})(\d{0,5})(\d{0,4})$/);

    if (!match) return text;

    const [, ddd, parte1, parte2] = match;
    let result = '';

    if (ddd) result += `(${ddd}`;
    if (ddd && ddd.length === 2) result += ') ';
    if (parte1) result += parte1;
    if (parte2) result += `-${parte2}`;

    return result;
  };

  const handleTelefoneChange = (text: string) => {
    setTelefone(formatarTelefone(text));
  };

  const handleSalvar = async () => {
    if (!nome || !pix || !banco) {
      Alert.alert('Erro', 'Por favor, preencha os campos obrigatórios: Nome, Chave Pix e Banco.');
      return;
    }

    try {
      const user = auth.currentUser;
      if (!user) throw new Error('Usuário não autenticado.');

      await setDoc(doc(db, 'usuarios', user.uid), {
        email: user.email || '',
        nome: user.displayName || '',
        atualizadoEm: new Date()
      }, { merge: true });

      await addDoc(collection(db, `usuarios/${user.uid}/funcionarios`), {
        nome,
        pix,
        banco,
        funcao,
        telefone,
        criadoEm: new Date()
      });

      Alert.alert('Sucesso', 'Funcionário cadastrado com sucesso!');
      setNome('');
      setPix('');
      setBanco('');
      setFuncao('');
      setTelefone('');
    } catch (error) {
      console.error(error);
      Alert.alert('Erro', 'Não foi possível salvar os dados.');
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent}>
        <StatusBar barStyle="light-content" backgroundColor="#1989d4" />
      <View style={styles.box}>
      {/* Nome */}
      <Text style={styles.label}>Nome</Text>
      <View style={styles.inputContainer}>
        <MaterialIcons name="person" size={24} color="#093153" />
        <TextInput
          style={styles.input}
          placeholder="Nome"
          value={nome}
          onChangeText={setNome}
        />
      </View>

      {/* Chave Pix */}
      <Text style={styles.label}>Chave Pix</Text>
      <View style={styles.inputContainer}>
        <MaterialIcons name="credit-card" size={24} color="#093153" />
        <TextInput
          style={styles.input}
          placeholder="Chave Pix"
          value={pix}
          onChangeText={setPix}
        />
      </View>

      {/* Banco */}
      <Text style={styles.label}>Banco da Chave Pix</Text>
      <View style={styles.inputContainer}>
        <MaterialIcons name="account-balance" size={24} color="#093153" />
        <TextInput
          style={styles.input}
          placeholder="Banco da Chave Pix"
          value={banco}
          onChangeText={setBanco}
        />
      </View>

      {/* Função */}
      <Text style={styles.label}>Função (opcional)</Text>
      <View style={styles.inputContainer}>
        <MaterialIcons name="work" size={24} color="#093153" />
        <TextInput
          style={styles.input}
          placeholder="Função (opcional)"
          value={funcao}
          onChangeText={setFuncao}
        />
      </View>

      {/* Telefone */}
      <Text style={styles.label}>Telefone (opcional)</Text>
      <View style={styles.inputContainer}>
        <MaterialIcons name="phone" size={24} color="#093153" />
        <TextInput
          style={styles.input}
          placeholder="Telefone (opcional)"
          value={telefone}
          onChangeText={handleTelefoneChange}
          keyboardType="phone-pad"
        />
      </View>
    </View>

      <TouchableOpacity style={styles.button} onPress={handleSalvar}>
        <Text style={styles.buttonText}>Cadastrar</Text>
      </TouchableOpacity>

    </ScrollView>
  );
}

const styles = StyleSheet.create({
    box: {
        backgroundColor: '#fff',
        borderRadius: 16,
        padding: 16,
        marginBottom: 24,
        // Sombra para Android
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 5,
      },
      
  container: {
    flex: 1,
    backgroundColor: '#eceaea',
    padding: 20,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'flex-start', // Aplica o justifyContent para iniciar o conteúdo no topo
  },
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 32,
    textAlign: 'center',
    color: '#093153',
  },
  label: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 8,
    color: '#093153',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingHorizontal: 12,
    marginBottom: 24,
    borderColor: '#ccc',
    borderWidth: 1,
  },
  input: {
    flex: 1,
    padding: 12,
    fontSize: 16,
    color: '#093153',
  },
  button: {
    backgroundColor: '#1989d4',
    padding: 12,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 12,
        shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 5,
  },
  buttonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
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

