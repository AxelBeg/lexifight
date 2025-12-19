def xp_to_next_level(level: int, base: int = 100, exponent: float = 1.1) -> int:
    """
    Calcule l'XP nécessaire pour passer du niveau `level` au suivant.
    """
    return int(base * (level ** exponent))