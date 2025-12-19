from sqlalchemy.orm import Session, joinedload
from datetime import datetime, timedelta, timezone
from services.themes import get_random_theme
from services import similarity as similarity_service
from database.models import Game, User, GamePlayer, Attempt
import string, random, asyncio
from sqlalchemy import desc, or_
from utils.xp import xp_to_next_level

from utils import serializers

queue_games = {}
CHARS = string.ascii_uppercase + string.digits
ROOM_CODE_LENGTH = 5
MAX_TRIES = 10

def get_game(db: Session, game_id: int) -> Game:
    game = db.query(Game).filter(Game.id == game_id).first()
    if not game:
        raise ValueError("Partie introuvable")
    return game

def create_private_game(db: Session, host_id: int) -> Game:
    # Créer la partie
    game = Game(host_id=host_id, type_partie="private", statut="en_attente", room_code=generate_unique_room_code(db))
    db.add(game)
    db.flush()
    db.add(GamePlayer(game_id=game.id, user_id=host_id, role="host", statut="en_cours"))

    db.commit()
    db.refresh(game)
    return game

def join_room(db: Session, user_id: int, room_code: str) -> Game:
    game = db.query(Game).filter(Game.room_code == room_code).first()
    if not game:
        raise ValueError("Partie introuvable")
    db.add(GamePlayer(game_id=game.id, user_id=user_id, role="guest", statut="en_cours"))
    db.flush()

    db.commit()
    db.refresh(game)
    return game

def quit_room(db: Session, user_id: int, room_code: str) -> Game:
    # Récupère la partie
    game = db.query(Game).filter(Game.room_code == room_code).first()
    if not game:
        raise ValueError("Partie introuvable")
    
    # Cherche le joueur dans la partie
    game_player = db.query(GamePlayer).filter(
        GamePlayer.game_id == game.id,
        GamePlayer.user_id == user_id
    ).first()

    if not game_player:
        raise ValueError("Le joueur n'est pas dans cette partie")
    
    # Supprime le joueur
    db.delete(game_player)
    db.flush()

    db.commit()
    db.refresh(game)
    return game


def generate_unique_room_code(db: Session) -> str:
    for _ in range(MAX_TRIES):
        code = ''.join(random.choices(CHARS, k=ROOM_CODE_LENGTH))
        exists = db.query(Game).filter(Game.room_code == code).first()
        if not exists:
            return code
    raise Exception("Impossible de générer un code de room unique après plusieurs tentatives")


def reserve_game(db: Session, user_ids, type_partie: str | None = None) -> Game:
    # Créer la partie
    game = Game(host_id=user_ids[0], type_partie=type_partie, statut="en_attente")
    db.add(game)
    db.flush()
    for user_id in user_ids:
        db.add(GamePlayer(game_id=game.id, user_id=user_id, role="guest", statut="en_cours"))

    db.commit()
    db.refresh(game)
    init_queue_for_game(game)
    return game

def init_queue_for_game(game: Game):
    nb_players = len(game.players)
    queue_games[game.id] = {
        "ready_players": 0,
        "nb_players": nb_players
    }

async def player_ready(db, manager, messagerie, game_id: int, user_id: int):
    state = queue_games.get(game_id)
    if not state:
        return {"status": "error", "detail": "Match non disponible ou déjà lancé"}

    # Marque le joueur comme ready
    state["ready_players"] = state["ready_players"]+1

    # Si tous les players sont ready
    if state["ready_players"] == state["nb_players"]:
        del queue_games[game_id]
        game = db.query(Game).filter(Game.id == game_id).first()
        start_game(db, game,manager,messagerie)

        return {"status": "started", "game":game}

    return {"status": "waiting", "game_id": game_id}

def cancel_game(db: Session, game_id: int) -> Game:
    game = db.query(Game).filter(Game.id == game_id).first()
    if not game:
        raise ValueError("Partie introuvable")

    # Met à jour le statut de la partie
    game.statut = "annule"

    # Met à jour UNIQUEMENT les players "en_cours" pour les marquer "annule"
    db.query(GamePlayer).filter(
        GamePlayer.game_id == game_id,
        GamePlayer.statut == "en_cours"  # Utilisez une virgule pour séparer les conditions
    ).update(
        {GamePlayer.statut: "annule"},
        synchronize_session=False
    )

    db.commit()
    db.refresh(game)
    return game


def start_game(db: Session, game: Game, manager, messagerie) -> Game:
    game.statut = "start"
    game.word = get_random_theme()
    game.date_start = datetime.now(timezone.utc)
    asyncio.create_task(gameTimer(db, manager, messagerie, game.id))
    db.commit()
    db.refresh(game)
    return game



