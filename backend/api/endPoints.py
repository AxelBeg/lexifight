from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy.orm import Session
from database.models import Game
from database.models import User
from services.similarity import addAttempt, calculate_similarity
from services import themes as themes_service
from services import amis as amis_service
from services import users as users_service
from services import games as games_service
from database.database import get_db
from pydantic import BaseModel
from services.ws_messages import Messagerie
from services import queue as queue_service
from services import icons as icons_service
from api.auth import jwt_handler
from services.ws_manager import manager
from utils.serializers import (
    serialize_attempt,
    serialize_game,
    serialize_user
)

router = APIRouter()
messagerie = Messagerie()

# =========================
# USER / AUTH
# =========================

class RefreshPayload(BaseModel):
    uuid: str 

@router.post("/auth/refresh")
def refresh(payload: RefreshPayload, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.uuid == payload.uuid).first()

    if not user:
        raise HTTPException(status_code=401)

    token = jwt_handler.create_access_token({"user_id": user.id})
    return { "access_token": token }

class RegisterGuestRequest(BaseModel):
    login: str | None = None


@router.post("/user/register_guest")
def register_guest(request: RegisterGuestRequest, db: Session = Depends(get_db)):
    user = users_service.register_guest(db=db, login=request.login)
    icons_service.add_free_icons(db, user.id)

    token = jwt_handler.create_access_token({"user_id": user.id})
    response = serialize_user(user, manager)
    response.update({
        "access_token": token,
        "token_type": "bearer"
    })
    return response


@router.get("/user/me")
def get_me(
    token_payload: dict = Depends(jwt_handler.verify_token),
    db: Session = Depends(get_db)
):
    user_id = token_payload.get("user_id")
    user = users_service.get_user(db, user_id)

    if not user:
        raise HTTPException(status_code=404, detail="Utilisateur introuvable")
    response = serialize_user(user, manager)
    return response


@router.get("/user/getUser/{user_id}")
def get_user(user_id: int, token_payload: dict = Depends(jwt_handler.verify_token),
             db: Session = Depends(get_db)):
    # Optionnel: vérifier si le token appartient à cet user ou autorisation admin
    user = users_service.get_user(db, user_id)
    if not user:
        raise HTTPException(status_code=400, detail="Utilisateur introuvable")
    return serialize_user(user, manager)


@router.get("/user/getUserByTag/{user_tag}")
def get_user_by_tag(user_tag: str, token_payload: dict = Depends(jwt_handler.verify_token),
                    db: Session = Depends(get_db)):
    user = users_service.get_user_by_tag(db=db, user_tag=user_tag)
    if not user:
        raise HTTPException(status_code=400, detail="Utilisateur introuvable")
    return user

@router.get("/user/currentGame")
def get_current_game(token_payload: dict = Depends(jwt_handler.verify_token),
                     db: Session = Depends(get_db)):
    user_id = token_payload.get("user_id")
    current = games_service.get_current_game_for_user(db, user_id)
    if not current:
        return {"game": None, "attempts": None}
    return {"game": serialize_game(current["game"], manager),
            "attempts": current["attempts"]}


@router.get("/user/getStats/{user_id}")
def get_stats(user_id: int, token_payload: dict = Depends(jwt_handler.verify_token),
              db: Session = Depends(get_db)):
    stats = users_service.get_stats(db, user_id, manager)
    if not stats:
        raise HTTPException(status_code=404, detail="Utilisateur non trouvé")
    return stats


# =========================
# AMIS
# =========================

class DemandeAmisRequest(BaseModel):
    user_2_id: int


class ModifierStatutRequest(BaseModel):
    demandeID: int
    statut: str


@router.post("/amis/demander")
def demander_ami(request: DemandeAmisRequest,
                  token_payload: dict = Depends(jwt_handler.verify_token),
                  db: Session = Depends(get_db)):
    user_id = token_payload.get("user_id")
    demande = amis_service.creer_demande_ami(db, user_id, request.user_2_id)
    return {"message": "Demande envoyée", "demande": demande}

@router.put("/amis/modifier")
def modifier_demande_ami(request: ModifierStatutRequest,
                         token_payload: dict = Depends(jwt_handler.verify_token),
                         db: Session = Depends(get_db)):
    # Ici on pourrait vérifier que l'utilisateur est destinataire de la demande
    demande = amis_service.modifier_statut_demande_ami(db, request.demandeID, request.statut)
    return {"message": "Statut mis à jour", "demande": demande}

@router.get("/amis")
def lister_amis(token_payload: dict = Depends(jwt_handler.verify_token),
                db: Session = Depends(get_db)):
    user_id = token_payload.get("user_id")
    return amis_service.get_amis_from_user(db, user_id, manager)

@router.get("/amis/get_invitation_link")
def create_invitation_link(db: Session = Depends(get_db), token_payload: dict = Depends(jwt_handler.verify_token)):
    user_id = token_payload.get("user_id")
    return amis_service.create_friend_invite(db, user_id)


class AddFriendRequest(BaseModel):
    user_id: int
    code: str


@router.post("/amis/add_friend")
def add_friend_endpoint(request: AddFriendRequest, db: Session = Depends(get_db), token_payload: dict = Depends(jwt_handler.verify_token)):
    friend = amis_service.add_friend_via_invite(
        db, request.user_id, request.code
    )
    return {
        "message": "Friend request sent successfully",
        "friend_id": friend.user_2_id
    }

# =========================
# GAME
# =========================

