import { useFonts } from 'expo-font';

// Roboto (texte)
import {
  Roboto_400Regular,
  Roboto_500Medium,
  Roboto_700Bold,
} from '@expo-google-fonts/roboto';

import { TitanOne_400Regular } from '@expo-google-fonts/titan-one';
import { Teko_300Light,Teko_400Regular, Teko_600SemiBold } from '@expo-google-fonts/teko';
import { Oswald_300Light, Oswald_400Regular, Oswald_600SemiBold } from '@expo-google-fonts/oswald';
import { Nunito_300Light, Nunito_400Regular, Nunito_700Bold } from '@expo-google-fonts/nunito';
import { VendSans_300Light, VendSans_400Regular, VendSans_700Bold } from '@expo-google-fonts/vend-sans';
export function loadFonts() {
  return useFonts({
    Roboto_400Regular,
    Roboto_500Medium,
    Roboto_700Bold,
    TitanOne_400Regular,
     Teko_300Light,Teko_400Regular, Teko_600SemiBold,
     Oswald_300Light, Oswald_400Regular, Oswald_600SemiBold,
     Nunito_300Light, Nunito_400Regular, Nunito_700Bold,
      VendSans_300Light, VendSans_400Regular, VendSans_700Bold
  });
}

// Optionnel : objet pratique pour éviter d’écrire les noms à la main
export const Fonts = {
  text: {
    regular: 'Roboto_400Regular',
    medium: 'Roboto_500Medium',
    bold: 'Roboto_700Bold',
  },
  title: {
    light: 'VendSans_300Light',
    regular: 'VendSans_400Regular',
    bold: "VendSans_700Bold"
  },
};
