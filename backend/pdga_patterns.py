"""
PDGA Rules Entity Patterns for spaCy Entity Ruler.

Entity types:
- RULE_REF: Rule references (e.g., 801.01, 802.04.B)
- PENALTY: Penalty types (varoitus, rangaistusheitto, hylkäys)
- AREA: Playing areas (OB, drop zone, tiialue, etc.)
- THROW_TYPE: Types of throws (avausheitto, putti, varaheitto, etc.)
- ROLE: Roles in the game (kilpailunjohtaja, toimitsija, etc.)
- EQUIPMENT: Disc golf equipment (kiekko, mini, kori, etc.)
- MEASUREMENT: Distances and times (10 metriä, 30 sekuntia, etc.)
"""

# Rule reference patterns (regex-based)
RULE_REF_PATTERNS = [
    # Patterns like 801.01, 802.04.B, 811.F.5, A.01
    {"label": "RULE_REF", "pattern": [{"TEXT": {"REGEX": r"^\d{3}\.\d{2}$"}}]},
    {"label": "RULE_REF", "pattern": [{"TEXT": {"REGEX": r"^\d{3}\.\d{2}\.[A-Z]$"}}]},
    {"label": "RULE_REF", "pattern": [{"TEXT": {"REGEX": r"^\d{3}\.\d{2}\.[A-Z]\.\d+$"}}]},
    {"label": "RULE_REF", "pattern": [{"TEXT": {"REGEX": r"^[A-Z]\.\d{2}$"}}]},
    # Patterns with section numbers like "802.04.B"
    {"label": "RULE_REF", "pattern": [{"TEXT": {"REGEX": r"^\d{3}$"}}, {"TEXT": "."}, {"TEXT": {"REGEX": r"^\d{2}$"}}]},
]

# Penalty patterns
PENALTY_PATTERNS = [
    {"label": "PENALTY", "pattern": "varoitus"},
    {"label": "PENALTY", "pattern": "rangaistusheitto"},
    {"label": "PENALTY", "pattern": "rangaistusheittoa"},
    {"label": "PENALTY", "pattern": "rangaistusheittoja"},
    {"label": "PENALTY", "pattern": "rangaistusheitot"},
    {"label": "PENALTY", "pattern": "hylkäys"},
    {"label": "PENALTY", "pattern": "hylätään"},
    {"label": "PENALTY", "pattern": "hylätty"},
    {"label": "PENALTY", "pattern": [{"LOWER": "yksi"}, {"LOWER": "rangaistusheitto"}]},
    {"label": "PENALTY", "pattern": [{"LOWER": "kaksi"}, {"LOWER": "rangaistusheittoa"}]},
    {"label": "PENALTY", "pattern": [{"LOWER": "neljä"}, {"LOWER": "rangaistusheittoa"}]},
]

# Area patterns
AREA_PATTERNS = [
    # OB - Out of Bounds
    {"label": "AREA", "pattern": "OB"},
    {"label": "AREA", "pattern": [{"LOWER": "ob"}, {"TEXT": "-"}, {"LOWER": "alue"}]},
    {"label": "AREA", "pattern": [{"LOWER": "ob"}, {"TEXT": "-"}, {"LOWER": "viiva"}]},
    {"label": "AREA", "pattern": [{"LOWER": "pelialueen"}, {"LOWER": "ulkopuolella"}]},
    {"label": "AREA", "pattern": [{"LOWER": "pelialueen"}, {"LOWER": "ulkopuolinen"}, {"LOWER": "alue"}]},
    # Drop zone
    {"label": "AREA", "pattern": [{"LOWER": "drop"}, {"LOWER": "zone"}]},
    {"label": "AREA", "pattern": [{"LOWER": "drop"}, {"LOWER": "zonelta"}]},
    {"label": "AREA", "pattern": [{"LOWER": "drop"}, {"LOWER": "zonelle"}]},
    # Tee area
    {"label": "AREA", "pattern": "tiialue"},
    {"label": "AREA", "pattern": "tiialueelta"},
    {"label": "AREA", "pattern": "tiialueelle"},
    {"label": "AREA", "pattern": "tiialueen"},
    {"label": "AREA", "pattern": "tii"},
    {"label": "AREA", "pattern": "tiilinja"},
    {"label": "AREA", "pattern": "tiimatto"},
    # Putting area
    {"label": "AREA", "pattern": "puttialue"},
    {"label": "AREA", "pattern": "puttialueella"},
    # Playing area
    {"label": "AREA", "pattern": "pelialue"},
    {"label": "AREA", "pattern": "pelialueella"},
    {"label": "AREA", "pattern": "pelialueelle"},
    {"label": "AREA", "pattern": "pelialueen"},
    {"label": "AREA", "pattern": "pelialusta"},
    {"label": "AREA", "pattern": "pelialustalla"},
    # Hazard
    {"label": "AREA", "pattern": "hazard"},
    {"label": "AREA", "pattern": [{"LOWER": "rangaistusalue"}]},
    {"label": "AREA", "pattern": [{"LOWER": "rangaistusalueelle"}]},
    {"label": "AREA", "pattern": [{"LOWER": "rangaistusalueella"}]},
    # Casual area
    {"label": "AREA", "pattern": [{"LOWER": "tilapäinen"}, {"LOWER": "haitta-alue"}]},
    {"label": "AREA", "pattern": [{"LOWER": "casual"}, {"LOWER": "area"}]},
    # Relief area
    {"label": "AREA", "pattern": [{"LOWER": "vapautusalue"}]},
    {"label": "AREA", "pattern": [{"LOWER": "pakollinen"}, {"LOWER": "vapautusalue"}]},
    # Mando
    {"label": "AREA", "pattern": "mando"},
    {"label": "AREA", "pattern": "mandot"},
    {"label": "AREA", "pattern": "mandolinja"},
    {"label": "AREA", "pattern": [{"LOWER": "määrätty"}, {"LOWER": "reitti"}]},
    {"label": "AREA", "pattern": [{"LOWER": "määrätyt"}, {"LOWER": "reitit"}]},
]

