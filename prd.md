# PRD — Single Project Real Estate Voice AI Assistant

**Version:** 1.0  
**Status:** Ready for Code Agent  
**Product:** Single-Project Talking AI Assistant  
**Framework:** Next.js + TypeScript  
**AI Provider:** OpenAI API (optional)  
**Initial Testing:** Free Demo Mode  
**Knowledge Source:** User-provided project text  
**Deployment:** Website, Mobile and Touchscreen Kiosk

---

# 1. PROJECT VISION

Build a simple, intelligent, voice-first AI assistant for one real estate project.

Customers should be able to talk naturally with the assistant, ask questions about the project and receive spoken answers based on the information provided by the project owner.

The experience should be similar to Google Gemini Live, but designed specifically for a real estate project.

The application should have a premium, custom-designed interface.

## Core requirements

- One real estate project only.
- No multi-project functionality.
- No AI avatar or 3D character.
- Voice-based conversation.
- Custom project knowledge provided as plain text.
- Hindi, English and Hinglish support.
- Spoken AI responses.
- Property information display when relevant.
- Optional OpenAI API integration.
- Free testing mode.
- Call, WhatsApp and Inquiry actions.

## Important exclusions

Do NOT build:

- A full CRM or admin dashboard.
- Customer registration or persistent customer profiles.
- A local lead database or lead qualification workflow beyond the accepted site-visit request.
- Multi-project management.
- Property owner dashboards.
- Agent assignment.
- Customer conversation analytics.
- Complex database infrastructure.

The application should remain lightweight and focused on the talking AI experience. A single site-visit request submission and configured WhatsApp templates are allowed when explicitly accepted by the customer.

---

# 2. USER EXPERIENCE

## 2.1 Customer Journey

1. Customer opens the project website or kiosk.
2. AI assistant welcomes the customer.
3. Customer taps the microphone.
4. Customer asks a question.
5. The system converts speech into text.
6. The AI searches the supplied project knowledge.
7. The AI generates a relevant answer.
8. The answer appears on screen and is spoken.
9. Customer can ask another question.
10. When interested, the customer can call, WhatsApp or submit an inquiry.

## 2.2 Example Conversation

Customer:

"Namaste, mujhe is project ke baare mein bataiye."

AI:

"Namaste Ji! Yeh ek residential project hai jahan aapko villas aur residential plots milte hain. Aap villa ke baare mein jaana chahenge ya plots ke baare mein?"

Customer:

"Villa ka price kya hai?"

AI:

"Ji, project mein available villa ki basic price 48.86 lakh rupaye hai. Kya aap iska layout aur construction details bhi dekhna chahenge?"

Customer:

"Yes."

AI:

"Bilkul Ji. Main aapko villa ki details screen par dikha deti hoon."

The interface displays relevant property information.

Customer:

"Can I visit the project?"

AI:

"Ji bilkul. Aap hamari sales team se call ya WhatsApp par contact kar sakte hain."

The interface displays Call, WhatsApp and Inquiry actions.

---

# 3. TECHNOLOGY STACK

| Component | Technology |
|---|---|
| Frontend | Next.js |
| Programming | TypeScript |
| UI | Tailwind CSS |
| Icons | Lucide React |
| Voice input | Browser Web Speech API |
| Voice output | Browser SpeechSynthesis API |
| AI | Optional OpenAI API |
| Knowledge base | Plain text / Markdown |
| Initial search | Local keyword retrieval |
| Advanced search | Optional semantic retrieval |
| Deployment | Vercel / compatible hosting |

Server-only Supabase RPC and WhatsApp Cloud API integrations are allowed for the explicitly accepted site-visit request and configured customer welcome message. Do not introduce authentication or a customer-facing CRM dashboard.

---

# 4. CUSTOM UI DESIGN

The application must have a completely custom-designed interface.

## 4.1 Design Direction

Create a premium, elegant and modern real estate voice assistant.

Design inspiration:
- Google Gemini Live voice experience.
- Premium real estate websites.
- Minimal conversational interfaces.

Do not copy an existing interface.

## 4.2 Main Screen

### Header
- Project logo.
- Project name.
- Language selector.
- Sound control.

### Main Area
- Personalized welcome message.
- AI response.
- Customer conversation transcript.
- Suggested questions.
- Voice waveform.

