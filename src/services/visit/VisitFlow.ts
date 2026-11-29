import { isAffirmative } from "@/services/ai/intent";
import type {
  ChatTurn,
  LanguageCode,
  VisitFlow,
  VisitStage,
} from "@/types";

export type VisitCapturedField =
  | "date"
  | "time"
  | "place"
  | "name"
  | "contact"
  | "correction"
  | "confirm";

export type VisitInvalidField = "date" | "time" | "place" | "name" | "contact";

export interface VisitUpdate {
  flow: VisitFlow;
  captured?: VisitCapturedField;
  invalid?: VisitInvalidField;
  declined?: boolean;
}

const STAGES: VisitStage[] = [
  "idle",
  "awaiting_date",
  "awaiting_time",
  "awaiting_place",
  "awaiting_name",
  "awaiting_contact",
  "review",
  "submitted",
];

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const MONTH_INDEX: Record<string, number> = {
  jan: 1,
  feb: 2,
  mar: 3,
  apr: 4,
  may: 5,
  jun: 6,
  jul: 7,
  aug: 8,
  sep: 9,
  sept: 9,
  oct: 10,
  nov: 11,
  dec: 12,
};

const WEEKDAYS: Record<string, number> = {
  sunday: 0,
  monday: 1,
  tuesday: 2,
  wednesday: 3,
  thursday: 4,
  friday: 5,
  saturday: 6,
};

const CITY_NAMES = [
  "jhansi",
  "badagon",
  "kanpur",
  "lucknow",
  "delhi",
  "noida",
  "agra",
  "gwalior",
  "mumbai",
  "pune",
  "bangalore",
  "bengaluru",
  "hyderabad",
  "chennai",
  "kolkata",
  "jaipur",
];

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

function asString(value: unknown, max = 120): string {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, max);
}

function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export function createVisitFlow(): VisitFlow {
  return {
    active: false,
    stage: "idle",
    details: {
      name: "",
      mobile: "",
      city: "",
      interest: "",
      date: "",
      time: "",
      place: "",
    },
    submit: false,
    submitted: false,
    submissionKey: "",
  };
}

export function normalizeVisitFlow(value: unknown): VisitFlow | undefined {
  if (!value || typeof value !== "object") return undefined;
  const raw = value as Record<string, unknown>;
  const rawDetails =
    raw.details && typeof raw.details === "object"
      ? (raw.details as Record<string, unknown>)
      : {};
  const stage = STAGES.includes(raw.stage as VisitStage)
    ? (raw.stage as VisitStage)
    : "idle";
  const place =
    rawDetails.place === "Project Site" || rawDetails.place === "Sales Office"
      ? rawDetails.place
      : "";
  const date = asString(rawDetails.date, 20);
  const time = asString(rawDetails.time, 10);
  const mobile = extractMobile(asString(rawDetails.mobile, 25)) ?? "";

  return {
    active: raw.active === true,
    stage,
    details: {
      name: asString(rawDetails.name, 60),
      mobile,
      city: asString(rawDetails.city, 60),
      interest: asString(rawDetails.interest, 40),
      date: /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : "",
      time: /^([01]\d|2[0-3]):[0-5]\d$/.test(time) ? time : "",
      place,
    },
    submit: raw.submit === true,
    submitted: raw.submitted === true,
    submissionKey: asString(raw.submissionKey, 160),
  };
}

function toAsciiDigits(value: string): string {
  return value.replace(/[०-९٠-٩]/g, (digit) => {
    const code = digit.codePointAt(0) ?? 0;
    if (code >= 0x0966 && code <= 0x096f) return String(code - 0x0966);
    return String(code - 0x0660);
  });
}

export function normalizeMobile(value: string): string | null {
  const digits = toAsciiDigits(value).replace(/\D/g, "");
  let mobile = digits;
  if (mobile.length === 14 && mobile.startsWith("0091")) mobile = mobile.slice(4);
  if (mobile.length === 12 && mobile.startsWith("91")) mobile = mobile.slice(2);
  if (mobile.length === 11 && mobile.startsWith("0")) mobile = mobile.slice(1);
  if (!/^[6-9]\d{9}$/.test(mobile)) return null;
  return mobile;
}