def invite_player(db: Session, game_id: int, user_id: int) -> GamePlayer:
    game = db.query(Game).filter(Game.id == game_id).first()
    if not game:
        raise ValueError("Partie introuvable")

    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise ValueError("Utilisateur introuvable")

    # Vérifie si l'utilisateur est déjà invité
    existing = db.query(GamePlayer).filter(
        GamePlayer.game_id == game_id,
        GamePlayer.user_id == user_id
    ).first()

    if existing:
        if existing.statut == "refuse" or existing.statut == "exit":
            # On repasse le statut en "en_attente" si l'invitation avait été refusée
            existing.statut = "en_attente"
            db.commit()
            db.refresh(existing)
            return existing
        else:
            raise ValueError("Utilisateur déjà invité à cette partie")

    # Création d'une nouvelle invitation
    game_player = GamePlayer(
        game_id=game_id,
        user_id=user_id,
        role="guest",
        statut="en_attente"
    )
    db.add(game_player)
    db.commit()
    db.refresh(game_player)
    return game_player


def get_players_from_game(db: Session, game_id: int):
    """
    Retourne la liste des GamePlayer d'une partie
    avec les objets User déjà chargés.
    """
    players = (
        db.query(GamePlayer)
        .options(joinedload(GamePlayer.user))  # charge la relation user
        .filter(GamePlayer.game_id == game_id)
        .all()
    )
    return players

def change_invitation_state(db: Session, game_player_id: int, state: str):
    gamePlayer = db.query(GamePlayer).filter(GamePlayer.id == game_player_id).first()
    if not gamePlayer :
        raise ValueError("Invitation expirée")
    gamePlayer.statut = state
    db.commit()
    db.refresh(gamePlayer)
    result = {
        "game": gamePlayer.game,
        "gamePlayer": gamePlayer
    }
    return result

def setWinner(db, game, game_player_id: int):
    # Vérifie que ce joueur appartient bien à cette partie
    gp = next((p for p in game.players if p.id == game_player_id), None)
    if gp is None:
        raise ValueError("Ce joueur ne participe pas à cette partie")

    # On set le gagnant via le user_id du joueur
    game.winner_user_id = gp.user_id

    db.add(game)
    db.commit()
    db.refresh(game)

    return game


async def finishGame(db: Session, manager, messagerie, game: Game):
    # On marque la partie comme terminée
    game.statut = "finish"
    db.commit()
    db.refresh(game)

    # Filtrer les joueurs réels (non bot)
    real_players = [g for g in game.players if not g.user.is_bot]
    stats_change = None

    # S’il y a exactement deux joueurs réels, on peut faire un update Elo
    if game.type_partie == 'public':
        gp_a, gp_b = real_players
        user_a = gp_a.user
        user_b = gp_b.user

        if game.winner_user_id:
            if gp_a.user_id == game.winner_user_id:
                result_a = 1.0
            elif gp_b.user_id == game.winner_user_id:
                result_a = 0.0
        else:
            result_a = 0.5

        stats_change = update_stats(db, user_a, user_b, result_a)

    await messagerie.gameOverMessage(db, manager, game, stats_change)
    return game

def update_stats(db, user_a, user_b, result_a: float):
    """
    Met à jour :
      - ELO
      - XP avec contrôle des niveaux
      - GOLD
    Retourne un dict structuré par id de joueur.
    """

    #### 1. Elo
    elo_results = update_elo(db, user_a, user_b, result_a)

    #### 2. Gains d'XP et Money (tu pourras ajuster les valeurs)
    if result_a == 1:        # A win
        xp_a, money_a = 50, 20
        xp_b, money_b = 20, 5
    elif result_a == 0:      # A lose
        xp_a, money_a = 20, 5
        xp_b, money_b = 50, 20
    else:                    # Tie
        xp_a, money_a = 30, 10
        xp_b, money_b = 30, 10

    #### 3. Application XP + Level
    old_level_a = user_a.level
    old_level_b = user_b.level

    apply_xp(user_a, xp_a)
    apply_xp(user_b, xp_b)

    #### 4. Money
    user_a.money += money_a
    user_b.money += money_b

    db.commit()
    db.refresh(user_a)
    db.refresh(user_b)

    #### 5. Structuration du retour
    return {
        user_a.id: {
            **elo_results[user_a.id],
            "gainXp": xp_a,
            "gainMoney": money_a,
            "levelUp":user_a.level - old_level_a if user_a.level > old_level_a else False,
            "resultGame": "win" if result_a == 1 else "loose" if result_a == 0 else "tie"
        },
        user_b.id: {
            **elo_results[user_b.id],
            "gainXp": xp_b,
            "gainMoney": money_b,
            "levelUp": user_b.level - old_level_b if user_b.level > old_level_b else False,
            "resultGame": "loose" if result_a == 1 else "win" if result_a == 0 else "tie"
        }
    }




