import React from 'react';
import { View, Text, StyleSheet, ActivityIndicator, Dimensions } from 'react-native';
import { Colors } from '../colors';
import { Fonts } from '../fonts';
import AnimatedWordsBackground from './game/AnimatedWordsBackground';

const { width, height } = Dimensions.get('window');

export default function LoadingPage({ message = 'Connection en cours...' }) {
  return (
    <View style={styles.container}>
      <AnimatedWordsBackground />
      <ActivityIndicator size="large" color={Colors.primary} style={styles.loader} />
      <Text style={styles.message}>{message}</Text>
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
    backgroundColor: Colors.backgroundDarker,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 2000,
  },
  loader: {
    marginBottom: 20,
  },
  message: {
    color: Colors.text,
    fontSize: 18,
    fontFamily: Fonts.title.regular,
    textAlign: 'center',
  },
});

