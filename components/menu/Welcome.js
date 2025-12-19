import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  TextInput,
  Dimensions
} from 'react-native';
import { Colors } from '../../colors';
import axios from 'axios';
import ProfileCircle from '../partials/ProfileCircle';
import { Fonts } from '../../fonts';
import AutoResizeText from '../partials/AutoResizeText';
import apiClient from '../utils/Api';

const {width, height} = Dimensions.get('window')

export default function Welcome({apiUrl,user, setQueueState, setCurrentGame, iconsURL}) {
  const onJoinQueue = () => { apiClient.post(`/game/queue/join`); };

  const onCreateRoom = async () => {
    try {
      const response = await apiClient.post(`/game/createRoom`);
      if(response.data){
        setCurrentGame(response.data.game)
        setQueueState("room")

      }
    } catch (error) {
      if (error.response) {
        console.error("Erreur serveur :", error.response.data.detail);
        Alert.alert("Erreur", error.response.data.detail);
      } else {
        console.error("Erreur :", error.message);
        Alert.alert("Erreur", "Impossible de créer la partie. Vérifie ta connexion.");
      }
    }
  };

  return (
    <View style={styles.screenContainer}>
                <View style={styles.userSection}>
                  
                  <ProfileCircle 
                    user={user} 
                    iconsURL={iconsURL} 
                    sizeIcon={80}
                    modalProfile={true}
                    apiUrl={apiUrl}>
                  </ProfileCircle>
                  <View style={{marginTop: 2}}>
                    <AutoResizeText style={styles.userLoginText} text={user.login} maxWidth={width*0.3} heightContainer={null}></AutoResizeText>
                  </View>
                </View>

      <TouchableOpacity
        style={[styles.playButton, styles.primaryBtn]}
        onPress={onJoinQueue}
      >
        <Text style={styles.btnPrimaryTxt}>Partie rapide</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.playButton, styles.secondaryBtn]}
        onPress={() => onCreateRoom()}
      >
        <Text style={styles.btnSecondaryTxt}>Partie privée</Text>
      </TouchableOpacity>

    </View>
  );
}

const styles = StyleSheet.create({
  screenContainer: {
    padding: 20,
    justifyContent: 'center',
  },
  playButton: {
    padding: 12,
    borderRadius: 50,
    alignItems: 'center',
    marginBottom: 20,
  },
  primaryBtn: {
    backgroundColor: Colors.primary
  },
  secondaryBtn: {
    backgroundColor: Colors.background,
    borderColor: Colors.primary,
    borderWidth: 2
  },
  btnPrimaryTxt: {
    color: Colors.textInverse,
    fontSize: 22,
    fontFamily: Fonts.title.bold
  },
  btnSecondaryTxt: {
    color: Colors.primary,
    fontSize: 22,
    fontFamily: Fonts.title.bold
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    paddingHorizontal: 20
  },
  modalContainer: {
    backgroundColor: Colors.background,
    borderRadius: 20,
    padding: 20
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 25,
    textAlign: 'center',
    color: Colors.primary
  },
  input: {
    borderWidth: 1,
    borderColor: Colors.primary,
    borderRadius: 12,
    padding: 12,
    marginBottom: 20,
    fontSize: 16,
    color: Colors.text
  },
  closeBtn: {
    marginTop: 10,
    alignSelf: 'center'
  },
  closeTxt: {
    fontSize: 16,
    color: '#666',
  },
  userSection:{padding: 10, alignSelf: 'center', alignItems:'center',marginVertical: '20%'},
  userLoginText:{color: Colors.text, fontFamily: Fonts.title.bold}
});
