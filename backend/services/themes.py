import json
import random
from utils.const import URL_THEMES

_themes = None

def setThemes():
    global _themes
    try:
        with open(URL_THEMES, "r", encoding="utf-8") as f:
            _themes = json.load(f)
        print(f"{len(_themes)} thèmes chargés.")
        return {"status": "ok", "count": len(_themes)}
    except FileNotFoundError:
        print("Erreur: fichier themes.json introuvable")
        _themes = []
        return {"error": "Fichier themes.json introuvable"}
    except Exception as e:
        print(f"Erreur lors du chargement des thèmes: {e}")
        _themes = []
        return {"error": str(e)}

def get_random_theme():
    global _themes
    if not _themes:
        print("Les thèmes ne sont pas chargés. Appel de setThemes()...")
        result = setThemes()
        if "error" in result:
            raise FileNotFoundError(result["error"])

    if not _themes:
        raise ValueError("Aucun thème disponible.")
    
    return random.choice(_themes)

def get_all_themes():
    global _themes
    if not _themes:
        print("Les thèmes ne sont pas chargés. Appel de setThemes()...")
        result = setThemes()
        if "error" in result:
            raise FileNotFoundError(result["error"])

    if not _themes:
        raise ValueError("Aucun thème disponible.")
    
    return _themes
