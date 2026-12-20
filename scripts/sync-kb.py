#!/usr/bin/env python3
"""Rebuild the DK7 portfolio knowledge base from public pages and product docs.

Usage:
    python3 scripts/sync-kb.py

The script is intentionally dependency-free (Python standard library only).
It writes kb.json in the repository root. Each chunk is a small JSON object with
text plus keywords/tags so the Worker can BM25 over the content and its metadata.
"""

from __future__ import annotations

import hashlib
import json
import re
from html.parser import HTMLParser
from pathlib import Path
from typing import Any
from datetime import datetime, timezone

ROOT = Path(__file__).resolve().parents[1]
DROPINS_FRONTEND = ROOT.parent / "work" / "dropping-ai" / "frontend"
TODAY = datetime.now(timezone.utc).strftime("%Y-%m-%d")

PORTFOLIO_PAGES = {
    "index.html": ("https://dilshanking7.github.io/", ["home", "portfolio", "developer"]),
    "about.html": ("https://dilshanking7.github.io/about.html", ["about", "story"]),
    "skills.html": ("https://dilshanking7.github.io/skills.html", ["skills", "stack"]),
    "projects.html": ("https://dilshanking7.github.io/projects.html", ["projects", "work"]),
    "services.html": ("https://dilshanking7.github.io/services.html", ["services", "pricing"]),
    "contact.html": ("https://dilshanking7.github.io/contact.html", ["contact"]),
    "profile.html": ("https://dilshanking7.github.io/profile.html", ["profile", "faq"]),
}
# Optional alias mentioned in the request; projects.html is the live work archive.
if (ROOT / "work.html").exists():
    PORTFOLIO_PAGES["work.html"] = (
        "https://dilshanking7.github.io/work.html",
        ["projects", "work"],
    )

STOPWORDS = set(
    """
    a an and are as at be been but by can could did do does for from had has have
    how i if in into is it its me my of on or our should so that the their them
    then there these they this those to too us was we were what when where which
    who whom why will with would you your yors
    """.split()
)


