import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import axios from 'axios';

export default function WebSocketHandler({
  user,
  setUser,
  setIsConnected,
  setInvitations,
  setCurrentGame,
  setAttempts,
  setLastGame,
  setScreen,
  setQueueState,
  setGameLoading,
  showToast,
  updateFriendConnected,
  updateGamePlayersConnected,
  apiBaseUrl,
  wsBaseUrl,
  setStatsChange
}) {
  const wsRef = useRef(null);
  const reconnectTimeoutRef = useRef(null);
  const pingIntervalRef = useRef(null);
  const appState = useRef(AppState.currentState);
  const queueStateRef = useRef(null);

  const connectWS = () => {
    if (!user) return;
    console.log("🔄 Tentative de connexion WebSocket...");
    const ws = new WebSocket(`${wsBaseUrl}?user_id=${user.id}`);
    wsRef.current = ws;

    ws.onopen = () => {
      console.log("✅ WebSocket connecté");
      setIsConnected(true);
      ws.send(JSON.stringify({ event: "hello", userId: user.id }));
      pingIntervalRef.current = setInterval(() => {
        if (ws.readyState === WebSocket.OPEN)
          ws.send(JSON.stringify({ event: "ping" }));
      }, 30000);
    };

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        console.log("WS", data);
        if (data.notif) showToast(data.notif);
        if(data.update_user_stats){
          setUser(data.update_user_stats)
        }
        if (data.event === "addInvitation") {
          setInvitations(prev => {
            const exists = prev.some(inv => inv.id === data.invitation.id);
            if (exists) return prev;
            return [...prev, data.invitation];
          });
        } else if (data.event === "update_game") {
          setCurrentGame(data.game);
          if (data.game == null) {
            setQueueState("cancel");
          }
        } else if (data.event === "update_attempts") setAttempts(data.attempts);
        else if (data.event === "game_over") {
          setCurrentGame(null);
          setAttempts(data.attempts);
          setLastGame(data.game);
          setScreen("gameOver");
          if(data.stats_change){
            setStatsChange(data.stats_change)
          }
        } else if (data.event === "queueUpdate") setQueueState(data.state);
        else if (data.event == "match_found") {
          setGameLoading({ id: data.game_id, opponent: data.opponent });
        } else if (data.event == "friend_status_update") {
          updateFriendConnected(data.friendId, data.connected);
        } else if (data.event == "player_room_status_change") {
          updateGamePlayersConnected(data.player_id, data.connected);
        }
      } catch (err) {
        console.error("Erreur parsing WS:", err);
      }
    };

    ws.onerror = (err) => console.error("❌ Erreur WebSocket:", err.message);
    ws.onclose = () => {
      console.log("🔌 WebSocket fermé, reconnexion dans 5s...");
      setIsConnected(false);
      clearInterval(pingIntervalRef.current);
      reconnectTimeoutRef.current = setTimeout(connectWS, 5000);
    };
  };

  const handleAppStateChange = async (nextAppState) => {
    const wasActive = appState.current === "active";
    appState.current = nextAppState;
    if (wasActive && nextAppState.match(/inactive|background/)) {
      console.log("⏸ App mise en arrière-plan, fermeture WebSocket immédiate");
      if (queueStateRef.current === "waiting" || queueStateRef.current === "queue") {
        try {
          await axios.post(`${apiBaseUrl}/game/queue/quit/${user.id}`);
        } catch (e) {
          console.warn("⚠️ Impossible de quitter la queue proprement :", e.message);
        }
      }
      clearTimeout(reconnectTimeoutRef.current);
      clearInterval(pingIntervalRef.current);
      wsRef.current?.close();
    } else if (nextAppState === "active") {
      if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
        connectWS();
      }
    }
  };

  useEffect(() => {
    if (!user) return;
    connectWS();
    const subscription = AppState.addEventListener("change", handleAppStateChange);
    return () => {
      subscription.remove();
      clearTimeout(reconnectTimeoutRef.current);
      clearInterval(pingIntervalRef.current);
      wsRef.current?.close();
    };
  }, [user?.id]);

  useEffect(() => {
    queueStateRef.current = setQueueState;
  }, [setQueueState]);

  return null;
}