# Throw type patterns
THROW_TYPE_PATTERNS = [
    # Tee shot
    {"label": "THROW_TYPE", "pattern": "avausheitto"},
    {"label": "THROW_TYPE", "pattern": "avausheiton"},
    {"label": "THROW_TYPE", "pattern": "avausheitoissa"},
    {"label": "THROW_TYPE", "pattern": "avausheittonsa"},
    # Putt
    {"label": "THROW_TYPE", "pattern": "putti"},
    {"label": "THROW_TYPE", "pattern": "putin"},
    {"label": "THROW_TYPE", "pattern": "puttia"},
    # Provisional throw
    {"label": "THROW_TYPE", "pattern": "varaheitto"},
    {"label": "THROW_TYPE", "pattern": "varaheiton"},
    {"label": "THROW_TYPE", "pattern": "varaheittoja"},
    {"label": "THROW_TYPE", "pattern": "varaheittojen"},
    {"label": "THROW_TYPE", "pattern": [{"LOWER": "provisional"}, {"LOWER": "throw"}]},
    # Practice throw
    {"label": "THROW_TYPE", "pattern": "harjoitusheitto"},
    {"label": "THROW_TYPE", "pattern": "harjoitusheiton"},
    {"label": "THROW_TYPE", "pattern": "harjoitusheitoiksi"},
    {"label": "THROW_TYPE", "pattern": [{"LOWER": "practice"}, {"LOWER": "throw"}]},
    # Abandoned throw
    {"label": "THROW_TYPE", "pattern": [{"LOWER": "hylätty"}, {"LOWER": "heitto"}]},
    {"label": "THROW_TYPE", "pattern": [{"LOWER": "abandoned"}, {"LOWER": "throw"}]},
    # Rethrow
    {"label": "THROW_TYPE", "pattern": "uusintaheitto"},
    {"label": "THROW_TYPE", "pattern": "uusintaheiton"},
    # General throw terms
    {"label": "THROW_TYPE", "pattern": "heitto"},
    {"label": "THROW_TYPE", "pattern": "heiton"},
    {"label": "THROW_TYPE", "pattern": "heittoa"},
    {"label": "THROW_TYPE", "pattern": "heitot"},
    {"label": "THROW_TYPE", "pattern": "heittopaikka"},
    {"label": "THROW_TYPE", "pattern": "heittopaikalta"},
    {"label": "THROW_TYPE", "pattern": "heittopaikan"},
    {"label": "THROW_TYPE", "pattern": "heittoasento"},
    {"label": "THROW_TYPE", "pattern": "heittoasentovirhe"},
]

# Role patterns
ROLE_PATTERNS = [
    # Tournament director
    {"label": "ROLE", "pattern": "kilpailunjohtaja"},
    {"label": "ROLE", "pattern": "kilpailunjohtajan"},
    {"label": "ROLE", "pattern": "kilpailunjohtajalle"},
    # Official
    {"label": "ROLE", "pattern": "toimitsija"},
    {"label": "ROLE", "pattern": "toimitsijan"},
    {"label": "ROLE", "pattern": "toimitsijalle"},
    {"label": "ROLE", "pattern": "toimitsijoiden"},
    {"label": "ROLE", "pattern": [{"LOWER": "virallinen"}, {"LOWER": "toimitsija"}]},
    {"label": "ROLE", "pattern": [{"LOWER": "virallisen"}, {"LOWER": "toimitsijan"}]},
    # Spotter
    {"label": "ROLE", "pattern": "spotteri"},
    {"label": "ROLE", "pattern": "spotterin"},
    # Caddie
    {"label": "ROLE", "pattern": "caddie"},
    {"label": "ROLE", "pattern": "caddielle"},
    {"label": "ROLE", "pattern": "caddielleen"},
    # Player
    {"label": "ROLE", "pattern": "pelaaja"},
    {"label": "ROLE", "pattern": "pelaajan"},
    {"label": "ROLE", "pattern": "pelaajalle"},
    {"label": "ROLE", "pattern": "pelaajat"},
    {"label": "ROLE", "pattern": "pelaajien"},
    {"label": "ROLE", "pattern": "heittäjä"},
    {"label": "ROLE", "pattern": "heittäjän"},
]

