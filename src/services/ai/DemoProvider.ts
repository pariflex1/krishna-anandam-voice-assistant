import { amenities, projectInfo } from "@/data/project";
import {
  applyVisitAnswer,
  normalizeVisitFlow,
  shouldStartVisitFlow,
  startVisitFlow,
  visitInvalidMessage,
  visitPromptForStage,
  visitSubmittingMessage,
  type VisitUpdate,
} from "@/services/visit/VisitFlow";
import type {
  AIRequestContext,
  ChatRequest,
  ChatResponse,
  VisitStage,
} from "@/types";
import type { AIProvider } from "./AIProvider";
import {
  actionsForIntent,
  detectIntent,
  detectReplyLang,
  languageForReplyLang,
  type Intent,
  type ReplyLang,
} from "./intent";

function pick(
  lang: ReplyLang,
  variants: { hi: string; en: string; hinglish: string },
): string {
  if (lang === "hi") return variants.hi;
  if (lang === "hinglish") return variants.hinglish;
  return variants.en;
}

function buildReply(intent: Intent, lang: ReplyLang): string {
  switch (intent) {
    case "greeting":
      return pick(lang, {
        hi: `नमस्ते जी! मैं ${projectInfo.name} का एआई असिस्टेंट हूँ। आप हिंदी, इंग्लिश या हिंग्लिश में सवाल पूछ सकते हैं। विला, प्लॉट, कीमत, लोकेशन या सुविधाओं के बारे में जानना चाहेंगे?`,
        en: `Namaste! I am the AI assistant for ${projectInfo.name}. You can ask me in Hindi, Hinglish or English. Would you like to know about the villas, plots, pricing, location or amenities?`,
        hinglish: `Namaste Ji! Main ${projectInfo.name} ka AI assistant hoon. Aap Hindi, Hinglish ya English mein sawaal pooch sakte hain. Villa, plot, price, location ya amenities ke baare mein jaana chahenge?`,
      });

    case "overview":
      return pick(lang, {
        hi: `${projectInfo.name} झांसी का एक गेटेड रेसिडेंशियल प्रोजेक्ट है, जो 4.4 एकड़ में फैला है। इसमें 97 डुप्लेक्स विला और रेसिडेंशियल प्लॉट हैं। प्रोजेक्ट जेडीए अप्रूव्ड और रेरा रजिस्टर्ड है। आप विला के बारे में जानना चाहेंगे या प्लॉट के बारे में?`,
        en: `${projectInfo.name} is a gated residential project in Jhansi, spread across 4.4 acres with 97 duplex villas and residential plots. The project is JDA approved and RERA registered. Would you like to know about the villas or the plots?`,
        hinglish: `${projectInfo.name} Jhansi ka ek gated residential project hai, 4.4 acre mein faila hua, jisme 97 duplex villas aur residential plots hain. Project JDA approved aur RERA registered hai. Aap villa ke baare mein jaana chahenge ya plot ke baare mein?`,
      });

    case "villa_price":
      return pick(lang, {
        hi: `जी, 3 बीएचके डुप्लेक्स विला की बेसिक कीमत ₹48.86 लाख है और कंस्ट्रक्शन एरिया 1600 वर्ग फीट है। क्या आप विला का लेआउट और पूरी डिटेल्स भी देखना चाहेंगे?`,
        en: `The basic price of a 3 BHK duplex villa at ${projectInfo.name} is ₹48.86 lakh, with a construction area of 1,600 sq ft. Would you like to see the villa layout and full details?`,
        hinglish: `Ji, 3 BHK duplex villa ki basic price ₹48.86 Lakh hai aur construction area 1600 sq ft hai. Kya aap villa ka layout aur poori details bhi dekhna chahenge?`,
      });

    case "villa_details":
      return pick(lang, {
        hi: `जी, विला एक 3 बीएचके डुप्लेक्स होम है। बेसिक कीमत ₹48.86 लाख और कंस्ट्रक्शन एरिया 1600 वर्ग फीट है। मैं आपको विला की डिटेल्स स्क्रीन पर दिखा देता हूँ। क्या आप साइट विजिट करना चाहेंगे?`,
        en: `The villa is a 3 BHK duplex home with a basic price of ₹48.86 lakh and a construction area of 1,600 sq ft. I have shown the villa details on screen. Would you like to plan a site visit?`,
        hinglish: `Ji, villa ek 3 BHK duplex home hai. Basic price ₹48.86 Lakh aur construction area 1600 sq ft hai. Main aapko villa ki details screen par dikha deta hoon. Kya aap site visit karna chahenge?`,
      });

    case "plot_price":
      return pick(lang, {
        hi: `जी, रेसिडेंशियल प्लॉट की बेसिक कीमत ₹23.18 लाख है। प्लॉट 21 x 46 फीट का है और इसका क्षेत्रफल 966 वर्ग फीट है। क्या आप प्लॉट की पूरी डिटेल्स देखना चाहेंगे?`,
        en: `The basic price of a residential plot is ₹23.18 lakh. The plot measures 21 x 46 feet with an area of 966 sq ft. Would you like to see the full plot details?`,
        hinglish: `Ji, residential plot ki basic price ₹23.18 Lakh hai. Plot 21 x 46 feet ka hai aur area 966 sq ft hai. Kya aap plot ki poori details dekhna chahenge?`,
      });

    case "plot_details":
      return pick(lang, {
        hi: `जी, प्लॉट 21 x 46 फीट का है, क्षेत्रफल 966 वर्ग फीट और बेसिक कीमत ₹23.18 लाख है। यह गेटेड लेआउट के अंदर फ्रीहोल्ड रेसिडेंशियल प्लॉट है। मैंने डिटेल्स स्क्रीन पर दिखा दी हैं।`,
        en: `The plot is 21 x 46 feet, with an area of 966 sq ft and a basic price of ₹23.18 lakh. It is a freehold residential plot inside the gated layout. I have shown the details on screen.`,
        hinglish: `Ji, plot 21 x 46 feet ka hai, area 966 sq ft aur basic price ₹23.18 Lakh hai. Yeh gated layout ke andar freehold residential plot hai. Maine details screen par dikha di hain.`,
      });

    case "price_general":
      return pick(lang, {
        hi: `इस प्रोजेक्ट में 3 बीएचके डुप्लेक्स विला की बेसिक कीमत ₹48.86 लाख है और रेसिडेंशियल प्लॉट की बेसिक कीमत ₹23.18 लाख है। क्या आप विला देखना चाहेंगे या प्लॉट?`,
        en: `In this project, the 3 BHK duplex villa has a basic price of ₹48.86 lakh, and the residential plot has a basic price of ₹23.18 lakh. Would you like to see the villa or the plot?`,
        hinglish: `Is project mein 3 BHK duplex villa ki basic price ₹48.86 Lakh hai aur residential plot ki basic price ₹23.18 Lakh hai. Kya aap villa dekhna chahenge ya plot?`,
      });

    case "location":
      return pick(lang, {
        hi: `प्रोजेक्ट बड़ागांव में, डायमंड सीमेंट के पास, झांसी-कानपुर रोड, झांसी में स्थित है। मैंने लोकेशन की डिटेल्स स्क्रीन पर दिखा दी हैं। क्या आप साइट विजिट के लिए संपर्क करना चाहेंगे?`,
        en: `The project is located at Badagon, near Diamond Cement, on the Jhansi-Kanpur Road, Jhansi. I have shown the location details on screen. Would you like to contact the sales team for a site visit?`,
        hinglish: `Project Badagon mein, Diamond Cement ke paas, Jhansi-Kanpur Road, Jhansi par located hai. Maine location ki details screen par dikha di hain. Kya aap site visit ke liye contact karna chahenge?`,
      });

    case "amenities":
      return pick(lang, {
        hi: `इस गेटेड प्रोजेक्ट में ${amenities.slice(0, 4).join(", ")} जैसी सुविधाएँ हैं। मैंने पूरी सुविधाओं की लिस्ट स्क्रीन पर दिखा दी है। क्या आपको किसी खास सुविधा के बारे में जानना है?`,
        en: `The gated project offers amenities such as ${amenities.slice(0, 4).join(", ")}. I have shown the full amenities list on screen. Is there a specific facility you would like to know about?`,
        hinglish: `Is gated project mein ${amenities.slice(0, 4).join(", ")} jaisi suvidhaayein hain. Maine poori amenities list screen par dikha di hai. Kya aapko kisi khaas suvidha ke baare mein jaanna hai?`,
      });

    case "approvals":
      return pick(lang, {
        hi: `जी, प्रोजेक्ट जेडीए अप्रूव्ड और रेरा रजिस्टर्ड है। रेरा नंबर UPRERAPRJ687405 है। मैंने अप्रूवल की डिटेल्स स्क्रीन पर दिखा दी हैं।`,
        en: `Yes, the project is JDA approved and RERA registered. The RERA number is UPRERAPRJ687405. I have shown the approval details on screen.`,
        hinglish: `Ji, project JDA approved aur RERA registered hai. RERA number UPRERAPRJ687405 hai. Maine approval ki details screen par dikha di hain.`,
      });

    case "gallery":
      return pick(lang, {
        hi: `जी, मैंने प्रोजेक्ट की कुछ तस्वीरें स्क्रीन पर दिखा दी हैं। क्या आप साइट विजिट के लिए संपर्क करना चाहेंगे?`,
        en: `I have shown some project images on screen. Would you like to contact the sales team to arrange a site visit?`,
        hinglish: `Ji, maine project ki kuch tasveerein screen par dikha di hain. Kya aap site visit ke liye contact karna chahenge?`,
      });

    case "layout_plan":
      return pick(lang, {
        hi: `जी, मैंने ${projectInfo.name} का पूरा लेआउट प्लान स्क्रीन पर दिखा दिया है।`,
        en: `I have shown the full ${projectInfo.name} layout plan on screen.`,
        hinglish: `Ji, maine ${projectInfo.name} ka poora layout plan screen par dikha diya hai.`,
      });

    case "unit_plan":
      return pick(lang, {
        hi: `जी, विला का ग्राउंड फ्लोर और फर्स्ट फ्लोर प्लान स्क्रीन पर दिखा दिए हैं।`,
        en: `The villa ground floor and first floor plans are now shown on screen.`,
        hinglish: `Ji, villa ka ground floor aur first floor plan screen par dikha diye hain.`,
      });

    case "finance":
      return pick(lang, {
        hi: `जी, लोन संबंधी जानकारी के लिए एसबीआई और यूसीओ बैंक के विकल्प स्क्रीन पर हैं। अंतिम पुष्टि बैंक या सेल्स टीम से कर लें।`,
        en: `SBI and UCO bank options are shown on screen for home-loan information. Please confirm the final details with the bank or sales team.`,
        hinglish: `Ji, home loan jaankari ke liye SBI aur UCO bank ke options screen par hain. Final confirmation bank ya sales team se kar lein.`,
      });

    case "payment":
      return pick(lang, {
        hi: `माफ कीजिए, पेमेंट प्लान, ईएमआई और अतिरिक्त चार्जेस की जानकारी इस समय मेरे पास नहीं है। कृपया सेल्स टीम से इसकी पुष्टि कर लें। क्या आप कॉल या व्हाट्सएप पर संपर्क करना चाहेंगे?`,
        en: `I do not have the current payment plans, EMI options or additional charges in the project information. Please confirm these with the sales team. Would you like to contact them by call or WhatsApp?`,
        hinglish: `Maaf kijiye, payment plan, EMI aur additional charges ki jaankari mere paas nahi hai. Kripya sales team se iski pushti kar lein. Kya aap call ya WhatsApp par contact karna chahenge?`,
      });

    case "contact":
      return pick(lang, {
        hi: `जी बिल्कुल। आप हमारी सेल्स टीम से कॉल या व्हाट्सएप पर संपर्क कर सकते हैं। स्क्रीन पर कॉल, व्हाट्सएप और साइट विज़िट फ़ॉर्म के बटन दिए गए हैं।`,
        en: `Absolutely. You can contact our sales team by call or WhatsApp. The call, WhatsApp and site visit form buttons are available on screen.`,
        hinglish: `Ji bilkul. Aap hamari sales team se call ya WhatsApp par contact kar sakte hain. Screen par call, WhatsApp aur site visit form ke buttons diye gaye hain.`,
      });

    default:
      return pick(lang, {
        hi: `माफ कीजिए, इस सवाल की जानकारी प्रोजेक्ट नॉलेज में नहीं है। मैं आपको विला, प्लॉट, कीमत, लोकेशन, सुविधाओं और अप्रूवल के बारे में बता सकता हूँ। आप सेल्स टीम से भी पुष्टि कर सकते हैं।`,
        en: `I could not find that information in the project knowledge. I can help with the villas, plots, pricing, location, amenities and approvals. You can also confirm with the sales team.`,
        hinglish: `Maaf kijiye, is sawaal ki jaankari project knowledge mein nahi hai. Main aapko villa, plot, price, location, amenities aur approvals ke baare mein bata sakta hoon. Aap sales team se bhi pushti kar sakte hain.`,
      });
  }
}