export function extractMobile(value: string): string | null {
  const source = toAsciiDigits(value);
  const candidates =
    source.match(/(?:\+?\s*91[\s\-().]*)?\d[\d\s\-().]*\d/g) ?? [];

  for (const candidate of candidates) {
    const groups = candidate.match(/\d+/g) ?? [];
    for (let start = 0; start < groups.length; start += 1) {
      for (
        let end = start + 1;
        end <= Math.min(groups.length, start + 3);
        end += 1
      ) {
        const mobile = normalizeMobile(groups.slice(start, end).join(""));
        if (mobile) return mobile;
      }
    }
  }

  return null;
}

function kolkataDate(now: Date): Date {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const get = (type: string) =>
    Number(parts.find((part) => part.type === type)?.value ?? "0");
  return new Date(Date.UTC(get("year"), get("month") - 1, get("day")));
}

function toISODate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setUTCDate(next.getUTCDate() + days);
  return next;
}

function isValidISODate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function futureISO(value: string, base: Date): string | null {
  if (!isValidISODate(value) || value < toISODate(base)) return null;
  return value;
}

export function parseDate(text: string, now: Date = new Date()): string | null {
  const lower = text.toLowerCase().trim();
  const base = kolkataDate(now);

  if (/\bafter tomorrow\b|\bparso\b/.test(lower)) {
    return toISODate(addDays(base, 2));
  }
  if (/\btomorrow\b|\bkal\b|\bkall\b/.test(lower)) {
    return toISODate(addDays(base, 1));
  }
  if (/\btoday\b|\baaj\b|\ aaaj\b/.test(lower)) {
    return toISODate(base);
  }
  if (/\bnext week\b|\bagle week\b|\bagla week\b/.test(lower)) {
    return toISODate(addDays(base, 7));
  }

  const weekday = Object.entries(WEEKDAYS).find(([name]) =>
    new RegExp(`\\b${name}\\b`).test(lower),
  );
  if (weekday) {
    const difference = (weekday[1] - base.getUTCDay() + 7) % 7;
    return toISODate(addDays(base, difference));
  }

  const iso = lower.match(/\b(\d{4})-(\d{1,2})-(\d{1,2})\b/);
  if (iso) {
    return futureISO(
      `${iso[1]}-${pad2(Number(iso[2]))}-${pad2(Number(iso[3]))}`,
      base,
    );
  }

  const numeric = lower.match(/\b(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})\b/);
  if (numeric) {
    return futureISO(
      `${numeric[3]}-${pad2(Number(numeric[2]))}-${pad2(Number(numeric[1]))}`,
      base,
    );
  }

  const shortNumeric = lower.match(/\b(\d{1,2})[-/.](\d{1,2})\b/);
  if (shortNumeric) {
    let year = base.getUTCFullYear();
    let candidate = `${year}-${pad2(Number(shortNumeric[2]))}-${pad2(
      Number(shortNumeric[1]),
    )}`;
    if (!futureISO(candidate, base)) {
      year += 1;
      candidate = `${year}-${pad2(Number(shortNumeric[2]))}-${pad2(
        Number(shortNumeric[1]),
      )}`;
    }
    return futureISO(candidate, base);
  }

  const monthFirst = lower.match(
    /\b(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s+(\d{1,2})(?:st|nd|rd|th)?\b/,
  );
  if (monthFirst) {
    const month = MONTH_INDEX[monthFirst[1]];
    const year = base.getUTCFullYear();
    const candidate = `${year}-${pad2(month)}-${pad2(Number(monthFirst[2]))}`;
    return futureISO(candidate, base) ?? futureISO(candidate.replace(`${year}-`, `${year + 1}-`), base);
  }

  const dayFirst = lower.match(
    /\b(\d{1,2})(?:st|nd|rd|th)?\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\b/,
  );
  if (dayFirst) {
    const month = MONTH_INDEX[dayFirst[2]];
    const year = base.getUTCFullYear();
    const candidate = `${year}-${pad2(month)}-${pad2(Number(dayFirst[1]))}`;
    return futureISO(candidate, base) ?? futureISO(candidate.replace(`${year}-`, `${year + 1}-`), base);
  }

  return null;
}