# Equipment patterns
EQUIPMENT_PATTERNS = [
    # Disc
    {"label": "EQUIPMENT", "pattern": "kiekko"},
    {"label": "EQUIPMENT", "pattern": "kiekon"},
    {"label": "EQUIPMENT", "pattern": "kiekkoa"},
    {"label": "EQUIPMENT", "pattern": "kiekot"},
    {"label": "EQUIPMENT", "pattern": "kiekkojen"},
    {"label": "EQUIPMENT", "pattern": "pelikiekko"},
    {"label": "EQUIPMENT", "pattern": "pelikiekkojen"},
    # Mini marker
    {"label": "EQUIPMENT", "pattern": "mini"},
    {"label": "EQUIPMENT", "pattern": "minillä"},
    {"label": "EQUIPMENT", "pattern": "minikiekko"},
    {"label": "EQUIPMENT", "pattern": "merkkauskiekko"},
    {"label": "EQUIPMENT", "pattern": "merkkauskiekon"},
    {"label": "EQUIPMENT", "pattern": "merkkauskiekolla"},
    # Basket/target
    {"label": "EQUIPMENT", "pattern": "kori"},
    {"label": "EQUIPMENT", "pattern": "korin"},
    {"label": "EQUIPMENT", "pattern": "koriin"},
    {"label": "EQUIPMENT", "pattern": "korista"},
    {"label": "EQUIPMENT", "pattern": "väylämaali"},
    {"label": "EQUIPMENT", "pattern": "väylämaalin"},
    {"label": "EQUIPMENT", "pattern": "väylämaaliin"},
    {"label": "EQUIPMENT", "pattern": "kohdemaaliin"},
    {"label": "EQUIPMENT", "pattern": "kohdemaali"},
    # Chains
    {"label": "EQUIPMENT", "pattern": "ketjut"},
    {"label": "EQUIPMENT", "pattern": "ketjujen"},
    {"label": "EQUIPMENT", "pattern": "ketjunkannatin"},
    # Course equipment
    {"label": "EQUIPMENT", "pattern": "tiimatto"},
    {"label": "EQUIPMENT", "pattern": "tuloskortti"},
    {"label": "EQUIPMENT", "pattern": "tuloskortin"},
]

# Measurement patterns
MEASUREMENT_PATTERNS = [
    # Distances
    {"label": "MEASUREMENT", "pattern": [{"LOWER": "10"}, {"LOWER": "metrin"}]},
    {"label": "MEASUREMENT", "pattern": [{"LOWER": "10"}, {"LOWER": "metriä"}]},
    {"label": "MEASUREMENT", "pattern": [{"LOWER": "20"}, {"LOWER": "metrin"}]},
    {"label": "MEASUREMENT", "pattern": [{"LOWER": "kahden"}, {"LOWER": "metrin"}]},
    {"label": "MEASUREMENT", "pattern": [{"LOWER": "2"}, {"LOWER": "metrin"}]},
    {"label": "MEASUREMENT", "pattern": [{"LOWER": "metrin"}, {"LOWER": "päässä"}]},
    {"label": "MEASUREMENT", "pattern": [{"TEXT": {"REGEX": r"^\d+$"}}, {"LOWER": "metrin"}]},
    {"label": "MEASUREMENT", "pattern": [{"TEXT": {"REGEX": r"^\d+$"}}, {"LOWER": "metriä"}]},
    # Times
    {"label": "MEASUREMENT", "pattern": [{"LOWER": "30"}, {"LOWER": "sekuntia"}]},
    {"label": "MEASUREMENT", "pattern": [{"LOWER": "45"}, {"LOWER": "sekuntia"}]},
    {"label": "MEASUREMENT", "pattern": [{"LOWER": "kolmen"}, {"LOWER": "minuutin"}]},
    {"label": "MEASUREMENT", "pattern": [{"LOWER": "3"}, {"LOWER": "minuutin"}]},
    {"label": "MEASUREMENT", "pattern": [{"TEXT": {"REGEX": r"^\d+$"}}, {"LOWER": "sekuntia"}]},
    {"label": "MEASUREMENT", "pattern": [{"TEXT": {"REGEX": r"^\d+$"}}, {"LOWER": "minuutin"}]},
    {"label": "MEASUREMENT", "pattern": [{"TEXT": {"REGEX": r"^\d+$"}}, {"LOWER": "minuuttia"}]},
    # Dimensions
    {"label": "MEASUREMENT", "pattern": [{"LOWER": "20"}, {"LOWER": "cm"}]},
    {"label": "MEASUREMENT", "pattern": [{"LOWER": "30"}, {"LOWER": "cm"}]},
    {"label": "MEASUREMENT", "pattern": [{"TEXT": {"REGEX": r"^\d+$"}}, {"LOWER": "cm"}]},
]

