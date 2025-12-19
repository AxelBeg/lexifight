import { useState, useEffect } from "react";
import { Text, View } from "react-native";

export default function AutoResizeText({ text, style, maxWidth,minFontSize = 12, maxFontSize = 28, heightContainer = 40}) {
  const [fontSize, setFontSize] = useState(maxFontSize);
  const [calculated, setCalculated] = useState(false);

  useEffect(() => {
    let currentFont = maxFontSize;
    // On crée un élément temporaire pour mesurer le texte
    const measure = () => {
      if (currentFont <= minFontSize) {
        setFontSize(minFontSize);
        setCalculated(true);
        return;
      }
      // On estime largeur approximative : 0.5 * fontSize * nb de caractères (approximation)
      const estimatedWidth = text.length * (currentFont * 0.5);
      if (estimatedWidth <= maxWidth) {
        setFontSize(currentFont);
        setCalculated(true);
      } else {
        currentFont -= 1;
        measure();
      }
    };

    measure();
  }, [text, maxWidth, minFontSize, maxFontSize]);

  if (!calculated) return null; // ne rien afficher tant que la taille n'est pas calculée

  return (
    <View style={[{textAlign: 'center',justifyContent: 'flex-end'}, heightContainer && {height: heightContainer}]}>
        <Text style={[style, { fontSize }]} numberOfLines={1} ellipsizeMode="tail">
        {text}
        </Text>
    </View>
  );
}
