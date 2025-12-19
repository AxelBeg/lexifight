from typing import Optional
from sqlalchemy.orm import Session, joinedload, aliased
from sqlalchemy import and_
from database.models import Icon
from database.models import User
from database.models import UserIcon
from utils import serializers

def get_icons_shop(db: Session, userId: int):
    icons = db.query(Icon).filter(Icon.name_img != "bot.png").order_by(Icon.price).all()
    user_icons = db.query(UserIcon).filter(UserIcon.user_id == userId).all()

    owned_ids = {ui.icon_id for ui in user_icons}
    equipped_ids = {ui.icon_id for ui in user_icons if ui.is_equipped}

    result = []

    for icon in icons:
        state = "not_owned"
        if icon.id in owned_ids:
            state = "equipped" if icon.id in equipped_ids else "owned"

        item = serializers.serialize_icon(icon)
        item["state"] = state
        result.append(item)

    return result

def add_free_icons(db: Session, userId: int):
    user = db.query(User).filter(User.id == userId).first()
    if not user:
        raise ValueError("User introuvable")

    # Récupère toutes les icônes gratuites
    free_icons = db.query(Icon).filter(Icon.price == 0).all()

    # Vérifie si l'utilisateur a déjà une icône équipée
    equipped_icon = (
        db.query(UserIcon)
        .filter(UserIcon.user_id == userId, UserIcon.is_equipped == True)
        .first()
    )

    for idx, icon in enumerate(free_icons):
        # Vérifie si l'utilisateur possède déjà cette icône
        exists = (
            db.query(UserIcon)
            .filter(UserIcon.user_id == userId, UserIcon.icon_id == icon.id)
            .first()
        )
        if exists:
            continue  # passe si déjà possédé

        user_icon = UserIcon(user=user, icon=icon)

        # Si aucune icône équipée, équipe la première gratuite
        if not equipped_icon and icon.name_img == "init.png":
            user_icon.is_equipped = True

        db.add(user_icon)

    db.commit()  # valide toutes les modifications
    
def equipIcon(db: Session, user_id: int, item_id: int):
    # Vérifier que l'icône existe
    icon = db.query(Icon).filter(Icon.id == item_id).first()
    if not icon:
        raise FileNotFoundError(f"Icon {item_id} introuvable")

    # Vérifier que l'utilisateur possède l'icône
    user_icon = db.query(UserIcon).filter(
        UserIcon.user_id == user_id,
        UserIcon.icon_id == item_id
    ).first()
    if not user_icon:
        raise ValueError("L'utilisateur ne possède pas cette icône")

    # Déséquipe toutes les autres icônes de l'utilisateur
    db.query(UserIcon).filter(UserIcon.user_id == user_id, UserIcon.is_equipped == True)\
        .update({UserIcon.is_equipped: False})

    # Équipe la nouvelle icône
    user_icon.is_equipped = True
    db.commit()

    return {"shop":get_icons_shop(db,user_id),"equip":serializers.serialize_icon(icon)}

def buyIcon(db: Session, user_id: int, item_id: int):
    # Récupérer l'icône
    icon = db.query(Icon).filter(Icon.id == item_id).first()
    if not icon:
        raise FileNotFoundError(f"Icon {item_id} introuvable")

    # Récupérer l'utilisateur
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise FileNotFoundError(f"Utilisateur {user_id} introuvable")

    # Vérifier que l'utilisateur a assez d'argent
    if user.money < icon.price:
        raise ValueError("Fonds insuffisants pour acheter cette icône")

    # Vérifier si l'utilisateur possède déjà l'icône
    user_icon = db.query(UserIcon).filter(
        UserIcon.user_id == user_id,
        UserIcon.icon_id == item_id
    ).first()

    if user_icon:
        # Si déjà possédé, on peut juste l'équiper
        user_icon.is_equipped = True
    else:
        # Sinon, créer un nouveau UserIcon et l'équiper
        user_icon = UserIcon(
            user_id=user_id,
            icon_id=item_id,
            is_equipped=True
        )
        db.add(user_icon)

    # Déséquiper toutes les autres icônes de l'utilisateur
    db.query(UserIcon).filter(
        UserIcon.user_id == user_id,
        UserIcon.icon_id != item_id,
        UserIcon.is_equipped == True
    ).update({UserIcon.is_equipped: False}, synchronize_session=False)

    # Soustraire le prix de l'icône au solde de l'utilisateur
    user.money -= icon.price

    db.commit()

    return {"shop": get_icons_shop(db, user_id), "equip": serializers.serialize_icon(icon)}

    
    