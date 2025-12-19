import { useState, useRef, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, ScrollView, Animated, AppState, Dimensions } from 'react-native';
import axios from 'axios';
import ProfileCircle from '../partials/ProfileCircle';
import { Colors } from '../../colors';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import getScoreColor from '../utils/GetScoreColor';
import AttemptList from '../partials/AttemptsList';
import apiClient from '../utils/Api';

const { width, height } = Dimensions.get('window')
const iconUserWidth = width * 0.1

export default function Game({ apiUrl, game, attempts, user, showToast, iconsURL }) {
  const [input, setInput] = useState('');
  const [lastTry, setLastTry] = useState(null);
  const [countdown, setCountdown] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [gameWon, setGameWon] = useState(false);
  const [targetWord, setTargetWord] = useState('');
  const [backgroundColor, setBackgroundColor] = useState('transparent');
  const [inputHeight, setInputHeight] = useState(0);

  const backgroundOpacity = useRef(new Animated.Value(0)).current;
  const duration = 300;

  // Calcul du temps restant
  const calculateRemaining = () => {
    if (!game?.date_start) return duration;
    const now = new Date().getTime();
    const start = new Date(game.date_start).getTime();
    return Math.max(duration - Math.floor((now - start) / 1000), 0);
  };

  useEffect(() => {
    if (!game) return;
    setTargetWord(game.word);
    setLastTry(null);
    setGameWon(false);
    setGameOver(false);

    const updateCountdown = () => {
      const remaining = calculateRemaining();
      setCountdown(remaining);
      if (remaining <= 0) setGameOver(true);
    };

    updateCountdown();
    const interval = setInterval(updateCountdown, 1000);
    const subscription = AppState.addEventListener('change', updateCountdown);

    return () => {
      clearInterval(interval);
      subscription.remove();
    };
  }, [game]);



  // Dernier attempt du joueur
  useEffect(() => {
    const userAttempts = attempts[user.id]?.attempts || [];
    if (!userAttempts.length) return setLastTry(null);

    const latest = userAttempts.reduce((a, b) => new Date(a.timestamp) > new Date(b.timestamp) ? a : b, userAttempts[0]);
    if (latest) {
      if (latest.score === 100) setGameWon(true);
      if (latest.score > 50) {
        const color = getScoreColor(latest.score);
        setBackgroundColor(color);
        Animated.sequence([
          Animated.timing(backgroundOpacity, { toValue: 0.3, duration: 100, useNativeDriver: false }),
          Animated.timing(backgroundOpacity, { toValue: 0, duration: 200, useNativeDriver: false }),
        ]).start(() => setBackgroundColor('transparent'));
      }
      setLastTry(latest);
    }
  }, [attempts[user.id]]);

  const handleSubmit = async () => {
    if (gameOver || gameWon) return;

    const word = input.trim().toLowerCase();
    if (!word) return showToast("Veuillez entrer un mot");

    const userAttempts = attempts[user.id]?.attempts || [];
    if (userAttempts.some(a => a.word === word)) {
      showToast("Vous avez déjà testé ce mot");
      setInput('');
      return;
    }

    try {
      const res = await apiClient.post(`/attempt`, {
        target: targetWord,
        guess: word,
        game_player_id: getPlayer().id,
      });

      // Vérifie si le backend a renvoyé une erreur pour mot inconnu ou hors modèle
      if (res.data.error) {
        showToast(res.data.error); // affiche le message au joueur
      }
      setInput('');
    } catch (err) {
      console.error(err);
      Alert.alert("Erreur", "Impossible de contacter le serveur.");
    }
  };


  const getPlayer = () => game.players.find(p => p.user.id === user.id);

  const formatCountdown = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <View style={styles.container}>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor, opacity: backgroundOpacity }]} pointerEvents="none" />

      <View style={styles.countdownContainer}>
        <Text style={styles.countdown}>{formatCountdown(countdown)}</Text>
      </View>

      <View style={styles.inputContainer}>
        <View style={styles.rowInput} >
          <TextInput
            value={input}
            onChangeText={setInput}
            style={styles.input}
            placeholder="Entrez un mot..."
            placeholderTextColor="#999"
            autoCapitalize="none"
            autoCorrect={false}
            editable={!gameOver && !gameWon}
            onLayout={(event) => {
              const { height } = event.nativeEvent.layout;
              setInputHeight(height); // récupère la hauteur réelle de l'input
            }}
          />
          <TouchableOpacity
            onPress={handleSubmit}
            style={[styles.button, { height: inputHeight }]} // applique la hauteur
          >
            <Ionicons name="checkmark" size={22} color="white" />
          </TouchableOpacity>
        </View>
      </View>


      {lastTry && (
        <View style={{ backgroundColor: Colors.text, padding: 5, borderRadius: 20 }}>

          <View
            style={[styles.attemptItem]}
          >
            <View style={styles.usersRow}>
              <ProfileCircle
                sizeIcon={iconUserWidth} // Taille fixe pour chaque icône
                user={user}
                iconsURL={iconsURL}
                showLevel={false}
              />
            </View>

            <View style={styles.attemptWordContainer}>
              <Text style={[styles.attemptWord, { color: 'red' }]}>{lastTry.word}</Text>
            </View>
            <View style={[styles.scoreBadge, { backgroundColor: getScoreColor(lastTry.score) }]}>
              <Text style={styles.scoreText}>{lastTry.score}%</Text>
            </View>
          </View>
        </View>
      )}
      <View style={{ flex: 1, marginTop: 10}}>
        <AttemptList attempts={attempts} lastTry={lastTry} filterUserIds={[user.id, 1]} iconsURL={iconsURL}></AttemptList>

      </View>

      <View style={styles.historyHeader}>
        <View style={{ flexDirection: 'row' }}>
        </View>
      </View>


    </View>
  );
}

