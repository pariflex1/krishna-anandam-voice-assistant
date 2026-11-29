import fs from "node:fs";
import path from "node:path";
import type { KnowledgeChunk } from "@/types";

const KNOWLEDGE_PATH = path.join(
  process.cwd(),
  "src",
  "data",
  "project-knowledge.md",
);

const FALLBACK_KNOWLEDGE = `# PROJECT INFORMATION

Project Name: Krishna Anandam
Location: Badagon, near Diamond Cement, Jhansi-Kanpur Road, Jhansi.
`;

let rawCache: string | null = null;
let parsedCache: Array<Omit<KnowledgeChunk, "score">> | null = null;

export function getKnowledgeRaw(): string {
  if (rawCache !== null) return rawCache;
  try {
    rawCache = fs.readFileSync(KNOWLEDGE_PATH, "utf8");
  } catch {
    rawCache = FALLBACK_KNOWLEDGE;
  }
  return rawCache;
}

const SYNONYM_GROUPS: string[][] = [
  [
    "price",
    "pricing",
    "cost",
    "rate",
    "amount",
    "value",
    "budget",
    "rupees",
    "rupaye",
    "kitna",
    "kitne",
    "daam",
    "dam",
    "kimat",
    "kimmat",
    "paisa",
    "paise",
    "कीमत",
    "दाम",
    "रेट",
    "प्राइस",
    "कितना",
    "कितने",
    "पैसा",
    "बजट",
  ],
  [
    "location",
    "located",
    "address",
    "where",
    "place",
    "situated",
    "map",
    "reach",
    "pahunch",
    "kahan",
    "jagah",
    "road",
    "स्थान",
    "जगह",
    "कहाँ",
    "कहां",
    "पता",
    "लोकेशन",
    "सड़क",
  ],
  [
    "villa",
    "villas",
    "duplex",
    "house",
    "home",
    "ghar",
    "makaan",
    "bhk",
    "विला",
    "घर",
    "मकान",
    "डुप्लेक्स",
  ],
  [
    "plot",
    "plots",
    "land",
    "maidan",
    "plotting",
    "प्लॉट",
    "ज़मीन",
    "जमीन",
  ],
  [
    "amenities",
    "amenity",
    "facilities",
    "facility",
    "features",
    "suvidha",
    "suvidhaye",
    "sahuliyat",
    "clubhouse",
    "security",
    "garden",
    "park",
    "parking",
    "सुविधा",
    "सुविधाएं",
    "सुविधाएँ",
  ],
  [
    "approval",
    "approvals",
    "approved",
    "rera",
    "jda",
    "legal",
    "registered",
    "registration",
    "मंजूरी",
    "स्वीकृति",
    "रेरा",
    "आरईआरए",
  ],
  [
    "area",
    "size",
    "sqft",
    "square",
    "feet",
    "dimension",
    "dimensions",
    "क्षेत्र",
    "आकार",
    "साइज़",
    "फीट",
  ],
  [
    "contact",
    "call",
    "phone",
    "whatsapp",
    "visit",
    "booking",
    "book",
    "inquiry",
    "enquiry",
    "sales",
    "team",
    "buy",
    "purchase",
    "milna",
    "aana",
    "संपर्क",
    "कॉल",
    "व्हाट्सएप",
    "व्हाट्सऐप",
    "विजिट",
    "बुकिंग",
    "पूछताछ",
    "मिलना",
    "आना",
  ],
  [
    "payment",
    "emi",
    "loan",
    "installment",
    "installments",
    "downpayment",
    "finance",
    "भुगतान",
    "ईएमआई",
    "लोन",
    "किस्त",
  ],
  [
    "gallery",
    "photo",
    "photos",
    "image",
    "images",
    "picture",
    "pictures",
    "तस्वीर",
    "तस्वीरें",
    "फोटो",
    "गैलरी",
  ],
  [
    "project",
    "krishna",
    "anandam",
    "about",
    "overview",
    "details",
    "information",
    "info",
    "प्रोजेक्ट",
    "बारे",
    "जानकारी",
  ],
];

const canonicalMap = new Map<string, string>();
for (const group of SYNONYM_GROUPS) {
  for (const word of group) canonicalMap.set(word, group[0]);
}

