import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, StatusBar } from 'react-native';
import { useRouter } from 'expo-router';
import { FontAwesome5,  Ionicons, MaterialIcons, Feather } from '@expo/vector-icons';
import * as Animatable from 'react-native-animatable';


export default function Inicio() {
    const router = useRouter();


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

  <View style={styles.tableRow}>
    <Text style={styles.tableCell}>João</Text>
    <Text style={styles.tableCell}>12</Text>
    <Text style={styles.tableCell}>-20</Text>
    <Text style={styles.tableCell}>820</Text>
  </View>

  <View style={styles.tableRow}>
    <Text style={styles.tableCell}>Maria</Text>
    <Text style={styles.tableCell}>9</Text>
    <Text style={styles.tableCell}>-10</Text>
    <Text style={styles.tableCell}>620</Text>
  </View>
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
        marginBottom: 8,
      },
      tableHeaderText: {
        flex: 1,
        fontWeight: 'bold',
        color: '#093153',
        fontSize: 14,
        textAlign: 'center',
      },
      tableRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingVertical: 6,
      },
      tableCell: {
        flex: 1,
        textAlign: 'center',
        color: '#093153',
        fontSize: 13,
      },
      

      scrollContent: {
        paddingBottom: 32, // espaço extra no fim da tela
      }
      
  });


  
  
