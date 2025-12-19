import axios from 'axios';
import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Dimensions, TouchableOpacity, Animated } from 'react-native';
import { Colors } from '../../colors';
import ProfileCircle from '../partials/ProfileCircle';
import AutoResizeText from '../partials/AutoResizeText';
import { Fonts } from '../../fonts';
import AnimatedWordsBackground from './AnimatedWordsBackground';

const { width, height } = Dimensions.get('window');

export default function Queue({ onLoadingComplete, user, apiUrl, iconsURL, gameLoading, setQueueState }) {
  const [loadingAnim] = useState(new Animated.Value(0));
  const [progressAnim] = useState(new Animated.Value(0));

  console.log("gameLoading", gameLoading);

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(loadingAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
        Animated.timing(loadingAnim, { toValue: 0, duration: 600, useNativeDriver: true })
      ])
    ).start();
  }, []);

  useEffect(() => {
    if (gameLoading?.id) {
      axios.post(`${apiUrl}/game/join/${gameLoading.id}/${user.id}`)
        .then((response) => {
          if (response.data?.status === 'waiting') {
            // Waiting for other players - start progress animation
            progressAnim.setValue(0);
            Animated.timing(progressAnim, {
              toValue: 100,
              duration: 10000, // Longer duration while waiting
              useNativeDriver: false
            }).start();
          } else if (response.data?.status === 'started') {
            // All players already joined - game will start via WebSocket
            progressAnim.setValue(100);
          }
        })
        .catch((error) => {
          console.error('Error joining game:', error);
        });

      return () => {
        progressAnim.stopAnimation();
        progressAnim.setValue(0);
      };
    } else {
      progressAnim.setValue(0);
    }
  }, [gameLoading]);

  const handleQuitQueue = () => {
    axios.post(`${apiUrl}/game/queue/quit/${user.id}`);
    if (onLoadingComplete) onLoadingComplete();
  };

  const scaleInterpolate = loadingAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.2]
  });

  const progressWidth = progressAnim.interpolate({
    inputRange: [0, 100],
    outputRange: ['0%', '100%']
  });

  return (
    <View style={styles.container}>
      <AnimatedWordsBackground />
      <AutoResizeText text="Recherche d'adversaire" style={styles.title} maxWidth={width * 0.8}/>
      <View style={{marginTop: height*0.15}}></View>
      <View style={styles.playersRow}>
        {/* Joueur local */}
        <View style={styles.userContainer}>
          <ProfileCircle user={user} iconsURL={iconsURL} sizeIcon={width * 0.3} />
          
        </View>

        <Text style={styles.versusTxt}>VS</Text>

        {/* Adversaire */}
        <View style={styles.userContainer}>
          {gameLoading?.id ? (
              <ProfileCircle user={gameLoading.opponent} iconsURL={iconsURL} sizeIcon={width * 0.3} />
          ) : (
            <>
              <View style={styles.circleOpponent}>
                <Animated.View style={{ transform: [{ scale: scaleInterpolate }] }}>
                  <Text style={styles.circleOpponentTxt}>?</Text>
                </Animated.View>
              </View>
            </>
          )}
        </View>
      </View>
      <View style={[styles.playersRow,{marginBottom: height*0.15}]}>
        <View style={styles.userContainer}>
          <AutoResizeText text={user.login} style={styles.playerTxt} maxWidth={width * 0.3} heightContainer={50}/>

        </View>
         <Text style={[styles.versusTxt,{opacity:0}]}>VS</Text>
        <View style={styles.userContainer}>
          <AutoResizeText text={gameLoading?.id ? gameLoading.opponent.login: 'Placeholder'}
            style={[styles.playerTxt,!gameLoading?.id &&{ opacity: 0}]} maxWidth={width * 0.3} heightContainer={50}/>

        </View>
      </View>

      <Text style={styles.statusTxt}>
        {gameLoading?.id ? 'Match trouvé ! Préparation...' : 'En attente d’un adversaire'}
      </Text>

      <TouchableOpacity 
        style={[styles.btnQuit, gameLoading?.id && styles.btnQuitDisabled]} 
        onPress={handleQuitQueue}
        disabled={!!gameLoading?.id}
      >
        <Text style={[styles.btnQuitText, gameLoading?.id && styles.btnQuitTextDisabled]}>
          Annuler la recherche
        </Text>
      </TouchableOpacity>

      {/* Loading bar */}
      {gameLoading?.id && (
        <View style={styles.progressBarContainer}>
          <View style={styles.progressBarBackground}>
            <Animated.View style={[styles.progressBarFill, { width: progressWidth }]} />
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
    zIndex: 1 // zIndex supérieur pour que le contenu passe au-dessus
  },
  title: {
    fontSize: 32,
    color: Colors.primary,
    fontFamily: Fonts.title.bold

  },
  playersRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    width: '100%'
  },
  userContainer: {
    alignItems: 'center',
    width: width * 0.35
  },
  playerTxt: {
    color: Colors.text,
    textAlign: 'center',
    marginTop: 10,
    fontFamily: Fonts.title.regular
  },
  versusTxt: {
    fontSize: width * 0.07,
    color: Colors.text,
    marginHorizontal: 10,
    fontFamily: Fonts.title.bold
  },
  circleOpponent: {
    width: width * 0.3,
    aspectRatio: 1,
    backgroundColor: Colors.backgroundDark,
    borderRadius: width * 0.15,
    alignItems: 'center',
    justifyContent: 'center'
  },
  circleOpponentTxt: {
    fontSize: width * 0.1,
    color: Colors.text,
    fontFamily: Fonts.title.bold
  },
  statusTxt: {
    fontSize: 18,
    color: Colors.text,
    marginBottom: height * 0.05,
    textAlign: 'center',
    fontFamily: Fonts.title.light
  },
  btnQuit: {
    paddingVertical: 14,
    paddingHorizontal: 40,
    backgroundColor: Colors.secondary,
    borderRadius: 30
  },
  btnQuitDisabled: {
    opacity: 0.5,
    backgroundColor: Colors.backgroundDark
  },
  btnQuitText: {
    fontSize: 18,
    fontWeight: '600',
    color: Colors.textInverse,
    textAlign: 'center',
    fontFamily: Fonts.title.regular
  },
  btnQuitTextDisabled: {
    color: Colors.textLight
  },
  rowPseudo:{
    flexDirection: 'row',
    justifyContent:'space-around'
  },
  progressBarContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 20,
    paddingBottom: 20
  },
  progressBarBackground: {
    width: '100%',
    height: 10,
    backgroundColor: Colors.backgroundDark,
    borderRadius: 2,
    overflow: 'hidden'
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: Colors.primary,
    borderRadius: 2
  }
});
