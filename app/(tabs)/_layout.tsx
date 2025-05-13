// app/(tabs)/_layout.tsx
import { Tabs } from 'expo-router';
import { Ionicons, MaterialIcons, Feather, FontAwesome5 } from '@expo/vector-icons';
import { TransitionPresets } from '@react-navigation/stack';

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: '#1989d4',
        tabBarInactiveTintColor: '#093153',
        headerTitleAlign: 'center',
        headerStyle: {
          backgroundColor: '#1989d4',
        },
        headerTintColor: '#fff',
        tabBarStyle: {
          backgroundColor: '#fff',
          borderTopWidth: 0.5,
          borderTopColor: '#ccc',
          height: 60,
        },
      }}
    >
      <Tabs.Screen
        name="excluir"
        options={{
          title: 'Apagar',
          tabBarIcon: ({ color, size }) => (
            <FontAwesome5 name="calendar-times" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="configu"
        options={{
          title: 'Ajustes',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="settings-outline" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="cadastro"
        options={{
          title: 'Cadastro de Funcionário',
          tabBarLabel: 'Cadastrar',
          tabBarIcon: ({ color, size }) => (
            <Feather name="user-plus" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="inicio"
        options={{
          title: 'Início',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="home-outline" size={size} color={color} />
          ),
        }}
      />
      
      <Tabs.Screen
        name="descontar"
        options={{
          title: 'Registrar Desconto',
          tabBarLabel: 'Descontar',
          tabBarIcon: ({ color, size }) => (
            <MaterialIcons name="money-off" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="registrar"
        options={{
          title: 'Registrar Turno',
          tabBarLabel: 'Registrar',
          tabBarIcon: ({ color, size }) => (
            <MaterialIcons name="playlist-add-check" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="relatorio"
        options={{
          title: 'Emitir Relatório',
          tabBarLabel: 'Relatório',
          tabBarIcon: ({ color, size }) => (
            <FontAwesome5 name="file-invoice" size={size} color={color} />
          ),
        }}
      />
    </Tabs>
    
  );
}
