import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Dimensions, Image } from 'react-native';
import CustomModal from './CustomModal';
import { Colors } from '../../colors';
import axios from 'axios';
import { Ionicons } from '@expo/vector-icons';
import { Fonts } from '../../fonts';
import apiClient from '../utils/Api';

const { width, height } = Dimensions.get('window');
const sizeIcon = height * 0.1;

export default function ProfileModal({ user, visibility, setVisibility, iconsURL, apiUrl }) {
  const [stats, setStats] = useState(null);
  console.log("STATS",stats)

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    if (!user?.id) return;
    try {
      const response = await apiClient.get(`/user/getStats/${user.id}`);
      setStats(response.data);
    } catch (error) {
      console.log("Erreur stats :", error);
    }
  };

  const formatNumber = (num) => (num != null ? num : 0);

  return (
    <CustomModal
      visible={visibility}
      setVisible={setVisibility}
      style={styles.modal}
      content={
        <>
          {/* Profil utilisateur */}
          <View style={styles.rowProfile}>
            <View style={styles.circleIcon}>
              {user.icon ? (
                <Image
                  source={{ uri: iconsURL + user.icon.name_img }}
                  style={{ width: sizeIcon, height: sizeIcon, borderRadius: 100 }}
                />
              ) : (
                <Ionicons name="person-circle" size={sizeIcon} color={Colors.primary} />
              )}
              <View
                style={{
                  position: 'absolute',
                  bottom: -sizeIcon / 20,
                  right: -sizeIcon / 20,
                  width: sizeIcon / 3,
                  aspectRatio: 1,
                  borderRadius: 50,
                  backgroundColor: Colors.backgroundLight,
                  borderWidth: 2,
                  borderColor: Colors.background,
                  justifyContent: 'center',
                  alignItems: 'center',
                }}
              >
                <Text style={{ fontSize: sizeIcon / 5,color: Colors.text,fontFamily: Fonts.title.bold }}>
                  {user.level}
                </Text>
              </View>
            </View>
            <View style={styles.userInfo}>
              <View style={{flexDirection: 'row', alignItems: 'center'}}>
                <Text style={styles.login}>{user.login}</Text>
                <View style={styles.dicoRow}>
                  <Image
                    source={require('../../assets/dico.png')}
                    style={styles.dicoIcon}
                  />
                  <Text style={styles.dicoText}>{user.dico}</Text>
                </View>

              </View>
              <Text style={styles.tag}>#{user.tag}</Text>
            </View>


          </View>

          {/* Séparateur */}
          <View style={styles.separator}></View>

          {/* Stats utilisateur */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Stats</Text>
            <View style={styles.statRow}>
              <Text style={styles.statLabel}>Parties jouées :</Text>
              <Text style={styles.statValue}>{formatNumber(stats?.games_played)}</Text>
            </View>
            {stats?.win_rate && (
              <View style={styles.statRow}>
                <Text style={styles.statLabel}>Ratio de victoires :</Text>
                <Text style={styles.statValue}>{stats?.win_rate+'%'}</Text>
              </View>

            )}
            <View style={styles.statRow}>
              <Text style={styles.statLabel}>Tentatives/partie :</Text>
              <Text style={styles.statValue}>{formatNumber(stats?.attempts_per_game_avg)}</Text>
            </View>
            <View style={styles.statRow}>
              <Text style={styles.statLabel}>Score moyen :</Text>
              <Text style={styles.statValue}>{formatNumber(stats?.attempt_score_avg)}</Text>
            </View>
          </View>
        </>
      }
    />
  );
}

const styles = StyleSheet.create({
  modal: { width: width * 0.9, height: height * 0.7, padding: 30 },
  circleIcon: { position: 'relative' },
  rowProfile: { flexDirection: 'row', width: '100%', borderRadius: 10, alignItems: 'center' },
  login: {
    fontSize: 32,
    fontFamily: Fonts.title.bold,
    color: Colors.text,
  },
  tag: {
    fontSize: 24,
    color: Colors.textLight,
    fontFamily: Fonts.title.light
  },
  userInfo: { marginLeft: 20 },
  separator: { height: 1, backgroundColor: Colors.textLight, width: '100%', alignSelf: 'center', marginVertical: 20 },
  section: {},
  sectionTitle: { fontSize: 20, color: Colors.text, fontFamily: Fonts.title.bold, marginBottom: 10 },
  statRow: { flexDirection: 'row', justifyContent: 'space-between', marginVertical: 4 },
  statLabel: { color: Colors.textLight, fontSize: 16, fontFamily: Fonts.title.light},
  statValue: { color: Colors.text, fontSize: 16, fontFamily: Fonts.title.regular},
  dicoRow: {
  flexDirection: 'row',
  alignItems: 'center',
  marginLeft: 10,
},
dicoIcon: {
  width: 28,
  height: 22,
  resizeMode: 'contain',
  marginRight: 6,
},
dicoText: {
  fontSize: 18,
  color: Colors.text,
  fontFamily: Fonts.title.bold
},
});