export function parseTime(text: string): string | null {
  const lower = text.toLowerCase();
  let hour: number | null = null;
  let minute = 0;

  if (/\bnoon\b|\bdopahar\b/.test(lower)) {
    hour = 12;
  } else if (/\bmidnight\b/.test(lower)) {
    hour = 0;
  } else {
    const numeric = lower.match(/\b(\d{1,2})(?::(\d{2}))?\b/);
    if (!numeric) return null;
    hour = Number(numeric[1]);
    minute = numeric[2] ? Number(numeric[2]) : 0;
    if (hour > 12 || minute > 59) return null;
  }

  if (hour === null) return null;

  const isAm = /\b(am|a\.m|subah|morning|सुबह)\b/.test(lower);
  const isPm =
    /\b(pm|p\.m|shaam|sham|evening|night|raat|शाम|रात)\b/.test(lower) ||
    (!isAm && hour <= 6 && /\bbaje\b|बजे/.test(lower));

  if (hour === 12) {
    hour = isAm ? 0 : 12;
  } else if (isPm) {
    hour += 12;
  }

  return `${pad2(hour)}:${pad2(minute)}`;
}

export function formatFollowUpAt(date: string, time: string): string {
  return `${date} ${time}:00`;
}

export function formatDisplayDate(date: string): string {
  const [year, month, day] = date.split("-").map(Number);
  if (!year || !month || !day) return date;
  return `${pad2(day)}-${MONTHS[month - 1] ?? "Month"}-${year}`;
}

export function formatDisplayTime(time: string): string {
  const [hour, minute] = time.split(":").map(Number);
  if (Number.isNaN(hour) || Number.isNaN(minute)) return time;
  const suffix = hour >= 12 ? "PM" : "AM";
  return `${hour % 12 || 12}:${pad2(minute)} ${suffix}`;
}