const STOPWORDS = new Set([
  "a",
  "an",
  "the",
  "is",
  "are",
  "am",
  "be",
  "to",
  "of",
  "and",
  "or",
  "for",
  "in",
  "on",
  "at",
  "it",
  "this",
  "that",
  "me",
  "my",
  "we",
  "you",
  "your",
  "i",
  "do",
  "does",
  "can",
  "could",
  "would",
  "will",
  "please",
  "tell",
  "give",
  "want",
  "know",
  "about",
  "hai",
  "hain",
  "ho",
  "ka",
  "ki",
  "ke",
  "ko",
  "se",
  "me",
  "mein",
  "ek",
  "aur",
  "ya",
  "bhi",
  "kya",
  "kaise",
  "bata",
  "batao",
  "bataiye",
  "dijiye",
  "chahiye",
  "kar",
  "karna",
  "mujhe",
  "hum",
  "aap",
  "ji",
  "है",
  "हैं",
  "का",
  "की",
  "के",
  "को",
  "से",
  "में",
  "और",
  "या",
  "क्या",
  "बताइए",
  "चाहिए",
  "मुझे",
]);

export function tokenize(text: string): string[] {
  const matches = text
    .toLowerCase()
    .normalize("NFKC")
    .match(/[\p{L}\p{N}]+/gu);
  if (!matches) return [];
  return matches.filter((token) => !STOPWORDS.has(token));
}

function canonical(token: string): string {
  return canonicalMap.get(token) ?? token;
}

function parseMarkdown(raw: string): Array<Omit<KnowledgeChunk, "score">> {
  const lines = raw.split(/\r?\n/);
  const sections: Array<{ heading: string; body: string[] }> = [];
  let current: { heading: string; body: string[] } = {
    heading: "Project Overview",
    body: [],
  };

  for (const line of lines) {
    const headingMatch = line.match(/^#{1,6}\s+(.*)$/);
    if (headingMatch) {
      if (current.body.some((l) => l.trim().length > 0)) {
        sections.push(current);
      }
      current = { heading: headingMatch[1].trim(), body: [] };
    } else {
      current.body.push(line);
    }
  }
  if (current.body.some((l) => l.trim().length > 0)) {
    sections.push(current);
  }

  return sections
    .map((section, index) => {
      const content = section.body
        .map((line) => line.trim())
        .filter(Boolean)
        .join("\n");
      const id = section.heading
        .toLowerCase()
        .replace(/[^\p{L}\p{N}]+/gu, "-")
        .replace(/^-+|-+$/g, "");
      return {
        id: id || `section-${index}`,
        heading: section.heading,
        content,
      };
    })
    .filter((chunk) => chunk.content.length > 0);
}

function getParsedChunks(): Array<Omit<KnowledgeChunk, "score">> {
  if (parsedCache) return parsedCache;
  parsedCache = parseMarkdown(getKnowledgeRaw());
  return parsedCache;
}

function scoreChunk(
  canonicalQuery: Set<string>,
  rawQuery: string,
  chunk: Omit<KnowledgeChunk, "score">,
): number {
  const headingTokens = new Set(tokenize(chunk.heading).map(canonical));
  const bodyTokens = new Set(tokenize(chunk.content).map(canonical));

  let score = 0;
  for (const token of canonicalQuery) {
    if (headingTokens.has(token)) score += 3;
    if (bodyTokens.has(token)) score += 1;
  }

  const normalizedQuery = rawQuery.toLowerCase().trim();
  if (normalizedQuery.length > 2) {
    const haystack = `${chunk.heading}\n${chunk.content}`.toLowerCase();
    if (haystack.includes(normalizedQuery)) score += 3;
  }

  return score;
}

export class KnowledgeRetriever {
  retrieve(query: string, topK = 4): KnowledgeChunk[] {
    const queryTokens = tokenize(query);
    if (queryTokens.length === 0) return [];

    const canonicalQuery = new Set(queryTokens.map(canonical));
    const chunks = getParsedChunks();

    const scored = chunks
      .map((chunk) => ({
        ...chunk,
        score: scoreChunk(canonicalQuery, query, chunk),
      }))
      .filter((chunk) => chunk.score > 0)
      .sort((a, b) => b.score - a.score);

    return scored.slice(0, topK);
  }

  isAnswerable(query: string): boolean {
    const [best] = this.retrieve(query, 1);
    return Boolean(best && best.score >= 3);
  }
}

export function buildKnowledgeContext(chunks: KnowledgeChunk[]): string {
  if (chunks.length === 0) return "No specific project excerpts matched this question.";
  return chunks
    .map((chunk) => `## ${chunk.heading}\n${chunk.content}`)
    .join("\n\n");
}
