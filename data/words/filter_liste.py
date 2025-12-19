# fichier : trier_mots_json.py
import json

# Lecture du fichier JSON contenant la liste de mots
with open("mots_theme.json", "r", encoding="utf-8") as f:
    mots = json.load(f)

# Suppression des doublons, filtrage des mots de plus de 3 lettres et tri alphabétique
mots_filtres = [mot for mot in mots if len(mot) > 3]
mots_uniques = sorted(set(mots_filtres), key=str.lower)

# Écriture du résultat dans un nouveau fichier JSON
with open("mots_tries_theme.json", "w", encoding="utf-8") as f:
    json.dump(mots_uniques, f, ensure_ascii=False, indent=2)

print(f"{len(mots_uniques)} mots uniques triés (longueur > 3) enregistrés dans mots_tries_theme.json")