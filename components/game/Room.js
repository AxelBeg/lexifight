import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Dimensions, TouchableOpacity, ScrollView, FlatList, Modal } from 'react-native';
import { Colors } from '../../colors';
import ProfileCircle from '../partials/ProfileCircle';
import AutoResizeText from '../partials/AutoResizeText';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import axios from 'axios';
import CustomModal from '../partials/CustomModal';
import { Fonts } from '../../fonts';

const { width, height } = Dimensions.get('window');

export default function Room({ user, game, iconsURL, apiURL, setQueueState, setGame, gameLoading, friends}) {
    const isHost = game ? user.id === game.host.id : null;
    const [modalVisible, setModalVisible] = useState(false);

    const onlineFriends = friends.filter(f => f.connected);
    
    

    const cancelRoom = async () => {
        try { await axios.post(`${apiURL}/game/cancel/${game.id}`); } 
        catch (error) { console.error("Erreur cancelRoom:", error); }
    }

    const quitRoom = async () => {
        try {
            await axios.post(`${apiURL}/game/quitRoom`, {
                userID: user.id,
                roomCode: game.room_code
            });
            setGame(null);
            setQueueState("cancel");
        } catch (error) { console.error("Erreur quitRoom:", error); }
    }

    const launchGame = () => { axios.post(`${apiURL}/game/startRoom/${game.id}`); }

    const openInviteModal = () => {
        setModalVisible(true);
    }

    const inviteFriend = async (friendId) => {
        try {
            await axios.post(`${apiURL}/game/inviteRoom`, {
                game_id: game.id,
                user_id: friendId
            });
            console.log("Invitation envoyée à", friendId);
            setModalVisible(false);
        } catch (error) {
            console.error("Erreur invitation:", error);
        }
    }

    useEffect(() => {
        if (gameLoading?.id) {
        const timer = setTimeout(() => {
            axios.post(`${apiURL}/game/join/${gameLoading.id}/${user.id}`);
        }, 5000);
        return () => clearTimeout(timer);
        }
    }, [gameLoading]);

    return (
        <View style={styles.container}>
            {game && (
                <>
                    <Text style={styles.title}>Partie privée</Text>

                    <ScrollView style={styles.playersList} contentContainerStyle={{ paddingVertical: 10 }}>
                        {game.players.map((playerObj) => (
                            <View key={playerObj.id} style={[styles.playerRow,playerObj.user.id !== user.id && !playerObj.user.connected && {opacity:0.5}]}>
                                <ProfileCircle user={playerObj.user} iconsURL={iconsURL} sizeIcon={width * 0.15} />
                                <AutoResizeText
                                    text={playerObj.user.login}
                                    style={styles.playerTxt}
                                    maxWidth={width * 0.5}
                                    heightContainer={40}
                                />
                                {playerObj.role === 'host' && <Text style={styles.hostLabel}>Hôte</Text>}
                            </View>
                        ))}
                    </ScrollView>

                    {isHost && (
                        <TouchableOpacity style={[styles.btn, styles.secondaryBtn]} onPress={openInviteModal}>
                            <Text style={styles.secondaryBtnTxt}>Inviter un ami</Text>
                        </TouchableOpacity>
                    )}

                    <View style={styles.buttonsRow}>
                        {isHost && (
                            <TouchableOpacity style={[styles.btn, styles.primaryBtn]} onPress={launchGame}>
                                <Text style={styles.btnText}>Lancer la partie</Text>
                            </TouchableOpacity>
                        )}
                        <TouchableOpacity style={[styles.btn, styles.secondaryBtn]} onPress={isHost ? cancelRoom : quitRoom}>
                            <Text style={styles.secondaryBtnTxt}>Annuler</Text>
                        </TouchableOpacity>
                    </View>
                    <CustomModal visible={modalVisible} setVisible={setModalVisible} style={styles.modalContent} content={
                        <>
                        <Text style={styles.modalTitle}>Inviter un ami</Text>
                                {onlineFriends.length > 0 ? (
                                <FlatList
                                    data={friends}
                                    keyExtractor={item => item.id.toString()}
                                    renderItem={({ item }) => (
                                        item.connected && (
                                            <View style={styles.amiRow} onPress={() => inviteFriend(item.id)}>
                                                <View style={{flexDirection: 'row',alignItems: 'center', width: '80%'}}>
                                                    <ProfileCircle user={item} iconsURL={iconsURL} sizeIcon={width * 0.1} />
                                                    <Text style={styles.playerTxt}>{item.login}</Text>
                                                </View>
                                                <TouchableOpacity style={styles.btnInvite} onPress={() => inviteFriend(item.id)}>
                                                    <Ionicons name="person-add" size={24} color="white" />
                                                </TouchableOpacity>
                                            </View>
                                        )
                                    )}
                                    style={{ maxHeight: height * 0.5 }}
                                />
                                ) : (
                                    <Text style={{ textAlign: 'center', marginVertical: 20, fontFamily: Fonts.title.light }}>Aucun ami en ligne</Text>
                                )}
                        </>
                        }
                    >

                    </CustomModal>
                </>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.background, padding: 20 },
    title: { fontSize: 26, color: Colors.primary, marginBottom: 20, textAlign: 'center',fontFamily: Fonts.title.bold},
    playersList: { maxHeight: height * 0.4, alignSelf: 'center', width: '90%'},
    playerRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 15 },
    playerTxt: { color: Colors.text, marginLeft: 10, fontSize: 22, fontFamily: Fonts.title.regular},
    hostLabel: { marginLeft: 10, color: Colors.primary, fontFamily: Fonts.title.bold },
    buttonsRow: { flexDirection: 'row', justifyContent: 'center', marginTop: 10, gap: 10 },
    btn: { paddingVertical: 12, paddingHorizontal: 25, borderRadius: 30, alignItems: 'center', marginHorizontal: 5 },
    primaryBtn: { backgroundColor: Colors.primary },
    secondaryBtn: { backgroundColor: Colors.backgroundDark },
    btnText: { color: Colors.textInverse, fontSize: 16, fontFamily: Fonts.title.bold},
    amiRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 5, justifyContent:'space-around'},
    secondaryBtnTxt: { color: Colors.text, fontSize: 16, fontFamily: Fonts.title.regular},
    modalContent: { width: '80%'},
    modalTitle: { fontSize: 22, color: Colors.primary, marginBottom: 15, textAlign: 'center',fontFamily: Fonts.title.bold},
    btnInvite: { backgroundColor: Colors.backgroundLight, padding : 5, borderRadius: 5},

    
});
