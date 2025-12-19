import asyncio

from requests import Session
from services.ws_manager import ConnectionManager
from database.models import Amis, GamePlayer, Attempt, Game, User
from services.games import getAttempsData
from services import users as users_service
from services import icons as icons_service
from sqlalchemy import or_
from sqlalchemy import desc
from utils.serializers import serialize_game, serialize_attempt, serialize_user
from services import games as games_service

class Messagerie:
    async def updateGameForPlayers(self, manager, game):
        for p in game.players:
            if p.statut == "en_cours":
                asyncio.create_task(
                    manager.send_personal_message(
                        {"event": "update_game", "game": serialize_game(game,manager)},
                        user_id=p.user.id
                    )
                )
            elif p.statut == "annule":
                 asyncio.create_task(
                    manager.send_personal_message(
                        {"event": "update_game", "game": None, "notif":"Partie annulée"},
                        user_id=p.user.id
                    )
                )
            elif p.statut == "exit":
                 asyncio.create_task(
                    manager.send_personal_message(
                        {"event": "update_game", "game": None},
                        user_id=p.user.id
                    )
                )
        
    async def updateAttemptsPlayers(self, manager, db, game: Game):
        players = game.players
        attemptsData = games_service.getAttempsData(db,game)
            
        for p in players :    
            asyncio.create_task(
                manager.send_personal_message(
                    {
                        "event": "update_attempts",
                        "attempts": attemptsData,
                    },
                    user_id=p.user.id
                )
            )

                
    async def gameOverMessage(self, db, manager, game: Game, statsChange):
        attemptsData = getAttempsData(db, game)
        active_players = [
            p for p in game.players if p.statut == "en_cours"
        ]
        for p in active_players:
            message = {"event": "game_over","game":serialize_game(game,manager),"attempts":attemptsData}
            if statsChange and statsChange[p.user_id]:
                message["stats_change"] = statsChange[p.user_id]
                message["update_user_stats"] = serialize_user(p.user,manager) 
            asyncio.create_task(
                    manager.send_personal_message(
                        message,
                        user_id=p.user.id
                    )
            )
            
    async def updateQueueMessage(self, manager, user_id, queueState):
            asyncio.create_task(
                    manager.send_personal_message(
                        {"event": "queueUpdate","state":queueState},
                        user_id=int(user_id)
                    )
            )
        
    async def matchFound(self, manager, db, user_ids, game_id):
        """
        Envoie l'événement 'match_found' aux deux players.
        Inclut les infos de l'adversaire pour chaque joueur.
        """
        # Récupérer les infos de chaque joueur
        players_info = {}
        for uid in user_ids:
            user = users_service.get_user(db=db, user_id=uid)
            players_info[uid] = serialize_user(user,manager)

        # Envoyer à chaque joueur les infos de l'autre joueur
        for uid in user_ids:
            opponent_id = [x for x in user_ids if x != uid][0]
            payload = {
                "event": "match_found",
                "game_id": game_id,
                "opponent": players_info[opponent_id]
            }
            asyncio.create_task(manager.send_personal_message(payload, user_id=int(uid)))
            
    async def invitePlayerRoom(self,manager, game, user_id):
        asyncio.create_task(
                manager.send_personal_message(
                    {"event": "addInvitation","invitation":serialize_game(game,manager)},
                    user_id=int(user_id)
                    
                )
        )
        
    async def handleConnectionChange(self, user_id: int, connected: bool, manager, db: Session):
        """
        Gère tout ce qui doit se passer quand un utilisateur se connecte ou se déconnecte :
        - Notifie les amis en ligne
        - Met à jour éventuellement l'état dans la DB ou un cache
        - Peut déclencher d'autres effets liés à la présence
        """
        # 1) Notifier les amis
        await self.notify_connected_friends(db, user_id, connected, manager)
        await self.notify_room_players_connection_change(db, user_id, connected, manager)
        
        
    async def notify_connected_friends(self, db: Session, user_id: int, connected: bool, manager: ConnectionManager):
        # 1) Récupérer la liste d'amis (IDs)
        query1 = db.query(Amis.user_2_id).filter(
            Amis.user_id == user_id, Amis.statut == "accepte"
        )
        query2 = db.query(Amis.user_id).filter(
            Amis.user_2_id == user_id, Amis.statut == "accepte"
        )
        
        amis_ids = [row[0] for row in query1.union(query2).all()]

        if not amis_ids:
            return

        # 2) Message
        message = {
            "event": "friend_status_update",
            "friendId": user_id,
            "connected": connected,
        }

        # 3) Notifier seulement les amis qui sont en ligne
        for fid in amis_ids:
            if manager.is_connected(fid):
                asyncio.create_task(
                    manager.send_personal_message(
                        message,
                        user_id=fid
                        
                    )
                )
                
                
    async def notify_room_players_connection_change(self, db: Session, user_id: int, connected: bool, manager):
        """
        Envoie un message aux autres players dans toutes les parties en cours ou en attente
        auxquelles cet utilisateur participe.
        """
        # récupérer toutes les parties de l'utilisateur
        games = (
            db.query(Game)
            .join(Game.players)
            .filter(
                GamePlayer.user_id == user_id,
                or_(Game.statut == "en_attente", Game.statut == "en_cours")
            )
            .all()
        )

        for game in games:
            # ne notifier que les players encore connectés
            for p in game.players:
                if p.user_id != user_id and manager.is_connected(p.user_id):
                    asyncio.create_task(
                        manager.send_personal_message(
                            {
                                "event": "player_room_status_change",
                                "player_id": user_id,
                                "connected": connected,
                            },
                            user_id=p.user_id
                        )
                    )


