import React, { useState, useEffect, useRef } from 'react';
import { Animated, Image, View, Text, StyleSheet, StatusBar, TextInput, TouchableOpacity, ScrollView, Linking } from 'react-native';
import { useRouter } from 'expo-router';
import { auth } from '../firebaseConfig';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { FontAwesome } from '@expo/vector-icons';



export default function LoginScreen() {

  const bgColorAnim = useRef(new Animated.Value(0)).current;
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState(''); // <- adicionado

  const logoAnim = useRef(new Animated.Value(-200)).current;
  const formAnim = useRef(new Animated.Value(600)).current;
  const interpolatedBgColor = bgColorAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['#1989d4', '#eceaea'],
  });
  

  useEffect(() => {
    if (errorMessage !== '') {
      const timer = setTimeout(() => {
        setErrorMessage('');
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [errorMessage]);

  useEffect(() => {
    Animated.parallel([
      Animated.timing(logoAnim, {
        toValue: 240,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.timing(formAnim, {
        toValue: 0,
        duration: 800,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const signIn = async () => {
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      if (userCredential) {
        setErrorMessage(''); // limpa erro em caso de sucesso

       await new Promise((resolve) => {
  Animated.parallel([
    Animated.timing(logoAnim, {
      toValue: -400,
      duration: 1000,
      useNativeDriver: true,
    }),
    Animated.timing(formAnim, {
      toValue: 800,
      duration: 1000,
      useNativeDriver: true,
    }),
  ]).start(() => resolve(null));
});

      // Animação suave de cor de fundo após a logo sair
      Animated.timing(bgColorAnim, {
        toValue: 1,
        duration: 1000,
        useNativeDriver: false, // precisa ser false para animar cores
      }).start(() => {
        router.replace('/inicio');
    });

      }
    } catch (error: any) {
      setErrorMessage('E-mail ou senha incorretos. Tente novamente.');
    }
  };

  return (
    <Animated.View style={[styles.container, { backgroundColor: interpolatedBgColor }]}>
      <StatusBar barStyle="light-content" backgroundColor="#1989d4" />

      <Animated.View style={[styles.logoContainer, { transform: [{ translateY: logoAnim }] }]}>
        <Image source={require('../assets/images/logo.png')} style={{ width: 300, height: 300 }} resizeMode="contain" />
      </Animated.View>

      <Animated.View style={[{ flex: 1, transform: [{ translateY: formAnim }] }]}>
        <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
          <View style={styles.boxContainer}>
            <Text style={styles.text}>Entre com seu cadastro</Text>

            {/* MENSAGEM DE ERRO BONITA */}
            {errorMessage !== '' && (
              <View style={styles.errorBox}>
                <FontAwesome name="exclamation-circle" size={16} color="#fff" style={{ marginRight: 6 }} />
                <Text style={styles.errorText}>{errorMessage}</Text>
              </View>
            )}

            <View style={styles.inputContainer}>
              <FontAwesome name="envelope" size={20} color="#071c29" style={styles.icon} />
              <TextInput
                style={styles.input}
                placeholder="E-mail"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                placeholderTextColor="#363636"
              />
            </View>

            <View style={styles.inputContainer}>
              <FontAwesome name="lock" size={28} color="#071c29" style={styles.icon} />
              <TextInput
                style={styles.input}
                placeholder="Senha"
                value={password}
                onChangeText={setPassword}
                secureTextEntry
                placeholderTextColor="#363636"
              />
            </View>

            <TouchableOpacity style={styles.button} onPress={signIn}>
              <Text style={styles.buttonText}>Entrar</Text>
            </TouchableOpacity>

            <View style={styles.whatsappContainer}>
              <TouchableOpacity
                style={styles.whatsappButton}
                onPress={() => {
                  const phoneNumber = '5562994916091';
                  const message = 'Olá! Estou com problemas no meu cadastro.';
                  const url = `https://wa.me/${phoneNumber}?text=${encodeURIComponent(message)}`;
                  Linking.openURL(url);
                }}
              >
                <Text style={styles.whatsappText}>Problemas com seu cadastro? </Text>
                <Text style={styles.whatsappLink}>Fale com a gente</Text>
                <FontAwesome name="whatsapp" size={16} color="#25D366" style={{ marginLeft: 6 }} />
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1989d4',
  },
  logoContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: -40,
  },
  boxContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: '65%',
    backgroundColor: '#fff',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    padding: 20,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowOffset: { width: 0, height: -4 },
    shadowRadius: 8,
    elevation: 12,
  },
  text: {
    color: '#071c29',
    fontSize: 12,
    marginBottom: 10,
    fontFamily: 'Roboto',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#D3D3D3',
    borderRadius: 32,
    width: '100%',
    marginBottom: 0,
    marginTop: 10,
  },
  icon: {
    marginLeft: 10,
  },
  input: {
    backgroundColor: '#D3D3D3',
    color: '#071c29',
    padding: 12,
    width: '80%',
    borderRadius: 32,
  },
  button: {
    backgroundColor: '#363636',
    padding: 12,
    borderRadius: 32,
    width: '100%',
    alignItems: 'center',
    marginTop: 65,
  },
  buttonText: {
    color: '#fff',
    fontWeight: 'bold',
  },
  whatsappContainer: {
    marginTop: 16,
    alignItems: 'center',
  },
  whatsappButton: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  whatsappText: {
    fontSize: 12,
    color: '#071c29',
  },
  whatsappLink: {
    fontSize: 12,
    color: '#25D366',
    fontWeight: 'bold',
    marginLeft: 4,
  },

  // ESTILOS DE ERRO ADICIONADOS
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#e63946',
    paddingVertical: 10,
    paddingHorizontal: 15,
    borderRadius: 16,
    marginBottom: 10,
    marginTop: 5,
    width: '100%',
  },
  errorText: {
    color: '#fff',
    fontSize: 12,
    flexShrink: 1,
  },
});
