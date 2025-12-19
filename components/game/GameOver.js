import React, { useState, useEffect, useRef } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Animated, Dimensions, Image } from 'react-native';
import { Colors } from '../../colors';
import AttemptList from '../partials/AttemptsList';
import getScoreColor from '../utils/GetScoreColor';
import { Fonts } from '../../fonts';
import AutoResizeText from '../partials/AutoResizeText';

const { width } = Dimensions.get('window');
const iconUserWidth = width * 0.1;

export default function GameOver({ attempts, game, user, onFinish, iconsURL, statsChange }) {
  const [gameState, setGameState] = useState('');

  useEffect(() => {
    if (statsChange?.resultGame) {
      if (statsChange.resultGame == "tie") {
        setGameState('Égalité');
      }
      else if (statsChange.resultGame == "win") {
        setGameState("Victoire");
      }
      else if (statsChange.resultGame == "loose") {
        setGameState("Défaite");
      }
    }
  }, [statsChange])


  // IDs pour AttemptList
  const allPlayerIds = game?.players.map(p => p.user.id) || [];

  // Fonction pour afficher le signe + ou - selon la valeur
  const formatGain = (value) => {
    console.log("VALUE",value)
    if (value === 0) return '0';
    return value > 0 ? `+${value}` : `${value}`;
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{gameState + " !"}</Text>

      {/* Section pour afficher les statsChange */}
      {statsChange && (
        <View style={styles.statsContainer}>
          <Text style={styles.sectionTitle}>Résultats et gains</Text>
          <View style={styles.playerStats}>
            {[
              { key: "gainDico", icon: require("../../assets/dico.png") },
              { key: "gainMoney", icon: require("../../assets/coin.png") },
              { key: "gainXp", label: "XP" },
              ...(statsChange.levelUp
                ? [{ key: "levelUp", label: "Niveau"}]
                : []),
            ].map((item, index) => (
              <View key={index} style={styles.statRow}>
                {item.icon && <Image source={item.icon} style={styles.dicoIcon} />}
                {item.label && 
                    <AutoResizeText style={styles.statLabel} text={item.label} maxWidth={width*0.05} heightContainer={0}></AutoResizeText>
                }
                <View style={styles.txtWrapper}>
                  <Text
                    style={[
                      styles.statValue
                    ]}
                  >
                    {formatGain(statsChange[item.key])}
                  </Text>
                </View>
              </View>
            ))}
          </View>

        </View>
      )}

      <Text style={styles.sectionTitle}>Tentatives des joueurs</Text>
      <View style={{ flex: 1, marginTop: 10 }}>
        <AttemptList
          attempts={attempts}
          lastTry={null}
          filterUserIds={allPlayerIds}
          iconsURL={iconsURL}
        />
      </View>

      <TouchableOpacity style={styles.button} onPress={onFinish}>
        <Text style={styles.buttonText}>Terminer</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 25, paddingBottom: 50},
  title: { fontSize: 32, color: Colors.text, textAlign: 'center', marginVertical: 20, fontFamily: Fonts.title.bold },
  sectionTitle: { fontSize: 20, color: Colors.text, marginBottom: 10, marginTop: 20, fontFamily: Fonts.title.bold },
  button: { backgroundColor: Colors.secondary, padding: 16, borderRadius: 12, alignItems: 'center', marginTop: 20 },
  buttonText: { color: '#fff', fontSize: 20, fontFamily: Fonts.title.bold },
  statsContainer: { marginVertical: 10 },
  playerStats: { padding: 12, borderRadius: 8, marginBottom: 10, flexDirection: 'row', flexDirection: "row", flexWrap: "wrap", justifyContent: 'space-between'},
  statRow: {
    flexDirection: 'row',
    width: width*0.25,
    justifyContent: 'space-around',
    alignItems: 'center',
    backgroundColor: Colors.primary,
    borderRadius: 10,
    marginBottom: 20,
    paddingVertical: 5
  },
  txtWrapper: { width: '40%', alignItems: 'center', backgroundColor: Colors.background, borderRadius: 10, paddingVertical: 5, justifyContent: 'center'},
  statLabel: { color: Colors.backgroundDark, fontSize: 18, fontFamily: Fonts.title.bold},
  statValue: { color: Colors.text, fontSize: 16, fontWeight: 'bold', fontFamily: Fonts.title.bold, color: Colors.text },
  positive: { color: '#27ae60' },
  negative: { color: '#e74c3c' },
  dicoIcon: { width: '40%', aspectRatio: 1, resizeMode: 'contain' }
});