function extractName(message: string): string | null {
  const cleaned = message
    .trim()
    .replace(/^(my name is|main|i am|mera naam|मेरा नाम)\s+/i, "")
    .replace(/\b(ji|mr|mrs|ms|shri|smt)\b/gi, "")
    .replace(/[.!?]+$/, "")
    .trim();
  if (!cleaned || isAffirmative(cleaned)) return null;
  if (!/^[\p{L}][\p{L} .'-]{1,39}$/u.test(cleaned)) return null;
  return cleaned.replace(/\s+/g, " ");
}

function inferVisitContext(
  history: ChatTurn[],
  message: string,
): { city: string; interest: string } {
  const corpus = [...history.map((turn) => turn.content), message]
    .join(" ")
    .toLowerCase();
  const villa = /villa|duplex|3\s?bhk|विला|डुप्लेक्स/.test(corpus);
  const plot = /plot|land|ज़मीन|जमीन|प्लॉट/.test(corpus);
  const interest = villa && plot ? "Villa/Plots" : villa ? "Villa" : plot ? "Plots" : "";
  const city = CITY_NAMES.find((name) => new RegExp(`\\b${name}\\b`).test(corpus));
  return { city: city ? capitalize(city) : "", interest };
}

function isNegative(message: string): boolean {
  return /^(no|nope|nahi|nahin|not now|later|skip|cancel|abhi nahi)\b/i.test(
    message.trim().toLowerCase(),
  );
}

export function isVisitComplete(flow: VisitFlow): boolean {
  return Boolean(
    flow.active &&
      flow.details.name &&
      flow.details.mobile &&
      flow.details.date &&
      flow.details.time &&
      flow.details.place,
  );
}

export function buildSubmissionKey(flow: VisitFlow): string {
  const { mobile, date, time, place } = flow.details;
  return `${mobile}|${date}|${time}|${place}`;
}

export function shouldStartVisitFlow(
  value: unknown,
  message: string,
  history: ChatTurn[],
): boolean {
  const current = normalizeVisitFlow(value);
  if (current?.active || current?.submitted) return false;

  const lower = message.toLowerCase();
  if (/\bsite visit\b|\bvisit\b|विज़िट|विजिट|साइट|बुक/.test(lower)) return true;

  const lastAssistant = [...history]
    .reverse()
    .find((turn) => turn.role === "assistant")
    ?.content.toLowerCase();
  return Boolean(
    lastAssistant &&
      /\bvisit\b|\bsite\b|विज़िट|विजिट|साइट|बुक/.test(lastAssistant) &&
      isAffirmative(message),
  );
}

export function visitSubmittingMessage(language: LanguageCode): string {
  if (language === "hi-IN") {
    return "धन्यवाद। मैं अभी ये जानकारी सेल्स टीम को भेज रहा हूँ।";
  }
  return language === "en-US"
    ? "Thank you. I am sharing these details with our sales team now."
    : "Thank you ji. Main ab yeh details sales team ko bhej raha hoon.";
}

export function visitFailureMessage(language: LanguageCode): string {
  if (language === "hi-IN") {
    return "अभी जानकारी नहीं भेज पा रहा हूँ। कृपया एक बार फिर कोशिश करें।";
  }
  return language === "en-US"
    ? "I could not send the details just now. Please try once more."
    : "Abhi details nahi bhej pa raha hoon. Kripya ek baar phir try karein.";
}

export function startVisitFlow(value: unknown): VisitFlow {
  const current = normalizeVisitFlow(value) ?? createVisitFlow();
  if (current.submitted) {
    return { ...createVisitFlow(), active: true, stage: "awaiting_name" };
  }
  if (!current.active) {
    return {
      ...current,
      active: true,
      stage: current.stage === "idle" ? "awaiting_name" : current.stage,
      submit: false,
    };
  }
  return { ...current, submit: false };
}

export function applyVisitAnswer(
  value: unknown,
  message: string,
  history: ChatTurn[],
): VisitUpdate {
  const normalized = normalizeVisitFlow(value) ?? createVisitFlow();
  const context = inferVisitContext(history, message);
  const flow: VisitFlow = {
    ...normalized,
    details: {
      ...normalized.details,
      city: normalized.details.city || context.city,
      interest: normalized.details.interest || context.interest,
    },
  };

  if (flow.submitted) return { flow };

  switch (flow.stage) {
    case "idle":
    case "awaiting_name": {
      const mobile = extractMobile(message);
      const nameSource = mobile
        ? message.replace(/\d[\d\s\-().]*/g, " ")
        : message;
      const name = extractName(nameSource);
      if (!name) {
        return { flow: { ...flow, active: true, stage: "awaiting_name" }, invalid: "name" };
      }
      return {
        flow: {
          ...flow,
          active: true,
          stage: mobile ? "awaiting_date" : "awaiting_contact",
          details: {
            ...flow.details,
            name,
            mobile: flow.details.mobile || mobile || "",
          },
        },
        captured: "name",
      };
    }
    case "awaiting_contact": {
      const mobile = extractMobile(message);
      if (!mobile) {
        return { flow: { ...flow, stage: "awaiting_contact" }, invalid: "contact" };
      }
      return {
        flow: {
          ...flow,
          stage: "awaiting_date",
          details: { ...flow.details, mobile },
        },
        captured: "contact",
      };
    }
    case "awaiting_date": {
      const date = parseDate(message);
      if (!date) {
        return {
          flow: { ...flow, active: true, stage: "awaiting_date" },
          invalid: "date",
        };
      }
      return {
        flow: {
          ...flow,
          active: true,
          stage: "awaiting_time",
          details: { ...flow.details, date },
        },
        captured: "date",
      };
    }
    case "awaiting_time": {
      const time = parseTime(message);
      if (!time) {
        return { flow: { ...flow, stage: "awaiting_time" }, invalid: "time" };
      }
      return {
        flow: {
          ...flow,
          stage: "awaiting_place",
          details: { ...flow.details, time },
        },
        captured: "time",
      };
    }
    case "awaiting_place": {
      const lower = message.toLowerCase();
      const office = /office|dafatar|ऑफिस|कार्यालय/.test(lower);
      const site = /site|project|विला|प्लॉट|जगह|साइट|प्रोजेक्ट/.test(lower);
      if (!office && !site) {
        return { flow: { ...flow, stage: "awaiting_place" }, invalid: "place" };
      }
      return {
        flow: {
          ...flow,
          stage: "review",
          details: { ...flow.details, place: office ? "Sales Office" : "Project Site" },
        },
        captured: "place",
      };
    }
    case "review": {
      if (isAffirmative(message)) {
        return { flow: { ...flow, submit: true }, captured: "confirm" };
      }
      if (isNegative(message)) {
        return { flow: { ...flow, submit: false }, declined: true };
      }

      const details = { ...flow.details };
      let captured: VisitCapturedField = "correction";
      const date = parseDate(message);
      const time = parseTime(message);
      const mobile = extractMobile(message);
      const name = extractName(message);

      if (mobile) {
        details.mobile = mobile;
      } else if (date) {
        details.date = date;
      } else if (time && !/\d{4}-\d{2}-\d{2}/.test(message)) {
        details.time = time;
      } else if (name) {
        details.name = name;
      } else if (/office|ऑफिस|कार्यालय/i.test(message)) {
        details.place = "Sales Office";
      } else if (/site|project|साइट|प्रोजेक्ट/i.test(message)) {
        details.place = "Project Site";
      } else {
        captured = "confirm";
      }

      return {
        flow: { ...flow, details, submit: false },
        captured,
      };
    }
    case "submitted":
      return { flow };
  }
}

function languageKey(language: LanguageCode): "hi" | "en" | "hinglish" {
  if (language === "hi-IN") return "hi";
  return language === "en-US" ? "en" : "hinglish";
}

export function visitPromptForStage(
  flow: VisitFlow,
  language: LanguageCode,
): string {
  const key = languageKey(language);
  const { name, mobile, date, time, place } = flow.details;

  if (flow.stage === "review") {
    const details = [
      name,
      mobile ? `+91 ${mobile}` : "",
      date ? formatDisplayDate(date) : "",
      time ? formatDisplayTime(time) : "",
      place,
    ]
      .filter(Boolean)
      .join(", ");
    if (key === "en") {
      return `I have noted ${details}. Shall I share these details with our sales team?`;
    }
    if (key === "hi") {
      return `मैंने ${details} नोट कर लिया है। क्या मैं ये जानकारी सेल्स टीम को भेज दूँ?`;
    }
    return `Maine ${details} note kar liya hai. Kya main yeh details sales team ko bhej doon?`;
  }

  const prompts: Record<VisitStage, { hi: string; en: string; hinglish: string }> = {
    review: {
      hi: "कृपया पुष्टि करें।",
      en: "Please confirm.",
      hinglish: "Kripya confirm karein.",
    },
    idle: {
      hi: "नमस्ते! सबसे पहले कृपया अपना नाम बताइए।",
      en: "Namaste! May I have your name first, please?",
      hinglish: "Namaste! Sabse pehle aapka naam bataiye.",
    },
    awaiting_date: {
      hi: "साइट विज़िट के लिए कौन सी तारीख अनुकूल होगी?",
      en: "Which date would suit you for the site visit?",
      hinglish: "Site visit ke liye kaunsa date suit karega?",
    },
    awaiting_time: {
      hi: "उस दिन क्या समय अनुकूल होगा?",
      en: "What time works on that day?",
      hinglish: "Us din kaunsa time suitable hoga?",
    },
    awaiting_place: {
      hi: "आप प्रोजेक्ट साइट आना चाहेंगे या सेल्स ऑफ़िस?",
      en: "Would you prefer the project site or our sales office?",
      hinglish: "Aap project site aana chahenge ya sales office?",
    },
    awaiting_name: {
      hi: "कृपया अपना नाम बताइए।",
      en: "May I have your name, please?",
      hinglish: "Aapka naam kya hai?",
    },
    awaiting_contact: {
      hi: "कृपया अपना 10 अंकों का मोबाइल नंबर बताइए।",
      en: "What is your contact number?",
      hinglish: "Aapka contact number kya hai?",
    },
    submitted: {
      hi: "आपका विज़िट अनुरोध भेज दिया गया है। टीम जल्द पुष्टि करेगी।",
      en: "Your visit request has been sent. The team will confirm shortly.",
      hinglish: "Aapka visit request bhej diya gaya hai. Team jald confirm karegi.",
    },
  };

  return prompts[flow.stage][key];
}

export function visitInvalidMessage(
  stage: VisitStage,
  language: LanguageCode,
): string {
  const key = languageKey(language);
  const messages: Record<string, { hi: string; en: string; hinglish: string }> = {
    date: {
      hi: "कृपया कोई तारीख बताइए, जैसे कल या 15-12-2026।",
      en: "Please share a date like tomorrow or 15-12-2026.",
      hinglish: "Kripya date bataiye, jaise kal ya 15-12-2026.",
    },
    time: {
      hi: "कृपया कोई समय बताइए, जैसे शाम 5 बजे या सुबह 10:30।",
      en: "Please share a time like 5 pm or 10:30 am.",
      hinglish: "Kripya time bataiye, jaise 5 pm ya 10:30 am.",
    },
    place: {
      hi: "कृपया बताइए: प्रोजेक्ट साइट या सेल्स ऑफ़िस?",
      en: "Please choose project site or sales office.",
      hinglish: "Kripya batayein: project site ya sales office?",
    },
    name: {
      hi: "कृपया अपना नाम बताइए।",
      en: "Please share your name.",
      hinglish: "Kripya apna naam batayein.",
    },
    contact: {
      hi: "कृपया मान्य 10 अंकों का मोबाइल नंबर बताइए।",
      en: "Please share a valid 10-digit mobile number.",
      hinglish: "Kripya valid 10-digit mobile number batayein.",
    },
  };
  const message = messages[stage] ?? messages.contact;
  return message[key];
}
