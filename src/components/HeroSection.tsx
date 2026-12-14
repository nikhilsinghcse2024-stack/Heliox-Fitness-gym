import React from 'react';
import { ArrowRight, Clock, MapPin, MessageCircle, Phone } from 'lucide-react';
import { BRANCHES, BranchId, SiteContentOverrides } from '../data/site';
import { getBranchOpenStatus } from '../lib/hours';
import { trackEvent } from '../lib/analytics';

interface HeroSectionProps {
  activeBranch: BranchId;
  showFirstVisitPicker: boolean;
  overrides: SiteContentOverrides;
  onSelectBranch: (branch: BranchId) => void;
  onBookTrial: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  activeBranch,
  showFirstVisitPicker,
  overrides,
  onSelectBranch,
  onBookTrial,
}) => {
  const branch = BRANCHES[activeBranch];
  const openStatus = getBranchOpenStatus(activeBranch);
  const waHref = `https://wa.me/${branch.whatsappDigits}?text=${encodeURIComponent(
    `Hi Heliox Fitness Gym (${branch.shortName}), I would like to book a Free Trial session.`
  )}`;

  const sundayDisplay =
    activeBranch === 'kamla-nagar'
      ? overrides.kamlaSundayHoursPlaceholder
      : overrides.khandariSundayHoursPlaceholder;

  return (
    <section className="relative bg-[#0B0B0D] border-b border-[#C9A86A]/20">
      {/* First-visit inline branch gateway (non-blocking, instant selection) */}
      {showFirstVisitPicker && (
        <div className="bg-[#17181C] border-b border-[#C9A86A]/30">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="text-xs sm:text-sm text-[#F4F1EA]">
              <span className="font-semibold text-[#C9A86A]">Choose Your Agra Branch</span>
              <span className="text-[#9A9AA0] ml-2">
                Timings, classes, reviews, and WhatsApp desk update to your club.
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {(['kamla-nagar', 'khandari'] as BranchId[]).map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => onSelectBranch(id)}
                  className={`px-3.5 py-2 text-xs font-semibold rounded border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    activeBranch === id
                      ? 'bg-[#C9A86A] text-[#0B0B0D] border-[#C9A86A]'
                      : 'bg-[#0B0B0D] text-[#F4F1EA] border-[#C9A86A]/35 hover:border-[#C9A86A]'
                  }`}
                >
                  {BRANCHES[id].shortName}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Main Hero Canvas */}
      <div className="relative overflow-hidden">
        <div className="absolute inset-0">
          <img
            src={branch.heroImage}
            alt={`${branch.name} interior training floor`}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center opacity-45"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0B0B0D] via-[#0B0B0D]/88 to-[#0B0B0D]/45" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0B0B0D] via-transparent to-[#0B0B0D]/30" />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-14 md:py-20 lg:py-24">
          <div className="max-w-3xl">
            {/* Live Open/Closed Badge + Branch Metadata (unboxed text + icon, zero decorative dots) */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs sm:text-sm mb-5">
              <span
                className={`inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap ${
                  openStatus.isOpen ? 'text-[#C9A86A]' : 'text-[#F4F1EA]'
                }`}
              >
                <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{openStatus.label}</span>
                <span className="text-[#9A9AA0] font-normal">· {openStatus.detail}</span>
              </span>

              <span className="inline-flex items-center gap-1.5 text-[#9A9AA0]">
                <MapPin className="w-3.5 h-3.5 text-[#C9A86A] shrink-0" aria-hidden="true" />
                <span>{branch.shortName}, Agra</span>
              </span>
            </div>

            <h1 className="font-display text-[clamp(2.75rem,5.5vw,5rem)] leading-[0.94] text-[#F4F1EA] text-balance mb-5">
              {branch.headline}
            </h1>

            <p className="text-base sm:text-lg text-[#F4F1EA]/85 leading-relaxed max-w-2xl mb-8">
              {branch.subheadline}
            </p>

            {/* Primary Conversion Actions */}
            <div className="flex flex-wrap items-center gap-3 sm:gap-4 mb-10">
              <button
                type="button"
                onClick={() => {
                  trackEvent('hero_book_trial_click', { branch: activeBranch });
                  onBookTrial();
                }}
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm font-semibold bg-[#C9A86A] text-[#0B0B0D] rounded hover:bg-[#d8b97e] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Book Free Trial</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>

              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackEvent('hero_whatsapp_click', { branch: activeBranch })}
                className="inline-flex items-center justify-center gap-2 px-5 py-3.5 text-sm font-semibold bg-[#17181C] text-[#F4F1EA] border border-[#C9A86A]/45 rounded hover:border-[#C9A86A] transition-colors whitespace-nowrap shrink-0"
              >
                <MessageCircle className="w-4 h-4 text-[#C9A86A]" aria-hidden="true" />
                <span>WhatsApp {branch.shortName}</span>
              </a>

              <a
                href={`tel:${branch.phoneRaw}`}
                onClick={() => trackEvent('hero_call_click', { branch: activeBranch })}
                className="inline-flex items-center justify-center gap-2 px-4 py-3.5 text-sm font-medium text-[#F4F1EA] hover:text-[#C9A86A] transition-colors whitespace-nowrap shrink-0 tabular-nums"
              >
                <Phone className="w-4 h-4 text-[#C9A86A]" aria-hidden="true" />
                <span>{branch.phoneDisplay}</span>
              </a>
            </div>
          </div>

          {/* 4-Column Branch Fact Strip below hero copy */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border border-[#C9A86A]/20 bg-[#17181C]/85 backdrop-blur-sm rounded">
            <div className="p-4 sm:p-5 border-b sm:border-b-0 sm:border-r border-[#C9A86A]/15">
              <p className="text-xs text-[#9A9AA0] mb-1">Active Branch Address</p>
              <p className="text-sm font-medium text-[#F4F1EA] leading-snug">{branch.address}</p>
            </div>
            <div className="p-4 sm:p-5 border-b lg:border-b-0 lg:border-r border-[#C9A86A]/15">
              <p className="text-xs text-[#9A9AA0] mb-1">Verified Timings</p>
              <p className="text-sm font-medium text-[#F4F1EA] tabular-nums">{branch.timingsDisplay}</p>
              <p className="text-xs text-[#C9A86A] mt-1">{sundayDisplay}</p>
            </div>
            <div className="p-4 sm:p-5 border-b sm:border-b-0 sm:border-r border-[#C9A86A]/15">
              <p className="text-xs text-[#9A9AA0] mb-1">Signature Zones</p>
              <p className="text-sm font-medium text-[#F4F1EA] leading-snug">
                {branch.signatureZones.join(' · ')}
              </p>
            </div>
            <div className="p-4 sm:p-5">
              <p className="text-xs text-[#9A9AA0] mb-1">6-Year Anniversary Offer</p>
              <p className="text-xs font-medium text-[#C9A86A] leading-snug">
                {overrides.activeOfferBannerPlaceholder}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