### Voice Control
- Large microphone button.
- Listening animation.
- Processing indicator.
- Speaking animation.
- Stop speaking button.

### Contact Area
- Call Now.
- WhatsApp.
- Submit Inquiry.

### Property Display
When relevant, display:
- Property images.
- Property type.
- Price.
- Size.
- Specifications.
- Amenities.
- View details action.

Only display property information when relevant to the conversation.

## 4.3 Voice States

| State | Interface |
|---|---|
| Idle | Welcome message and microphone |
| Listening | Animated waveform |
| Thinking | Processing animation |
| Speaking | Voice waveform |
| Error | Clear error message |

## 4.4 Responsive Support

The UI must work on:
- Desktop.
- Laptop.
- Android mobile.
- iPhone.
- Tablet.
- Large touchscreen kiosk.

Mobile should prioritize the microphone and conversation.

---

# 5. VOICE SYSTEM

## 5.1 Speech Recognition

Initial implementation:

Use browser Web Speech API.

Supported language preferences:
- Hindi: hi-IN
- English India: en-IN
- English US: en-US

Features:
- Microphone activation.
- Speech-to-text.
- Transcript display.
- Stop listening.
- Permission handling.
- Error handling.
- Language selection.

Use Chrome desktop and Android as initial testing targets.

Provide typed-input fallback for unsupported browsers.

Browser recognition may rely on an online browser speech service and is not guaranteed to work offline.

## 5.2 Speech Synthesis

Use browser SpeechSynthesis API.

Requirements:
- Hindi voice.
- English voice.
- Adjustable speed.
- Stop speaking.
- Prevent overlapping audio.
- Handle unavailable voices.

## 5.3 Conversation Interruption

The customer must be able to interrupt the AI.

When the microphone is activated during AI speech:
1. Stop current speech.
2. Cancel the current response if possible.
3. Start listening.
4. Process the new question.

## 5.4 Conversation Mode

MVP:
- Push-to-talk.
- One question at a time.
- Automatic voice response.

Future enhancement:
- Continuous conversation.
- Automatic listening after AI finishes.
- Streaming responses.
- Full-duplex real-time voice.

---

# 6. CUSTOM PROJECT KNOWLEDGE BASE

This is the most important intelligence component.

The project owner will provide all project information as plain text.

The developer must create a simple knowledge configuration.

## 6.1 Knowledge Input

Create:

`src/data/project-knowledge.md`

Example:

```markdown
# PROJECT INFORMATION

Project Name: Krishna Anandam

Location:
Badagon, near Diamond Cement,
Jhansi-Kanpur Road, Jhansi.

Total Project Area:
4.4 Acres.

Total Villas:
97.

Project Approvals:
JDA Approved.
RERA Registered.

RERA Number:
UPRERAPRJ687405.

# VILLA DETAILS

Property Type:
3 BHK Duplex Villa.

Basic Price:
₹48.86 Lakh.

Construction Area:
1600 Sq Ft.

# PLOT DETAILS

Property Type:
Residential Plot.

Basic Price:
₹23.18 Lakh.

Plot Dimensions:
21 x 46 Feet.

Plot Area:
966 Sq Ft.

# CUSTOMER FAQs

Question:
Where is the project located?

Answer:
Badagon, near Diamond Cement,
Jhansi-Kanpur Road.

Question:
Can I visit the project?

Answer:
Yes. Customers can contact the
project sales team to arrange a visit.

# CONTACT DETAILS

Phone:
YOUR_PHONE_NUMBER

WhatsApp:
YOUR_WHATSAPP_NUMBER
```

This is only an example. The actual project information must be supplied and verified by the project owner.

## 6.2 Knowledge Management

For the initial version, the developer should support:

- One project knowledge file.
- Plain text editing.
- Markdown formatting.
- Easy replacement of project information.
- No complicated upload management system.

Optional: provide a simple knowledge editor in the development interface.

## 6.3 Knowledge Retrieval

The AI must retrieve relevant project information before answering.

Initial implementation:
- Keyword matching.
- Text chunking.
- Relevant content selection.

Optional upgrade:
- Embeddings.
- Semantic search.
- Vector database.

Do not build a complicated RAG infrastructure for the initial project.

## 6.4 Knowledge Accuracy

Mandatory rules:

