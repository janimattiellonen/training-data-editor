#!/usr/bin/env python3
"""
PDGA Rules NLP Model.

Creates a custom spaCy NLP pipeline based on fi_core_news_lg with
disc golf-specific entity recognition using Entity Ruler patterns.

Usage:
    # Load the model
    from pdga_nlp import load_pdga_model
    nlp = load_pdga_model()

    # Process text
    doc = nlp("Pelaaja rikkoi sääntöä 802.04.B ja sai varoituksen.")
    for ent in doc.ents:
        print(ent.text, ent.label_)
"""

import spacy
from spacy.language import Language

from pdga_patterns import get_all_patterns

# Model save path
MODEL_PATH = "pdga_fi_model"


def load_pdga_model(use_saved: bool = False) -> Language:
    """
    Load the PDGA-enhanced Finnish NLP model.

    Args:
        use_saved: If True, try to load from saved model first.

    Returns:
        spaCy Language object with PDGA entity patterns.
    """
    if use_saved:
        try:
            return spacy.load(MODEL_PATH)
        except OSError:
            pass  # Fall through to create new model

    # Load base Finnish model
    print("Loading base model 'fi_core_news_lg'...")
    nlp = spacy.load("fi_core_news_lg")

    # Add Entity Ruler before NER to prioritize our patterns
    print("Adding PDGA Entity Ruler...")
    ruler = nlp.add_pipe("entity_ruler", before="ner")
    ruler.add_patterns(get_all_patterns())

    print(f"Model loaded with {len(get_all_patterns())} PDGA patterns.")
    return nlp


def save_model(nlp: Language, path: str = MODEL_PATH) -> None:
    """Save the model to disk."""
    nlp.to_disk(path)
    print(f"Model saved to '{path}'")


def extract_entities(nlp: Language, text: str) -> list[dict]:
    """
    Extract entities from text.

    Args:
        nlp: The spaCy Language object.
        text: Text to process.

    Returns:
        List of entity dictionaries with text, label, start, end.
    """
    doc = nlp(text)
    entities = []

    for ent in doc.ents:
        entities.append({
            "text": ent.text,
            "label": ent.label_,
            "start": ent.start_char,
            "end": ent.end_char,
        })

    return entities


def extract_entities_by_type(nlp: Language, text: str) -> dict[str, list[str]]:
    """
    Extract entities grouped by type.

    Args:
        nlp: The spaCy Language object.
        text: Text to process.

    Returns:
        Dictionary mapping entity labels to lists of entity texts.
    """
    doc = nlp(text)
    entities_by_type: dict[str, list[str]] = {}

    for ent in doc.ents:
        if ent.label_ not in entities_by_type:
            entities_by_type[ent.label_] = []
        if ent.text not in entities_by_type[ent.label_]:
            entities_by_type[ent.label_].append(ent.text)

    return entities_by_type


def analyze_document(nlp: Language, file_path: str) -> dict:
    """
    Analyze a document and return entity statistics.

    Args:
        nlp: The spaCy Language object.
        file_path: Path to the text file.

    Returns:
        Dictionary with entity counts and unique entities by type.
    """
    with open(file_path, "r", encoding="utf-8") as f:
        text = f.read()

    doc = nlp(text)

    # Count entities by type
    entity_counts: dict[str, int] = {}
    unique_entities: dict[str, set[str]] = {}

    for ent in doc.ents:
        entity_counts[ent.label_] = entity_counts.get(ent.label_, 0) + 1
        if ent.label_ not in unique_entities:
            unique_entities[ent.label_] = set()
        unique_entities[ent.label_].add(ent.text)

    return {
        "total_entities": len(doc.ents),
        "entity_counts": entity_counts,
        "unique_entities": {k: sorted(v) for k, v in unique_entities.items()},
    }


if __name__ == "__main__":
    import argparse

    parser = argparse.ArgumentParser(
        description="PDGA Rules NLP Model - Extract disc golf entities from Finnish text."
    )
    parser.add_argument(
        "file_path",
        nargs="?",
        help="Path to text file to analyze"
    )
    parser.add_argument(
        "--save",
        action="store_true",
        help="Save the model to disk after loading"
    )
    parser.add_argument(
        "--interactive",
        action="store_true",
        help="Run in interactive mode"
    )

    args = parser.parse_args()

    nlp = load_pdga_model()

    if args.save:
        save_model(nlp)

    if args.file_path:
        print(f"\nAnalyzing: {args.file_path}")
        print("=" * 60)

        results = analyze_document(nlp, args.file_path)

        print(f"\nTotal entities found: {results['total_entities']}")
        print("\nEntities by type:")
        for label, count in sorted(results["entity_counts"].items()):
            print(f"  {label}: {count}")

        print("\nUnique entities by type:")
        for label, entities in sorted(results["unique_entities"].items()):
            print(f"\n  {label} ({len(entities)} unique):")
            for entity in entities[:10]:  # Show first 10
                print(f"    - {entity}")
            if len(entities) > 10:
                print(f"    ... and {len(entities) - 10} more")

    elif args.interactive:
        print("\nInteractive mode. Enter text to analyze (Ctrl+C to exit):")
        while True:
            try:
                text = input("\n> ")
                if not text.strip():
                    continue

                entities = extract_entities(nlp, text)
                if entities:
                    print("\nEntities found:")
                    for ent in entities:
                        print(f"  [{ent['label']}] {ent['text']}")
                else:
                    print("No entities found.")
            except KeyboardInterrupt:
                print("\nExiting.")
                break
    else:
        # Demo mode
        print("\nDemo - analyzing sample text:")
        sample_text = """
        Pelaaja rikkoi sääntöä 802.04.B tiialueella ja sai varoituksen.
        Kiekko päätyi OB-alueelle 10 metrin päässä korista.
        Kilpailunjohtaja antoi yhden rangaistusheiton.
        Pelaajan tulee heittää drop zonelta 30 sekunnin kuluessa.
        """

        print(f"\nSample: {sample_text.strip()}")
        print("-" * 60)

        entities = extract_entities(nlp, sample_text)
        for ent in entities:
            print(f"  [{ent['label']:15}] {ent['text']}")