// Styles ajoutés pour le bouton de mode
const styles = StyleSheet.create({
  container: { paddingHorizontal: 25, paddingBottom: 50, flex: 1},
  countdownContainer: { marginTop: 25, alignSelf: 'flex-end', paddingHorizontal: 20, backgroundColor: Colors.error, borderRadius: 10, padding: 2 },
  countdown: { fontSize: 20, fontWeight: 'bold', color: Colors.text, textAlign: 'right' },
  gameOver: { fontSize: 24, fontWeight: 'bold', color: '#e74c3c', textAlign: 'center', marginBottom: 20 },
  gameWon: { fontSize: 24, fontWeight: 'bold', color: '#27ae60', textAlign: 'center', marginBottom: 20 },
  inputContainer: { marginVertical: 25 },
  label: { fontSize: 16, fontWeight: '600', marginBottom: 8, color: Colors.text },
  rowInput: { width: '100%', flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  input: { borderWidth: 2, borderColor: '#dfe6e9', borderRadius: 12, padding: 12, fontSize: 16, backgroundColor: 'white', width: '60%', minHeight: 50, marginRight: '5%' },
  button: { backgroundColor: Colors.secondary, borderRadius: 12, alignItems: 'center', justifyContent: 'center', padding: 2, aspectRatio: 1 },
  buttonText: { color: '#fff', fontWeight: 'bold', fontSize: 18 },
  lastTryContainer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: 'white', borderRadius: 8, paddingHorizontal: 25, paddingVertical: 12 },
  lastTryWord: { fontSize: 20, fontWeight: 'bold', color: Colors.textInverse },
  lastTryScore: { fontSize: 16, fontWeight: 'bold', color: 'white' },
  historyHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  historyTitle: { fontSize: 18, fontWeight: 'bold', color: Colors.text },
  modeButton: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, marginLeft: 8, backgroundColor: '#ecf0f1' },
  modeButtonActive: { backgroundColor: '#3498db' },
  modeButtonText: { color: '#2c3e50', fontWeight: '600' },
  attemptsList: { flex: 1 },
  attemptItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, paddingHorizontal: 8 },
  attemptWordContainer: { flex: 1 },
  attemptWord: { fontSize: 16, fontWeight: '600', color: Colors.textInverse, textTransform: 'capitalize' },
  scoreBadge: { paddingHorizontal: 8, paddingVertical: 8, borderRadius: 50, alignItems: 'center', minWidth: '20%' },
  scoreText: { color: 'white', fontWeight: 'bold', fontSize: 14 },
  usersRow: { flexDirection: 'row', width: width * 0.2 }
});
