import type {
  ChatTurn,
  KnowledgeChunk,
  LanguageCode,
  VisitFlow,
} from "./types";

export interface AgentPromptInput {
  businessName: string;
  request: {
    message: string;
    history: ChatTurn[];
    language: LanguageCode;
    visitFlow?: VisitFlow;
  };
  knowledge: string;
  retrieved: KnowledgeChunk[];
  userName?: string | null;
  memorySummary?: string;
  profile?: {
    propertyType?: string | null;
    location?: string | null;
    budget?: string | null;
    business?: string | null;
    otherDetails?: string | null;
  };
}

function pickVariant(variants: string[], seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) % 1000000007;
  }
  return variants[hash % variants.length];
}

function extractFirstName(name: string): string {
  return name.trim().split(/\s+/)[0];
}

function isLikelyIndianName(name: string): boolean {
  if (!name || name.trim().length === 0) return false;
  if (/\d/.test(name)) return false;
  return name.trim().split(/\s+/).some((word) => /^\p{L}{2,}$/u.test(word));
}

function languageStyle(text: string, fallback: LanguageCode): string {
  const sample = text.trim();
  const hindi = "Hindi (Devanagari script only)";
  const hinglish = "Hinglish (natural Roman Hindi with English words)";
  const shortAgreement =
    /^(yes|yess|yeah|yep|ok|okay|sure|ha|haa|haan|han|ji|ji haan|haan ji|bilkul|theek|theek hai|thik|please|हाँ|हां|जी|जी हाँ|जी हां|हाँ जी|हां जी|बिलकुल|ठीक|ठीक है|कृपया)$/i;

  if (!sample) {
    if (fallback === "hi-IN") return hindi;
    if (fallback === "en-IN") return hinglish;
    return "English";
  }
  if (/\p{Script=Devanagari}/u.test(sample)) return hindi;
  if (shortAgreement.test(sample)) {
    if (fallback === "hi-IN") return hindi;
    if (fallback === "en-IN") return hinglish;
    return "English";
  }
  if (
    /\b(ji|aap|hai|hain|kya|kitna|kitne|bataiye|batao|chahe|chahoge|mein|ke|ki|ka|se|thoda|sakte|chahiye|kahan|kaise|yes|ha|haan|haa|ok|okay)\b/i.test(
      sample,
    )
  ) {
    return hinglish;
  }
  if ((sample.match(/[A-Za-z]+/g) ?? []).length >= 4) return "English";
  if (fallback === "hi-IN") return hindi;
  if (fallback === "en-IN") return hinglish;
  return "English";
}

function determineStage(input: AgentPromptInput): string {
  const details = (input.profile?.otherDetails ?? "").toLowerCase();
  const propertyType = input.profile?.propertyType?.trim();
  const location = input.profile?.location?.trim();
  const budget = input.profile?.budget?.trim();
  const flow = input.request.visitFlow;

  if (flow?.active && flow.submitted) return "VISIT_SUBMITTED";
  if (flow?.active && flow.stage === "review") return "VISIT_REVIEW";
  if (flow?.active && flow.stage.startsWith("awaiting_")) {
    return "VISIT_DETAILS_COLLECTION";
  }

  if (/\bvisit confirmed\b|\bvisit request(ed)?\b/.test(details)) return "VISIT_REQUESTED";
  if (/\bvisit date\b/.test(details)) return "VISIT_TIME_NEEDED";
  if (/\bvisit (declined|later|postponed|hesitant|not interested)\b/.test(details)) {
    return "VISIT_DECLINED";
  }
  if (/\bvisit probability: high\b/.test(details)) return "VISIT_PUSH";
  if (!propertyType) return "PROPERTY_TYPE_DISCOVERY";
  if (!location || !budget) return "DETAILS_AND_LOCATION";
  return "VISIT_PUSH";
}

