# app/utils/serializers.py

from utils.xp import xp_to_next_level


def serialize_user(user, manager=None):
    if user is None:
        return None

    icon = serialize_icon(user.icon_equipped) if user.icon_equipped else None
    data = {
        "id": user.id,
        "login": user.login,
        "tag": user.tag,
        "money": user.money,
        "level": user.level,
        "xp": user.xp,
        "xp_to_next_level": xp_to_next_level(user.level),
        "dico": user.dico,
        "icon": icon,
        "is_bot": user.is_bot
    }

    if manager:
        data["connected"] = manager.is_connected(user.id)

    return data


def serialize_icon(icon):
    if icon is None:
        return None

    return {
        "id": icon.id,
        "name_img": icon.name_img,
        "price": icon.price
    }


def serialize_game_player(game_player, manager=None):
    if game_player is None:
        return None

    return {
        "id": game_player.id,
        "role": game_player.role,
        "statut": game_player.statut,
        "user": serialize_user(game_player.user, manager)
    }


def serialize_attempt(attempt):
    if attempt is None:
        return None

    return {
        "id": attempt.id,
        "player_id": attempt.game_player_id,
        "word": attempt.word,
        "score": float(attempt.score),
        "timestamp": attempt.timestamp.isoformat() if attempt.timestamp else None,
        "player": {
            "id": attempt.game_player_id,
            "user": {
                "login": attempt.game_player.user.login,
                "tag": attempt.game_player.user.tag,
            }
        }
    }


def serialize_game(game, manager=None):
    if game is None:
        return None

    return {
        "id": game.id,
        "host": serialize_user(game.host, manager),
        "type_partie": game.type_partie,
        "statut": game.statut,
        "date_creation": game.date_creation.isoformat() if game.date_creation else None,
        "date_start": game.date_start.isoformat() if game.date_start else None,
        "word": game.word,
        "room_code": game.room_code,
        "winner_user_id": game.winner_user_id,
        "players": [serialize_game_player(p, manager) for p in game.players] if game.players else [],
    }
