import random
import uuid
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session
from database.models import Attempt, User, Game, GamePlayer
from utils import serializers

def register_guest(db: Session, login: str):
    if not login:
        login = "Invité"

    for _ in range(5):
        tag = f"{login}_{random.randint(1000, 9999)}"
        user = User(login=login, tag=tag, uuid=str(uuid.uuid4()))
        db.add(user)
        try:
            db.commit()
            db.refresh(user)
            print("USER",user.id)
            return user
        except IntegrityError:
            db.rollback()
    raise Exception("Impossible de générer un tag unique après plusieurs essais.")


def get_user(db: Session, user_id: int):
    """Récupère un joueur à partir de son ID"""
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        return None
    return user

def get_user_by_tag(db: Session, user_tag: str):
    """Récupère un joueur à partir de son ID"""
    user = db.query(User).filter(User.tag == user_tag).first()
    if not user:
        return None
    
    print("USER",user.id)
    return user

def get_invitation_en_attente(db: Session, user_id: int):
    """Récupère les invitations en cours pour un utilisateur."""
    invitations = (
        db.query(GamePlayer)
        .join(Game, GamePlayer.game_id == Game.id)  # <-- jointure explicite
        .filter(
            GamePlayer.user_id == user_id,
            GamePlayer.statut == "en_attente",
            Game.host_id != user_id,
            Game.statut == "en_attente"
        )
        .all()
    )
    return invitations

def xp_to_next_level(level):
    base_xp = 100
    exponent = 1.1
    return int(base_xp * (level ** exponent))

def get_stats(db: Session, user_id: int, manager):
    # Récupérer le user
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        return None

    # Parties terminées où le joueur a participé
    games = (
        db.query(Game)
        .join(GamePlayer)
        .filter(
            Game.statut == "finish",
            GamePlayer.user_id == user_id
        )
        .all()
    )
    games_played = len(games)
    
    games_win = [g for g in games if g.winner_user_id == user_id]

    
    win_rate = round(len(games_win) / len(games) * 100, 2) if len(games)>0 else None


    # Toutes les tentatives du joueur
    attempts = (
        db.query(Attempt)
        .join(GamePlayer)
        .filter(GamePlayer.user_id == user_id)
        .all()
    )
    attempts_total = len(attempts)
    attempts_per_game_avg = round(attempts_total / games_played, 2) if games_played else 0

    # Moyenne des scores des tentatives
    if attempts_total:
        attempt_score_avg = round(sum([a.score for a in attempts]) / attempts_total, 2)
    else:
        attempt_score_avg = 0
    

    # Retourne un dictionnaire prêt à renvoyer côté API
    return {
        "user": serializers.serialize_user(user, manager),
        "games_played": games_played,
        "win_rate": win_rate,
        "attempts_total": attempts_total,
        "attempts_per_game_avg": attempts_per_game_avg,
        "attempt_score_avg": attempt_score_avg
    }
