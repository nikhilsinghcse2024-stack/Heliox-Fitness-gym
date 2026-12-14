import React from 'react';
import { Check } from 'lucide-react';
import { BRAND, BRANCHES, BRANCH_COMPARISON, BranchId, SiteContentOverrides } from '../data/site';

interface WhyHelioxSectionProps {
  activeBranch: BranchId;
  overrides: SiteContentOverrides;
  onSelectBranch: (branch: BranchId) => void;
  onBookTrial: (branch: BranchId) => void;
}

export const WhyHelioxSection: React.FC<WhyHelioxSectionProps> = ({
  activeBranch,
  overrides,
  onSelectBranch,
  onBookTrial,
}) => {
  return (
    <section id="why-heliox" className="py-16 md:py-24 bg-[#0B0B0D] border-b border-[#C9A86A]/15">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        {/* Section Heading */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mb-14 items-end">
          <div className="lg:col-span-7">
            <p className="text-xs uppercase tracking-[0.2em] text-[#C9A86A] mb-3">Why Heliox Agra</p>
            <h2 className="font-display text-4xl sm:text-5xl text-[#F4F1EA] leading-none text-balance">
              Space, Clean Equipment &amp; Coaches Who Actually Spot You.
            </h2>
          </div>
          <div className="lg:col-span-5">
            <p className="text-sm sm:text-base text-[#9A9AA0] leading-relaxed">
              Designed around what serious members and beginners value most across Agra: spacious floors,
              well-maintained machines, helpful trainers, and a welcoming atmosphere every shift.
            </p>
          </div>
        </div>

        {/* 4 Editorial Pillars */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-px bg-[#C9A86A]/15 border border-[#C9A86A]/20 rounded overflow-hidden mb-16">
          {BRAND.whyHelioxPillars.map((pillar) => (
            <div key={pillar.index} className="bg-[#17181C] p-6 sm:p-7 flex flex-col justify-between">
              <div>
                <span className="font-mono text-xs text-[#C9A86A] block mb-4">{pillar.index}.</span>
                <h3 className="font-display text-2xl text-[#F4F1EA] mb-3">{pillar.title}</h3>
                <p className="text-sm text-[#9A9AA0] leading-relaxed">{pillar.description}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Side-by-Side Branch Comparison */}
        <div>
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-6">
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-[#C9A86A] mb-2">
                Two Agra Locations
              </p>
              <h3 className="font-display text-3xl sm:text-4xl text-[#F4F1EA]">
                Compare Kamla Nagar vs. Khandari
              </h3>
            </div>
            <p className="text-xs sm:text-sm text-[#9A9AA0]">
              Select either club to view its live schedule, reviews, and trial slots.
            </p>
          </div>

          {/* Mobile Comparison View (fits cleanly from 360px with zero horizontal scroll) */}
          <div className="md:hidden space-y-3">
            {/* Branch Header Pair */}
            <div className="grid grid-cols-2 gap-3">
              {(['kamla-nagar', 'khandari'] as BranchId[]).map((id) => {
                const isSelected = activeBranch === id;
                return (
                  <div
                    key={id}
                    className={`p-3.5 rounded border ${
                      isSelected
                        ? 'bg-[#17181C] border-[#C9A86A]'
                        : 'bg-[#17181C]/70 border-[#C9A86A]/20'
                    }`}
                  >
                    <p className="font-display text-xl text-[#F4F1EA] leading-none mb-2">
                      {BRANCHES[id].shortName}
                    </p>
                    {isSelected ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#C9A86A]">
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        Selected
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onSelectBranch(id)}
                        className="text-[11px] font-semibold text-[#C9A86A] underline underline-offset-2 cursor-pointer"
                      >
                        Switch Here
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Feature-by-Feature 2-Column Mobile Rows */}
            <div className="border border-[#C9A86A]/20 rounded bg-[#17181C] divide-y divide-[#C9A86A]/15">
              {BRANCH_COMPARISON.map((row) => {
                const kamlaValue =
                  row.feature === 'Sunday Timings'
                    ? overrides.kamlaSundayHoursPlaceholder
                    : row.kamlaNagar;
                const khandariValue =
                  row.feature === 'Sunday Timings'
                    ? overrides.khandariSundayHoursPlaceholder
                    : row.khandari;
                return (
                  <div key={row.feature} className="p-3.5">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#C9A86A] mb-2">
                      {row.feature}
                    </p>
                    <div className="grid grid-cols-2 gap-3 text-xs leading-relaxed">
                      <div className="pr-2 border-r border-[#C9A86A]/15">
                        <p className="text-[10px] uppercase text-[#9A9AA0] mb-0.5">Kamla Nagar</p>
                        <p className="text-[#F4F1EA] tabular-nums break-words">{kamlaValue}</p>
                      </div>
                      <div className="pl-1">
                        <p className="text-[10px] uppercase text-[#9A9AA0] mb-0.5">Khandari</p>
                        <p className="text-[#F4F1EA] tabular-nums break-words">{khandariValue}</p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Mobile Trial CTAs */}
            <div className="grid grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={() => onBookTrial('kamla-nagar')}
                className="min-h-[44px] px-3 py-2.5 text-xs font-semibold bg-[#C9A86A] text-[#0B0B0D] rounded hover:bg-[#d8b97e] transition-colors cursor-pointer"
              >
                Book Kamla Nagar
              </button>
              <button
                type="button"
                onClick={() => onBookTrial('khandari')}
                className="min-h-[44px] px-3 py-2.5 text-xs font-semibold bg-[#17181C] text-[#F4F1EA] border border-[#C9A86A]/50 rounded hover:border-[#C9A86A] transition-colors cursor-pointer"
              >
                Book Khandari
              </button>
            </div>
          </div>

          {/* Desktop Comparison Table */}
          <div className="hidden md:block overflow-x-auto border border-[#C9A86A]/20 rounded bg-[#17181C]">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#C9A86A]/20 bg-[#0B0B0D]/60">
                  <th className="py-4 px-5 text-xs font-semibold uppercase tracking-wider text-[#9A9AA0] w-1/4">
                    Club Feature
                  </th>
                  <th className="py-4 px-5 w-[37.5%]">
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-display text-2xl text-[#F4F1EA]">
                        {BRANCHES['kamla-nagar'].shortName}
                      </span>
                      {activeBranch === 'kamla-nagar' ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#C9A86A]">
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                          Selected
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onSelectBranch('kamla-nagar')}
                          className="text-xs font-semibold text-[#C9A86A] hover:underline cursor-pointer"
                        >
                          Switch Here
                        </button>
                      )}
                    </div>
                  </th>
                  <th className="py-4 px-5 w-[37.5%] border-l border-[#C9A86A]/15">
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-display text-2xl text-[#F4F1EA]">
                        {BRANCHES.khandari.shortName}
                      </span>
                      {activeBranch === 'khandari' ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#C9A86A]">
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                          Selected
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onSelectBranch('khandari')}
                          className="text-xs font-semibold text-[#C9A86A] hover:underline cursor-pointer"
                        >
                          Switch Here
                        </button>
                      )}
                    </div>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#C9A86A]/15 text-sm">
                {BRANCH_COMPARISON.map((row) => {
                  const kamlaValue =
                    row.feature === 'Sunday Timings'
                      ? overrides.kamlaSundayHoursPlaceholder
                      : row.kamlaNagar;
                  const khandariValue =
                    row.feature === 'Sunday Timings'
                      ? overrides.khandariSundayHoursPlaceholder
                      : row.khandari;
                  return (
                    <tr key={row.feature} className="hover:bg-[#0B0B0D]/30 transition-colors">
                      <td className="py-3.5 px-5 font-medium text-[#9A9AA0]">{row.feature}</td>
                      <td
                        className={`py-3.5 px-5 tabular-nums ${
                          activeBranch === 'kamla-nagar' ? 'text-[#F4F1EA]' : 'text-[#F4F1EA]/85'
                        }`}
                      >
                        {kamlaValue}
                      </td>
                      <td
                        className={`py-3.5 px-5 border-l border-[#C9A86A]/15 tabular-nums ${
                          activeBranch === 'khandari' ? 'text-[#F4F1EA]' : 'text-[#F4F1EA]/85'
                        }`}
                      >
                        {khandariValue}
                      </td>
                    </tr>
                  );
                })}
                <tr className="bg-[#0B0B0D]/40">
                  <td className="py-4 px-5 text-xs text-[#9A9AA0]">Start Here</td>
                  <td className="py-4 px-5">
                    <button
                      type="button"
                      onClick={() => onBookTrial('kamla-nagar')}
                      className="px-4 py-2 text-xs font-semibold bg-[#C9A86A] text-[#0B0B0D] rounded hover:bg-[#d8b97e] transition-colors cursor-pointer"
                    >
                      Book Kamla Nagar Trial
                    </button>
                  </td>
                  <td className="py-4 px-5 border-l border-[#C9A86A]/15">
                    <button
                      type="button"
                      onClick={() => onBookTrial('khandari')}
                      className="px-4 py-2 text-xs font-semibold bg-[#17181C] text-[#F4F1EA] border border-[#C9A86A]/50 rounded hover:border-[#C9A86A] transition-colors cursor-pointer"
                    >
                      Book Khandari Trial
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
};
