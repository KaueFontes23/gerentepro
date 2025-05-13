import { useEffect, useRef, useState } from 'react';
import {
  View,
  Image,
  StyleSheet,
  StatusBar,
  Animated,
  TouchableOpacity,
  Text,
} from 'react-native';
import * as Font from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { useRouter } from 'expo-router'; // 🆕 adicionado




 SplashScreen.preventAutoHideAsync();


export default function HomeScreen() {
  const router = useRouter(); // 🆕 adicionado
  const [fontsLoaded, setFontsLoaded] = useState(false);
  const logoPosition = useRef(new Animated.Value(0)).current;
  const buttonOpacity = useRef(new Animated.Value(0)).current;

  const [typedText, setTypedText] = useState('');
  const fullText = 'Vamos lá?';
  const typingSpeed = 80;

  

  useEffect(() => {
    Font.loadAsync({
      'Roboto': require('../assets/fonts/Roboto-VariableFont_wdth,wght.ttf'),
    }).then(() => {
      setFontsLoaded(true);
      SplashScreen.hideAsync();
    });
  }, []);

  

  useEffect(() => {
    if (!fontsLoaded) return;

    setTimeout(() => {
      Animated.sequence([
        Animated.timing(logoPosition, {
          toValue: -40,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(buttonOpacity, {
          toValue: 1,
          duration: 500,
          useNativeDriver: true,
        }),
      ]).start(() => {
        let index = 0;
        let typing = true;
        let isPaused = false;

        const loopTyping = setInterval(() => {
          if (isPaused) return;

          setTypedText((prev) => {
            if (typing) {
              if (index < fullText.length) {
                const next = prev + fullText[index];
                index++;
                return next;
              } else {
                typing = false;
                isPaused = true;
                setTimeout(() => {
                  isPaused = false;
                }, 6000);
                return prev;
              }
            } else {
              if (index > 0) {
                index--;
                return prev.slice(0, index);
              } else {
                typing = true;
                isPaused = true;
                setTimeout(() => {
                  isPaused = false;
                }, 500);
                return '';
              }
            }
          });
        }, typingSpeed);
      });
    }, 3000);
  }, [fontsLoaded]);

  if (!fontsLoaded) return null;

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#1989d4" />
      <Animated.Image
        source={require('../assets/images/logo.png')}
        style={[styles.logo, { transform: [{ translateY: logoPosition }] }]}
      />
      <Animated.View style={{ opacity: buttonOpacity }}>
      <TouchableOpacity
  style={styles.button}
  onPress={() => {
    Animated.parallel([
      Animated.timing(buttonOpacity, {
        toValue: 0,
        duration: 1000,
        useNativeDriver: true,
      }),
      Animated.timing(logoPosition, {
        toValue: -800, // sobe mais para sair da tela
        duration: 2000,
        useNativeDriver: true,
      }),
    ]).start(() => {
      router.push('/login');
    });
  }}
>
  <Text style={styles.buttonText}>{typedText}</Text>
</TouchableOpacity>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1989d4',
    justifyContent: 'center',
    alignItems: 'center',
  },
  logo: {
    width: 300,
    height: 300,
    resizeMode: 'contain',
    marginBottom: 20,
  },
  button: {
    backgroundColor: '#093153',
    paddingVertical: 12,
    paddingHorizontal: 32,
    borderRadius: 25,
    marginTop: -80,
    elevation: 2,
    borderWidth: 4,
    borderColor: '#071c29',
  },
  buttonText: {
    color: '#efffff',
    fontSize: 18,
    fontFamily: 'Roboto',
  },
});
