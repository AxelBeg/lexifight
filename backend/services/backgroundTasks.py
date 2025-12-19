from datetime import datetime, timedelta
from sqlalchemy.orm import Session
from database.database import SessionLocal
from database.models import Game, GamePlayer
from services.ws_manager import ConnectionManager

def cleanup_old_games(db: Session, manager: ConnectionManager):
    limit_time = datetime.now() - timedelta(minutes=10)

    # Parties en attente > 10 min → expirées
    old_waiting_games = db.query(Game).filter(
        Game.statut == "en_attente",
        Game.date_creation < limit_time
    ).all()

    for game in old_waiting_games:
        # vérifier si au moins un joueur est connecté
        any_connected = any(manager.is_connected(p.user_id) for p in game.players)
        
        if not any_connected:
            game.statut = "expirée"
            print(f"⏳ Partie {game.id} expirée (créée le {game.date_creation})")
        else:
            print(f"🟢 Partie {game.id} toujours active, joueurs connectés")

    # Parties en cours > 10 min → terminées
    old_started_games = db.query(Game).filter(
        Game.statut == "start",
        Game.date_start < limit_time
    ).all()

    for game in old_started_games:
        game.statut = "finish"
        print(f"✅ Partie {game.id} terminée automatiquement (démarrée le {game.date_start})")

    if old_waiting_games or old_started_games:
        db.commit()


def cleanup_old_invitations(db: Session):
    """Supprime ou met à jour les invitations liées aux parties expirées."""
    expired_game_ids = [
        g.id for g in db.query(Game.id).filter(Game.statut == "expired").all()
    ]

    if not expired_game_ids:
        return

    invitations = db.query(GamePlayer).filter(GamePlayer.game_id.in_(expired_game_ids)).all()

    for inv in invitations:
        db.delete(inv)

    if invitations:
        db.commit()
        print(f"🧹 {len(invitations)} invitations supprimées pour parties expirées.")


def run_background_tasks(manager):
    """Fonction principale appelée toutes les 10 minutes."""
    db = SessionLocal()
    try:
        print("⏰ Exécution des tâches de fond...")
        cleanup_old_games(db,manager)
        cleanup_old_invitations(db)
        print("✅ Tâches de fond terminées.")
    except Exception as e:
        print("❌ Erreur dans run_background_tasks:", e)
    finally:
        db.close()
