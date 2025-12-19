import os
import json
import uuid
from database.database import SessionLocal, engine
from database.models import Base, User, Icon, UserIcon

BASE_DIR = os.path.dirname(os.path.dirname(__file__))
STATIC_ICONS_DIR = os.path.join(BASE_DIR, "static", "icons")
PRICES_FILE = os.path.join(BASE_DIR, "static", "icons_prices.json")


def init_db():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)

    db = SessionLocal()
    try:
        with open(PRICES_FILE, "r", encoding="utf-8") as f:
            icons_prices = json.load(f)

        bot = User(login="bot", tag="bot_0000", is_bot=True, uuid=str(uuid.uuid4()))
        db.add(bot)
        db.commit()

        for filename, price in icons_prices.items():
            icon_path = os.path.join(STATIC_ICONS_DIR, filename)

            if not os.path.isfile(icon_path):
                print(f"Icon absente du dossier: {filename}")
                continue

            if db.query(Icon).filter_by(name_img=filename).first():
                continue

            icon = Icon(
                name_img=filename,
                price=price
            )
            db.add(icon)

        db.commit()

        bot_icon = db.query(Icon).filter_by(name_img="bot.png").first()
        if bot_icon:
            relation = UserIcon(
                user_id=bot.id,
                icon_id=bot_icon.id,
                is_equipped=True
            )
            db.add(relation)
            db.commit()

    finally:
        db.close()
