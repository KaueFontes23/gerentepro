import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, StatusBar } from 'react-native';
import { useRouter } from 'expo-router';
import { FontAwesome5, Ionicons, MaterialIcons, Feather } from '@expo/vector-icons';
import * as Animatable from 'react-native-animatable';
import { db, auth } from '../../firebaseConfig';
import { doc, getDoc, setDoc, collection, getDocs, onSnapshot } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import { useDadosEmTempoReal } from '../../hooks/useDadosTime';

export default function Inicio() {
    const { configuracoes, descontos, funcionarios, registros, turnos } = useDadosEmTempoReal();
    const router = useRouter();
    const [dadosFuncionarios, setDadosFuncionarios] = React.useState<any[]>([]);


  React.useEffect(() => {
  const auth = getAuth();
  const user = auth.currentUser;
  if (!user) return;

  const userId = user.uid;

  const funcionariosRef = collection(db, `usuarios/${userId}/funcionarios`);
  const registrosRef = collection(db, `usuarios/${userId}/registros`);
  const descontosRef = collection(db, `usuarios/${userId}/descontosRegistrados`);

  let funcionariosSnapshotData: any[] = [];
  let registrosSnapshotData: any[] = [];
  let descontosSnapshotData: any[] = [];

  // Função para atualizar o estado combinando os dados de todas as coleções
  const atualizarDadosFuncionarios = () => {
    const funcionarios: any[] = [];

    for (const funcionarioDoc of funcionariosSnapshotData) {
      const id = funcionarioDoc.id;
      const nome = funcionarioDoc.data().nome;

      const registrosDoc = registrosSnapshotData.find(doc => doc.id === id);
      const registros = registrosDoc?.data()?.registros || {};

      const descontosDoc = descontosSnapshotData.find(doc => doc.id === id);
      const descontos = descontosDoc?.data() || {};

      let total = 0;
      Object.values(registros).forEach((registro: any) => {
        total += registro.total || 0;
      });

      let totalDescontos = 0;
      Object.entries(descontos).forEach(([data, desconto]: [string, any]) => {
        const valorDesconto = parseFloat(desconto.valor || '0');
        totalDescontos += isNaN(valorDesconto) ? 0 : valorDesconto;
      });

      const totalLiquido = total + totalDescontos;

      funcionarios.push({
        nome,
        total,
        descontos: totalDescontos,
        totalLiquido,
      });
    }

    setDadosFuncionarios(funcionarios);
  };

  const unsubFuncionarios = onSnapshot(funcionariosRef, (snapshot) => {
    funcionariosSnapshotData = snapshot.docs;
    atualizarDadosFuncionarios();
  });

  const unsubRegistros = onSnapshot(registrosRef, (snapshot) => {
    registrosSnapshotData = snapshot.docs;
    atualizarDadosFuncionarios();
  });

  const unsubDescontos = onSnapshot(descontosRef, (snapshot) => {
    descontosSnapshotData = snapshot.docs;
    atualizarDadosFuncionarios();
  });

  return () => {
    unsubFuncionarios();
    unsubRegistros();
    unsubDescontos();
  };
}, []);



    const cards = [
        {
            titulo: 'Cadastrar',
            subtitulo: 'Funcionário',
            icone: <FontAwesome5 name="user-plus" size={48} color="#093153" />,
            rota: '/cadastro',
        },
        {
            titulo: 'Registrar',
            subtitulo: 'Turno',
            icone: <MaterialIcons name="playlist-add-check" size={48} color="#093153" />,
            rota: '/registrar',
        },
        {
            titulo: 'Aplicar',
            subtitulo: 'Desconto',
            icone: <MaterialIcons name="money-off" size={50} color="#093153" />,
            rota: '/descontar',

        },
        {
            titulo: 'Emitir',
            subtitulo: 'Relatório',
            icone: <FontAwesome5 name="file-invoice" size={48} color="#093153" />,
            rota: '/relatorio',
        },
        {
            titulo: 'Ajustes',
            subtitulo: 'Da Empresa',
            icone: <Ionicons name="settings" size={48} color="#093153" />,
            rota: '/configu',
        },
        {
            titulo: 'Apagar',
            subtitulo: 'Registro',
            icone: <FontAwesome5 name="calendar-times" size={48} color="#093153" />,
            rota: '/excluir',
        },
    ];

    return (
        <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent}>
            <StatusBar barStyle="light-content" backgroundColor="#1989d4" />

            <Animatable.View animation="fadeInUp" duration={800} delay={200} style={styles.table}>
                <Text style={styles.title}>Funcionários</Text>

                <View style={styles.tableHeader}>
                    <Text style={styles.tableHeaderText}>Nome</Text>
                    <Text style={styles.tableHeaderText}>Dias</Text>
                    <Text style={styles.tableHeaderText}>Descontos</Text>
                    <Text style={styles.tableHeaderText}>Total</Text>
                </View>

                {dadosFuncionarios.map((funcionario, index) => (
                    <View key={index} style={styles.tableRow}>
                        <Text style={styles.tableCell}>{funcionario.nome}</Text>
                        <Text style={styles.tableCell}>{funcionario.total}</Text>
                        <Text style={styles.tableCelle}>{funcionario.descontos}</Text>
                        <Text style={styles.tableCellt}>{funcionario.totalLiquido}</Text>

                    </View>
                ))}
            </Animatable.View>

            <Animatable.View animation="fadeInUp" duration={800} delay={400} style={styles.grid}>
                {cards.map((card, index) => (
                    <TouchableOpacity
                        key={index}
                        style={styles.card}
                        onPress={() => router.push(card.rota as never)}
                    >
                        {card.icone}
                        <Text style={styles.cardTitle}>{card.titulo}</Text>
                        <Text style={styles.cardSubtitle}>{card.subtitulo}</Text>
                    </TouchableOpacity>
                ))}
            </Animatable.View>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: {
      flex: 1,
      padding: 16,
      backgroundColor: '#eceaea',
    },
    title: {
      fontSize: 24,
      fontWeight: 'bold',
      marginBottom: 12,
      textAlign: 'center',
      color: '#093153',
    },
    grid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'space-between',
    },
    card: {
      width: '48%',
      backgroundColor: '#fff',
      borderRadius: 16,
      padding: 16,
      marginBottom: 16,
      alignItems: 'center',
      shadowColor: '#000',
        // Sombras para iOS
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,

        // Sombras para Android
        elevation: 5,
    },
    cardTitle: {
      fontSize: 16,
      fontWeight: '600',
      marginTop: 8,
      color: '#093153',
    },
    cardSubtitle: {
      fontSize: 12,
      color: '#093153',
    },


    table: {
        backgroundColor: '#fff',
        borderRadius: 12,
        padding: 12,
        marginBottom: 24,
        shadowColor: '#000',
        // Sombras para iOS
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,

        // Sombras para Android
        elevation: 5,
      },
tableHeader: {
  flexDirection: 'row',
  justifyContent: 'space-between',
  borderBottomWidth: 1,
  borderBottomColor: '#ccc',
  paddingBottom: 8,
  paddingTop: 8,
  marginBottom: 8,
  backgroundColor: '#093153',
  borderRadius: 6,
},
tableHeaderText: {
  flex: 1,
  fontWeight: 'bold',
  color: '#fff',
  fontSize: 14,
  textAlign: 'center',
},
tableRow: {
  flexDirection: 'row',
  justifyContent: 'space-between',
  paddingVertical: 8,
  borderBottomWidth: 1,
  borderBottomColor: '#f0f0f0',
},
tableCell: {
  flex: 1,
  textAlign: 'center',
  color: '#093153',
  fontSize: 13,
  fontWeight: '500',
},
tableCellt: {
  flex: 1,
  textAlign: 'center',
  color: '#1989d4',
  fontSize: 13,
  fontWeight: '600',
},
tableCelle: {
  flex: 1,
  textAlign: 'center',
  color: '#FF4D4D',
  fontSize: 13,
  fontWeight: '600',
},

      

      scrollContent: {
        paddingBottom: 32, // espaço extra no fim da tela
      }
      
  });


  
  