def update_elo(db, user_a, user_b, result_a: float, K=32):
    """
    result_a = 1 si A gagne, 0 si A perd, 0.5 si égalité
    """
    if result_a == 0.5:
        gain_a = 0
        gain_b = 0
    else:
        ra = user_a.dico
        rb = user_b.dico

        # Probabilités de victoire selon le Elo
        expected_a = 1 / (1 + 10 ** ((rb - ra) / 400))
        expected_b = 1 - expected_a

        # Mise à jour
        new_ra = ra + K * (result_a - expected_a)
        new_rb = rb + K * ((1 - result_a) - expected_b)

        # Arrondis
        new_ra = int(round(new_ra))
        new_rb = int(round(new_rb))

        # Application aux joueurs avec min à 0
        final_ra = max(0, new_ra)
        final_rb = max(0, new_rb)

        # Gains/pertes corrects
        gain_a = final_ra - ra
        gain_b = final_rb - rb

        user_a.dico = final_ra
        user_b.dico = final_rb

        db.commit()
        db.refresh(user_a)
        db.refresh(user_b)

    # Résultats structurés
    return {
        user_a.id: {
            "gainDico": gain_a
        },
        user_b.id: {
            "gainDico": gain_b
        }
    }
    
def apply_xp(user, gain_xp):
    """
    Ajoute de l'XP au joueur sans dépasser le niveau suivant.
    Gère les level-up multiples si le gain est très élevé.
    """
    while gain_xp > 0:
        needed = xp_to_next_level(user.level)

        # XP restante avant passage au lvl suivant
        missing = needed - user.xp

        if gain_xp < missing:
            # Pas de level-up
            user.xp += gain_xp
            gain_xp = 0
        else:
            # Le joueur monte d’un niveau
            user.level += 1
            gain_xp -= missing
            user.xp = 0  # XP remise à zéro pour le niveau suivant


def get_all_attempts_for_game(db, game: Game):
    results = []
    for joueur in game.players:
        attempts = (
            db.query(Attempt)
            .filter(Attempt.game_player_id == joueur.id)
            .order_by(Attempt.timestamp.asc())
            .all()
        )

        results.append({
            "player": {
                "id": joueur.id,
                "user": {
                    "id": joueur.user.id,
                    "login": joueur.user.login,
                    "tag": joueur.user.tag
                }
            },
            "attempts": [serializers.serialize_attempt(a) for a in attempts]
        })

    return results

async def gameTimer(db, manager, messagerie, game_id):
    hint_start_delay = 2*60+30
    hint_interval = 30
    end_delay = 5*60

    await asyncio.sleep(hint_start_delay)
    start_time = datetime.now(timezone.utc)

    game = db.query(Game).filter(Game.id == game_id).first()
    if not game:
        return

    # 1️⃣ Créer le bot player pour cette partie
    bot_user = db.query(User).filter(User.id == 1).first()
    bot_player = GamePlayer(
        game_id=game.id,
        user_id=bot_user.id,
        role="bot",
        statut="en_cours"
    )
    db.add(bot_player)
    db.commit()
    db.refresh(bot_player)

    hint_index = 0
    nb_hints = 10
    hints = similarity_service.get_best_hints(game.word,nb_hints)

    # 2️⃣ Boucle de génération d'indices et tentatives
    while True:
        game = db.query(Game).filter(Game.id == game_id).first()
        if not game or game.statut == "finish":
            return

        elapsed = (datetime.now(timezone.utc) - start_time).total_seconds()
        if elapsed >= (end_delay - hint_start_delay):
            break
        if hint_index < nb_hints:
            hint_word = hints[hint_index]
            if hint_word:
                similarity_service.addAttempt(db, bot_player.id, hint_word["word"], hint_word["score"])
                hint_index += 1
                await messagerie.updateAttemptsPlayers(manager,db,game)
        await asyncio.sleep(hint_interval)

        game = db.query(Game).filter(Game.id == game_id).first()
        if game:
            db.refresh(game)  # <- indispensable si d'autres process modifient la partie
            if game.statut != "finish":
                await finishGame(db, manager, messagerie, game)
        

        
def get_current_game_for_user(db: Session, user_id: int) -> Game | None:
    """
    Retourne la partie 'en cours' pour un utilisateur donné.
    Une partie est considérée 'en cours' si :
      - son statut est 'start'
      - et le joueur a un GamePlayer avec statut 'en_cours'
    """
    game_player = (
        db.query(GamePlayer)
        .join(Game)
        .filter(
            GamePlayer.user_id == user_id,
            GamePlayer.statut == "en_cours",
            or_(Game.statut == "start", Game.statut == "en_attente")
        )
        .first()
    )

    if not game_player:
        return None

    # Charge la game complète
    game = db.query(Game).filter(Game.id == game_player.game_id).first()
    attemps = getAttempsData(db, game)
    return {"game":game, "attempts":attemps}

def getAttempsData(db, game: Game):
    players = game.players
    # Récupération de toutes les attempts de la partie
    attempts = (
        db.query(Attempt)
        .join(Attempt.game_player)          # JOIN game_player
        .filter(GamePlayer.game_id == game.id)
        .order_by(desc(Attempt.score))
        .all()
    )
    attemptsData = {}
    
    for p in players :
        user = db.query(User).filter(User.id == p.user_id).first()
        if not user:
            return None
        attemptsData[p.user_id] = {"user":serializers.serialize_user(user),"attempts":[]}
        
    for a in attempts:
        attemptsData[a.game_player.user_id]["attempts"].append(serializers.serialize_attempt(a))
        
    return attemptsData