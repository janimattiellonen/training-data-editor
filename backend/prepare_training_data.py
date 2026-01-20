#!/usr/bin/env python3
"""
Prepare training data for custom NER model training.

This script:
1. Uses the pattern-based Entity Ruler to pre-annotate text
2. Exports annotations in spaCy's training format
3. Provides tools to review and correct annotations
4. Converts edited JSON back to spaCy format for training

Usage:
    # Generate training data from PDGA rules (as JSON for editing)
    python prepare_training_data.py ../../docs/pdga.txt --output data/training_data.json --format json

    # Convert edited JSON to spaCy format with train/dev split
    python prepare_training_data.py --from-json data/training_data.json --output data/training_data.spacy --split

    # Generate spaCy format directly (skipping manual review)
    python prepare_training_data.py ../../docs/pdga.txt --output data/training_data.spacy --split
"""

import argparse
import json
import random
from pathlib import Path

import spacy
from spacy.tokens import DocBin

from pdga_nlp import load_pdga_model


def extract_sentences(nlp, text: str) -> list[str]:
    """Extract sentences from text."""
    doc = nlp(text)
    sentences = []
    for sent in doc.sents:
        sentence = str(sent).strip()
        if len(sentence) > 10:  # Skip very short sentences
            sentences.append(sentence)
    return sentences


def create_training_example(nlp, sentence: str) -> dict | None:
    """
    Create a training example from a sentence.

    Returns dict with text and entities, or None if no entities found.
    """
    doc = nlp(sentence)

    if not doc.ents:
        return None

    entities = []
    for ent in doc.ents:
        entities.append((ent.start_char, ent.end_char, ent.label_))

    return {
        "text": sentence,
        "entities": entities,
    }


def prepare_training_data(
    nlp,
    file_path: str,
    max_examples: int | None = None,
    shuffle: bool = True,
) -> list[dict]:
    """
    Prepare training data from a text file.

    Args:
        nlp: spaCy model with Entity Ruler
        file_path: Path to source text file
        max_examples: Maximum number of examples to generate
        shuffle: Whether to shuffle the examples

    Returns:
        List of training examples
    """
    with open(file_path, "r", encoding="utf-8") as f:
        text = f.read()

    sentences = extract_sentences(nlp, text)
    print(f"Extracted {len(sentences)} sentences from {file_path}")

    examples = []
    for sentence in sentences:
        example = create_training_example(nlp, sentence)
        if example:
            examples.append(example)

    print(f"Created {len(examples)} training examples with entities")

    if shuffle:
        random.shuffle(examples)

    if max_examples and len(examples) > max_examples:
        examples = examples[:max_examples]

    return examples


def save_as_spacy(examples: list[dict], nlp, output_path: str) -> None:
    """Save training data in spaCy binary format."""
    doc_bin = DocBin()

    for example in examples:
        doc = nlp.make_doc(example["text"])
        ents = []
        for start, end, label in example["entities"]:
            span = doc.char_span(start, end, label=label)
            if span:
                ents.append(span)
        doc.ents = ents
        doc_bin.add(doc)

    doc_bin.to_disk(output_path)
    print(f"Saved {len(examples)} examples to {output_path}")


def save_as_json(examples: list[dict], output_path: str) -> None:
    """Save training data as JSON for manual review."""
    with open(output_path, "w", encoding="utf-8") as f:
        json.dump(examples, f, ensure_ascii=False, indent=2)
    print(f"Saved {len(examples)} examples to {output_path}")


def load_json_training_data(json_path: str) -> list[dict]:
    """Load training data from JSON file."""
    with open(json_path, "r", encoding="utf-8") as f:
        return json.load(f)


def convert_json_to_spacy(json_path: str, output_path: str) -> None:
    """Convert JSON training data to spaCy format."""
    nlp = spacy.blank("fi")
    examples = load_json_training_data(json_path)
    save_as_spacy(examples, nlp, output_path)


def split_training_data(
    examples: list[dict],
    train_ratio: float = 0.8,
) -> tuple[list[dict], list[dict]]:
    """Split examples into train and dev sets."""
    random.shuffle(examples)
    split_idx = int(len(examples) * train_ratio)
    return examples[:split_idx], examples[split_idx:]


def print_example(example: dict) -> None:
    """Pretty print a training example."""
    print(f"\nText: {example['text']}")
    print("Entities:")
    for start, end, label in example["entities"]:
        entity_text = example["text"][start:end]
        print(f"  [{label}] '{entity_text}' ({start}:{end})")