# Game concept patterns
GAME_CONCEPT_PATTERNS = [
    # Lie
    {"label": "GAME_CONCEPT", "pattern": "lie"},
    {"label": "GAME_CONCEPT", "pattern": "lien"},
    {"label": "GAME_CONCEPT", "pattern": [{"LOWER": "heittopaikka"}, {"TEXT": "("}, {"LOWER": "lie"}, {"TEXT": ")"}]},
    # Fairway
    {"label": "GAME_CONCEPT", "pattern": "väylä"},
    {"label": "GAME_CONCEPT", "pattern": "väylän"},
    {"label": "GAME_CONCEPT", "pattern": "väylällä"},
    {"label": "GAME_CONCEPT", "pattern": "väylältä"},
    {"label": "GAME_CONCEPT", "pattern": "väyliä"},
    # Round
    {"label": "GAME_CONCEPT", "pattern": "kierros"},
    {"label": "GAME_CONCEPT", "pattern": "kierroksen"},
    {"label": "GAME_CONCEPT", "pattern": "kierroksella"},
    # Score
    {"label": "GAME_CONCEPT", "pattern": "tulos"},
    {"label": "GAME_CONCEPT", "pattern": "tuloksen"},
    {"label": "GAME_CONCEPT", "pattern": "tulokseen"},
    {"label": "GAME_CONCEPT", "pattern": "tulokseksi"},
    {"label": "GAME_CONCEPT", "pattern": "väylätulos"},
    {"label": "GAME_CONCEPT", "pattern": "kokonaistulos"},
    # Par
    {"label": "GAME_CONCEPT", "pattern": "par"},
    {"label": "GAME_CONCEPT", "pattern": [{"LOWER": "par"}, {"TEXT": "+"}, {"TEXT": {"REGEX": r"^\d+$"}}]},
    # Support point
    {"label": "GAME_CONCEPT", "pattern": "tukipiste"},
    {"label": "GAME_CONCEPT", "pattern": "tukipisteen"},
    {"label": "GAME_CONCEPT", "pattern": "tukipisteiden"},
    {"label": "GAME_CONCEPT", "pattern": "tukipisteitä"},
    # Play line
    {"label": "GAME_CONCEPT", "pattern": "pelilinja"},
    {"label": "GAME_CONCEPT", "pattern": "pelilinjalla"},
    {"label": "GAME_CONCEPT", "pattern": "pelilinjan"},
    # Lost disc
    {"label": "GAME_CONCEPT", "pattern": [{"LOWER": "kadonnut"}, {"LOWER": "kiekko"}]},
    {"label": "GAME_CONCEPT", "pattern": [{"LOWER": "lost"}, {"LOWER": "disc"}]},
    # Misplay
    {"label": "GAME_CONCEPT", "pattern": [{"LOWER": "virheellinen"}, {"LOWER": "peli"}]},
]

# Combine all patterns
ALL_PATTERNS = (
    RULE_REF_PATTERNS +
    PENALTY_PATTERNS +
    AREA_PATTERNS +
    THROW_TYPE_PATTERNS +
    ROLE_PATTERNS +
    EQUIPMENT_PATTERNS +
    MEASUREMENT_PATTERNS +
    GAME_CONCEPT_PATTERNS
)


def get_all_patterns():
    """Return all entity patterns."""
    return ALL_PATTERNS


def get_patterns_by_type(entity_type: str):
    """Return patterns for a specific entity type."""
    pattern_map = {
        "RULE_REF": RULE_REF_PATTERNS,
        "PENALTY": PENALTY_PATTERNS,
        "AREA": AREA_PATTERNS,
        "THROW_TYPE": THROW_TYPE_PATTERNS,
        "ROLE": ROLE_PATTERNS,
        "EQUIPMENT": EQUIPMENT_PATTERNS,
        "MEASUREMENT": MEASUREMENT_PATTERNS,
        "GAME_CONCEPT": GAME_CONCEPT_PATTERNS,
    }
    return pattern_map.get(entity_type, [])
