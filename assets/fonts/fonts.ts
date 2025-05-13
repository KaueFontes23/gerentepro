// src/fonts.ts (ou qualquer lugar que preferir)

import * as Font from 'expo-font';

export async function loadFonts() {
  await Font.loadAsync({
    'Roboto': require('./assets/fonts/Roboto-VariableFont_wdth,wght.ttf'),
  });
}