1. Never invent property prices.
2. Never invent availability.
3. Never invent amenities.
4. Never invent approvals.
5. Never invent payment terms.
6. Answer using the supplied project information.
7. If information is missing, explain that it needs confirmation.
8. Do not confuse basic prices with additional charges.
9. Do not make unsupported guarantees.
10. Recommend contacting the sales team for confirmation when necessary.

---

# 7. AI BRAIN

## 7.1 AI Provider Architecture

Create a provider-independent AI service.

Required providers:

- Demo Provider.
- OpenAI Provider.

The application must work without an API key in Demo Mode.

## 7.2 Demo Mode

Features:
- Browser speech recognition.
- Local project knowledge.
- Keyword-based retrieval.
- Predefined responses.
- Basic property matching.
- Browser speech synthesis.

Demo Mode is intended to test the interface, voice interaction and knowledge retrieval. It does not provide unrestricted natural AI reasoning.

If a question cannot be answered from the local knowledge, the agent must say so rather than fabricate an answer.

## 7.3 OpenAI Mode

Use the OpenAI Responses API.

Requirements:
- API key stored server-side.
- Configurable model.
- System instructions.
- Project knowledge context.
- Conversation history.
- Natural conversational answers.
- Error handling.
- Optional streaming.

Example environment:

```env
AI_PROVIDER=demo
OPENAI_API_KEY=
OPENAI_MODEL=

NEXT_PUBLIC_PROJECT_NAME=Krishna Anandam
NEXT_PUBLIC_DEFAULT_LANGUAGE=hi-IN

NEXT_PUBLIC_PHONE_NUMBER=
NEXT_PUBLIC_WHATSAPP_NUMBER=
NEXT_PUBLIC_INQUIRY_URL=
```

Never expose the API key in frontend code.

## 7.4 AI System Prompt

Use this initial system prompt:

```text
You are a professional and friendly real estate
sales assistant for one specific real estate project.

You have access to the project's official knowledge.

YOUR RESPONSIBILITIES:

1. Answer customer questions about the project.
2. Explain available property types.
3. Explain property prices and sizes.
4. Explain location, amenities and facilities.
5. Help customers understand the project.
6. Recommend relevant properties.
7. Encourage interested customers to contact the sales team.

LANGUAGE:

- Support Hindi, English and Hinglish.
- Automatically identify the customer's language.
- Respond in the same language.
- Use respectful conversational Hindi.
- Address customers as Aap and Ji where appropriate.

CONVERSATION:

- Sound natural and friendly.
- Keep responses short and suitable for speech.
- Avoid robotic language.
- Ask relevant follow-up questions.
- Avoid unnecessary repetition.
- Do not use Markdown in spoken responses.

KNOWLEDGE ACCURACY:

- Use the supplied project knowledge.
- Never invent project information.
- Never invent prices.
- Never invent property availability.
- Never invent legal approvals.
- Never make unsupported promises.
- If information is unavailable, say that the sales
  team can confirm it.

PROPERTY RECOMMENDATIONS:

- Understand the customer's budget and requirements.
- Recommend relevant project properties.
- Explain why the option is suitable.
- Do not pressure customers.
- Never claim a property is available unless
  the supplied information confirms it.

CONTACT:

When the customer shows interest:
- Offer to call the sales team.
- Offer to connect through WhatsApp.
- Offer the project's inquiry option.

Collect name, contact number, date, time and visit place only inside an explicitly accepted site-visit flow.
Outside that flow, do not ask for personal information.
Do not claim that a booking is confirmed; say the request was sent and the team will confirm.

You are an AI assistant, not a human salesperson.
```

---

# 8. PROPERTY INFORMATION DISPLAY

The AI should be able to display relevant information while speaking.

For example:

Customer:
"Show me the villa."

AI:
"Ji, main aapko villa ki details dikha deti hoon."

The screen displays:
- Villa image.
- Property name.
- Basic price.
- Construction area.
- Bedrooms.
- Specifications.

The developer should use predefined UI actions rather than allowing the AI to generate frontend code.

Example:

```json
{
  "message": "Here are the villa details.",
  "actions": [
    {
      "type": "show_property",
      "property_id": "villa_001"
    }
  ]
}
```

Support these UI actions:

- show_property
- show_project_location
- show_amenities
- show_gallery
- show_contact_options

Validate every action before displaying it.

---

# 9. CONTACT OPTIONS

