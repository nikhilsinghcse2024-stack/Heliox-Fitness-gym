import React, { useMemo, useState } from 'react';
import { Check, ChevronLeft, ChevronRight, UserCheck } from 'lucide-react';
import {
  BRANCHES,
  BranchId,
  MEMBERSHIP_TIERS,
  SiteContentOverrides,
  TRAINERS,
  TRANSFORMATIONS_PLACEHOLDER,
} from '../data/site';
import { trackEvent } from '../lib/analytics';

interface TrainersAndMembershipSectionProps {
  activeBranch: BranchId;
  overrides: SiteContentOverrides;
  onBookTrial: (selectedPlan?: string) => void;
}

export const TrainersAndMembershipSection: React.FC<TrainersAndMembershipSectionProps> = ({
  activeBranch,
  overrides,
  onBookTrial,
}) => {
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly');
  const [sliderPos, setSliderPos] = useState(50);
  const [tfIndex, setTfIndex] = useState(0);

  const branchTrainers = useMemo(
    () => TRAINERS.filter((t) => t.branch === activeBranch),
    [activeBranch]
  );

  const consentedCases = useMemo(
    () => TRANSFORMATIONS_PLACEHOLDER.filter((item) => item.consented),
    []
  );

  const showTransformations = overrides.transformationsEnabled && consentedCases.length > 0;

  const getTierPrice = (tierId: string) => {
    if (tierId === 'floor-access') {
      return billingCycle === 'monthly'
        ? overrides.monthlyStarterPricePlaceholder
        : overrides.yearlyStarterPricePlaceholder;
    }
    if (tierId === 'all-access-classes') {
      return billingCycle === 'monthly'
        ? overrides.monthlyProPricePlaceholder
        : overrides.yearlyProPricePlaceholder;
    }
    const tier = MEMBERSHIP_TIERS.find((t) => t.id === tierId);
    return billingCycle === 'monthly'
      ? tier?.monthlyPricePlaceholder ?? '₹ [PLACEHOLDER]'
      : tier?.yearlyPricePlaceholder ?? '₹ [PLACEHOLDER]';
  };

  return (
    <>
      {/* Trainers Section */}
      <section id="trainers" className="py-16 md:py-24 bg-[#17181C] border-b border-[#C9A86A]/15">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 mb-10">
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-[#C9A86A] mb-2">
                Coaching Team · {BRANCHES[activeBranch].shortName}
              </p>
              <h2 className="font-display text-4xl sm:text-5xl text-[#F4F1EA] leading-none">
                Helpful Trainers On Every Shift
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-[#9A9AA0] max-w-md">
              Trainer roster cards below are marked placeholders ready for verified coach names,
              certifications, and portraits.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {branchTrainers.map((trainer) => (
              <div
                key={trainer.id}
                className="grid grid-cols-1 sm:grid-cols-12 border border-[#C9A86A]/20 bg-[#0B0B0D] rounded overflow-hidden items-stretch"
              >
                <div className="sm:col-span-5 relative min-h-[240px] bg-[#17181C]">
                  <img
                    src={trainer.image}
                    alt={`${trainer.role} at Heliox Fitness Gym`}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover object-top"
                  />
                  {trainer.isPlaceholder && (
                    <span className="absolute bottom-2.5 left-2.5 bg-[#0B0B0D]/90 border border-[#C9A86A]/40 px-2.5 py-1 rounded text-[11px] text-[#C9A86A]">
                      Placeholder Profile
                    </span>
                  )}
                </div>

                <div className="sm:col-span-7 p-6 flex flex-col justify-between">
                  <div>
                    <p className="text-xs text-[#C9A86A] uppercase tracking-wider mb-1">
                      {trainer.role}
                    </p>
                    <h3 className="font-display text-2xl text-[#F4F1EA] mb-2">{trainer.name}</h3>
                    <p className="text-sm text-[#9A9AA0] mb-4">{trainer.specialty}</p>
                    <div className="space-y-1.5 text-xs text-[#9A9AA0] border-t border-[#C9A86A]/15 pt-4">
                      <p>Experience: {trainer.experiencePlaceholder}</p>
                      <p>Credentials: {trainer.certPlaceholder}</p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onBookTrial(`Trainer Assessment (${BRANCHES[activeBranch].shortName})`)}
                    className="mt-6 inline-flex items-center gap-2 text-xs font-semibold text-[#C9A86A] hover:underline self-start cursor-pointer"
                  >
                    <UserCheck className="w-4 h-4" aria-hidden="true" />
                    <span>Meet Coach During Free Trial</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Membership Section */}
      <section id="membership" className="py-16 md:py-24 bg-[#0B0B0D] border-b border-[#C9A86A]/15">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 mb-12">
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-[#C9A86A] mb-2">
                Memberships · {BRANCHES[activeBranch].shortName}
              </p>
              <h2 className="font-display text-4xl sm:text-5xl text-[#F4F1EA] leading-none mb-2">
                Start With A Free Trial. Choose Your Plan In Person.
              </h2>
              <p className="text-sm text-[#9A9AA0] max-w-2xl">
                Experience the equipment, floor coaching, and atmosphere first—then pick the monthly,
                half-yearly, or annual membership that fits your training routine.
              </p>
            </div>

            {/* Monthly / Yearly Toggle */}
            <div
              role="group"
              aria-label="Billing frequency"
              className="inline-flex p-1 bg-[#17181C] border border-[#C9A86A]/25 rounded self-start"
            >
              <button
                type="button"
                onClick={() => {
                  setBillingCycle('monthly');
                  trackEvent('membership_toggle', { cycle: 'monthly', branch: activeBranch });
                }}
                aria-pressed={billingCycle === 'monthly'}
                className={`px-4 py-2 text-xs font-semibold rounded-[3px] transition-colors cursor-pointer whitespace-nowrap ${
                  billingCycle === 'monthly'
                    ? 'bg-[#C9A86A] text-[#0B0B0D]'
                    : 'text-[#9A9AA0] hover:text-[#F4F1EA]'
                }`}
              >
                Monthly
              </button>
              <button
                type="button"
                onClick={() => {
                  setBillingCycle('yearly');
                  trackEvent('membership_toggle', { cycle: 'yearly', branch: activeBranch });
                }}
                aria-pressed={billingCycle === 'yearly'}
                className={`px-4 py-2 text-xs font-semibold rounded-[3px] transition-colors cursor-pointer whitespace-nowrap ${
                  billingCycle === 'yearly'
                    ? 'bg-[#C9A86A] text-[#0B0B0D]'
                    : 'text-[#9A9AA0] hover:text-[#F4F1EA]'
                }`}
              >
                Yearly
              </button>
            </div>
          </div>

          {/* 6-Year Anniversary Offer Highlight */}
          <div className="mb-10 border border-[#C9A86A]/45 bg-[#17181C] rounded p-6 sm:p-7">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
              <div>
                <p className="text-xs uppercase tracking-[0.2em] text-[#C9A86A] mb-1.5">
                  Limited Time · 6 Years of Fitness, Strength &amp; Trust
                </p>
                <h3 className="font-display text-3xl text-[#F4F1EA] leading-none mb-2">
                  Exclusive 6-Year Anniversary Offer
                </h3>
                <p className="text-xs text-[#9A9AA0]">
                  Featured on Heliox Fitness Kamla Nagar · Confirm applicability at Khandari front desk
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 lg:max-w-2xl w-full">
                <div className="bg-[#0B0B0D] border border-[#C9A86A]/25 rounded p-3.5">
                  <p className="font-display text-xl text-[#C9A86A] leading-tight">
                    Annual + 2 Months Free
                  </p>
                  <p className="text-xs text-[#9A9AA0] mt-1">14 months total training</p>
                </div>
                <div className="bg-[#0B0B0D] border border-[#C9A86A]/25 rounded p-3.5">
                  <p className="font-display text-xl text-[#C9A86A] leading-tight">
                    Half-Yearly + 1 Month Free
                  </p>
                  <p className="text-xs text-[#9A9AA0] mt-1">7 months total training</p>
                </div>
                <div className="bg-[#0B0B0D] border border-[#C9A86A]/25 rounded p-3.5">
                  <p className="font-display text-xl text-[#C9A86A] leading-tight">
                    1 Month Free PT + Diet
                  </p>
                  <p className="text-xs text-[#9A9AA0] mt-1">Personal training &amp; diet plan</p>
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {MEMBERSHIP_TIERS.map((tier) => (
              <div
                key={tier.id}
                className={`rounded p-7 flex flex-col justify-between border ${
                  tier.recommended
                    ? 'bg-[#17181C] border-[#C9A86A]'
                    : 'bg-[#17181C]/70 border-[#C9A86A]/20'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs mb-3">
                    <span className="text-[#C9A86A] font-medium">
                      {tier.recommended ? 'Most Popular · All Classes' : 'Flexible Membership'}
                    </span>
                    <span className="text-[#9A9AA0]">{billingCycle === 'monthly' ? 'Monthly' : 'Annual'}</span>
                  </div>

                  <h3 className="font-display text-3xl text-[#F4F1EA] mb-1">{tier.name}</h3>
                  <p className="text-sm text-[#9A9AA0] mb-6">{tier.subtitle}</p>

                  <div className="py-4 px-4 mb-6 bg-[#0B0B0D] border border-[#C9A86A]/20 rounded">
                    <p className="font-mono text-lg font-medium text-[#F4F1EA] tabular-nums">
                      {getTierPrice(tier.id)}
                    </p>
                    <p className="text-xs text-[#C9A86A] mt-1">{tier.offerBadgePlaceholder}</p>
                  </div>

                  <ul className="space-y-3 mb-8">
                    {tier.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2.5 text-sm text-[#F4F1EA]/90">
                        <Check className="w-4 h-4 text-[#C9A86A] shrink-0 mt-0.5" aria-hidden="true" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    trackEvent('membership_cta_click', {
                      tier: tier.name,
                      cycle: billingCycle,
                      branch: activeBranch,
                    });
                    onBookTrial(`${tier.name} (${billingCycle})`);
                  }}
                  className={`w-full py-3 px-4 text-xs font-semibold rounded transition-colors cursor-pointer ${
                    tier.recommended
                      ? 'bg-[#C9A86A] text-[#0B0B0D] hover:bg-[#d8b97e]'
                      : 'bg-[#0B0B0D] text-[#F4F1EA] border border-[#C9A86A]/45 hover:border-[#C9A86A]'
                  }`}
                >
                  Book Free Trial &amp; Get Exact Quote
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Transformations Slider — Hidden until consented member photos exist and enabled */}
      {showTransformations && (
        <section id="transformations" className="py-16 md:py-24 bg-[#17181C] border-b border-[#C9A86A]/15">
          <div className="max-w-5xl mx-auto px-4 sm:px-6">
            <div className="flex items-end justify-between gap-4 mb-8">
              <div>
                <p className="text-xs uppercase tracking-[0.2em] text-[#C9A86A] mb-2">
                  Verified Member Results
                </p>
                <h2 className="font-display text-4xl text-[#F4F1EA]">Member Transformations</h2>
              </div>
              {consentedCases.length > 1 && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setTfIndex((i) => (i - 1 + consentedCases.length) % consentedCases.length)
                    }
                    className="p-2 border border-[#C9A86A]/30 rounded text-[#F4F1EA] cursor-pointer"
                    aria-label="Previous transformation"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setTfIndex((i) => (i + 1) % consentedCases.length)}
                    className="p-2 border border-[#C9A86A]/30 rounded text-[#F4F1EA] cursor-pointer"
                    aria-label="Next transformation"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>

            {(() => {
              const current = consentedCases[tfIndex];
              return (
                <div className="border border-[#C9A86A]/25 rounded bg-[#0B0B0D] p-6">
                  <div className="relative w-full aspect-[16/9] overflow-hidden rounded mb-4 select-none">
                    <img
                      src={current.afterImage}
                      alt={`${current.memberLabel} after`}
                      className="absolute inset-0 w-full h-full object-cover"
                    />
                    <div
                      className="absolute inset-0 overflow-hidden"
                      style={{ width: `${sliderPos}%` }}
                    >
                      <img
                        src={current.beforeImage}
                        alt={`${current.memberLabel} before`}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div
                      className="absolute top-0 bottom-0 w-0.5 bg-[#C9A86A]"
                      style={{ left: `${sliderPos}%` }}
                    />
                  </div>
                  <label className="block text-xs text-[#9A9AA0] mb-2" htmlFor="transform-slider">
                    Slide to compare Before / After ({sliderPos}%)
                  </label>
                  <input
                    id="transform-slider"
                    type="range"
                    min={10}
                    max={90}
                    value={sliderPos}
                    onChange={(e) => setSliderPos(Number(e.target.value))}
                    className="w-full accent-[#C9A86A]"
                  />
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-sm">
                    <span className="font-semibold text-[#F4F1EA]">{current.memberLabel}</span>
                    <span className="text-[#C9A86A]">
                      {current.timeframe} · {current.outcome}
                    </span>
                  </div>
                </div>
              );
            })()}
          </div>
        </section>
      )}
    </>
  );
};
