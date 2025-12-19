from contextlib import asynccontextmanager
from fastapi import Depends, FastAPI, WebSocket
from fastapi.staticfiles import StaticFiles
from requests import Session           # <-- AJOUT
from api.endPoints import router as api_router
from services.ws_messages import Messagerie
from database.database import get_db
from services.ws_manager import manager
from services.backgroundTasks import run_background_tasks
from services import similarity
import asyncio


async def background_loop():
    while True:
        run_background_tasks(manager)
        await asyncio.sleep(600)


@asynccontextmanager
async def lifespan(app: FastAPI):
    print("🚀 Démarrage de l'application...")

    similarity.preload_model_and_words()
    print("✅ Modèle FastText chargé et prêt.")

    task = asyncio.create_task(background_loop())

    yield

    task.cancel()
    print("🛑 Arrêt de l'application...")


app = FastAPI(title="Similarity Game API", lifespan=lifespan)

app.mount("/static", StaticFiles(directory="static"), name="static")

# Routes API
app.include_router(api_router, prefix="/api/v1")


@app.websocket("/ws")
async def websocket_endpoint(
    websocket: WebSocket,
    user_id: int,
    db: Session = Depends(get_db)
):
    await manager.connect(user_id, websocket)
    
    # Notifie les amis que l'utilisateur est en ligne
    messager = Messagerie()
    asyncio.create_task(messager.handleConnectionChange(user_id, True, manager, db))

    try:
        while True:
            data = await websocket.receive_text()
            print(f"Message reçu de {user_id} : {data}")
    except Exception as e:
        print(f"WebSocket fermé pour {user_id}: {e}")
    finally:
        manager.disconnect(user_id, websocket)
        
        # Si plus aucune connexion pour ce joueur, on notifie les amis qu'il est offline
        if not manager.is_connected(user_id):
            asyncio.create_task(messager.handleConnectionChange(user_id, False, manager, db))


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=8000,
        reload=True,
        log_level="debug"
    )