@router.post("/game/createRoom/")
def create_game_endpoint(token_payload: dict = Depends(jwt_handler.verify_token),
                         db: Session = Depends(get_db)):
    user_id = token_payload.get("user_id")
    game = games_service.create_private_game(db=db, host_id=user_id)
    return {"game": serialize_game(game, manager)}

class JoinRoomRequest(BaseModel):
    userID: int
    roomCode: str


class JoinRoomRequest(BaseModel):
    userID: int
    roomCode: str


@router.post("/game/joinRoom")
async def join_room(request: JoinRoomRequest, db: Session = Depends(get_db), token_payload: dict = Depends(jwt_handler.verify_token)):
    user_id = token_payload.get("user_id")
    if user_id != request.userID:
        raise HTTPException(status_code=401, detail="Vous ne pouvez pas rejoindre cette partie")
    game = games_service.join_room(db, user_id, request.roomCode)
    await messagerie.updateGameForPlayers(manager, game)
    await messagerie.notify_room_players_connection_change(
        db, user_id, True, manager
    )
    return {"game": serialize_game(game, manager)}


@router.post("/game/quitRoom")
async def quit_room(request: JoinRoomRequest,
                    token_payload: dict = Depends(jwt_handler.verify_token),
                    db: Session = Depends(get_db)):
    user_id = token_payload.get("user_id")
    if user_id != request.userID:
        raise HTTPException(status_code=403, detail="Non autorisé")
    game = games_service.quit_room(db, request.userID, request.roomCode)
    await messagerie.updateGameForPlayers(manager, game)
    return {"game": serialize_game(game, manager)}


@router.post("/game/cancel/{game_id}")
async def cancel_game(game_id: int,
                      token_payload: dict = Depends(jwt_handler.verify_token),
                      db: Session = Depends(get_db)):
    # Vérifier que l’utilisateur est bien hôte ou autorisé
    game = games_service.cancel_game(db, game_id)
    await messagerie.updateGameForPlayers(manager, game)
    return {"game": serialize_game(game, manager)}


@router.post("/game/startRoom/{game_id}")
async def start_room(game_id: int,
                     token_payload: dict = Depends(jwt_handler.verify_token),
                     db: Session = Depends(get_db)):
    # Vérifier que l’utilisateur est hôte
    game = games_service.get_game(db, game_id)
    user_ids = [p.user.id for p in game.players]
    games_service.init_queue_for_game(game)
    await messagerie.matchFound(manager, db, user_ids, game.id)
    return {"game": game}


@router.get("/game/get/{game_id}")
def get_game_endpoint(game_id: int, db: Session = Depends(get_db)):
    return games_service.get_game(db, game_id)


@router.get("/game/players/{game_id}")
def get_game_players(game_id: int, db: Session = Depends(get_db)):
    return games_service.get_players_from_game(db, game_id)


@router.post("/game/queue/join")
async def join_queue(token_payload: dict = Depends(jwt_handler.verify_token),
                     db: Session = Depends(get_db)):
    user_id = token_payload.get("user_id")
    return await queue_service.join_queue(db, manager, messagerie, user_id)


@router.post("/game/queue/quit")
async def quit_queue(token_payload: dict = Depends(jwt_handler.verify_token),
                     db: Session = Depends(get_db)):
    user_id = token_payload.get("user_id")
    return await queue_service.quit_queue(manager, messagerie, user_id)


@router.post("/game/join/{game_id}/{user_id}")
async def join_game(game_id: int, user_id: int, db: Session = Depends(get_db)):
    result = await games_service.player_ready(
        db, manager, messagerie, game_id, user_id
    )
    if result["status"] == "started":
        await messagerie.updateGameForPlayers(manager, result["game"])
    return result

# =========================
# ATTEMPTS
# =========================

class CompareRequest(BaseModel):
    target: str
    guess: str
    game_player_id: int


@router.post("/attempt")
async def compare_words(request: CompareRequest,
                        token_payload: dict = Depends(jwt_handler.verify_token),
                        db: Session = Depends(get_db)):
    # Vérifier que user_id correspond au game_player_id si nécessaire
    res = calculate_similarity(request.target, request.guess)
    if res["error"]:
        return {"error": res["error"]}

    attempt = addAttempt(db, request.game_player_id, request.guess, res["similarity"])
    game = attempt.game_player.game
    if res["similarity"] >= 99.9:
        games_service.setWinner(db, game, request.game_player_id)
        await games_service.finishGame(db, manager, messagerie, game)

    await messagerie.updateAttemptsPlayers(manager, db, game)
    return serialize_attempt(attempt)

# =========================
# THEMES
# =========================

@router.get("/theme/random")
def random_theme():
    return {"theme": themes_service.get_random_theme()}


@router.get("/theme/all")
def all_theme():
    return {"themes": themes_service.get_all_themes()}

# =========================
# ICONS
# =========================


@router.get("/icon/shop")
def all_icons(token_payload: dict = Depends(jwt_handler.verify_token),
              db: Session = Depends(get_db)):
    user_id = token_payload.get("user_id")
    return {"icons": icons_service.get_icons_shop(db, user_id)}

@router.post("/icon/equip/{itemId}")
def equip_icon(itemId: int,
               token_payload: dict = Depends(jwt_handler.verify_token),
               db: Session = Depends(get_db)):
    user_id = token_payload.get("user_id")
    return icons_service.equipIcon(db, user_id, itemId)

@router.post("/icon/buy/{itemId}")
def buy_icon(itemId: int,
             token_payload: dict = Depends(jwt_handler.verify_token),
             db: Session = Depends(get_db)):
    user_id = token_payload.get("user_id")
    return icons_service.buyIcon(db, user_id, itemId)
