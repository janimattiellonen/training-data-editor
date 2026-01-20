#!/usr/bin/env python3
"""
PDGA Rules Search System.

Combines the PDGA NLP model with pgvector for intelligent rule search.

Features:
- Semantic search using vector similarity
- Entity extraction from queries
- Entity-based filtering
- Highlighted results

Usage:
    # Simple search
    python pdga_search.py "Mitä tapahtuu kun kiekko menee OB:lle?"

    # Interactive mode
    python pdga_search.py --interactive

    # Filter by entity type
    python pdga_search.py "rangaistus" --entity-type PENALTY
"""

import argparse
from dataclasses import dataclass

import psycopg
from rich.console import Console
from rich.table import Table
from rich.text import Text

from pdga_nlp import load_pdga_model, extract_entities, extract_entities_by_type

# Configuration
DATABASE_URL = "postgresql://postgres:postgres@localhost:5439/sliding-window"

console = Console()


@dataclass
class SearchResult:
    """A search result with metadata."""
    doc_id: int
    text: str
    start_pos: int
    end_pos: int
    similarity: float
    entities: list[dict]


def search_rules(
    nlp,
    query: str,
    limit: int = 5,
    min_similarity: float = 0.0,
) -> list[SearchResult]:
    """
    Search for rules matching the query using vector similarity.

    Args:
        nlp: spaCy model for generating embeddings
        query: Search query text
        limit: Maximum number of results
        min_similarity: Minimum similarity threshold (0-1)

    Returns:
        List of SearchResult objects
    """
    # Generate query embedding
    doc = nlp(query)
    query_embedding = doc.vector.tolist()

    results = []

    with psycopg.connect(DATABASE_URL) as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT
                    doc_id,
                    text,
                    start_pos,
                    end_pos,
                    1 - (embedding <=> %s::vector) AS similarity
                FROM chunks
                WHERE 1 - (embedding <=> %s::vector) >= %s
                ORDER BY embedding <=> %s::vector
                LIMIT %s
                """,
                (query_embedding, query_embedding, min_similarity, query_embedding, limit)
            )

            for row in cur.fetchall():
                doc_id, text, start_pos, end_pos, similarity = row

                # Extract entities from the result text
                entities = extract_entities(nlp, text)

                results.append(SearchResult(
                    doc_id=doc_id,
                    text=text,
                    start_pos=start_pos,
                    end_pos=end_pos,
                    similarity=similarity,
                    entities=entities,
                ))

    return results


def search_by_entity_type(
    nlp,
    query: str,
    entity_types: list[str],
    limit: int = 10,
) -> list[SearchResult]:
    """
    Search for rules and filter by entity types present in results.

    Args:
        nlp: spaCy model
        query: Search query text
        entity_types: List of entity types to filter by (e.g., ["PENALTY", "RULE_REF"])
        limit: Maximum results to return

    Returns:
        List of SearchResult objects containing the specified entity types
    """
    # Get more results initially to filter
    all_results = search_rules(nlp, query, limit=limit * 3)

    # Filter to results containing the specified entity types
    filtered = []
    for result in all_results:
        result_entity_types = {e["label"] for e in result.entities}
        if any(et in result_entity_types for et in entity_types):
            filtered.append(result)
            if len(filtered) >= limit:
                break

    return filtered


def highlight_entities(text: str, entities: list[dict]) -> Text:
    """Create rich Text with highlighted entities."""
    rich_text = Text(text)

    # Sort entities by start position (reverse) to apply highlights from end
    sorted_entities = sorted(entities, key=lambda e: e["start"], reverse=True)

    # Color mapping for entity types
    colors = {
        "RULE_REF": "bold cyan",
        "PENALTY": "bold red",
        "AREA": "bold green",
        "THROW_TYPE": "bold yellow",
        "ROLE": "bold magenta",
        "EQUIPMENT": "bold blue",
        "MEASUREMENT": "bold white",
        "GAME_CONCEPT": "italic",
    }

    for ent in sorted_entities:
        style = colors.get(ent["label"], "bold")
        rich_text.stylize(style, ent["start"], ent["end"])

    return rich_text


def display_results(results: list[SearchResult], show_entities: bool = True) -> None:
    """Display search results in a formatted table."""
    if not results:
        console.print("[yellow]No results found.[/yellow]")
        return

    for i, result in enumerate(results, 1):
        console.print(f"\n[bold]#{i}[/bold] (similarity: {result.similarity:.4f})")
        console.print("-" * 60)

        # Display text with highlighted entities
        highlighted = highlight_entities(result.text, result.entities)
        console.print(highlighted)

        if show_entities and result.entities:
            # Group entities by type
            by_type: dict[str, list[str]] = {}
            for ent in result.entities:
                if ent["label"] not in by_type:
                    by_type[ent["label"]] = []
                if ent["text"] not in by_type[ent["label"]]:
                    by_type[ent["label"]].append(ent["text"])

            console.print("\n[dim]Entities:[/dim]", end=" ")
            parts = []
            for label, texts in sorted(by_type.items()):
                parts.append(f"[dim]{label}:[/dim] {', '.join(texts[:3])}")
            console.print(" | ".join(parts))


def display_query_analysis(nlp, query: str) -> None:
    """Display analysis of the query."""
    entities_by_type = extract_entities_by_type(nlp, query)

    if entities_by_type:
        console.print("\n[bold]Query Analysis:[/bold]")
        for label, texts in sorted(entities_by_type.items()):
            console.print(f"  [{label}] {', '.join(texts)}")
    console.print()


def interactive_mode(nlp) -> None:
    """Run interactive search mode."""
    console.print("\n[bold]PDGA Rules Search[/bold]")
    console.print("Enter your question in Finnish. Commands: /quit, /help\n")

    while True:
        try:
            query = console.input("[bold green]> [/bold green]").strip()

            if not query:
                continue

            if query.lower() in ["/quit", "/exit", "/q"]:
                console.print("Goodbye!")
                break

            if query.lower() == "/help":
                console.print("""
