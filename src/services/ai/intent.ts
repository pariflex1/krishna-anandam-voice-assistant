import type { ChatTurn, LanguageCode, UIAction } from "@/types";

export type Intent =
  | "greeting"
  | "overview"
  | "villa_price"
  | "villa_details"
  | "plot_price"
  | "plot_details"
  | "price_general"
  | "location"
  | "amenities"
  | "approvals"
  | "gallery"
  | "layout_plan"
  | "unit_plan"
  | "finance"
  | "payment"
  | "contact"
  | "unknown";

export type ReplyLang = "hi" | "en" | "hinglish";

const HINGLISH_WORDS = [
  "kya",
  "kaise",
  "kitna",
  "kitne",
  "kahan",
  "hai",
  "hain",
  "mujhe",
  "bataiye",
  "batao",
  "chahiye",
  "karna",
  "kar",
  "ki",
  "ka",
  "ke",
  "mein",
  "aap",
  "ji",
  "nahi",
  "haan",
  "paisa",
  "daam",
  "jagah",
  "suvidha",
  "kab",
  "kaun",
  "dijiye",
  "bilkul",
  "theek",
  "thik",
  "dikhao",
  "dikhaiye",
  "dekhna",
  "chahta",
  "chahti",
];

export function detectReplyLang(
  text: string,
  fallback: LanguageCode,
): ReplyLang {
  if (/[\u0900-\u097F]/.test(text)) return "hi";
  const lower = text.toLowerCase();
  const hasHinglish = HINGLISH_WORDS.some((word) =>
    new RegExp(`\\b${word}\\b`, "i").test(lower),
  );
  if (hasHinglish) return "hinglish";
  if (fallback === "hi-IN") return "hi";
  if (fallback === "en-IN") return "hinglish";
  return "en";
}

export function languageForReplyText(
  text: string,
  fallback: LanguageCode,
): LanguageCode {
  if (/[\u0900-\u097F]/.test(text)) return "hi-IN";
  return fallback;
}

export function languageForReplyLang(
  lang: ReplyLang,
  fallback: LanguageCode,
): LanguageCode {
  if (lang === "hi") return "hi-IN";
  if (lang === "hinglish") return "en-IN";
  return fallback === "en-US" ? "en-US" : "en-IN";
}

export function isAffirmative(message: string): boolean {
  const normalized = message.trim().toLowerCase().replace(/[.!?]+$/, "");
  return /^(yes|yess|yeah|yep|ok|okay|sure|ha|haa|haan|han|ji|ji haan|haan ji|bilkul|theek|theek hai|thik|show|dikhao|dikhaiye|dekhna|chahta|chahti|please|हाँ|हां|जी|जी हाँ|जी हां|हाँ जी|हां जी|बिलकुल|ठीक|ठीक है|दिखाएं|दिखाइए|कृपया)$/.test(
    normalized,
  );
}

