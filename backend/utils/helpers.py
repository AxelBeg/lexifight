def clean_word(word: str) -> str:
    """Nettoie le mot : minuscules et suppression des espaces."""
    return word.replace(" ", "").lower()