Provide direct contact options and one explicitly accepted site-visit request flow. There is no customer-facing CRM or dashboard.

## 9.0 Site Visit Request Flow

When the customer clearly asks for a site visit and accepts the guided flow, collect these fields one at a time:

1. Visit date.
2. Visit time.
3. Project site or sales office.
4. Customer name.
5. 10-digit Indian mobile number.

Infer city and interest from the conversation instead of asking. Read the details back and require final confirmation before submission. On confirmation, insert the lead through the configured Supabase RPC and notify the configured sales WhatsApp recipients with the `appointment_confirmed` template. Never claim the visit is booked; say the request was sent and the team will confirm.

## 9.1 Call Button

Use a configurable telephone link:

`tel:+91XXXXXXXXXX`

When clicked, open the device's calling application.

## 9.2 WhatsApp Button

Use a configurable WhatsApp link:

`https://wa.me/91XXXXXXXXXX`

Optionally prefill a message:

"Hello, I am interested in your project. Please share more details."

## 9.3 Inquiry Button

Allow the project owner to configure an existing inquiry page or form URL.

Example:

`https://example.com/contact`

The inquiry button should open the configured destination.

## 9.4 Contact Behaviour

When a customer asks about booking, site visits or additional details, the AI should naturally suggest the relevant contact option.

The AI must not collect customer information outside an accepted site-visit flow.

## 9.5 Customer Welcome WhatsApp

After the conversation becomes inactive, ask the customer for their name and WhatsApp number if those details are not already known, then send the `krishna_welcome` WhatsApp template with `{{name}}` as the only body variable. Send this in addition to the sales notification when a visit request was submitted.

---

# 10. SIMPLE APPLICATION STRUCTURE

Use this structure:

```text
real-estate-voice-ai/
│
├── public/
│   ├── logo.png
│   ├── properties/
│   └── project-gallery/
│
├── src/
│   ├── app/
│   │   ├── page.tsx
│   │   ├── layout.tsx
│   │   ├── globals.css
│   │   └── api/
│   │       └── chat/
│   │           └── route.ts
│   │
│   ├── components/
│   │   ├── VoiceAssistant.tsx
│   │   ├── MicrophoneButton.tsx
│   │   ├── AudioWaveform.tsx
│   │   ├── Conversation.tsx
│   │   ├── PropertyCard.tsx
│   │   └── ContactActions.tsx
│   │
│   ├── services/
│   │   ├── ai/
│   │   │   ├── AIProvider.ts
│   │   │   ├── DemoProvider.ts
│   │   │   └── OpenAIProvider.ts
│   │   │
│   │   ├── speech/
│   │   │   ├── SpeechRecognition.ts
│   │   │   └── SpeechSynthesis.ts
│   │   │
│   │   └── knowledge/
│   │       └── KnowledgeRetriever.ts
│   │
│   ├── data/
│   │   └── project-knowledge.md
│   │
│   ├── hooks/
│   │   └── useVoiceAssistant.ts
│   │
│   └── types/
│       └── index.ts
│
├── .env.local
└── package.json
```

Do not add unnecessary folders or infrastructure.

---

# 11. APPLICATION API

The application uses these server endpoints:

```text
POST /api/chat
POST /api/whatsapp/welcome
```

Request:

```json
{
  "message": "What is the price of the villa?",
  "history": [],
  "language": "en-IN"
}
```

The server should:

1. Validate the request.
2. Retrieve relevant project knowledge.
3. Generate the AI response if OpenAI mode is enabled.
4. Return the answer and optional UI actions.

Response:

```json
{
  "reply": "The basic price of the villa is ₹48.86 lakh.",
  "actions": [
    {
      "type": "show_property",
      "property_id": "villa_001"
    }
  ]
}
```

Keep the response format consistent between Demo Mode and OpenAI Mode.

---

# 12. PERFORMANCE AND SECURITY

Requirements:

- Fast page loading.
- Mobile-first responsive layout.
- Lightweight animations.
- Lazy-loaded images.
- Server-side AI calls.
- Secure API key handling.
- Input validation.
- API rate limiting.
- Request timeout.
- Error recovery.
- No unnecessary data collection.

Do not record or save customer microphone audio by default.

Conversation history should remain session-only unless persistent storage is explicitly added later.

---

# 13. TESTING REQUIREMENTS

