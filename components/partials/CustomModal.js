import React from 'react';
import { Modal, View, TouchableOpacity, Dimensions, StyleSheet, StatusBar } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../colors';

const { width, height } = Dimensions.get('window');

const CustomModal = ({ visible, setVisible, content, style }) => {
  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={() => setVisible(false)}
      statusBarTranslucent={true} // important pour couvrir le StatusBar
    >
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContent,style]}>
          <TouchableOpacity style={styles.btnClose} onPress={() => setVisible(false)}>
            <Ionicons name="close-outline" size={26} color={Colors.textLight} />
          </TouchableOpacity>
          {content}
        </View>
      </View>
    </Modal>
  );
};

export default CustomModal;

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    paddingTop: StatusBar.currentHeight || 20, // décale le contenu sous le StatusBar
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: Colors.backgroundDark,
    borderRadius: 20,
    padding: 20,
    position: 'relative',
  },
  btnClose: {
    position: 'absolute',
    top: 10,
    right: 10,
    zIndex: 10,
  },
});
