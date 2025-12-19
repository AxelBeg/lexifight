import { useEffect, useState } from 'react';
import * as Linking from 'expo-linking';
import axios from 'axios';

export default function DeepLinkHandler({ user, apiUrl, showToast }) {
  const [pendingDeepLink, setPendingDeepLink] = useState(null);

  const processDeepLink = async (data) => {
    try {
      console.log("Processing deeplink:", data);

      // Ajouter un ami via le code
        if (data.hostname === "addfriend" && data.queryParams.code) {
try {
  await axios.post(`${apiUrl}/amis/add_friend`, {
    user_id: user.id,
    code: data.queryParams.code,
  });
  console.log("Friend request sent");
} catch (err) {
  if (err.response && err.response.data && err.response.data.detail) {
    showToast(err.response.data.detail)
  } else {
    console.error(err);
  }
}
        }

      // Rejoindre une room
      if (data.hostname === "joinroom" && data.queryParams.id) {
        await axios.post(`${apiUrl}/join_room`, {
          user_id: user.id,
          room_id: data.queryParams.id,
        });
        console.log("Joined room:", data.queryParams.id);
      }
    } catch (err) {
      console.error("API error processing deeplink:", err);
    }
  };

  // Gestion des deeplinks entrants
  useEffect(() => {
    const handleDeepLink = (event) => {
      const data = Linking.parse(event.url);
      console.log("Deep link received:", data);

      if (!user) {
        setPendingDeepLink(data); // stocke en attente
        return;
      }

      processDeepLink(data);
    };

    const subscription = Linking.addEventListener('url', handleDeepLink);

    // Vérifie si l'app a été ouverte via un lien
    Linking.getInitialURL().then((url) => {
      if (url) handleDeepLink({ url });
    });

    return () => subscription.remove();
  }, [user]);

  // Dès que l'utilisateur est disponible, traite le deeplink en attente
  useEffect(() => {
    if (user && pendingDeepLink) {
      processDeepLink(pendingDeepLink);
      setPendingDeepLink(null);
    }
  }, [user, pendingDeepLink]);

  return null;
}
