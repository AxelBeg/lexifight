import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ActivityIndicator, Alert } from 'react-native';
import axios from 'axios';
import * as SecureStore from 'expo-secure-store';
import { Colors } from '../colors';
import { Fonts } from '../fonts';

export default function CreateUser({ setUser, setScreen, apiUrl, showToast }) {
  const [login, setLogin] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("")

  const handleCreateUser = async () => {
    if (!login.trim()) {
      Alert.alert("Erreur", "Veuillez entrer un pseudo.");
      return;
    }

    setIsLoading(true);

    try {
      const response = await axios.post(`${apiUrl}/user/register_guest`, {
        login: login,
      });
  
      const { access_token, token_type, ...userData } = response.data;
  
      // Stocker le token
      await SecureStore.setItemAsync("access_token", access_token);
      await SecureStore.setItemAsync("user_uuid", String(userData.uuid));
  
      // Mettre à jour le state utilisateur
      setUser(userData);
      setScreen("menu");
    } catch (error) {
      setError(error.response?.data?.detail || error.message);
      console.error("Erreur création utilisateur:", error);
      const errorMessage = error.response?.data?.detail || "Impossible de créer l'utilisateur.";
      Alert.alert("Erreur", errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Créer un compte</Text>

      <TextInput
        style={styles.input}
        placeholder="Entrez votre pseudo"
        value={login}
        onChangeText={setLogin}
        autoCapitalize="none"
        autoCorrect={false}
        maxLength={12}
      />
      <Text style={{fontSize: 26, color: 'red'}}>{error}</Text>

      {isLoading ? (
        <ActivityIndicator size="large" color="#1E90FF" style={styles.loading} />
      ) : (
        <TouchableOpacity style={styles.button} onPress={handleCreateUser}>
          <Text style={styles.buttonText}>Créer un compte</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  title: {
    fontSize: 24,
    fontFamily: Fonts.title.bold,
    marginBottom: 30,
    color: Colors.text,
  },
  input: {
    width: '100%',
    padding: 15,
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 10,
    marginBottom: 20,
    fontSize: 16,
    backgroundColor: Colors.primary,
    color: Colors.textInverse,
  },
  button: {
    backgroundColor: '#1E90FF',
    padding: 15,
    borderRadius: 10,
    width: '100%',
    alignItems: 'center',
    marginTop: 10,
  },
  buttonText: {
    color: Colors.text,
    fontSize: 18,
    fontFamily: Fonts.title.bold,
  },
  loading: {
    marginTop: 20,
  },
});
