import React, { useState } from 'react';
import { View, Text, StyleSheet, Animated, Easing } from 'react-native';

const ToastMessage = ({ message, type }: { message: string, type: 'success' | 'error' | 'info' }) => {
  const [visible, setVisible] = useState(true);
  const translateY = new Animated.Value(100);

  // Animação para mostrar a mensagem
  React.useEffect(() => {
    Animated.timing(translateY, {
      toValue: 0,
      duration: 500,
      easing: Easing.out(Easing.ease),
      useNativeDriver: true,
    }).start();

    // Animação para esconder a mensagem após 3 segundos
    setTimeout(() => {
      Animated.timing(translateY, {
        toValue: 100,
        duration: 500,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }).start();
      setVisible(false);
    }, 3000);
  }, []);

  if (!visible) return null;

  return (
    <Animated.View style={[styles.toastContainer, { transform: [{ translateY }] }, styles[type]]}>
      <Text style={styles.toastText}>{message}</Text>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  toastContainer: {
    position: 'absolute',
    bottom: 40,
    left: 20,
    right: 20,
    padding: 15,
    borderRadius: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 5,
  },
  success: {
    backgroundColor: '#4CAF50', // Verde
  },
  error: {
    backgroundColor: '#f44336', // Vermelho
  },
  info: {
    backgroundColor: '#2196F3', // Azul
  },
  toastText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
    textAlign: 'center',
  },
});

export default ToastMessage;
