"use client";

import { CalendarCheck, MessageCircle, Phone } from "lucide-react";
import { contact, PROJECT_NAME } from "@/data/project";

const WHATSAPP_MESSAGE = `Hello, I am interested in ${PROJECT_NAME}. Please share more details.`;
const whatsappHref = `https://wa.me/${contact.whatsapp}?text=${encodeURIComponent(
  WHATSAPP_MESSAGE,
)}`;

interface ContactActionsProps {
  compact?: boolean;
}

export function ContactActions({ compact = false }: ContactActionsProps) {
  const actions = [
    {
      label: "Call Now",
      href: `tel:${contact.phone.replace(/\s+/g, "")}`,
      icon: Phone,
      external: false,
      className: "border-ink bg-ink text-white hover:bg-ink-soft",
    },
    {
      label: "WhatsApp",
      href: whatsappHref,
      icon: MessageCircle,
      external: true,
      className:
        "border-line bg-white text-ink-soft hover:border-ink hover:text-ink",
    },
    {
      label: "Site Visit",
      href: contact.siteVisitUrl,
      icon: CalendarCheck,
      external: true,
      className:
        "border-line bg-white text-ink-soft hover:border-ink hover:text-ink",
    },
  ];

  if (compact) {
    return (
      <div className="flex items-center gap-1.5">
        {actions.map((action) => {
          const Icon = action.icon;
          return (
            <a
              key={action.label}
              href={action.href}
              target={action.external ? "_blank" : undefined}
              rel={action.external ? "noopener noreferrer" : undefined}
              aria-label={action.label}
              title={action.label}
              className={`grid h-9 w-9 place-items-center rounded-full border transition ${action.className}`}
            >
              <Icon className="h-4 w-4" />
            </a>
          );
        })}
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      <div className="grid gap-2">
        {actions.map((action) => {
          const Icon = action.icon;
          return (
            <a
              key={action.label}
              href={action.href}
              target={action.external ? "_blank" : undefined}
              rel={action.external ? "noopener noreferrer" : undefined}
              className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition ${action.className}`}
            >
              <Icon className="h-4 w-4" />
              {action.label}
            </a>
          );
        })}
      </div>
      <p className="text-center text-[10px] leading-relaxed text-muted">
        Call or WhatsApp connect you directly; the site visit form goes to the sales team.
      </p>
    </div>
  );
}
