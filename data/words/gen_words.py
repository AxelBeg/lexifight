import pandas as pd
import json

# Charger le fichier TSV
df = pd.read_csv("./Lexique383.tsv", sep="\t", encoding="utf-8")

# Filtrer les noms communs (singulier ou indénombrable)
noms = df[
    (df["cgram"] == "NOM") &
    ((df["nombre"] == "s") | (df["nombre"].isna()))
]["ortho"]

# Filtrer les adjectifs (singulier ou indénombrable)
adjectifs = df[
    (df["cgram"] == "ADJ") &
    ((df["nombre"] == "s") | (df["nombre"].isna()))
]["ortho"]

# Filtrer les verbes à l'infinitif (colonne "infover" contient "inf" ou "cgram" = "VER" + lemme = ortho)
# Explication : Dans Lexique383, les verbes à l'infinitif ont "inf;" dans "infover" OU sont la forme de base (lemme = ortho)
verbes_inf = df[
    (df["cgram"] == "VER") &
    (
        df["infover"].str.contains("inf;", na=False) |
        (df["lemme"] == df["ortho"])  # Cas où le lemme = ortho (ex: "manger")
    )
]["ortho"]

# Combiner les mots et nettoyer
mots = pd.concat([noms, adjectifs, verbes_inf])
mots = mots[~mots.str.contains("-", na=False)]  # Exclure les mots avec tirets
mots = mots[~mots.str.contains(" ", na=False)]  # Exclure les mots avec espaces

# Extraire les mots uniques en minuscules
words = mots.dropna().str.lower().unique().tolist()

# Sauvegarder dans un fichier JSON
with open("./french_words.json", "w", encoding="utf-8") as f:
    json.dump(words, f, ensure_ascii=False, indent=2)

print(f"Fichier french_words.json enregistré avec {len(words)} mots.")
