from datetime import datetime, timezone
from sqlalchemy import Column, DateTime, Float, Boolean, ForeignKey, Numeric, String, Integer, UniqueConstraint, func
from sqlalchemy.orm import relationship
from utils.xp import xp_to_next_level
from .database import Base

class User(Base):
    __tablename__ = "user"
    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    login = Column(String, nullable=False)  # pseudo brut
    tag = Column(String, nullable=False, unique=True)  # pseudo + "_xxxx"
    
    uuid = Column(String(36), unique=True, index=True, nullable=False)
    email = Column(String, unique=True, nullable=True)
    phone = Column(String, unique=True, nullable=True)
    is_anonymous = Column(Boolean, default=True, nullable=False)
    
    password = Column(String, nullable=True)
    money = Column(Integer, default=0, nullable=False)
    level = Column(Integer, default=1, nullable=False)
    xp = Column(Integer, default=0, nullable=False)
    dico = Column(Integer, default=0, nullable=False)
    is_bot = Column(Boolean, default=False, nullable=False)
    
    icons = relationship("UserIcon", back_populates="user", cascade="all, delete-orphan")

    @property
    def icon_equipped(self):
        """Retourne l'icône équipée, ou None si aucune."""
        equipped = next((ui.icon for ui in self.icons if ui.is_equipped), None)
        return equipped if equipped else None

    __table_args__ = (UniqueConstraint("tag", name="uq_user_tag"),)

    
class Amis(Base):
    __tablename__ = "amis"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("user.id", ondelete="CASCADE"), nullable=False)
    user_2_id = Column(Integer, ForeignKey("user.id", ondelete="CASCADE"), nullable=False)
    statut = Column(
        String(10),
        nullable=False,
        default="en_attente",
        server_default="en_attente"
    )
    date_demande = Column(DateTime, nullable=False, server_default=func.now())
    
class Game(Base):
    __tablename__ = "game"
    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    host_id = Column(Integer, ForeignKey("user.id", ondelete="CASCADE"), nullable=False)
    type_partie = Column(String(20), nullable=False, default="public")
    statut = Column(String(20), nullable=False, default="en_attente", server_default="en_attente")
    date_creation = Column(DateTime, nullable=False, server_default=func.now())
    date_start = Column(DateTime(timezone=True))
    word = Column(String(50))
    room_code = Column(String, unique=True, index=True, nullable=True)
    winner_user_id = Column(Integer, ForeignKey("user.id", ondelete="SET NULL"), nullable=True)

    host = relationship("User", foreign_keys=[host_id])
    players = relationship("GamePlayer", back_populates="game", cascade="all, delete-orphan")

    
class GamePlayer(Base):
    __tablename__ = "game_player"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    game_id = Column(Integer, ForeignKey("game.id", ondelete="CASCADE"), nullable=False)
    user_id = Column(Integer, ForeignKey("user.id", ondelete="CASCADE"), nullable=False)
    role = Column(String(10), nullable=False, default="guest")  # host | guest
    statut = Column(String(20), nullable=False, default="en_attente")  # en_attente | en_cours | termine

    game = relationship("Game", back_populates="players")
    user = relationship("User")
    attempts = relationship("Attempt", back_populates="game_player", cascade="all, delete-orphan")

    
    __table_args__ = (UniqueConstraint("game_id", "user_id", name="uq_game_user"),)
        
        
class Attempt(Base):
    __tablename__ = "attempts"

    id = Column(Integer, primary_key=True, index=True)
    game_player_id = Column(Integer, ForeignKey("game_player.id", ondelete="CASCADE"), nullable=False)
    word = Column(String(255), nullable=False)
    score = Column(Numeric(5, 2), nullable=False)
    timestamp = Column(DateTime(timezone=True), server_default=func.now())

    # Relation inverse vers GamePlayer
    game_player = relationship("GamePlayer", back_populates="attempts")
    
    
class Icon(Base):
    __tablename__ = "icon"
    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    name_img = Column(String, nullable=False)
    price = Column(Integer, nullable=False)
    
    owners = relationship("UserIcon", back_populates="icon", cascade="all, delete-orphan")
    
        
class UserIcon(Base):
    __tablename__ = "user_icon"

    user_id = Column(Integer, ForeignKey("user.id", ondelete="CASCADE"), primary_key=True)
    icon_id = Column(Integer, ForeignKey("icon.id", ondelete="CASCADE"), primary_key=True)
    is_equipped = Column(Boolean, default=False, nullable=False)

    # Relations optionnelles si tu veux accéder facilement aux objets
    user = relationship("User", back_populates="icons")
    icon = relationship("Icon", back_populates="owners")
    
class FriendInvite(Base):
    __tablename__ = "friend_invites"

    id = Column(Integer, primary_key=True, index=True)
    code = Column(String(16), unique=True, nullable=False)
    inviter_user_id = Column(Integer, ForeignKey("user.id"), nullable=False)
    used = Column(Boolean, default=False)
    created_at = Column(DateTime, server_default=func.now())
        