import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, ActivityIndicator, Alert, Modal, Share } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { Colors } from '../../colors';
import axios from 'axios';
import ProfileCircle from '../partials/ProfileCircle';
import { Fonts } from '../../fonts';
import apiClient from '../utils/Api';

export default function Friends({ user, apiUrl, iconsURL, friends }) {
  const [inviteLink, setInviteLink] = useState('');
  const [inviteLoading, setInviteLoading] = useState(false);

  const generateInviteLink = async () => {
    setInviteLoading(true);
    try {
      const res = await apiClient.get("/amis/get_invitation_link");
      console.log("res",res.data)
      setInviteLink(`lexifight://addfriend?code=${res.data.code}`);
    } catch (error) {
      console.error(error);
      Alert.alert("Erreur", "Impossible de générer le lien d'invitation.");
    } finally {
      setInviteLoading(false);
    }
  };

  const shareInviteLink = async () => {
    if (inviteLink) {
      try {
        await Share.share({
          message: inviteLink,
          title: 'Invitation LexiFight'
        });
      } catch (error) {
        console.error(error);
        Alert.alert("Erreur", "Impossible de partager le lien.");
      }
    }
  };

  useEffect(() => {
    if(inviteLink){
      shareInviteLink()
    }
  }, [inviteLink])
  

  return (
    <View style={styles.screenContainer}>
        <>

          {/* Liste des amis */}
          <View style={styles.sectionContainer}>
            <Text style={styles.sectionTitle}>Mes amis</Text>
            {friends.length > 0 ? (
              <View style={styles.friendsGrid}>
                {friends.map((ami) => (
                  <View key={ami.id} style={styles.friendCard}>
                    {ami.connected && <View style={styles.connectedDot}></View>}
                    <ProfileCircle user={ami} sizeIcon={50} iconsURL={iconsURL} modalProfile={true} apiUrl={apiUrl}/>
                    <Text style={styles.friendLogin}>{ami.login}</Text>
                  </View>
                ))}
              </View>
            ) : (
              <Text style={styles.emptyText}>Aucun ami pour le moment.</Text>
            )}
          </View>

          {/* Bouton inviter un ami */}
          <TouchableOpacity
            style={styles.addButton}
            onPress={generateInviteLink}
            disabled={inviteLoading}
          >
            {inviteLoading ? (
              <ActivityIndicator size="small" color={Colors.textInverse} />
            ) : (
              <>
                <Ionicons name="person-add" size={20} color={Colors.textInverse} />
                <Text style={styles.addButtonText}>Inviter un ami</Text>
              </>
            )}
          </TouchableOpacity>
        </>
    </View>
  );
}

const styles = StyleSheet.create({
  screenContainer: { flex: 1, padding: 20 },
  sectionContainer: { marginBottom: 20 },
  sectionTitle: { fontSize: 28,color: Colors.text, marginBottom: 10,fontFamily: Fonts.title.regular },
  scrollView: { maxHeight: 200, borderRadius: 12, padding: 10 },
  card: {
    backgroundColor: Colors.background,
    padding: 15,
    borderRadius: 20,
    marginBottom: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderColor: Colors.primary,
    borderWidth: 1
  },
  friendName: { fontSize: 22, color: Colors.text, marginLeft: 10 },
  buttonRow: { flexDirection: 'row' },
  addButton: {
    backgroundColor: Colors.primary,
    padding: 15,
    borderRadius: 50,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 'auto'
  },
  addButtonText: { color: Colors.textInverse, fontSize: 20, marginLeft: 12,fontFamily: Fonts.title.regular },
  friendsGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  friendCard: { width: '30%', backgroundColor: Colors.backgroundLight, borderRadius: 16, paddingVertical: 15, marginBottom: 15, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: Colors.backgroundDark },
  friendLogin: { marginTop: 8, fontSize: 16, color: Colors.text, textAlign: 'center',fontFamily: Fonts.title.regular},
  connectedDot: { backgroundColor: Colors.secondary, width: 10, height: 10, position: 'absolute', right: 10, top: 10, borderRadius: 10 },
  emptyText: { textAlign: 'center', color: Colors.textLight, fontSize: 20, padding: 20,fontFamily: Fonts.title.light },
  profile: { flexDirection: 'row', alignItems: 'center' }
});