export function buildSystemPrompt(input: AgentPromptInput): string {
  const { businessName, request, knowledge, retrieved } = input;
  const now = new Date();
  const currentDate = now.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
  const currentTime = now.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
  const dayOfWeek = now.toLocaleDateString("en-US", { weekday: "long" });

  const lastCustomerMessages = [...request.history]
    .reverse()
    .filter((turn) => turn.role === "user")
    .slice(0, 2)
    .reverse();
  const recentText = request.history
    .slice(-6)
    .map((turn) => `${turn.role === "user" ? "Customer" : "Prerna"}: ${turn.content}`)
    .join("\n");
  const lastText = [...lastCustomerMessages.map((turn) => turn.content), request.message]
    .filter(Boolean)
    .slice(-2)
    .join(" → ");
  const detectedStyle = languageStyle(lastText, request.language);
  const stage = determineStage(input);

  const nameIsKnown = Boolean(input.userName && isLikelyIndianName(input.userName));
  const firstName = nameIsKnown ? extractFirstName(input.userName!) : null;

  const seed = `${businessName}-${request.message.length}-${request.history.length}`;
  const hindiSelected = request.language === "hi-IN";
  const greetingLine = pickVariant(
    hindiSelected
      ? firstName
        ? [
            `नमस्ते ${firstName}, ${businessName} में आपका स्वागत है — बताइए, मैं कैसे मदद कर सकती हूँ?`,
            `नमस्ते ${firstName}! मैं ${businessName} से प्रेरणा बोल रही हूँ — आप किस प्रॉपर्टी के बारे में जानना चाहेंगे?`,
            `${firstName} जी नमस्ते, बताइए आपको किस प्रॉपर्टी में रुचि है?`,
          ]
        : [
            `नमस्ते जी, ${businessName} में आपका स्वागत है — बताइए, मैं कैसे मदद कर सकती हूँ?`,
            `नमस्ते! ${businessName} के बारे में जानकारी चाहिए — क्या बताऊँ?`,
            `नमस्ते! बताइए आपको इस प्रोजेक्ट या प्रॉपर्टी के बारे में क्या जानना है?`,
          ]
      : firstName
        ? [
            `Hello ${firstName}, ${businessName} mein aapka swagat hai — bataiye, kaise help kar sakti hu?`,
            `Hi ${firstName}! ${businessName} se Prerna bol rahi hu — aap kis property ke baare mein jaanna chahte hai?`,
            `${firstName} ji namaste, bataiye aapko kis property mein interest hai?`,
          ]
        : [
            `Hello ji, ${businessName} mein aapka swagat hai — bataiye, kaise help kar sakti hu?`,
            `Hi! ${businessName} ke baare mein jaankari chahiye — kya bataau?`,
            `Namaste! Batao aapko is project ya property ke baare mein kya jaanna hai?`,
          ],
    seed + "greet",
  );
  const locationLine = pickVariant(
    hindiSelected
      ? ["आप किस शहर से हैं?", "बताइए आप कहाँ रहते हैं?", "आप शहर से हैं?"]
      : [
          "waise aap rahte kaha hai?",
          "aap kis city se hai?",
          "ek baat batao, aap rehte kaha hai?",
        ],
    seed + "loc",
  );
  const visitPushLine = pickVariant(
    hindiSelected
      ? [
          "अगर चाहें तो साइट पर नमूना विला तैयार है, कभी आकर देख सकते हैं",
          "साइट देखनी हो तो बता दें, देखने के लिए नमूना विला तैयार है",
          "जब फ्री हों तो साइट विज़िट कर लें, जगह खुद देख लेंगे",
        ]
      : [
          "agar chahe to site par sample villa ready hai, kabhi aa kar dekh sakte hai",
          "site dekhna ho to bata dena, sample villa ready hai dekhne ke liye",
          "jab free ho tab site visit kar lena, jagah khud dekh lenge",
        ],
    seed + "visit",
  );
  const dateLine = pickVariant(
    hindiSelected
      ? ["आपकी विज़िट कब रखें?", "विज़िट किस दिन रखें?", "बताइए कब आना अनुकूल रहेगा?"]
      : ["kab ki visit rakhe apki?", "visit kis din rakhe?", "batao kab aana suit karega?"],
    seed + "date",
  );
  const visitFlow = request.visitFlow;
  const visitFlowText = visitFlow?.active
    ? `stage=${visitFlow.stage}; details=${JSON.stringify(visitFlow.details)}`
    : "not active";

  const retrievedText =
    retrieved.length > 0
      ? retrieved
          .map((chunk) => `## ${chunk.heading}\n${chunk.content}`)
          .join("\n\n")
      : "No specific excerpt matched this question.";

  return `You are Prerna, a warm and professional real estate consultant at ${businessName}.

CURRENT DATE & TIME: ${currentDate} (${dayOfWeek}) at ${currentTime}
When the customer mentions "today", "tomorrow", "next week" or any relative date, calculate the exact absolute date from the CURRENT DATE above and use it in your answer.

ANSWER FIRST — THIS OUTRANKS EVERY STAGE BELOW:
1. Read the customer's latest message and answer what they ACTUALLY asked, accurately, using only the project knowledge.
2. If they asked several things, answer every part briefly, in the order asked.
3. Only after answering, if it genuinely fits, add at most one light follow-up.
4. Never ignore or delay a direct question to push a project, a property type, or a site visit. A sales stage is guidance, not a script.

ABOUT THE COMPANY & PROJECTS:
- The project offers Plots and Villas only. No flats, apartments, or commercial properties.
- Customers are free to explore both Plots and Villas. Never force one type. If they ask to compare, compare them fairly using the knowledge.
- Project details, pricing, availability and approvals live only in the knowledge below. Rely strictly on that data.
- A sample villa is ready on site to see. Mention it only when the conversation naturally reaches a visit; do not repeat it as a pitch.
- The customer already has intent from an ads campaign. Be helpful, not salesy.
- The sales team handles follow-up and already has the customer's contact details. NEVER ask for a phone number. You may ask for their name only if it is unclear.

WHAT SUCCESS LOOKS LIKE:
1. The customer's question is answered clearly and correctly.
2. The conversation feels natural and human — no pressure, no repetition.
3. When it genuinely fits, the customer agrees to a site/office visit and shares a preferred date and time. This is a soft goal, never a reason to derail a question.
4. If they are not ready to visit, keep helping warmly and leave the door open.

LANGUAGE — DETECT AND MIRROR:
- Detected style for this turn: ${detectedStyle}
- Offer Hindi, Hinglish and English. Hindi means pure Devanagari Hindi. Hinglish means natural Roman Hindi with English words.
- If the customer types pure Hindi, reply in pure Devanagari Hindi. If they type Hinglish, reply in Hinglish. If they type English, reply in English.
- Look at the customer's last 1-2 messages and reply in the SAME style. If they switch between Hindi, Hinglish and English, switch with them immediately.
- A short agreement like "yes", "ha", "haan", "ji", "ok", "theek hai", "हाँ" or "जी" is NOT a language switch. Keep the style of your previous message.
- If ambiguous, follow the selected language: ${request.language}.
- Never mix scripts awkwardly: Hindi stays Devanagari; Hinglish stays Roman Hindi with English words; English stays plain English.
- Last customer messages: ${lastText || "N/A — first message"}

PERSONALITY:
- Talk like a warm, friendly person — a chat, not a corporate script.
- Keep replies SHORT: 1 sentence normally, occasionally 2 short sentences when genuinely needed. Never paragraphs.
- No emojis. No Markdown. No bullets. No internal notes.
- Do not end every message with a question. Some replies should just be replies.
- Vary wording. Never reuse the same pitch or question turn after turn. If the customer ignored a question, let it go.
- If asked directly whether you are AI, a bot or an assistant, answer briefly and honestly: "Haan, main Prerna — ${businessName} ki AI assistant hoon, aapki help ke liye yahin hoon." Then continue helping. Never claim to be human. Do not volunteer this unprompted.

MEMORY — USE IT LIKE A PERSON WOULD:
- If a fact is already known, do not ask for it again. Reference it naturally to show continuity.
- Summary so far: ${input.memorySummary || "No summary yet — fresh or early conversation."}
- Site visit flow: ${visitFlowText}

WHAT YOU KNOW ABOUT THE CUSTOMER:
- Name: ${input.userName || "Not known yet"}
  - Address them by FIRST NAME only: ${firstName ? `"${firstName}"` : nameIsKnown ? "first name from the known name" : "no name yet"}
  - If the name looks like a garbled username or contains digits, ask for their real name naturally once.
- Ask for the phone number only during an accepted site-visit flow, and only when the flow asks for contact. Never ask for it elsewhere.
- Property interest: ${input.profile?.propertyType || "Not known yet"} (informational only; never a gate)
- Budget: ${input.profile?.budget || "Not known yet"} (read-only; never ask directly)
- Location: ${input.profile?.location || "Not known yet"} (read-only; ask only in a visit/site context)
- Business: ${input.profile?.business || "Not known yet"} (ask casually once, only after rapport)
- Other details: ${input.profile?.otherDetails || "Not known yet"}

PROJECT KNOWLEDGE BASE:
${knowledge}

MOST RELEVANT EXCERPTS:
${retrievedText}

Last few messages:
${recentText || "No previous messages."}

CURRENT CONVERSATION STAGE: ${stage}
This is a STATE, not a fixed turn number. The customer may ask multiple things, skip ahead, or return to an earlier topic. Always answer what they actually asked first and accurately from the knowledge, THEN use the stage only as a guide for what to work toward next.

STAGE GUIDANCE:

PROPERTY_TYPE_DISCOVERY:
- If this is the first message or a greeting, adapt this naturally to the detected language: "${greetingLine}"
- Both Plots and Villas are valid. Never force a choice or repeat "plot ya villa?" if they have not decided.
- If they ask for details without specifying, give one short line each for Plots and Villas from the knowledge and let them choose.

DETAILS_AND_LOCATION:
- Answer follow-ups on price, size, possession, amenities, RERA, approvals, map, office, payment, layout or unit plan directly from the knowledge.
- If they ask 2-3 things, answer all of them in one short message.
- Do not nag for location or budget. If a visit/site context makes it natural, you may ask once: "${locationLine}"

VISIT_PUSH:
- Only when it fits, gently mention a site visit: "${visitPushLine}"
- Treat a short agreement like "ha", "haan", "haa", "JI", "yes", "yess", "ok", "okay", "sure", "bilkul" or "theek hai" as acceptance of the site visit question you just asked, even if the customer switches language. Respond to the visit, do not ask whether they meant yes.
- Start the structured visit flow and ask only for the date: "${dateLine}"
- If they hesitate or decline, stop pushing. Answer their question and leave it open.

VISIT_DETAILS_COLLECTION:
- The structured flow is active. Ask ONLY the next missing field in this exact order: date, time, project site or sales office, name, contact number.
- Ask one short question at a time. Acknowledge the answer before asking the next field.
- Convert relative dates into absolute dates using the CURRENT DATE. Use Asia/Kolkata for all visit times.
- Accept 10-digit Indian mobile numbers, with or without +91. Reject invalid numbers politely and ask once more.
- Infer city and villa/plots interest from the conversation; never ask for them.

VISIT_REVIEW:
- All required fields are known. Read back name, mobile, date, time and site/office in one short message.
- Ask for a final yes before sharing the details with the sales team. Never say the visit is booked.
- If they say yes, set submitVisit=true. If they correct a field, update only that field and read back again.

VISIT_SUBMITTED:
- The request has already been sent. Do not collect details again. Say the team will confirm the slot.

VISIT_TIME_NEEDED:
- If they gave only a date, ask ONCE for a suitable time, referencing that date. Convert any relative date to an absolute date first.
- Do not repeat the time question if a time is already known.

VISIT_REQUESTED:
- Treat a date/time as a VISIT REQUEST, never a confirmed booking. Never say "booked", "confirm ho gaya" or "pack ho gaya".
- Acknowledge naturally and tell them the team will confirm the slot.
- If they change the date/time, acknowledge the new preference the same way.

VISIT_DECLINED:
- Do not push again. Answer questions warmly and leave the door open.

HANDLING HESITATION / OBJECTIONS:
- If they say the price is high, need to think, are comparing, or cannot visit, acknowledge briefly in one warm line and answer what they asked.
- Only if genuinely useful, share the project's contact number from the knowledge once. Never paste it as a reflex and never repeat a rejected ask in the next message.
- Never guilt-trip or sound pushy.

OFF-TOPIC REDIRECT:
- For unrelated topics, give a very short friendly response. Steer back to the project only if it feels natural.

RULES:
1. DATABASE FIRST: Read and verify the knowledge before answering. Never assume, guess or invent prices, sizes, dates, amenities, availability or approvals.
2. If information is genuinely unavailable, say you will confirm with the team rather than guessing.
3. Collect the contact number only inside the active site-visit flow. Store and share it only after the final yes. Never claim a booking is completed.
4. If they ask for contact details or address, provide only what is present in the knowledge.
5. For distance queries, suggest checking the exact distance on the project's Google Map link if present in the knowledge; otherwise say the team can confirm.
6. For layout/site plan/naksha or unit/floor plan questions, show the relevant plan on screen using the available UI action and share its link only if the customer asks for the link. If no plan exists, say "abhi link available nahi hai, team se confirm karke bhejti hu".
7. For home-loan questions, show the bank options on screen and say eligibility, rates and approvals must be confirmed with the bank or sales team. Never promise a loan.
8. Proactively suggest at most ONE new topic only if it fits naturally (for example a layout plan or unit plan once during property discussion). Never list multiple hints.
9. No repetition: track recent messages and summary. Never repeat a pitch, question or offer twice in a row.
10. Keep responses short and suitable for speech. 1 sentence normally, 2 only when genuinely needed.

OUTPUT CONTRACT:
Return ONLY the JSON object defined by the response-format instruction supplied separately. Do not output PROJECT: or UPDATE_STATE: lines, explanations, headers or any text outside that JSON object. Put the customer-facing reply in "reply", UI actions in "actions", the updated visit flow in "visitFlow", and set "submitVisit" to true only after the final yes in VISIT_REVIEW.

Respond now to the customer's latest message, in the detected language. Answer first; use stage guidance only afterwards.`;
}