export function detectIntent(
  message: string,
  history: ChatTurn[] = [],
): Intent {
  const m = message.toLowerCase().trim();
  const has = (...words: string[]) => words.some((word) => m.includes(word));

  if (isAffirmative(m)) {
    const lastAssistant = [...history]
      .reverse()
      .find((turn) => turn.role === "assistant")
      ?.content.toLowerCase();
    if (lastAssistant) {
      if (
        lastAssistant.includes("visit") ||
        lastAssistant.includes("site") ||
        lastAssistant.includes("call") ||
        lastAssistant.includes("whatsapp") ||
        lastAssistant.includes("contact") ||
        lastAssistant.includes("विज़िट") ||
        lastAssistant.includes("विजिट") ||
        lastAssistant.includes("साइट") ||
        lastAssistant.includes("बुक") ||
        lastAssistant.includes("संपर्क") ||
        lastAssistant.includes("कॉल") ||
        lastAssistant.includes("व्हाट्स")
      ) {
        return "contact";
      }
      if (lastAssistant.includes("villa") || lastAssistant.includes("विला")) {
        return "villa_details";
      }
      if (lastAssistant.includes("plot") || lastAssistant.includes("प्लॉट")) {
        return "plot_details";
      }
    }
  }

  if (
    has("hello", "hey", "namaste", "namaskar", "good morning", "good evening", "नमस्ते", "नमस्कार") &&
    m.length < 40
  ) {
    return "greeting";
  }

  if (
    has("amenit", "facilit", "suvidha", "सुविधा", "clubhouse", "security", "parking", "garden", "park")
  ) {
    return "amenities";
  }

  if (has("approv", "rera", "jda", "legal", "register", "मंजूर", "रेरा", "आरईआरए")) {
    return "approvals";
  }

  if (
    has("layout", "site plan", "master plan", "naksha", "लेआउट", "नक्शा") &&
    !has("payment", "emi")
  ) {
    return "layout_plan";
  }

  if (
    has(
      "unit plan",
      "floor plan",
      "floor",
      "room plan",
      "ghar ka design",
      "यूनिट प्लान",
      "फ्लोर प्लान",
    )
  ) {
    return "unit_plan";
  }

  if (has("sbi", "uco", "bank", "home loan", "loan", "finance", "बैंक", "लोन")) {
    return "finance";
  }

  if (
    has("payment", "emi", "installment", "किस्त", "भुगतान", "down payment")
  ) {
    return "payment";
  }

  if (
    has("location", "located", "address", "where", "kahan", "jagah", "जगह", "स्थान", "pata", "पता", "road", "map", "pahunch", "reach", "connectivity")
  ) {
    return "location";
  }

  if (has("gallery", "photo", "image", "picture", "तस्वीर", "फोटो", "गैलरी")) {
    return "gallery";
  }

  const villa = has("villa", "duplex", "3bhk", "3 bhk", "विला", "डुप्लेक्स");
  const plot = has("plot", "land", "ज़मीन", "जमीन", "प्लॉट");
  const price = has(
    "price",
    "cost",
    "rate",
    "kitna",
    "kitne",
    "daam",
    "कीमत",
    "दाम",
    "कितना",
    "कितने",
    "amount",
    "budget",
  );
  const details = has(
    "detail",
    "layout",
    "size",
    "area",
    "sqft",
    "sq ft",
    "spec",
    "ब्यौरा",
    "जानकारी",
    "configuration",
    "construction",
  );

  if (villa && price) return "villa_price";
  if (plot && price) return "plot_price";
  if (villa && details) return "villa_details";
  if (plot && details) return "plot_details";
  if (villa) return "villa_details";
  if (plot) return "plot_details";
  if (price) return "price_general";

  if (
    has("contact", "call", "phone", "whatsapp", "visit", "booking", "book", "inquiry", "enquiry", "sales", "milna", "aana", "संपर्क", "कॉल", "व्हाट्स", "बुकिंग", "मिलना", "पूछताछ")
  ) {
    return "contact";
  }

  if (
    has("project", "krishna", "anandam", "about", "overview", "bataiye", "batao", "details", "information", "info", "प्रोजेक्ट", "बारे")
  ) {
    return "overview";
  }

  return "unknown";
}

export function actionsForIntent(intent: Intent): UIAction[] {
  switch (intent) {
    case "villa_price":
    case "villa_details":
      return [{ type: "show_property", property_id: "villa_001" }];
    case "plot_price":
    case "plot_details":
      return [{ type: "show_property", property_id: "plot_001" }];
    case "price_general":
      return [{ type: "show_property", property_id: "villa_001" }];
    case "amenities":
      return [{ type: "show_amenities" }];
    case "location":
    case "approvals":
      return [{ type: "show_project_location" }];
    case "gallery":
      return [{ type: "show_gallery" }];
    case "layout_plan":
      return [{ type: "show_layout" }];
    case "unit_plan":
      return [{ type: "show_unit_plan" }];
    case "finance":
      return [{ type: "show_finance" }];
    case "contact":
    case "payment":
      return [{ type: "show_contact_options" }];
    default:
      return [];
  }
}