class TextExtractor(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.title_parts: list[str] = []
        self.description_parts: list[str] = []
        self.body_parts: list[str] = []
        self._skip_depth = 0
        self._in_title = False

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        if tag in {"script", "style", "svg", "noscript"}:
            self._skip_depth += 1
        if tag == "title":
            self._in_title = True
        if tag == "meta":
            data = dict(attrs)
            if (data.get("name") or "").lower() == "description":
                content = data.get("content")
                if content:
                    self.description_parts.append(content)

    def handle_endtag(self, tag: str) -> None:
        if tag in {"script", "style", "svg", "noscript"} and self._skip_depth:
            self._skip_depth -= 1
        if tag == "title":
            self._in_title = False

    def handle_data(self, data: str) -> None:
        if self._skip_depth:
            return
        if self._in_title:
            self.title_parts.append(data)
        else:
            self.body_parts.append(data)


def clean_text(value: str) -> str:
    value = value.replace("\u00a0", " ")
    value = re.sub(r"\s+", " ", value)
    return value.strip()


def extract_html(path: Path) -> tuple[str, str, str]:
    parser = TextExtractor()
    parser.feed(path.read_text(encoding="utf-8", errors="replace"))
    title = clean_text(" ".join(parser.title_parts))
    description = clean_text(" ".join(parser.description_parts))
    body = clean_text(" ".join(parser.body_parts))
    return title, description, body


def slug(value: str) -> str:
    value = value.lower()
    value = re.sub(r"[^a-z0-9]+", "-", value).strip("-")
    return value[:80] or "chunk"


def stable_id(prefix: str, text: str, index: int) -> str:
    digest = hashlib.sha1(text.encode("utf-8")).hexdigest()[:8]
    return f"{prefix}-{index + 1}-{digest}"


def top_terms(text: str, limit: int = 12) -> list[str]:
    words = re.findall(r"[A-Za-z][A-Za-z0-9+/-]{2,}", text.lower())
    counts: dict[str, int] = {}
    for word in words:
        if word in STOPWORDS or len(word) < 3:
            continue
        counts[word] = counts.get(word, 0) + 1
    ordered = sorted(counts.items(), key=lambda item: (-item[1], item[0]))
    return [word for word, _ in ordered[:limit]]


def unique(values: list[str], limit: int = 24) -> list[str]:
    seen: set[str] = set()
    result: list[str] = []
    for value in values:
        clean = clean_text(value)
        if not clean or clean.lower() in seen:
            continue
        seen.add(clean.lower())
        result.append(clean)
        if len(result) >= limit:
            break
    return result


def keywords_for(title: str, description: str, chunk: str, extra: list[str] | None = None) -> list[str]:
    base = [title, description, *(extra or [])]
    return unique(
        base
        + top_terms(chunk, 14)
        + [term for term in (extra or []) if term],
        24,
    )


def split_text(text: str, max_chars: int = 900) -> list[str]:
    """Split prose into small chunks with paragraph boundaries."""
    paragraphs = [p.strip() for p in re.split(r"\n{2,}", text) if p.strip()]
    chunks: list[str] = []
    current = ""

    def flush() -> None:
        nonlocal current
        if current.strip():
            chunks.append(current.strip())
        current = ""

    for paragraph in paragraphs:
        if len(paragraph) > max_chars:
            sentences = re.split(r"(?<=[.!?])\s+", paragraph)
            for sentence in sentences:
                if not current:
                    current = sentence
                elif len(current) + len(sentence) + 1 <= max_chars:
                    current += " " + sentence
                else:
                    flush()
                    current = sentence
        elif not current:
            current = paragraph
        elif len(current) + len(paragraph) + 2 <= max_chars:
            current += "\n\n" + paragraph
        else:
            flush()
            current = paragraph
    flush()
    return [chunk for chunk in chunks if len(chunk) >= 40]


def make_chunk(
    *,
    title: str,
    text: str,
    url: str,
    source: str,
    category: str,
    tags: list[str],
    keywords_extra: list[str] | None = None,
) -> dict[str, Any]:
    return {
        "id": stable_id(slug(title), text, 0),
        "title": clean_text(title)[:240],
        "category": category,
        "text": clean_text(text),
        "keywords": keywords_for(title, "", text, keywords_extra),
        "tags": unique([*tags, "Dilshan Ansari", "Dhanbad"], 16),
        "url": url,
        "source": source,
        "updated": TODAY,
    }


def page_chunks(path: Path, url: str, tags: list[str]) -> list[dict[str, Any]]:
    if not path.exists():
        return []
    title, description, body = extract_html(path)
    if not body:
        return []
    result: list[dict[str, Any]] = []
    for index, chunk in enumerate(split_text(body)):
        result.append(
            make_chunk(
                title=f"{title or path.stem} — section {index + 1}",
                text=chunk,
                url=url,
                source="portfolio-page",
                category="portfolio",
                tags=tags,
                keywords_extra=[description],
            )
        )
    return result


def markdown_chunks(path: Path, url: str, tags: list[str], category: str) -> list[dict[str, Any]]:
    if not path.exists():
        return []
    lines = path.read_text(encoding="utf-8", errors="replace").splitlines()
    sections: list[tuple[str, list[str]]] = []
    heading = "Overview"
    body: list[str] = []

    def flush() -> None:
        if body:
            text = clean_text(f"{heading}\n" + "\n".join(body))
            if len(text) >= 40:
                sections.append((heading, [text]))
        body.clear()

    for line in lines:
        if line.startswith("#"):
            flush()
            heading = line.lstrip("#").strip() or "Overview"
        else:
            body.append(line)
    flush()

    result: list[dict[str, Any]] = []
    for index, (section_heading, parts) in enumerate(sections):
        text = "\n\n".join(parts)
        for part_index, part in enumerate(split_text(text), start=1):
            result.append(
                make_chunk(
                    title=section_heading,
                    text=part,
                    url=url,
                    source="knowledge-file",
                    category=category,
                    tags=tags,
                )
            )
    return result


def dropins_chunks() -> list[dict[str, Any]]:
    result: list[dict[str, Any]] = []
    tags = [
        "DropPing AI",
        "Meta automation",
        "Instagram DM bot",
        "Facebook Messenger automation",
        "WhatsApp Business",
        "MCP server",
        "AI agent",
        "AES-256-GCM",
        "pricing",
        "Dilshan Ansari",
    ]
    for filename in ("llms.txt", "llms-full.txt"):
        path = DROPINS_FRONTEND / "public" / filename
        result.extend(
            markdown_chunks(
                path,
                "https://dropping-ai.vercel.app/",
                tags,
                "dropping-ai",
            )
        )
    return result


def dk7_ai_chunk() -> dict[str, Any]:
    text = (
        "DK7 AI is Dilshan Ansari's live portfolio chat assistant. How it works: it is grounded in the "
        "public portfolio and the DropPing AI product notes, uses retrieval before generation, and is available from the Ask Dilshan launcher or https://dilshanking7.github.io/#dk7-ai. "
        "It is not the same product as DropPing AI. Working in short: it finds the best public portfolio notes, then asks Workers AI to answer only from that context."
    )
    return make_chunk(
        title="DK7 AI portfolio assistant — how it works",
        text=text,
        url="https://dilshanking7.github.io/#dk7-ai",
        source="dk7-ai",
        category="assistant",
        tags=["DK7 AI", "RAG", "portfolio assistant", "AI chat", "Ask Dilshan", "retrieval", "BM25"],
        keywords_extra=["BM25", "Workers AI", "Cloudflare", "grounded answers", "how it works", "working", "chat assistant", "portfolio AI", "RAG pipeline"],
    )


def dedupe(chunks: list[dict[str, Any]]) -> list[dict[str, Any]]:
    seen: set[tuple[str, str]] = set()
    result: list[dict[str, Any]] = []
    for chunk in chunks:
        key = (chunk["title"].lower(), chunk["text"][:240])
        if key in seen:
            continue
        seen.add(key)
        result.append(chunk)
    return result


def main() -> int:
    chunks: list[dict[str, Any]] = []

    for filename, (url, tags) in PORTFOLIO_PAGES.items():
        chunks.extend(page_chunks(ROOT / filename, url, tags))

    chunks.extend(
        markdown_chunks(
            ROOT / "portfolio-ai-kb.txt",
            "https://dilshanking7.github.io/portfolio-ai-kb.txt",
            ["portfolio", "knowledge base", "Dilshan Ansari", "Dhanbad", "RAG"],
            "portfolio",
        )
    )
    chunks.extend(dropins_chunks())
    chunks.append(dk7_ai_chunk())

    chunks = dedupe(chunks)
    for chunk in chunks:
        if not isinstance(chunk.get("keywords"), list) or not chunk["keywords"]:
            raise SystemExit(f"Missing keywords for chunk: {chunk.get('id')}")
        if not isinstance(chunk.get("tags"), list) or not chunk["tags"]:
            raise SystemExit(f"Missing tags for chunk: {chunk.get('id')}")

    payload = {
        "version": 1,
        "generated_at": datetime.now(timezone.utc).replace(microsecond=0).isoformat(),
        "generated_date": TODAY,
        "generator": "scripts/sync-kb.py",
        "canonical_site": "https://dilshanking7.github.io/",
        "sources": [
            "portfolio pages: index, about, skills, projects, services, contact, profile",
            "portfolio-ai-kb.txt",
            "DropPing AI public/llms.txt and public/llms-full.txt",
            "DK7 AI assistant note",
        ],
        "chunks": chunks,
    }

    output = ROOT / "kb.json"
    output.write_text(json.dumps(payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Wrote {output.relative_to(ROOT)} — {len(chunks)} chunks")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())