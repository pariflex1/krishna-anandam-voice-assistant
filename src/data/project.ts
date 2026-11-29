import type {
  BrandAssets,
  ContactInfo,
  FinancePartner,
  GalleryImage,
  LanguageCode,
  PlanImage,
  ProjectInfo,
  Property,
} from "@/types";

const env = process.env;

const rawPhone = env.NEXT_PUBLIC_PHONE_NUMBER?.trim() || "+91 98765 43210";
const rawWhatsapp =
  env.NEXT_PUBLIC_WHATSAPP_NUMBER?.replace(/\D/g, "") || "919876543210";

export const PROJECT_NAME =
  env.NEXT_PUBLIC_PROJECT_NAME?.trim() || "Krishna Anandam";

const allowedLanguages: LanguageCode[] = ["hi-IN", "en-IN", "en-US"];
const envLanguage = env.NEXT_PUBLIC_DEFAULT_LANGUAGE?.trim() as
  | LanguageCode
  | undefined;

export const DEFAULT_LANGUAGE: LanguageCode =
  envLanguage && allowedLanguages.includes(envLanguage) ? envLanguage : "hi-IN";

export const projectInfo: ProjectInfo = {
  name: PROJECT_NAME,
  location: "Badagon, near Diamond Cement, Jhansi-Kanpur Road, Jhansi",
  totalArea: "4.4 Acres",
  totalVillas: "97",
  approvals: "JDA Approved",
  rera: "UPRERAPRJ687405",
  type: "Gated residential project",
  layoutUrl: "/images/layout.webp",
  unitPlanUrl: "/images/ground-floor-villa-a.webp",
};

export const brandAssets: BrandAssets = {
  logoDark: "/images/logo-dark.webp",
  logoLight: "/images/logo-light.webp",
  icon: "/images/icon.webp",
  ogImage: "/images/og.webp",
};

export const contact: ContactInfo = {
  phone: rawPhone,
  whatsapp: rawWhatsapp,
  siteVisitUrl:
    env.NEXT_PUBLIC_SITE_VISIT_URL?.trim() ||
    "https://pariflex1.github.io/ka-lead-form/visit.html",
};

const sharedAmenities = [
  "24x7 Gated Security",
  "Landscaped Gardens",
  "Clubhouse",
  "Children's Play Area",
  "Jogging Track",
  "Wide Internal Roads",
  "24x7 Water Supply",
  "Power Backup",
  "Temple",
  "Dedicated Parking",
];

export const properties: Property[] = [
  {
    id: "villa_001",
    name: "3 BHK Duplex Villa",
    type: "Duplex Villa",
    category: "villa",
    priceLabel: "₹48.86 Lakh",
    priceValueLakh: 48.86,
    area: "1600 Sq Ft",
    bedrooms: 3,
    image: "/images/Villa.webp",
    tagline: "An independent duplex home with private parking and open space.",
    description:
      "A thoughtfully planned 3 BHK duplex villa inside the gated Krishna Anandam project, designed for comfortable family living with private parking and dedicated open space.",
    specs: [
      { label: "Configuration", value: "3 BHK Duplex" },
      { label: "Construction Area", value: "1600 Sq Ft" },
      { label: "Bedrooms", value: "3" },
      { label: "Parking", value: "Private" },
      { label: "Project", value: "Krishna Anandam" },
      { label: "Approval", value: "JDA Approved" },
    ],
    amenities: sharedAmenities,
  },
  {
    id: "plot_001",
    name: "Residential Plot",
    type: "Residential Plot",
    category: "plot",
    priceLabel: "₹23.18 Lakh",
    priceValueLakh: 23.18,
    area: "966 Sq Ft",
    dimensions: "21 x 46 Feet",
    image: "/images/plots.webp",
    tagline: "A freehold residential plot in a gated, approved layout.",
    description:
      "A well-sized residential plot inside the gated Krishna Anandam layout, ideal for building a custom home in an approved and secure community.",
    specs: [
      { label: "Plot Area", value: "966 Sq Ft" },
      { label: "Dimensions", value: "21 x 46 Feet" },
      { label: "Ownership", value: "Freehold" },
      { label: "Location", value: "Inside gated layout" },
      { label: "Approval", value: "JDA Approved" },
      { label: "RERA", value: "UPRERAPRJ687405" },
    ],
    amenities: sharedAmenities,
  },
];

export const amenities: string[] = [
  "24x7 Gated Security",
  "Landscaped Gardens",
  "Clubhouse",
  "Children's Play Area",
  "Jogging and Walking Track",
  "Wide Internal Roads",
  "24x7 Water Supply",
  "Power Backup",
  "Temple",
  "Dedicated Parking",
  "Street Lighting",
  "Green Open Spaces",
];

export const gallery: GalleryImage[] = [
  {
    id: "front-elevation-day",
    src: "/images/front-elevation-day.webp",
    alt: "Krishna Anandam front elevation in daylight",
  },
  {
    id: "front-elevation-night",
    src: "/images/front-elevation-night.webp",
    alt: "Krishna Anandam front elevation at night",
  },
  {
    id: "plots",
    src: "/images/plots.webp",
    alt: "Residential plots at Krishna Anandam",
  },
  {
    id: "gate",
    src: "/project-gallery/gate.svg",
    alt: "Krishna Anandam entrance gate",
  },
  {
    id: "clubhouse",
    src: "/project-gallery/clubhouse.svg",
    alt: "Krishna Anandam clubhouse",
  },
  {
    id: "landscape",
    src: "/project-gallery/landscape.svg",
    alt: "Krishna Anandam landscaped gardens",
  },
];

export const layoutPlans: PlanImage[] = [
  {
    id: "layout",
    title: "Project Layout Plan",
    subtitle: "Complete gated layout with villas and plots",
    src: "/images/layout.webp",
  },
];

export const unitPlans: PlanImage[] = [
  {
    id: "ground-floor",
    title: "Ground Floor — Villa A",
    subtitle: "3 BHK duplex villa",
    src: "/images/ground-floor-villa-a.webp",
  },
  {
    id: "first-floor",
    title: "First Floor — Villa A",
    subtitle: "3 BHK duplex villa",
    src: "/images/first-floor-villa-a.webp",
  },
  {
    id: "terrace-a",
    title: "Terrace — Villa A",
    subtitle: "Duplex villa terrace",
    src: "/images/terrace-villa-a.webp",
  },
];

export const financePartners: FinancePartner[] = [
  { name: "State Bank of India", src: "/images/sbi.webp" },
  { name: "UCO Bank", src: "/images/uco.webp" },
];

export const projectHighlights = [
  { label: "Total Area", value: "4.4 Acres" },
  { label: "Villas", value: "97" },
  { label: "Approval", value: "JDA" },
  { label: "RERA", value: "Registered" },
];
