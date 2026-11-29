export type LanguageCode = "hi-IN" | "en-IN" | "en-US";

export type VoiceState =
  | "idle"
  | "listening"
  | "thinking"
  | "speaking"
  | "error";

export type UIActionType =
  | "show_property"
  | "show_project_location"
  | "show_amenities"
  | "show_gallery"
  | "show_layout"
  | "show_unit_plan"
  | "show_finance"
  | "show_contact_options";

export interface UIAction {
  type: UIActionType;
  property_id?: string;
}

export interface ChatTurn {
  role: "user" | "assistant";
  content: string;
}

export type VisitStage =
  | "idle"
  | "awaiting_date"
  | "awaiting_time"
  | "awaiting_place"
  | "awaiting_name"
  | "awaiting_contact"
  | "review"
  | "submitted";

export interface VisitDetails {
  name: string;
  mobile: string;
  city: string;
  interest: string;
  date: string;
  time: string;
  place: "Project Site" | "Sales Office" | "";
}

export interface VisitFlow {
  active: boolean;
  stage: VisitStage;
  details: VisitDetails;
  submit: boolean;
  submitted: boolean;
  submissionKey: string;
}

export interface VisitSubmission {
  status: "saved" | "failed";
  message: string;
  leadId?: string;
  recipients?: string[];
}

export interface ChatRequest {
  message: string;
  history: ChatTurn[];
  language: LanguageCode;
  visitFlow?: VisitFlow;
}

export type AIProviderName = "demo" | "openrouter";

export interface ChatResponse {
  reply: string;
  replyLanguage: LanguageCode;
  actions: UIAction[];
  provider: AIProviderName;
  visitFlow?: VisitFlow;
  visitSubmission?: VisitSubmission;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  lang: LanguageCode;
  at: number;
}

export interface KnowledgeChunk {
  id: string;
  heading: string;
  content: string;
  score: number;
}

export type ActivePanel =
  | { type: "property"; propertyId: string }
  | { type: "location" }
  | { type: "amenities" }
  | { type: "gallery" }
  | { type: "layout" }
  | { type: "unit_plan" }
  | { type: "finance" }
  | { type: "contact" };

export interface PropertySpec {
  label: string;
  value: string;
}

export interface Property {
  id: string;
  name: string;
  type: string;
  category: "villa" | "plot";
  priceLabel: string;
  priceValueLakh: number;
  area: string;
  dimensions?: string;
  bedrooms?: number;
  image: string;
  tagline: string;
  description: string;
  specs: PropertySpec[];
  amenities: string[];
}

export interface GalleryImage {
  id: string;
  src: string;
  alt: string;
}

export interface ProjectInfo {
  name: string;
  location: string;
  totalArea: string;
  totalVillas: string;
  approvals: string;
  rera: string;
  type: string;
  layoutUrl: string;
  unitPlanUrl: string;
}

export interface PlanImage {
  id: string;
  title: string;
  subtitle: string;
  src: string;
}

export interface FinancePartner {
  name: string;
  src: string;
}

export interface BrandAssets {
  logoDark: string;
  logoLight: string;
  icon: string;
  ogImage: string;
}

export interface ContactInfo {
  phone: string;
  whatsapp: string;
  siteVisitUrl: string;
}

export interface AIRequestContext {
  knowledge: string;
  retrieved: KnowledgeChunk[];
}
