import asyncio
from services import games as games_service

waiting_players = []
queue_lock = asyncio.Lock()

async def join_queue(db, manager, messagerie, user_id):
    async with queue_lock:
        # Vérifier si déjà dans la queue
        if any(p["user_id"] == user_id for p in waiting_players):
            await messagerie.updateQueueMessage(manager, user_id, "queue")
            return {"status": "already_waiting"}

        # Si quelqu'un attend déjà
        if waiting_players:
            opponent = waiting_players.pop(0)
            user_ids = [user_id, opponent["user_id"]]

            game = games_service.reserve_game(db, user_ids, "public")

            await messagerie.matchFound(manager, db,  user_ids, game.id)

            return {"status": "match_found", "game_id": game.id}

        else:
            # Personne n'attend -> ajouter le joueur à la queue
            waiting_players.append({"user_id": user_id})
            await messagerie.updateQueueMessage(manager, user_id, "queue")
            return {"status": "waiting_for_opponent"}

async def quit_queue(manager, messagerie, user_id: int):
    """
    Retire le joueur de la file d'attente s'il s'y trouve.
    """
    async with queue_lock:
        initial_len = len(waiting_players)
        waiting_players[:] = [p for p in waiting_players if p["user_id"] != user_id]
        
        await messagerie.updateQueueMessage(manager, user_id, "cancel")

        if len(waiting_players) < initial_len:
            return {"status": "removed_from_queue"}
        else:
            return {"status": "not_in_queue"}