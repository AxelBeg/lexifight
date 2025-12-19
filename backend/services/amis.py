from sqlalchemy.orm import Session
from sqlalchemy import or_, union
from datetime import datetime

from services.ws_manager import ConnectionManager
from database.models import Amis
from database.models import User
from database.models import FriendInvite
from fastapi import HTTPException

from utils import serializers

import secrets
import string




def creer_demande_ami(db: Session, user_id: int, user_2_id: int) -> Amis:
    if user_id == user_2_id:
        raise ValueError("Un utilisateur ne peut pas s'envoyer une demande à lui-même.")

    # Vérifie s'il existe déjà une demande en attente entre ces deux utilisateurs
    demande_existante = db.query(Amis).filter(
        or_(
            (Amis.user_id == user_id) & (Amis.user_2_id == user_2_id),
            (Amis.user_id == user_2_id) & (Amis.user_2_id == user_id)
        ),
        Amis.statut == "en_attente"
    ).first()

    if demande_existante:
        raise ValueError("Une demande d'ami est déjà en attente entre ces utilisateurs.")

    # Crée la nouvelle demande
    nouvelle_demande = Amis(
        user_id=user_id,
        user_2_id=user_2_id,
        statut="en_attente",
        date_demande=datetime.now()
    )

    db.add(nouvelle_demande)
    db.commit()
    db.refresh(nouvelle_demande)

    return nouvelle_demande

def modifier_statut_demande_ami(db: Session, demandeID: int, nouveau_statut: str) -> Amis:
    if nouveau_statut not in ["accepte", "refuse"]:
        raise ValueError("Statut invalide. Utilisez 'accepte' ou 'refuse'.")

    # Trouve la demande (dans les deux sens possibles)
    demande = db.query(Amis).filter(Amis.id == demandeID).first()

    if not demande:
        raise ValueError("Aucune demande d'ami en attente trouvée.")

    # Met à jour le statut
    demande.statut = nouveau_statut
    db.commit()
    db.refresh(demande)

    return demande

def get_amis_from_user(db: Session, user_id: int, manager: ConnectionManager) -> list[dict]:
    # Sous-requête pour les amis où user_id = user_id (donc user_2_id est l'ami)
    query1 = db.query(Amis.user_2_id.label("ami_id")).filter(
        Amis.user_id == user_id,
        Amis.statut == "accepte"
    )

    # Sous-requête pour les amis où user_2_id = user_id (donc user_id est l'ami)
    query2 = db.query(Amis.user_id.label("ami_id")).filter(
        Amis.user_2_id == user_id,
        Amis.statut == "accepte"
    )

    # Combine les deux requêtes
    amis_subquery = union(query1, query2).subquery()

    # Récupère les objets User
    amis = db.query(User).filter(
        User.id.in_(db.query(amis_subquery.c.ami_id))
    ).all()

    # Ajoute le champ connected
    response = [
        {
            **serializers.serialize_user(ami, manager),
            "connected": manager.is_connected(ami.id)
        }
        for ami in amis
    ]

    return response


def get_demandes_en_attente(db: Session, user_id: int) -> list[dict]:
    # On récupère les demandes en attente vers user_id
    demandes_query = db.query(Amis, User).join(
        User, User.id == Amis.user_id
    ).filter(
        Amis.user_2_id == user_id,
        Amis.statut == "en_attente"
    ).all()

    # On construit la liste avec le demandeId correspondant à l'ID de la table Amis
    demandes = [
        {
            "user": serializers.serialize_user(user),
            "demandeId": amis.id
        }
        for amis, user in demandes_query
    ]

    return demandes

def create_friend_invite(db: Session, inviter_user_id: int) -> dict:
    # Génère un code unique
    code = generate_unique_invite_code(db)

    # Crée l'objet en base
    invite = FriendInvite(
        code=code,
        inviter_user_id=inviter_user_id
    )

    db.add(invite)
    db.commit()
    db.refresh(invite)

    return {
        "code": invite.code,
        "inviter_user_id": invite.inviter_user_id,
        "created_at": invite.created_at
    }
    
def generate_unique_invite_code(db: Session, length=12):
    alphabet = string.ascii_letters + string.digits
    
    while True:
        code = ''.join(secrets.choice(alphabet) for _ in range(length))

        # Vérifie en base
        exists = db.query(FriendInvite).filter(FriendInvite.code == code).first()
        if not exists:
            return code
        
        
def add_friend_via_invite(db: Session, user_id: int, code: str):
    # Vérifie que l'utilisateur existe
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Cherche l'invitation
    invite = db.query(FriendInvite).filter(FriendInvite.code == code).first()
    if not invite:
        raise HTTPException(status_code=404, detail="Invitation invalide")
    
    if invite.used:
        raise HTTPException(status_code=400, detail="Invitation déjà utilisée")
    
    # Vérifie que l'amitié n'existe pas déjà
    existing = db.query(Amis).filter(
        ((Amis.user_id == user.id) & (Amis.user_2_id == invite.inviter_user_id)) |
        ((Amis.user_id == invite.inviter_user_id) & (Amis.user_2_id == user.id))
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail="Vous êtes déjà ami avec cette personne")
    
    if invite.inviter_user_id == user.id :
        raise HTTPException(status_code=400, detail="Vous ne pouvez pas ajouter cet ami")
    
    new_friend = Amis(
        user_id=invite.inviter_user_id,
        user_2_id=user.id,
        statut="en_attente"
    )
    db.add(new_friend)
    
    # Marque l'invitation comme utilisée
    invite.used = True
    db.commit()
    
    return new_friend