export class DemoProvider implements AIProvider {
  readonly name = "demo" as const;

  async generate(
    request: ChatRequest,
    context: AIRequestContext,
  ): Promise<ChatResponse> {
    void context;
    const intent = detectIntent(request.message, request.history);
    const replyLang = detectReplyLang(request.message, request.language);
    const startsVisit = shouldStartVisitFlow(
      request.visitFlow,
      request.message,
      request.history,
    );
    let flow = startsVisit
      ? startVisitFlow(request.visitFlow)
      : normalizeVisitFlow(request.visitFlow);
    let update: VisitUpdate | undefined;

    if (flow?.active && !startsVisit) {
      update = applyVisitAnswer(flow, request.message, request.history);
      flow = update.flow;
    }

    if (flow?.active) {
      const reply = flow.submit
        ? visitSubmittingMessage(request.language)
        : update?.invalid
          ? visitInvalidMessage(
              `awaiting_${update.invalid}` as VisitStage,
              request.language,
            )
          : visitPromptForStage(flow, request.language);

      return {
        reply,
        replyLanguage: request.language,
        actions: [],
        provider: "demo",
        visitFlow: flow,
      };
    }

    return {
      reply: buildReply(intent, replyLang),
      replyLanguage: languageForReplyLang(replyLang, request.language),
      actions: actionsForIntent(intent),
      provider: "demo",
      visitFlow: flow,
    };
  }
}