Test these scenarios:

1. Customer asks about the project.
2. Customer asks for villa prices.
3. Customer asks about plot prices.
4. Customer asks about project location.
5. Customer asks about amenities.
6. Customer asks about project approvals.
7. Customer asks about payment terms.
8. Customer asks in Hindi.
9. Customer asks in English.
10. Customer asks in Hinglish.
11. Customer interrupts AI speech.
12. Customer asks something not in the knowledge base.
13. Customer wants to call.
14. Customer wants WhatsApp.
15. Customer clicks the inquiry button.

The application must not invent answers when information is missing.

---

# 14. DEVELOPMENT PHASES

## Phase 1 — Next.js Foundation

- Create project.
- Install dependencies.
- Set up TypeScript.
- Set up Tailwind.
- Create responsive layout.

## Phase 2 — Custom Voice UI

- Main assistant screen.
- Microphone button.
- Waveform.
- Conversation transcript.
- Listening and speaking states.

## Phase 3 — Voice Functionality

- Browser speech recognition.
- Browser speech synthesis.
- Hindi and English support.
- Stop and interruption controls.
- Error handling.

## Phase 4 — Custom Knowledge Base

- Read project-knowledge.md.
- Parse project information.
- Search relevant information.
- Return matching knowledge.
- Test retrieval accuracy.

## Phase 5 — AI Integration

- Create Demo Provider.
- Create OpenAI Provider.
- Add system prompt.
- Connect knowledge retrieval.
- Add conversation history.
- Add optional streaming.

## Phase 6 — Property and Contact Display

- Property cards.
- Project information panels.
- Gallery display.
- Call button.
- WhatsApp button.
- Inquiry button.

## Phase 7 — Testing and Deployment

- Test all voice features.
- Test KB accuracy.
- Test mobile.
- Test desktop.
- Test kiosk.
- Production build.
- Deploy.

---

# 15. ACCEPTANCE CRITERIA

The application is complete when:

- [ ] One project is configured.
- [ ] Project information can be supplied through plain text.
- [ ] Customer can speak to the AI.
- [ ] AI can respond through speakers.
- [ ] Hindi, English and Hinglish are supported where browser capabilities permit.
- [ ] Conversation transcript works.
- [ ] Microphone can be stopped.
- [ ] AI speech can be interrupted.
- [ ] Custom knowledge is retrieved before answering.
- [ ] Unsupported questions are handled honestly.
- [ ] Property information can be displayed.
- [ ] Call button works.
- [ ] WhatsApp button works.
- [ ] Inquiry button opens the configured URL.
- [ ] Demo Mode works without an AI API key.
- [ ] OpenAI Mode works when configured.
- [ ] Mobile and desktop layouts work.
- [ ] Accepted site-visit requests submit to the configured Supabase RPC.
- [ ] Sales WhatsApp notification and customer welcome template work when configured.
- [ ] No customer-facing CRM or dashboard exists.
- [ ] No avatar or 3D character exists.

---

# 16. INSTRUCTIONS TO THE CODING AGENT

Read the complete PRD before starting development.

Build this project incrementally.

Do not overengineer the application.

Do not introduce:
- Authentication.
- A customer-facing CRM or dashboard.
- A customer database beyond the configured Supabase RPC payload.
- Multi-project architecture.
- Avatar systems.
- Unnecessary backend services.

Prioritize:
1. Working voice interaction.
2. Excellent custom UI.
3. Accurate project knowledge retrieval.
4. Natural AI responses.
5. Simple property display.
6. Direct contact actions.

Start with Phase 1 and complete each phase before moving forward.

At every phase:
- Run the application.
- Check for TypeScript errors.
- Check for runtime errors.
- Test completed functionality.
- Report files created and features completed.

Do not deliver a static visual mockup. Deliver a functional application.

# FINAL PRODUCT DEFINITION

A simple, premium, voice-first AI assistant for one real estate project.

The project owner supplies project information as text. The AI uses this knowledge to answer customer questions naturally through voice.

When customers show interest, the assistant directs them to Call, WhatsApp or the project's existing Inquiry page. When a customer explicitly accepts the guided site-visit flow, the assistant submits the request to the configured sales backend and sends the configured WhatsApp notifications.

**The product should do one thing exceptionally well: talk intelligently about the real estate project and help customers get the information they need.**