[bold]Commands:[/bold]
  /quit, /exit, /q  - Exit
  /help             - Show this help
  /entities <text>  - Analyze entities in text

[bold]Search tips:[/bold]
  - Ask questions in Finnish
  - Use disc golf terms (OB, drop zone, mando)
  - Include rule numbers if known (802.04)

[bold]Entity types:[/bold]
  RULE_REF, PENALTY, AREA, THROW_TYPE, ROLE, EQUIPMENT, MEASUREMENT, GAME_CONCEPT
                """)
                continue

            if query.lower().startswith("/entities "):
                text = query[10:]
                display_query_analysis(nlp, text)
                continue

            # Analyze the query
            display_query_analysis(nlp, query)

            # Search
            console.print("[dim]Searching...[/dim]")
            results = search_rules(nlp, query, limit=5)
            display_results(results)

        except KeyboardInterrupt:
            console.print("\nGoodbye!")
            break


def main():
    parser = argparse.ArgumentParser(
        description="Search PDGA rules using semantic search and NLP."
    )
    parser.add_argument(
        "query",
        nargs="?",
        help="Search query in Finnish"
    )
    parser.add_argument(
        "--limit", "-n",
        type=int,
        default=5,
        help="Number of results (default: 5)"
    )
    parser.add_argument(
        "--entity-type", "-e",
        action="append",
        choices=["RULE_REF", "PENALTY", "AREA", "THROW_TYPE", "ROLE", "EQUIPMENT", "MEASUREMENT", "GAME_CONCEPT"],
        help="Filter results by entity type (can be used multiple times)"
    )
    parser.add_argument(
        "--interactive", "-i",
        action="store_true",
        help="Run in interactive mode"
    )
    parser.add_argument(
        "--no-highlight",
        action="store_true",
        help="Disable entity highlighting"
    )
    parser.add_argument(
        "--analyze-only",
        action="store_true",
        help="Only analyze the query, don't search"
    )

    args = parser.parse_args()

    console.print("[dim]Loading PDGA NLP model...[/dim]")
    nlp = load_pdga_model()

    if args.interactive:
        interactive_mode(nlp)
        return

    if not args.query:
        parser.print_help()
        return

    # Analyze query
    display_query_analysis(nlp, args.query)

    if args.analyze_only:
        return

    # Search
    console.print("[dim]Searching...[/dim]")

    if args.entity_type:
        results = search_by_entity_type(nlp, args.query, args.entity_type, args.limit)
    else:
        results = search_rules(nlp, args.query, args.limit)

    display_results(results, show_entities=not args.no_highlight)


if __name__ == "__main__":
    main()
