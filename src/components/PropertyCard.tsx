"use client";

import Image from "next/image";
import { useState, type ReactNode } from "react";
import {
  BedDouble,
  Check,
  ChevronDown,
  IndianRupee,
  Maximize,
  Ruler,
} from "lucide-react";
import type { Property } from "@/types";

interface StatProps {
  icon: ReactNode;
  label: string;
  value: string;
}

function Stat({ icon, label, value }: StatProps) {
  return (
    <div className="rounded-xl border border-line bg-surface-2 px-3 py-2">
      <p className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.1em] text-muted">
        <span className="text-ink-soft">{icon}</span>
        {label}
      </p>
      <p className="mt-0.5 text-xs font-semibold text-ink sm:text-sm">{value}</p>
    </div>
  );
}

interface PropertyCardProps {
  property: Property;
}

export function PropertyCard({ property }: PropertyCardProps) {
  const [expanded, setExpanded] = useState(false);

  return (
    <article className="panel overflow-hidden">
      <div className="relative aspect-[3/4] w-full bg-surface-2 sm:aspect-[4/5]">
        <Image
          src={property.image}
          alt={property.name}
          fill
          unoptimized
          sizes="(max-width: 1024px) 100vw, 340px"
          className="object-contain p-2"
        />
      </div>

      <div className="space-y-3 p-4">
        <div>
          <p className="text-[10px] uppercase tracking-[0.16em] text-muted">
            {property.category === "villa" ? "Villa" : "Plot"}
          </p>
          <h3 className="font-display text-lg text-ink sm:text-xl">
            {property.name}
          </h3>
        </div>
        <p className="text-xs leading-relaxed text-muted">{property.tagline}</p>

        <div className="grid grid-cols-2 gap-2">
          <Stat
            icon={<IndianRupee className="h-3 w-3" />}
            label="Basic Price"
            value={property.priceLabel}
          />
          <Stat
            icon={<Maximize className="h-3 w-3" />}
            label="Area"
            value={property.area}
          />
          {property.bedrooms ? (
            <Stat
              icon={<BedDouble className="h-3 w-3" />}
              label="Bedrooms"
              value={`${property.bedrooms} BHK`}
            />
          ) : null}
          {property.dimensions ? (
            <Stat
              icon={<Ruler className="h-3 w-3" />}
              label="Dimensions"
              value={property.dimensions}
            />
          ) : null}
        </div>

        <button
          type="button"
          onClick={() => setExpanded((previous) => !previous)}
          aria-expanded={expanded}
          className="flex w-full items-center justify-between rounded-xl border border-line bg-surface-2 px-3 py-2 text-xs font-medium text-ink transition hover:border-ink/40"
        >
          <span>{expanded ? "Hide full details" : "View full details"}</span>
          <ChevronDown
            className={`h-4 w-4 transition-transform ${expanded ? "rotate-180" : ""}`}
          />
        </button>

        {expanded && (
          <div className="space-y-3.5 pt-1">
            <div className="grid grid-cols-2 gap-x-4 gap-y-2.5">
              {property.specs.map((spec) => (
                <div key={spec.label}>
                  <p className="text-[10px] uppercase tracking-[0.08em] text-muted">
                    {spec.label}
                  </p>
                  <p className="text-xs font-medium text-ink">{spec.value}</p>
                </div>
              ))}
            </div>

            <div>
              <p className="mb-2 text-[10px] uppercase tracking-[0.14em] text-muted">
                Amenities
              </p>
              <ul className="flex flex-wrap gap-1.5">
                {property.amenities.slice(0, 8).map((amenity) => (
                  <li
                    key={amenity}
                    className="flex items-center gap-1 rounded-full border border-line bg-surface-2 px-2 py-1 text-[10px] text-ink-soft"
                  >
                    <Check className="h-2.5 w-2.5" />
                    {amenity}
                  </li>
                ))}
              </ul>
            </div>

            <p className="text-[10px] leading-relaxed text-muted">
              Basic price only. Additional charges, payment plans and
              availability should be confirmed with the sales team.
            </p>
          </div>
        )}
      </div>
    </article>
  );
}
