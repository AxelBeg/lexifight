import { StatusBar, StyleSheet, View, Text, Animated, AppState, Platform, Dimensions } from 'react-native';
import { useState, useEffect, useRef } from 'react';
import * as SecureStore from 'expo-secure-store';
import axios from 'axios';
import { LinearGradient } from 'expo-linear-gradient';
import MainMenu from './components/MainMenu';
import Game from './components/game/Game';
import Login from './components/Login';
import GameOver from './components/game/GameOver';
import { Colors } from './colors';
import Queue from './components/game/Queue';
import * as NavigationBar from 'expo-navigation-bar';
import Room from './components/game/Room';
import * as Linking from 'expo-linking';
import DeepLinkHandler from './components/utils/DeepLinkHandler';
import WebSocketHandler from './components/utils/WebSocketHandler';
import LoadingPage from './components/LoadingPage';
import apiClient from './components/utils/Api';

import { loadFonts } from './fonts';
import { API_BASE_URL, WS_BASE_URL, STATIC_ICON_URL } from './components/config/apiConfig';

const { width, height } = Dimensions.get('window');

export default function App() {
  const [screen, setScreen] = useState("menu");
  const [user, setUser] = useState(null);
  const [friends, setFriends] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentGame, setCurrentGame] = useState(null);
  const [attempts, setAttempts] = useState([]);
  const [invitations, setInvitations] = useState([]);
  const [toastMessage, setToastMessage] = useState("");
  const [isConnected, setIsConnected] = useState(false);
  const [lastGame, setLastGame] = useState(null);
  const [queueState, setQueueState] = useState(null);
  const [gradientColors, setGradientColors] = useState([Colors.backgroundDark, Colors.backgroundDarker]);
  const [icons, setIcons] = useState([]);
  const [gameLoading, setGameLoading] = useState({});
  const [statsChange, setStatsChange] = useState(null);
  const fadeAnim = useRef(new Animated.Value(0)).current;

  const [fontsLoaded] = loadFonts();

  console.log("queueState", queueState);

  const showToast = (message) => {
    setToastMessage(message);
    Animated.sequence([
      Animated.timing(fadeAnim, { toValue: 1, duration: 300, useNativeDriver: true }),
      Animated.delay(2000),
      Animated.timing(fadeAnim, { toValue: 0, duration: 300, useNativeDriver: true }),
    ]).start(() => setToastMessage(""));
  };

  useEffect(() => {
    StatusBar.setHidden(true, 'slide');
    NavigationBar.setVisibilityAsync("hidden");
    loadUserAndGame();
  }, []);

  useEffect(() => {
    if (!user) return;
    loadIcons();
  }, [user?.icon]);

  useEffect(() => {
    if (gameLoading?.id && screen != "queue" && screen != "room") {
      setScreen("queue");
    }
  }, [gameLoading?.id]);

  const updateFriendConnected = (friendId, connected) => {
    setFriends(prevFriends =>
      prevFriends.map(friend =>
        friend.id === friendId ? { ...friend, connected } : friend
      )
    );
  };

  const updateGamePlayersConnected = (playerId, connected) => {
    setCurrentGame(prevGame => {
      if (!prevGame) return prevGame;
      const updatedPlayers = prevGame.players.map(p => {
        if (p.user.id === playerId) {
          return { ...p, user: { ...p.user, connected } };
        }
        return p;
      });
      return { ...prevGame, players: updatedPlayers };
    });
  };

  const loadUserAndGame = async () => {
    try {
      const token = await SecureStore.getItemAsync("access_token");
      if (!token) {
        setScreen("createUser");
        return;
      }
  
      // Récupération de l'utilisateur via le token
      const userRes = await apiClient.get("/user/me");
      const userData = userRes.data;
      console.log("userData", userData);
  
      setUser(userData);
  
      // Récupération de la partie en cours (via token aussi)
      const gameRes = await apiClient.get("/user/currentGame");
      if (gameRes.data?.game && gameRes.data?.attempts) {
        setCurrentGame(gameRes.data.game);
        setAttempts(gameRes.data.attempts);
      } else {
        setScreen("menu");
      }
  
    } catch (error) {
      console.error("Erreur récupération joueur ou partie:", error);
  
      // Token invalide / expiré → reset session
      await SecureStore.deleteItemAsync("access_token");
      await SecureStore.deleteItemAsync("user_id");
  
      setUser(null);
      setScreen("createUser");
  
    } finally {
      setLoading(false);
    }
  };
  

  useEffect(() => {
    if (!user?.id) return;
    loadFriends();
  }, [user?.id]);

  const loadFriends = async () => {
    try {
      const friendsRes = await apiClient.get('/amis');
      setFriends(friendsRes.data);
    } catch (error) {
      console.error("Erreur lors de la récupération des amis :", error);
      Alert.alert("Erreur", "Impossible de récupérer la liste des amis.");
    }
  };

  const loadIcons = async () => {
    try {
      const response = await apiClient.get('icon/shop');
      if (response.data.icons && Array.isArray(response.data.icons)) {
        setIcons(response.data.icons);
      } else {
        console.warn("Aucun icon trouvé", response.data);
      }
    } catch (error) {
      console.error("Erreur lors du chargement des icons :", error);
      return [];
    }
  };

  useEffect(() => {
    if (currentGame && currentGame.statut === "start" && screen !== "game") {
      setQueueState(null);
      setGameLoading(null);
      setScreen("game");
    } else if (currentGame && currentGame.statut === "en_attente" && currentGame.type_partie == "private" && screen !== "room") {
      setScreen("room");
    }
  }, [currentGame]);

  const handleFinish = () => {
    setAttempts([]);
    setLastGame(null);
    setScreen("menu");
  };

  useEffect(() => {
    if (queueState == "waiting" || queueState == "queue") {
      setScreen("queue");
    } else if (queueState == "room") {
      setScreen("room");
    } else if (queueState == "error") {
      setScreen("menu");
      showToast("Erreur Matchmaking");
    } else if (queueState == "cancel") {
      setScreen("menu");
    }
  }, [queueState]);

  useEffect(() => {
    if (screen == "queue" || screen == "room" || screen == "game") {
      setGradientColors([Colors.backgroundDark, Colors.backgroundDarker]);
    } else {
      setGradientColors([Colors.background, Colors.backgroundDark]);
    }
  }, [screen]);

  let renderedComponent = null;
  if (loading) renderedComponent = null;
  else if (screen === 'menu') renderedComponent = (
    <MainMenu
      user={user}
      apiUrl={API_BASE_URL}
      invitations={invitations}
      setInvitations={setInvitations}
      currentGame={currentGame}
      icons={icons}
      iconsURL={STATIC_ICON_URL}
      setCurrentGame={setCurrentGame}
      setUser={setUser}
      setIcons={setIcons}
      showToast={showToast}
      setQueueState={setQueueState}
      friends={friends}
    />
  );
  else if (screen === 'game') renderedComponent = (
    <Game
      user={user}
      apiUrl={API_BASE_URL}
      game={currentGame}
      attempts={attempts}
      showToast={showToast}
      iconsURL={STATIC_ICON_URL}
    />
  );
  else if (screen === 'createUser') renderedComponent = (
    <Login
      setUser={setUser}
      setScreen={setScreen}
      apiUrl={API_BASE_URL}
      showToast={showToast}
    />
  );
  else if (screen === 'gameOver') renderedComponent = (
    <GameOver
      user={user}
      game={lastGame}
      attempts={attempts}
      onFinish={handleFinish}
      iconsURL={STATIC_ICON_URL}
      statsChange={statsChange}
    />
  );
  else if (screen === 'queue') renderedComponent = (
    <Queue
      user={user}
      queueState={queueState}
      setQueueState={setQueueState}
      apiUrl={API_BASE_URL}
      iconsURL={STATIC_ICON_URL}
      gameLoading={gameLoading}
    />
  );
  else if (screen === 'room') renderedComponent = (
    <Room
      user={user}
      apiUrl={API_BASE_URL}
      iconsURL={STATIC_ICON_URL}
      gameLoading={gameLoading}
      game={currentGame}
      apiURL={API_BASE_URL}
      setQueueState={setQueueState}
      setGame={setCurrentGame}
      friends={friends}
    />
  );

  return (
    <LinearGradient
      colors={gradientColors}
      style={styles.container}
      start={{ x: 0, y: 0 }}
      end={{ x: 0, y: 1 }}
    >
      {user && (
        <WebSocketHandler
          user={user}
          setUser={setUser}
          setIsConnected={setIsConnected}
          setInvitations={setInvitations}
          setCurrentGame={setCurrentGame}
          setAttempts={setAttempts}
          setLastGame={setLastGame}
          setScreen={setScreen}
          setQueueState={setQueueState}
          setGameLoading={setGameLoading}
          showToast={showToast}
          updateFriendConnected={updateFriendConnected}
          updateGamePlayersConnected={updateGamePlayersConnected}
          setStatsChange={setStatsChange}
          apiBaseUrl={API_BASE_URL}
          wsBaseUrl={WS_BASE_URL}
        />
      )}
      {renderedComponent}
      {toastMessage !== "" && (
        <Animated.View style={[styles.toast, { opacity: fadeAnim }]}>
          <Text style={styles.toastText}>{toastMessage}</Text>
        </Animated.View>
      )}
      {!isConnected || screen=="createUser" && <LoadingPage />}
      <DeepLinkHandler user={user} apiUrl={API_BASE_URL} showToast={showToast} />
      <StatusBar hidden={true} />
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingTop: height * 0.05 },
  toast: {
    position: 'absolute',
    top: 60,
    left: 20,
    right: 20,
    backgroundColor: '#555',
    padding: 12,
    borderRadius: 8,
    zIndex: 1000,
    alignItems: 'center',
  },
  toastText: { color: '#fff', fontSize: 16 },
});
