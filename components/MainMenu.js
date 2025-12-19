import React, { useState, useEffect, useRef } from 'react';
import { View, StyleSheet, TouchableOpacity, Modal, Text, ScrollView, Alert, Dimensions, Animated, PanResponder, Image } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import axios from 'axios';
import Welcome from './menu/Welcome';
import Friends from './menu/Friends';
import Shop from './menu/Shop';
import { Colors } from '../colors';
import ProfileCircle from './partials/ProfileCircle';
import { Fonts } from '../fonts';

const { width, height } = Dimensions.get('window');
const CIRCLE_BTN_DIAM = 60;
const CIRCLE_STAT_DIAM = 30;

export default function MainMenu({ user, apiUrl, invitations, setInvitations, icons, iconsURL, setUser, setIcons, showToast, setQueueState, setCurrentGame, friends}) {
  const [modalVisible, setModalVisible] = useState(false);
  const [modalContent, setModalContent] = useState(null);
  const [activeIndexNav, setActiveIndexNav] = useState(0);
  const activeIndexRef = useRef(0);
  const translateX = useRef(new Animated.Value(0)).current;

  const navAnimations = useRef([
    new Animated.Value(0),
    new Animated.Value(0),
    new Animated.Value(0),
  ]).current;

  const circleScales = useRef([
    new Animated.Value(0),
    new Animated.Value(0),
    new Animated.Value(0),
  ]).current;

  const animateNavIcon = (index) => {
    navAnimations.forEach((anim, i) => {
      if (i !== index) {
        Animated.spring(anim, { toValue: 0, useNativeDriver: true }).start();
        Animated.spring(circleScales[i], { toValue: 0, useNativeDriver: true }).start();
      }
    });

    Animated.spring(navAnimations[index], { toValue: 1, useNativeDriver: true }).start();
    Animated.spring(circleScales[index], { toValue: 1, useNativeDriver: true }).start();
  };

  const acceptInvitation = async (invitation) => {
    try {
      const res = await axios.post(`${apiUrl}/game/joinRoom`, {
        userID: user.id,
        roomCode: invitation.room_code
      });
      setInvitations(prev =>
        prev.filter(inv => inv.id !== invitation.id)
      );
      setQueueState("room")
      setCurrentGame(res.data.game)
      
    } catch (err) {
      console.log("join error", err?.response?.data || err.message);
    }
  };

  const refuseInvitation = (invitation) => {
    console.log("refuse");
    setInvitations(prev =>
      prev.filter(inv => inv.id !== invitation.id)
    );
  };

  const slideView = (idx) => {
    if (idx !== activeIndexRef.current) {
      Animated.timing(translateX, {
        toValue: -idx * width,
        duration: 200,
        useNativeDriver: true,
      }).start();
      setActiveIndexNav(idx);
      animateNavIcon(idx);
    }
  };

  useEffect(() => {
    animateNavIcon(0);
  }, []);

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, gesture) => Math.abs(gesture.dx) > 10,
      onPanResponderRelease: (_, gesture) => {
        if (gesture.dx < -30 && activeIndexRef.current < 2) {
          slideView(activeIndexRef.current + 1);
        } else if (gesture.dx > 30 && activeIndexRef.current > 0) {
          slideView(activeIndexRef.current - 1);
        }
      },
    })
  ).current;

  useEffect(() => {
    activeIndexRef.current = activeIndexNav;
  }, [activeIndexNav]);

  const openModal = (content) => {
    setModalContent(content);
    setModalVisible(true);
  };

  const closeModal = () => setModalVisible(false);
  return (
    <View style={styles.container}>

      {/* HEADER */}
      <View style={styles.header}>
          <View style={styles.ressourceContainer}>
            <Image source={require("../assets/dico.png")} style={styles.dicoIcon} />
            <Text style={styles.ressourceText}>{user.dico}</Text>
          </View>
          <View style={styles.ressourceContainer}>
            <Image source={require("../assets/coin.png")} style={styles.goldIcon} />
            <Text style={styles.ressourceText}>{user.money}</Text>
          </View>
          <TouchableOpacity style={styles.settingsButton} onPress={() => openModal('parametres')}>
            <Ionicons name="settings-outline" size={30} color={Colors.textLight} />
          </TouchableOpacity>
      </View>

      {/* INVITATIONS */}
      {invitations.length > 0 && (
        <View style={{ backgroundColor: Colors.secondary, padding: 10, borderRadius: 10, marginBottom: 15 }}>
          <Text style={{ color: Colors.text, fontWeight: 'bold', marginBottom: 10, textAlign: 'center' }}>
            {invitations.length} invitation{invitations.length > 1 ? 's' : ''} en attente
          </Text>
          <ScrollView style={{ maxHeight: 200 }}>
            {invitations.map((invitation) => (
              <View
                key={invitation.id}
                style={{
                  backgroundColor: '#fff',
                  borderRadius: 10,
                  padding: 10,
                  marginBottom: 10,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <ProfileCircle user={invitation.host} sizeIcon={30} iconsURL={iconsURL}></ProfileCircle>
                  <Text style={{ fontWeight: 'bold', marginLeft: 10, fontSize: 18 }}>
                    {invitation.host?.login}
                  </Text>
                </View>
                <View style={{ flexDirection: 'row' }}>
                  <TouchableOpacity
                    onPress={() => acceptInvitation(invitation)}
                    style={{ backgroundColor: Colors.success, paddingVertical: 6, paddingHorizontal: 12, borderRadius: 8, marginRight: 6 }}
                  >
                    <Text style={{ color: Colors.text, fontWeight: 'bold' }}>Accepter</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => refuseInvitation(invitation)}
                    style={{ backgroundColor: Colors.error, paddingVertical: 6, paddingHorizontal: 12, borderRadius: 8 }}
                  >
                    <Text style={{ color: Colors.text, fontWeight: 'bold' }}>Refuser</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </ScrollView>
        </View>
      )}

      {/* CONTENU PRINCIPAL */}
      <View style={styles.content}>
        <Animated.View
          {...panResponder.panHandlers}
          style={{
            flexDirection: 'row',
            width: width * 3,
            height: '100%',
            transform: [{ translateX }],
          }}
        >
          <View style={styles.pageContainer}>
            <Welcome user={user} apiUrl={apiUrl} setQueueState={setQueueState}setCurrentGame={setCurrentGame} iconsURL={iconsURL}/>
          </View>
          <View style={styles.pageContainer}>
            <Friends user={user} apiUrl={apiUrl} iconsURL={iconsURL} friends={friends}/>
          </View>
          <View style={styles.pageContainer}>
            <Shop user={user} icons={icons} iconsURL={iconsURL} apiUrl={apiUrl} setUser={setUser} setIcons={setIcons} showToast = {showToast}/>
          </View>
        </Animated.View>
      </View>

      {/* MODAL */}
      <Modal animationType="slide" transparent={true} visible={modalVisible} onRequestClose={closeModal}>
        <View style={styles.modalContainer}>

          {modalContent === 'parametres' && (
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>Paramètres</Text>
              <TouchableOpacity style={styles.closeButton} onPress={closeModal}>
                <Text style={styles.closeButtonText}>Fermer</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </Modal>

      {/* NAVBAR */}
      <View style={styles.navbar}>
        {[
          { icon: 'sword', label: 'Jouer', index: 0, cat: 'material'},
          { icon: 'people', label: 'Amis', index: 1, cat: 'ionicon' },
          { icon: 'storefront', label: 'Boutique', index: 2, cat: 'ionicon'},
        ].map((item) => (
          <TouchableOpacity
            key={item.index}
            style={[styles.navButton]}
            onPress={() => slideView(item.index)}
          >
            {activeIndexNav === item.index &&
              <Animated.View
                style={[
                  styles.iconCircle,
                  {
                    transform: [
                      { scale: circleScales[item.index].interpolate({ inputRange: [0, 1], outputRange: [0, 1] }) },
                      { translateY: navAnimations[item.index].interpolate({ inputRange: [0, 1], outputRange: [0, -15] }) },
                    ]
                  },
                ]}
              >
                {item.cat === 'ionicon' ? (
                  <Ionicons name={item.icon} size={30} color={Colors.primary} />
                ) : (
                  <MaterialCommunityIcons name={item.icon} size={30} color={Colors.primary} />
                )}
              </Animated.View>
            }

            <View>
              {item.cat === 'ionicon' ? (
                <Ionicons
                  name={`${item.icon}-outline`}
                  size={30}
                  color={Colors.textInverse}
                  style={{opacity:activeIndexNav === item.index ? 0: 1}}
                />
              ) : (
                <MaterialCommunityIcons
                  name={item.icon}
                  size={30}
                  color={Colors.textInverse}
                  style={{opacity:activeIndexNav === item.index ? 0: 1}}
                />
              )}
            </View>

            <Text style={[styles.navButtonText, activeIndexNav === item.index && styles.activeNavButtonText]}>
              {item.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 2,
    width: '85%',
    alignSelf: 'center'
  },

  profileButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 10
  },
  headerLogin: {
    color: Colors.primary,
    fontSize: 22,
    marginLeft: 12
  },

  content: { flex: 1 },

  navbar: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingHorizontal: 15,
    width: '100%',
    backgroundColor: Colors.primary,
    borderTopWidth: 1,
    borderTopColor: Colors.primaryLight,
  },

  navButton: {
    alignItems: 'center',
    width: '25%',
    paddingVertical: 10,
    borderRadius: 15
  },

  navButtonText: {
    color: Colors.textInverse,
    fontSize: 18,
    marginTop: 5,
    fontFamily: Fonts.title.regular
  },

  activeNavButtonText: {
    color: Colors.secondary,
    fontSize: 19,
    fontFamily: Fonts.title.bold
  },

  modalContainer: { flex: 1, padding: 20, backgroundColor: '#f5f5f5' },

  modalContent: { flex: 1, justifyContent: 'center', alignItems: 'center' },

  modalTitle: { fontSize: 24, fontWeight: 'bold', marginBottom: 20 },



  closeButton: { marginTop: 20, backgroundColor: '#1E90FF', padding: 10, borderRadius: 10 },

  closeButtonText: { color: '#fff', fontWeight: 'bold' },

  pageContainer: { padding: 20, width },

  iconCircle: {
    width: CIRCLE_BTN_DIAM,
    height: CIRCLE_BTN_DIAM,
    borderRadius: CIRCLE_BTN_DIAM,
    backgroundColor: Colors.secondary,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'absolute',
    borderColor: Colors.primary,
    borderWidth: 5
  },
  rightRow:{
    flexDirection: 'row',
    alignItems: 'center'
  },

ressourceContainer: {
  flexDirection: 'row',
  alignItems: 'center',
  justifyContent: 'flex-end',
  borderRadius: 10,
  minWidth: '30%',
  marginRight: 10,
  paddingVertical: 2,
  paddingHorizontal: 12,
  backgroundColor: Colors.backgroundDarker
},

goldIcon: {
  width: 45,
  height: 45,
  resizeMode: 'contain',
  position: 'absolute',
  left: -15
},
dicoIcon: {
  width: 45,
  height: 45,
  resizeMode: 'contain',
  position: 'absolute',
  left: -15
}
,
ressourceText: {
  marginLeft: 8,
  fontSize: 20,
  color: Colors.text,
  fontFamily: Fonts.title.light
},
  headerLeft: {
    flexDirection: 'row'
  }

});

