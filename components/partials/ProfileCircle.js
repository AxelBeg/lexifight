import React, { useState } from 'react';
import { View, StyleSheet, Text, Image, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import ProfileModal from './ProfileModal'; 
import { Colors } from '../../colors';
import { Fonts } from '../../fonts';

export default function ProfileCircle({ user, sizeIcon, iconsURL, modalProfile = false, apiUrl, showLevel = true}) {
  const [modalVisible, setModalVisible] = useState(false);

  const Wrapper = modalProfile ? TouchableOpacity : View;

  return (
    <>
      <Wrapper
        style={styles.container}
        onPress={modalProfile ? () => setModalVisible(true) : undefined}
      >
        {user.icon ? (
          <Image
            source={{ uri: iconsURL + user.icon.name_img }}
            style={{ width: sizeIcon, height: sizeIcon, borderRadius: 100, borderWidth: 1}}
          />
        ) : (
          <Ionicons name="person-circle" size={sizeIcon} color={Colors.primary} />
        )}
        {showLevel && (
          <View
            style={{
              position: 'absolute',
              bottom: -sizeIcon / 20,
              right: -sizeIcon / 20,
              width: sizeIcon / 3,
              height: sizeIcon / 3,
              aspectRatio: 1,
              borderRadius: 50,
              backgroundColor: Colors.backgroundLight,
              borderWidth: 2,
              borderColor: Colors.background,
              justifyContent: 'center',
              alignItems: 'center'
            }}
          >
            <Text style={{ fontSize: sizeIcon / 6,color: Colors.text,fontFamily: Fonts.title.bold }}>
              {user.level}
            </Text>
          </View>
        )}
      </Wrapper>

      {modalProfile && (
        <ProfileModal
          visibility={modalVisible}
          setVisibility={setModalVisible}
          user={user}
          iconsURL={iconsURL}
          apiUrl={apiUrl}
        />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'relative'
  }
});
