import React, { useEffect, useState } from 'react';
import { Check, Dumbbell } from 'lucide-react';
import { BRANCHES, BranchId, FACILITIES_BY_BRANCH } from '../data/site';
import { trackEvent } from '../lib/analytics';

interface FacilitiesSectionProps {
  activeBranch: BranchId;
  onBookTrial: () => void;
}

export const FacilitiesSection: React.FC<FacilitiesSectionProps> = ({ activeBranch, onBookTrial }) => {
  const facilities = FACILITIES_BY_BRANCH[activeBranch];
  const [selectedTabId, setSelectedTabId] = useState(facilities[0].id);
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setSelectedTabId(FACILITIES_BY_BRANCH[activeBranch][0].id);
    setImgError(false);
  }, [activeBranch]);

  const activeFacility = facilities.find((f) => f.id === selectedTabId) || facilities[0];

  return (
    <section id="facilities" className="py-16 md:py-24 bg-[#17181C] border-b border-[#C9A86A]/15">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 mb-10">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-[#C9A86A] mb-2">
              {BRANCHES[activeBranch].shortName} Facilities
            </p>
            <h2 className="font-display text-4xl sm:text-5xl text-[#F4F1EA] leading-none">
              Dedicated Zones Built For Serious Progression
            </h2>
          </div>

          <div
            role="tablist"
            aria-label="Gym facility zones"
            className="flex flex-wrap gap-1.5 bg-[#0B0B0D] p-1 border border-[#C9A86A]/20 rounded"
          >
            {facilities.map((tab) => {
              const isSelected = tab.id === activeFacility.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => {
                    setSelectedTabId(tab.id);
                    setImgError(false);
                    trackEvent('facility_tab_click', { branch: activeBranch, zone: tab.label });
                  }}
                  className={`px-3.5 py-2 text-xs font-medium rounded-[3px] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isSelected
                      ? 'bg-[#C9A86A] text-[#0B0B0D]'
                      : 'text-[#9A9AA0] hover:text-[#F4F1EA]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* 2-Column Balanced Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch border border-[#C9A86A]/20 bg-[#0B0B0D] rounded overflow-hidden">
          <div className="lg:col-span-7 relative min-h-[280px] sm:min-h-[380px] bg-[#17181C]">
            {!imgError ? (
              <img
                src={activeFacility.image}
                alt={activeFacility.imageAlt}
                loading="lazy"
                referrerPolicy="no-referrer"
                onError={() => setImgError(true)}
                className="w-full h-full lg:h-full object-cover aspect-[4/3] lg:aspect-auto"
              />
            ) : (
              <div className="w-full h-full min-h-[320px] flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-[#17181C] to-[#0B0B0D]">
                <Dumbbell className="w-10 h-10 text-[#C9A86A] mb-3" aria-hidden="true" />
                <p className="font-display text-2xl text-[#F4F1EA]">{activeFacility.label}</p>
              </div>
            )}
            {activeFacility.isPlaceholderPhoto && (
              <div className="absolute bottom-3 left-3 bg-[#0B0B0D]/85 border border-[#C9A86A]/35 px-3 py-1 rounded text-[11px] text-[#C9A86A]">
                Editorial Preview · Replace with {BRANCHES[activeBranch].shortName} branch photo
              </div>
            )}
          </div>

          <div className="lg:col-span-5 p-6 sm:p-8 lg:p-10 flex flex-col justify-between">
            <div>
              <p className="text-xs text-[#C9A86A] uppercase tracking-wider mb-2">
                {activeFacility.label}
              </p>
              <h3 className="font-display text-3xl sm:text-4xl text-[#F4F1EA] leading-tight mb-4">
                {activeFacility.headline}
              </h3>
              <p className="text-sm sm:text-base text-[#9A9AA0] leading-relaxed mb-6">
                {activeFacility.summary}
              </p>

              <ul className="space-y-3 mb-8">
                {activeFacility.specs.map((spec) => (
                  <li key={spec} className="flex items-start gap-2.5 text-sm text-[#F4F1EA]">
                    <Check className="w-4 h-4 text-[#C9A86A] shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{spec}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="pt-6 border-t border-[#C9A86A]/15 flex items-center justify-between gap-4">
              <span className="text-xs text-[#9A9AA0]">Tour this zone in person</span>
              <button
                type="button"
                onClick={onBookTrial}
                className="px-4 py-2.5 text-xs font-semibold bg-[#C9A86A] text-[#0B0B0D] rounded hover:bg-[#d8b97e] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Book Free Trial
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
