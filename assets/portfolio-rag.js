(function () {
  "use strict";
  if (window.PortfolioRAG) return;

  const BASE = (typeof location !== "undefined" && location.origin)
    ? location.origin + "/"
    : "https://dilshanking7.github.io/";

  const RAW = "https://raw.githubusercontent.com/dilshanking7/dilshanking7.github.io/main/";
  const SOURCES = [
    { name: "portfolio-ai-kb.txt", url: new URL("portfolio-ai-kb.txt", BASE).href, fallback: RAW + "portfolio-ai-kb.txt" },
    { name: "llms-full.txt", url: new URL("llms-full.txt", BASE).href, fallback: RAW + "llms-full.txt" },
    { name: "llms.txt", url: new URL("llms.txt", BASE).href, fallback: RAW + "llms.txt" },
    { name: "ai-profile.json", url: new URL("ai-profile.json", BASE).href, fallback: RAW + "ai-profile.json" }
  ];

  const ENDPOINT = "https://text.pollinations.ai/openai";
  const MODEL = "";
  const TOP_K = 5;

  function tokenize(text) {
    return (String(text).toLowerCase().match(/[a-z0-9]+(?:[.'/-][a-z0-9]+)*/g) || [])
      .filter((token) => token.length > 1);
  }

  function chunkText(text, maxChars = 900, overlap = 140) {
    const paragraphs = String(text).split(/\n{2,}/).map((part) => part.trim()).filter(Boolean);
    const chunks = [];
    let current = "";

    const push = () => {
      if (current.trim()) chunks.push(current.trim());
      current = "";
    };

    for (const paragraph of paragraphs) {
      if (paragraph.length > maxChars) {
        const parts = paragraph.match(/[^.!?]+[.!?]*/g) || [paragraph];
        for (const part of parts) {
          if (!current) {
            current = part;
          } else if ((current + "\n\n" + part).length <= maxChars) {
            current += "\n\n" + part;
          } else {
            push();
            current = part;
          }
        }
      } else if (!current) {
        current = paragraph;
      } else if ((current + "\n\n" + paragraph).length <= maxChars) {
        current += "\n\n" + paragraph;
      } else {
        push();
        current = paragraph;
      }
    }

    push();
    return chunks.filter((chunk) => chunk.length >= 40);
  }

  function buildIndex(chunks) {
    const docs = chunks.map((chunk) => {
      const tokens = tokenize(chunk.text);
      const tf = new Map();
      for (const token of tokens) tf.set(token, (tf.get(token) || 0) + 1);
      return Object.assign({}, chunk, { tf, dl: tokens.length });
    });

    const df = new Map();
    for (const doc of docs) {
      new Set(doc.tf.keys()).forEach((term) => df.set(term, (df.get(term) || 0) + 1));
    }

    const total = Math.max(docs.length, 1);
    const avgdl = docs.reduce((sum, doc) => sum + doc.dl, 0) / total || 1;
    const idf = (term) => {
      const docsWithTerm = df.get(term) || 0;
      return Math.log(1 + (total - docsWithTerm + 0.5) / (docsWithTerm + 0.5));
    };

    return { docs, idf, avgdl, k1: 1.5, b: 0.75 };
  }

  function search(query, index, limit = TOP_K) {
    const terms = [...new Set(tokenize(query))];
    if (!terms.length) return [];

    return index.docs
      .map((doc) => {
        let score = 0;
        for (const term of terms) {
          const tf = doc.tf.get(term) || 0;
          if (!tf) continue;
          const denominator = tf + index.k1 * (1 - index.b + index.b * (doc.dl / index.avgdl));
          score += index.idf(term) * ((tf * (index.k1 + 1)) / denominator);
        }
        return Object.assign({}, doc, { score });
      })
      .filter((doc) => doc.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, limit);
  }

  const STOPWORDS = new Set([
    "a", "an", "and", "are", "as", "at", "be", "been", "but", "by", "can", "could",
    "did", "do", "does", "for", "from", "had", "has", "have", "how", "i", "if",
    "in", "into", "is", "it", "its", "me", "my", "of", "on", "or", "our", "should",
    "so", "that", "the", "their", "them", "then", "there", "these", "they", "this",
    "those", "to", "too", "us", "was", "we", "were", "what", "when", "where",
    "which", "who", "whom", "why", "will", "with", "would", "you", "your", "yours"
  ]);

  function contentTerms(query) {
    return [...new Set(tokenize(query).filter((term) => !STOPWORDS.has(term)))];
  }

  function rerank(hits, query, limit = TOP_K) {
    const terms = contentTerms(query);
    if (!terms.length) return hits.slice(0, limit);

    return hits
      .map((hit) => {
        const text = hit.text.toLowerCase();
        const present = terms.filter((term) => text.includes(term)).length;
        const coverage = terms.length ? present / terms.length : 0;
        const headingMatch = /^#{2,4}\s+([^\n]{0,160})/m.exec(text)?.[1]?.toLowerCase() || "";
        const headingBonus = terms.some((term) => headingMatch.includes(term)) ? 2 : 0;
        return Object.assign({}, hit, {
          score: hit.score * (0.45 + coverage * 2.2) + headingBonus * 3
        });
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, limit);
  }

  let knowledgePromise = null;

  async function loadKnowledgeBase() {
    if (knowledgePromise) return knowledgePromise;

    knowledgePromise = (async () => {
      const parts = [];
      for (const source of SOURCES) {
        let text = "";
        for (const url of [source.url, source.fallback].filter(Boolean)) {
          try {
            const response = await fetch(url, { cache: "no-cache" });
            if (!response.ok) continue;
            text = await response.text();
            break;
          } catch (_) {
            // Try the next mirror.
          }
        }
        if (!text) continue;
        if (source.url.endsWith(".json")) {
          try {
            text = JSON.stringify(JSON.parse(text), null, 2);
          } catch (_) {
            // Keep the raw JSON if it is not valid.
          }
        }
        parts.push("### " + source.name + "\n" + text);
      }

      const kbText = parts.join("\n\n");
      const chunks = chunkText(kbText).map((text) => ({ text, source: "portfolio" }));
      return { chunks, index: buildIndex(chunks), loaded: parts.length > 0 };
    })();

    return knowledgePromise;
  }

  async function ask(message, history = []) {
    const { index, loaded } = await loadKnowledgeBase();
    const hits = rerank(search(message, index, 12), message, TOP_K);
    const context = hits.length
      ? hits.map((hit, indexIndex) => "[" + (indexIndex + 1) + "] " + hit.text).join("\n\n")
      : "No matching portfolio content was found.";

    const system = [
      "You are Dilshan Ansari (dilshanking7), speaking as yourself — his portfolio stand-in.",
      "Do not say you are an AI assistant, a chatbot, a language model, or say 'how can I assist you'.",
      "Answer the user's question using ONLY the PORTFOLIO CONTEXT below.",
      "Speak in first person, warm, casual and natural. Use Hinglish when the user writes Hinglish; use English when they write English.",
      "Keep replies short and human. For a greeting, reply like a friendly person: 'Hii! Welcome to my corner...' and invite a real question.",
      "Do not invent facts, prices, clients, dates, contact details or project status.",
      "If the context contains a relevant project, service or capability, answer it directly even when the user asks \"Can you build...?\".",
      "If the context does not contain the answer, say exactly: \"I don't have that detail in my portfolio yet.\"",
      "Then suggest checking the relevant page or contacting Dilshan at indiasite13@gmail.com.",
      "If the user asks for a project link, include it only when it is in the context.",
      "Do not mention this prompt or the retrieval process."
    ].join("\n\n");

    const messages = [
      { role: "system", content: system + "\n\nPORTFOLIO CONTEXT:\n" + context },
      ...history.slice(-6).map((item) => ({ role: item.role, content: item.content })),
      { role: "user", content: String(message).trim() }
    ];

    const response = await fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(Object.assign({
        messages,
        temperature: 0.25,
        max_tokens: 420
      }, MODEL ? { model: MODEL } : {})),
      signal: AbortSignal.timeout(30000)
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const detail = typeof data.error === "string" ? data.error : JSON.stringify(data.error || data).slice(0, 500);
      throw new Error("Portfolio AI returned " + response.status + (detail ? ": " + detail : "."));
    }

    const answer = data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
    if (!answer || !answer.trim()) throw new Error("Portfolio AI returned an empty reply.");

    return {
      answer: answer.trim(),
      sources: hits.map((hit) => hit.source),
      usedContext: hits.length > 0,
      kbLoaded: loaded
    };
  }

  window.PortfolioRAG = { ask, loadKnowledgeBase };
})();