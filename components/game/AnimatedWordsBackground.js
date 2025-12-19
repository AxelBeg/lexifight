import React, { useEffect, useState, useRef } from 'react';
import { View, Text, StyleSheet, Dimensions, Animated } from 'react-native';
import { Colors } from '../../colors';
import { Fonts } from '../../fonts';

const { width, height } = Dimensions.get('window');

// Liste de mots français courants
import themes from '../../assets/data/themes.json';
const FRENCH_WORDS = themes;

// Configuration
const ADD_WORD_INTERVAL = 2000; // Ajouter un nouveau mot tous les 2 secondes
const WORD_LIFETIME = 10000; // Durée de vie d'un mot : 10 secondes
const FADE_IN_DURATION = 1000; // Durée de l'animation fade in : 1 seconde
const FADE_OUT_DURATION = 1000; // Durée de l'animation fade out : 1 seconde
const FADE_OUT_BEFORE_DEATH = 1000; // Commencer le fade out 1 seconde avant la mort
const MIN_SPEED = 0.5; // Vitesse minimale
const MAX_SPEED = 2; // Vitesse maximale
const FONT_SIZE = 24;

export default function AnimatedWordsBackground() {
  const [words, setWords] = useState([]);
  const intervalRef = useRef(null);
  const addWordIntervalRef = useRef(null);
  const wordsRef = useRef([]);

  // Générer un mot aléatoire
  const getRandomWord = () => {
    return FRENCH_WORDS[Math.floor(Math.random() * FRENCH_WORDS.length)];
  };

  // Générer une position aléatoire
  const getRandomPosition = () => {
    return {
      x: Math.random() * (width - 100),
      y: Math.random() * (height - 50)
    };
  };

  // Générer une vitesse aléatoire
  const getRandomVelocity = () => {
    const angle = Math.random() * Math.PI * 2;
    const speed = MIN_SPEED + Math.random() * (MAX_SPEED - MIN_SPEED);
    return {
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed
    };
  };

  // Ajouter un nouveau mot
  const addWord = () => {
    const word = getRandomWord();
    const position = getRandomPosition();
    const velocity = getRandomVelocity();
    const opacity = new Animated.Value(0);
    const createdAt = Date.now();

    // Animation fade in
    Animated.timing(opacity, {
      toValue: 0.3, // Opacité réduite pour ne pas gêner
      duration: FADE_IN_DURATION,
      useNativeDriver: true
    }).start();

    // Estimation de la taille basée sur la longueur du mot
    // Approximation: ~12 pixels par caractère pour fontSize 24
    const estimatedWidth = word.length * 12;
    const estimatedHeight = FONT_SIZE * 1.2;

    const newWord = {
      id: `${word}-${createdAt}`,
      word,
      x: position.x,
      y: position.y,
      vx: velocity.vx,
      vy: velocity.vy,
      opacity,
      createdAt,
      width: estimatedWidth,
      height: estimatedHeight,
      measuredWidth: null,
      measuredHeight: null,
      fadingOut: false
    };

    wordsRef.current = [...wordsRef.current, newWord];
    setWords([...wordsRef.current]);
  };

  // Animation principale
  useEffect(() => {
    // Ajouter le premier mot immédiatement
    addWord();

    // Ajouter un nouveau mot périodiquement
    addWordIntervalRef.current = setInterval(() => {
      addWord();
    }, ADD_WORD_INTERVAL);

    // Animation de mouvement (16ms = ~60fps)
    intervalRef.current = setInterval(() => {
      const now = Date.now();

      wordsRef.current = wordsRef.current
        .map(word => {
          const age = now - word.createdAt;
          
          // Démarrer le fade out avant la mort
          if (!word.fadingOut && age >= WORD_LIFETIME - FADE_OUT_BEFORE_DEATH) {
            word.fadingOut = true;
            Animated.timing(word.opacity, {
              toValue: 0,
              duration: FADE_OUT_DURATION,
              useNativeDriver: true
            }).start();
          }

          // Supprimer les mots après leur durée de vie
          if (age >= WORD_LIFETIME) {
            return null;
          }

          // Utiliser la taille mesurée si disponible, sinon l'estimation
          const wordWidth = word.measuredWidth || word.width;
          const wordHeight = word.measuredHeight || word.height;

          // Calculer la nouvelle position
          let newX = word.x + word.vx;
          let newY = word.y + word.vy;
          let newVx = word.vx;
          let newVy = word.vy;

          // Rebond sur les bords horizontaux (vérifier avant de déplacer)
          if (newX < 0) {
            newVx = Math.abs(newVx);
            newX = 0;
          } else if (newX + wordWidth > width) {
            newVx = -Math.abs(newVx);
            newX = width - wordWidth;
          }

          // Rebond sur les bords verticaux
          if (newY < 0) {
            newVy = Math.abs(newVy);
            newY = 0;
          } else if (newY + wordHeight > height) {
            newVy = -Math.abs(newVy);
            newY = height - wordHeight;
          }

          return {
            ...word,
            x: newX,
            y: newY,
            vx: newVx,
            vy: newVy
          };
        })
        .filter(word => word !== null);

      setWords([...wordsRef.current]);
    }, 16); // ~60fps

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
      if (addWordIntervalRef.current) {
        clearInterval(addWordIntervalRef.current);
      }
    };
  }, []);

  const handleTextLayout = (wordId, event) => {
    const { width: measuredWidth, height: measuredHeight } = event.nativeEvent.layout;
    wordsRef.current = wordsRef.current.map(w => {
      if (w.id === wordId) {
        return {
          ...w,
          measuredWidth: measuredWidth,
          measuredHeight: measuredHeight
        };
      }
      return w;
    });
    setWords([...wordsRef.current]);
  };

  return (
    <View style={styles.container} pointerEvents="none">
      {words.map(({ id, word, x, y, opacity }) => (
        <Animated.Text
          key={id}
          onLayout={(event) => handleTextLayout(id, event)}
          style={[
            styles.word,
            {
              left: x,
              top: y,
              opacity: opacity
            }
          ]}
        >
          {word}
        </Animated.Text>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 0, // zIndex inférieur pour passer en dessous
  },
  word: {
    position: 'absolute',
    fontSize: FONT_SIZE,
    color: Colors.text,
    fontFamily: Fonts.title.light,
  },
});