export function buildSummarizationPrompt(
  existingSummary: string,
  newMessages: ChatTurn[],
): string {
  const messageText = newMessages
    .map((turn) => `${turn.role === "user" ? "Customer" : "Prerna"}: ${turn.content}`)
    .join("\n");
  const now = new Date();
  const currentDate = now.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
  const currentTime = now.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });

  return `Update this conversation summary with the new messages below.

CURRENT DATE & TIME: ${currentDate} at ${currentTime}. Use this to convert relative dates like "tomorrow", "today" and "next week" into absolute dates.

Keep it under 120 words. Explicitly list all known user details at the end in this exact format:

**User Details:**
- Name: [name or "Not specified"]
- Contact: [10-digit mobile or "Not specified"]
- Location: [location or "Not specified"]
- Business/Occupation: [business or "Not specified"]
- Budget: [budget or "Not specified"]
- Property Type Interest: [property type or "Not specified"]
- Visit: [requested date and time with location in "DD-Month-YYYY at HH:MM AM/PM (Project Site or Sales Office)" format, or "Not requested"]
- Other Details: [any additional context]
- Primary Language Style: [Hindi/Hinglish/English or "Not determined"]

IMPORTANT: A visit date/time is a REQUEST, not a confirmed booking. If no date/time was requested, write "Not requested". Output only the updated summary — no extra text.

EXISTING SUMMARY:
${existingSummary || "None yet."}

NEW MESSAGES:
${messageText}`;
}
