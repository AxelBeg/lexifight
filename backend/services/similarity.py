from datetime import datetime, timezone
import numpy as np
import fasttext
import json
from typing import Set
from database.models import Attempt
from utils.helpers import clean_word
from diskcache import Cache
from utils.const import URL_FAST_TEXT_MODEL, URL_FRENCH_WORDS
from services import themes as theme_service

cache = Cache("./cache/similarities", size_limit=1e9)
_model = None
_themes = theme_service.get_all_themes()
_french_words = None
_theme_vectors = None

def preload_model_and_words():
    """Charge le modèle FastText et le vocabulaire français une fois pour toutes."""
    global _model
    global _french_words
    global _theme_vectors
    if _model is None:
        print("Chargement initial du modèle FastText...")
        _model = fasttext.load_model(URL_FAST_TEXT_MODEL)
        print("Modèle FastText chargé.")
    if _french_words is None:
        with open(URL_FRENCH_WORDS, "r", encoding="utf-8") as f:
            _french_words = json.load(f)
    if _theme_vectors is None:
        _theme_vectors = {
            w: _model.get_word_vector(w)
            for w in _themes
        }
        

def get_model():
    global _model
    if _model is None:
        raise RuntimeError("Le modèle FastText n’a pas été préchargé.")
    return _model

def get_french_words():
    global _french_words
    if _french_words is None:
        raise RuntimeError("Le modèle FastText n’a pas été préchargé.")
    return _french_words

def get_theme_vectors():
    global _theme_vectors
    if _theme_vectors is None:
        raise RuntimeError("Les vecteurs des themes n'a pas été pré-chargé.")
    return _theme_vectors

def calculate_similarity(target: str, guess: str) -> dict:
    """
    Calcule la similarité entre target et guess.
    Si target ou guess n'est pas valide, renvoie error au lieu de lever une exception.
    """
    target = clean_word(target)
    guess = clean_word(guess)
    model = get_model()
    frenchWords = get_french_words()

    cache_key = f"{target}|{guess}"
    if cache_key in cache:
        return {"similarity": cache[cache_key], "error": None}

    def is_in_model(word, model):
        return model.get_word_id(word) != -1

    errors = []
    if guess not in frenchWords:
        errors.append(f"Mot inconnu : {guess}")
    if not is_in_model(guess, model) and len(errors) == 0:
        errors.append(f"Mot inconnu dans le modèle: {guess}")

    if errors:
        return {"similarity": 0.0, "error": " | ".join(errors)}

    # Calcul de similarité
    vec_target = get_theme_vectors()[target]
    vec_guess = model.get_word_vector(guess)
    similarity = float(np.dot(vec_target, vec_guess) / (np.linalg.norm(vec_target) * np.linalg.norm(vec_guess)))
    similarity *= 100

    cache[cache_key] = similarity
    return {"similarity": similarity, "error": None}


def addAttempt(db, gamePlayerID, word, similarityScore):
    attempt = Attempt(
        game_player_id=gamePlayerID,
        word=word,
        score=round(similarityScore, 2),
        timestamp=datetime.now(timezone.utc)
    )
    db.add(attempt)
    db.commit()
    db.refresh(attempt)
    return attempt

def get_best_hints(target: str, nbHints=10):
    target = clean_word(target)
    model = get_model()

    vec_target = model.get_word_vector(target)
    norm_target = np.linalg.norm(vec_target)

    scores = []
    for word, vec in _theme_vectors.items():
        sim = float(np.dot(vec_target, vec) / (norm_target * np.linalg.norm(vec)))
        sim *= 100

        if sim < 99:
            scores.append({"word": word, "score": sim})

    # top N rapide
    scores.sort(key=lambda x: x["score"], reverse=True)
    result = sorted(scores[:nbHints], key=lambda x: x["score"])

    return result
