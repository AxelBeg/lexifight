import React from 'react';
import { View, Text, StyleSheet, FlatList, Image, TouchableOpacity, ScrollView } from 'react-native';
import { Colors } from '../../colors';
import axios from 'axios';
import { Fonts } from '../../fonts';

export default function Shop({ user, icons, iconsURL, apiUrl, setUser, setIcons, showToast}) {

  const onBuy = async (item) => {
    if (user.money >= item.price) {
      try {
        const response = await axios.post(`${apiUrl}/icon/buy`, {
          user_id: user.id,
          item_id: item.id
        });

        const { shop, equip } = response.data;

        setUser(prev => ({ ...prev, money: prev.money - item.price, icon: equip }));
        setIcons(shop);

      } catch (error) {
        if (error.response) showToast(error.response.data.detail);
        else showToast("Erreur lors de l'achat");
      }
    } else {
      showToast("Vous n'avez pas assez d'argent pour cet objet");
    }
  };

  const onEquip = async (itemID) => {
    try {
      const response = await axios.post(`${apiUrl}/icon/equip`, {
        user_id: user.id,
        item_id: itemID,
      });

      const { shop, equip } = response.data;

      if (shop) setIcons(shop);
      if (equip) setUser(prev => ({ ...prev, icon: equip }));

    } catch (error) {
      console.error("Erreur lors de l'équipement :", error.response?.data || error.message);
    }
  };

  const buyBonus = (item) => {
    if (item.type === 'ad') {
      // Ajouter les golds au user localement
      setUser(prev => ({ ...prev, money: prev.money + item.gold }));
      showToast(`Vous avez gagné ${item.gold} gold en regardant une pub !`);

      // Ici tu pourrais appeler ton backend si tu veux sauvegarder le gain
      // axios.post(`${apiUrl}/user/add_gold`, { user_id: user.id, amount: item.gold })
      //      .then(...).catch(...);
    } else {
      showToast("Cette offre n'est pas encore disponible.");
    }
  };


  const renderIcon = ({ item }) => {
    const img = iconsURL + item.name_img;

    let action = null;
    let iconStyle = [styles.iconImage];
    let containerStyle = [styles.iconContainer];

    if (item.state === "not_owned") {
      iconStyle.push({ opacity: 0.4 });
      action = (
        <TouchableOpacity style={styles.buyBtn} onPress={() => onBuy(item)}>
          <Text style={styles.buyTxt}>{item.price}</Text>
          <Image style={styles.coinImg} source={require("../../assets/coin.png")} />
        </TouchableOpacity>
      );
    } else if (item.state === "owned") {
      containerStyle.push({ borderWidth: 2, borderColor: Colors.primary });
      action = (
        <TouchableOpacity style={styles.equipBtn} onPress={() => onEquip(item.id)}>
          <Text style={styles.equipTxt}>Équiper</Text>
        </TouchableOpacity>
      );
    } else if (item.state === "equipped") {
      containerStyle.push({ borderWidth: 3, borderColor: Colors.secondary });
      action = (
        <View style={styles.equippedBadge}>
          <Text style={styles.equippedTxt}>Équipé</Text>
        </View>
      );
    }

    return (
      <View style={containerStyle}>
        <View style={[styles.iconImageContainer,{marginBottom: 8}]}>
          <Image source={{ uri: img }} style={iconStyle} resizeMode="contain" />
        </View>
        {action}
      </View>
    );
  };

  const renderBonus = () => {
    const bonusOffers = [
      { id: 'ad', title: 'Regarder une pub', gold: 50, type: 'ad' },
      { id: '0.99', title: 'Offre 0,99€', gold: 500, type: 'purchase', price: 0.99 },
      { id: '4.99', title: 'Offre 4,99€', gold: 5000, type: 'purchase', price: 4.99 },
    ];

    return bonusOffers.map((item) => (
      <View key={item.id} style={styles.iconContainer}>
        <View style={styles.iconImageContainer}>
          <Image source={require("../../assets/coin.png")} style={styles.iconImage} resizeMode="contain" />
        </View>
        <View style={styles.valueContainer}>
          <Text style={styles.valueTxt}>X {item.gold}</Text>

        </View>
        {item.type === 'ad' ? (
          <TouchableOpacity style={styles.buyBtn} onPress={() => buyBonus(item)}>
            <Text style={styles.buyTxt}>Pub</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity style={styles.buyBtn} onPress={() => buyBonus(item)}>
            <Text style={styles.buyTxt}>{item.price}€</Text>
          </TouchableOpacity>
        )}
      </View>
    ));
  };

  return (
    <ScrollView style={styles.screenContainer} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
      <View style={styles.sectionTextContainer}>
        <Text style={styles.sectionText}>Icônes</Text>
      </View>
      <FlatList
        data={icons}
        renderItem={renderIcon}
        keyExtractor={(item) => item.id.toString()}
        numColumns={3}
        columnWrapperStyle={styles.row}
        scrollEnabled={false}
        contentContainerStyle={styles.listContainer}
        showsVerticalScrollIndicator={false}
      />

      <View style={styles.sectionTextContainer}>
        <Text style={styles.sectionText}>Bonus</Text>
      </View>
      <View style={styles.row}>
        {renderBonus()}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screenContainer: {
    flex: 1,
    padding: 16,
  },
  listContainer: {
    paddingBottom: 20,
  },
row: {
  flexDirection: 'row',
  flexWrap: 'wrap',
  justifyContent: 'flex-start', // aligne toujours à gauche
  marginBottom: 10,
  gap: '5%',
},

  iconContainer: {
    backgroundColor: Colors.backgroundLight,
    borderRadius: 10,
    width: '30%',
    alignItems: 'center',
    elevation: 3,
    marginBottom: 10,
    padding: 5,
  },
  iconImageContainer: {
    borderRadius: 10,
    width: '100%',
    aspectRatio: 1,
    justifyContent: 'center',
    alignItems: 'center'
  },
  iconImage: {
    width: '100%',
    height: '100%',
    borderRadius: 100
  },
  buyBtn: {
    flexDirection: 'row',
    backgroundColor: Colors.secondary,
    width: '90%',
    paddingVertical: 4,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  buyTxt: {
    color: Colors.text,
    fontFamily: Fonts.title.regular,
    fontSize: 18,
  },
  coinImg: {
    width: 22,
    height: 22,
  },
  equipBtn: {
    backgroundColor: Colors.primary,
    width: '90%',
    paddingVertical: 6,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  equipTxt: {
    color: Colors.textInverse,
    fontFamily: Fonts.title.regular,
    fontSize: 18,
  },
  equippedBadge: {
    backgroundColor: Colors.secondary,
    width: '90%',
    paddingVertical: 6,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  equippedTxt: {
    color: Colors.textInverse,
    fontFamily: Fonts.title.regular,
    fontSize: 18,
  },
  sectionTextContainer:{
    width: '80%',
    alignSelf: 'center',
    alignItems: 'center',
    marginBottom: 20,
    backgroundColor: Colors.text,
    borderRadius: 10,
    padding:2,
  },
  sectionText:{
    fontSize: 32,
    color: Colors.backgroundDark,
    fontFamily: Fonts.title.bold
  },
  scrollContent: {
    paddingBottom: 20,
  },
  valueContainer: {
    width: '80%',
    borderRadius: 10,
    alignItems:'center',
    marginBottom: 10
  },
  valueTxt: {fontSize: 18, fontFamily:Fonts.title.bold, color: Colors.text}
});
