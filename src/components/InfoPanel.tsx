"use client";

import Image from "next/image";
import { useState } from "react";
import {
  Check,
  ExternalLink,
  MapPin,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import {
  amenities,
  financePartners,
  gallery,
  layoutPlans,
  projectInfo,
  properties,
  unitPlans,
} from "@/data/project";
import type { ActivePanel, PlanImage } from "@/types";
import { ContactActions } from "./ContactActions";
import { PropertyCard } from "./PropertyCard";

interface InfoPanelProps {
  panel: ActivePanel | null;
  onClose: () => void;
}

interface MiniStatProps {
  label: string;
  value: string;
}

function MiniStat({ label, value }: MiniStatProps) {
  return (
    <div className="rounded-xl border border-line bg-surface-2 px-3 py-2">
      <p className="text-[9px] uppercase tracking-[0.12em] text-muted">{label}</p>
      <p className="mt-0.5 text-xs font-semibold text-ink sm:text-sm">{value}</p>
    </div>
  );
}

function OverviewCard() {
  return (
    <div className="panel space-y-3.5 p-4 sm:p-5">
      <div className="flex items-center gap-2 text-ink">
        <Sparkles className="h-4 w-4" />
        <span className="text-[10px] uppercase tracking-[0.16em]">
          Project at a glance
        </span>
      </div>

      <div>
        <h2 className="font-display text-xl text-ink sm:text-2xl">
          {projectInfo.name}
        </h2>
        <p className="mt-1 flex items-start gap-1.5 text-xs leading-relaxed text-muted">
          <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink-soft" />
          {projectInfo.location}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <MiniStat label="Total Area" value={projectInfo.totalArea} />
        <MiniStat label="Villas" value={projectInfo.totalVillas} />
        <MiniStat label="Approval" value={projectInfo.approvals} />
        <MiniStat label="RERA" value={projectInfo.rera} />
      </div>

      <div className="rounded-2xl border border-line bg-surface-2 p-3">
        <p className="flex items-center gap-1.5 text-xs font-medium text-ink">
          <ShieldCheck className="h-3.5 w-3.5" />
          Approved and registered
        </p>
        <p className="mt-1 text-[11px] leading-relaxed text-muted">
          JDA approved and RERA registered gated project in Jhansi, with 3 BHK
          duplex villas and residential plots.
        </p>
      </div>

      <ContactActions />
    </div>
  );
}

function PanelHeader({
  title,
  onClose,
}: {
  title: string;
  onClose: () => void;
}) {
  return (
    <div className="mb-2.5 flex items-center justify-between gap-2">
      <p className="text-[10px] uppercase tracking-[0.16em] text-muted">{title}</p>
      <button
        type="button"
        onClick={onClose}
        aria-label="Close details panel"
        className="grid h-7 w-7 place-items-center rounded-full border border-line bg-white text-muted transition hover:border-ink hover:text-ink"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

interface PlanPanelProps {
  title: string;
  plans: PlanImage[];
  onClose: () => void;
}

function PlanPanel({ title, plans, onClose }: PlanPanelProps) {
  const [selectedId, setSelectedId] = useState(plans[0]?.id ?? "");
  const selected = plans.find((plan) => plan.id === selectedId) ?? plans[0];

  if (!selected) return <OverviewCard />;

  return (
    <div>
      <PanelHeader title={title} onClose={onClose} />
      <div className="panel overflow-hidden">
        <div className="relative aspect-[3/4] bg-surface-2 sm:aspect-[4/5]">
          <Image
            key={selected.id}
            src={selected.src}
            alt={selected.title}
            fill
            unoptimized
            sizes="(max-width: 1024px) 100vw, 340px"
            className="object-contain p-2"
          />
        </div>

        <div className="border-t border-line p-3">
          <p className="text-sm font-semibold text-ink">{selected.title}</p>
          <p className="mt-0.5 text-[11px] text-muted">{selected.subtitle}</p>

          {plans.length > 1 && (
            <div className="-mx-1 mt-2.5 flex gap-2 overflow-x-auto px-1 pb-1">
              {plans.map((plan) => (
                <button
                  key={plan.id}
                  type="button"
                  onClick={() => setSelectedId(plan.id)}
                  aria-label={`View ${plan.title}`}
                  aria-pressed={plan.id === selected.id}
                  className={`relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border bg-surface-2 transition sm:h-16 sm:w-16 ${
                    plan.id === selected.id
                      ? "border-ink ring-1 ring-ink"
                      : "border-line hover:border-ink/40"
                  }`}
                >
                  <Image
                    src={plan.src}
                    alt=""
                    fill
                    unoptimized
                    sizes="64px"
                    className="object-contain p-1"
                  />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function FinancePanel({ onClose }: { onClose: () => void }) {
  return (
    <div>
      <PanelHeader title="Home loan guidance" onClose={onClose} />
      <div className="panel space-y-3 p-4 sm:p-5">
        <div>
          <h3 className="font-display text-lg text-ink sm:text-xl">
            Financing options
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-muted">
            Banks shown below can be explored for home-loan information.
            Eligibility, rates and approvals must be confirmed with the bank or
            sales team.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {financePartners.map((partner) => (
            <div
              key={partner.name}
              className="relative h-16 rounded-xl border border-line bg-white"
            >
              <Image
                src={partner.src}
                alt={partner.name}
                fill
                unoptimized
                sizes="160px"
                className="object-contain p-3"
              />
            </div>
          ))}
        </div>

        <ContactActions />
      </div>
    </div>
  );
}

export function InfoPanel({ panel, onClose }: InfoPanelProps) {
  if (!panel) return <OverviewCard />;

  if (panel.type === "property") {
    const property = properties.find((item) => item.id === panel.propertyId);
    if (!property) return <OverviewCard />;
    return (
      <div>
        <PanelHeader title="Property details" onClose={onClose} />
        <PropertyCard property={property} />
      </div>
    );
  }

  if (panel.type === "amenities") {
    return (
      <div>
        <PanelHeader title="Amenities" onClose={onClose} />
        <div className="panel p-4 sm:p-5">
          <h3 className="font-display text-lg text-ink sm:text-xl">
            Life at {projectInfo.name}
          </h3>
          <p className="mt-1 text-xs text-muted">
            Everyday comforts inside the gated community.
          </p>
          <ul className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {amenities.map((amenity) => (
              <li
                key={amenity}
                className="flex items-center gap-2 rounded-xl border border-line bg-surface-2 px-3 py-2 text-xs text-ink-soft"
              >
                <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-ink text-white">
                  <Check className="h-3 w-3" />
                </span>
                {amenity}
              </li>
            ))}
          </ul>
        </div>
      </div>
    );
  }

  if (panel.type === "location") {
    const mapHref = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
      projectInfo.location,
    )}`;
    return (
      <div>
        <PanelHeader title="Location & approvals" onClose={onClose} />
        <div className="panel space-y-3.5 p-4 sm:p-5">
          <div className="rounded-2xl border border-line bg-surface-2 p-4">
            <p className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.14em] text-muted">
              <MapPin className="h-3.5 w-3.5" />
              Project address
            </p>
            <p className="mt-2 text-sm leading-relaxed text-ink">
              {projectInfo.location}
            </p>
            <p className="mt-1 text-[11px] text-muted">
              Landmark: Near Diamond Cement
            </p>
            <a
              href={mapHref}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-ink px-3 py-1.5 text-[11px] font-medium text-white transition hover:bg-ink-soft"
            >
              Open in Maps
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>

          <div className="aspect-[4/3] w-full overflow-hidden rounded-2xl border border-line bg-surface-2">
            <iframe
              src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d4468.944626776688!2d78.7172935!3d25.4911647!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x39779d9c45e6c8f5%3A0x88e22742038cef68!2sKrishna%20Anandam!5e1!3m2!1sen!2sin!4v1795928299621!5m2!1sen!2sin"
              title="Krishna Anandam location map"
              className="h-full w-full border-0"
              loading="lazy"
              referrerPolicy="strict-origin-when-cross-origin"
              allowFullScreen
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <MiniStat label="Approval" value={projectInfo.approvals} />
            <MiniStat label="RERA" value={projectInfo.rera} />
          </div>

          <p className="flex items-start gap-1.5 text-[11px] leading-relaxed text-muted">
            <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink-soft" />
            JDA approved and RERA registered. Please confirm the latest
            documents with the sales team.
          </p>
        </div>
      </div>
    );
  }

  if (panel.type === "layout") {
    return <PlanPanel key="layout" title="Project layout plan" plans={layoutPlans} onClose={onClose} />;
  }

  if (panel.type === "unit_plan") {
    return <PlanPanel key="unit-plans" title="Villa unit plans" plans={unitPlans} onClose={onClose} />;
  }

  if (panel.type === "finance") {
    return <FinancePanel onClose={onClose} />;
  }

  if (panel.type === "gallery") {
    return (
      <div>
        <PanelHeader title="Project gallery" onClose={onClose} />
        <div className="panel p-3">
          <div className="grid grid-cols-2 gap-2">
            {gallery.map((image) => (
              <div
                key={image.id}
                className="relative aspect-[4/3] overflow-hidden rounded-xl border border-line bg-surface-2"
              >
                <Image
                  src={image.src}
                  alt={image.alt}
                  fill
                  unoptimized
                  sizes="(max-width: 1024px) 50vw, 180px"
                  className="object-cover grayscale transition duration-500 hover:scale-105"
                />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <PanelHeader title="Contact the sales team" onClose={onClose} />
      <div className="panel space-y-3.5 p-4 sm:p-5">
        <div>
          <h3 className="font-display text-lg text-ink sm:text-xl">Let&apos;s talk</h3>
          <p className="mt-1 text-xs leading-relaxed text-muted">
            Call, message on WhatsApp, or open the site visit form to plan a
            visit to {projectInfo.name}.
          </p>
        </div>
        <ContactActions />
      </div>
    </div>
  );
}