def main():
    parser = argparse.ArgumentParser(
        description="Prepare training data for PDGA NER model."
    )
    parser.add_argument(
        "file_path",
        nargs="?",
        help="Path to source text file (not needed with --from-json)"
    )
    parser.add_argument(
        "--output", "-o",
        default="training_data.spacy",
        help="Output file path (default: training_data.spacy)"
    )
    parser.add_argument(
        "--format", "-f",
        choices=["spacy", "json"],
        default="spacy",
        help="Output format (default: spacy)"
    )
    parser.add_argument(
        "--max-examples", "-n",
        type=int,
        help="Maximum number of examples to generate"
    )
    parser.add_argument(
        "--split",
        action="store_true",
        help="Split into train/dev sets (80/20)"
    )
    parser.add_argument(
        "--preview",
        type=int,
        default=0,
        help="Preview N examples before saving"
    )
    parser.add_argument(
        "--model",
        help="Path to a trained spaCy model (default: use pattern-based model)"
    )
    parser.add_argument(
        "--from-json",
        help="Convert edited JSON file to spaCy format (preserves manual corrections)"
    )

    args = parser.parse_args()

    # Mode 1: Convert edited JSON to spaCy format
    if args.from_json:
        print(f"Loading edited training data from: {args.from_json}")
        examples = load_json_training_data(args.from_json)
        print(f"Loaded {len(examples)} examples")

        nlp = spacy.blank("fi")

        if args.preview > 0:
            print(f"\n--- Preview of {min(args.preview, len(examples))} examples ---")
            for example in examples[:args.preview]:
                print_example(example)

        if args.split:
            train_examples, dev_examples = split_training_data(examples)
            print(f"\nSplit: {len(train_examples)} train, {len(dev_examples)} dev")

            output_path = Path(args.output)
            train_path = output_path.with_stem(f"{output_path.stem}_train")
            dev_path = output_path.with_stem(f"{output_path.stem}_dev")

            save_as_spacy(train_examples, nlp, str(train_path))
            save_as_spacy(dev_examples, nlp, str(dev_path))
        else:
            save_as_spacy(examples, nlp, args.output)

        print("\nDone! Now train the model:")
        print("   python -m spacy train config.cfg --output ./output "
              "--paths.train ./data/training_data_train.spacy "
              "--paths.dev ./data/training_data_dev.spacy")
        return

    # Mode 2: Generate training data from source text
    if not args.file_path:
        parser.error("file_path is required when not using --from-json")

    if args.model:
        print(f"Loading trained model from: {args.model}")
        nlp = spacy.load(args.model)
    else:
        print("Loading PDGA NLP model...")
        nlp = load_pdga_model()

    print(f"\nPreparing training data from: {args.file_path}")
    examples = prepare_training_data(
        nlp,
        args.file_path,
        max_examples=args.max_examples,
    )

    if args.preview > 0:
        print(f"\n--- Preview of {min(args.preview, len(examples))} examples ---")
        for example in examples[:args.preview]:
            print_example(example)

    if args.split:
        train_examples, dev_examples = split_training_data(examples)
        print(f"\nSplit: {len(train_examples)} train, {len(dev_examples)} dev")

        output_path = Path(args.output)
        train_path = output_path.with_stem(f"{output_path.stem}_train")
        dev_path = output_path.with_stem(f"{output_path.stem}_dev")

        if args.format == "json":
            save_as_json(train_examples, str(train_path))
            save_as_json(dev_examples, str(dev_path))
        else:
            save_as_spacy(train_examples, nlp, str(train_path))
            save_as_spacy(dev_examples, nlp, str(dev_path))
    else:
        if args.format == "json":
            save_as_json(examples, args.output)
        else:
            save_as_spacy(examples, nlp, args.output)

    print("\nDone!")
    if args.format == "json":
        print("\nNext steps:")
        print("1. Review and correct annotations in the JSON file")
        print("2. Convert to spaCy format:")
        print(f"   python prepare_training_data.py --from-json {args.output} "
              "--output data/training_data.spacy --split")
        print("3. Train the model:")
        print("   python -m spacy train config.cfg --output ./output "
              "--paths.train ./data/training_data_train.spacy "
              "--paths.dev ./data/training_data_dev.spacy")


if __name__ == "__main__":
    main()
