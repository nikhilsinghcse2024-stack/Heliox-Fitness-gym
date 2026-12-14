import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ExternalLink,
  MapPin,
  MessageCircle,
  Navigation,
  Phone,
  ShieldCheck,
} from 'lucide-react';
import { BRANCHES, BranchId, FAQS, SiteContentOverrides } from '../data/site';
import { trackEvent } from '../lib/analytics';
import { safeJsonFetch } from '../lib/api';

interface BookingAndFooterSectionProps {
  activeBranch: BranchId;
  overrides: SiteContentOverrides;
  prefilledGoal?: string;
  onSelectBranch: (branch: BranchId) => void;
  onOpenAdmin: () => void;
}

const GOAL_OPTIONS = [
  '1-Day Complimentary Day Pass',
  'Fat Loss & Conditioning',
  'Muscle Gain & Strength',
  'CrossFit / Functional Fitness',
  'Boxing / Kickboxing / MMA',
  'Zumba & Group Cardio',
  'General Fitness & Flexibility',
];

export const BookingAndFooterSection: React.FC<BookingAndFooterSectionProps> = ({
  activeBranch,
  overrides,
  prefilledGoal,
  onSelectBranch,
  onOpenAdmin,
}) => {
  const [openFaqId, setOpenFaqId] = useState<string | null>(FAQS[0].id);

  // Lead Form State
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [formBranch, setFormBranch] = useState<BranchId>(activeBranch);
  const [goal, setGoal] = useState(GOAL_OPTIONS[0]);
  const [timeSlot, setTimeSlot] = useState(BRANCHES[activeBranch].trialTimeSlots[0]);
  const [honeypot, setHoneypot] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [submittedWhatsAppUrl, setSubmittedWhatsAppUrl] = useState<string | null>(null);
  const [lastSubmittedAt, setLastSubmittedAt] = useState<number>(0);

  const waAnchorRef = useRef<HTMLAnchorElement | null>(null);

  useEffect(() => {
    setFormBranch(activeBranch);
  }, [activeBranch]);

  useEffect(() => {
    const slots = BRANCHES[formBranch].trialTimeSlots;
    if (!slots.includes(timeSlot)) {
      setTimeSlot(slots[0]);
    }
  }, [formBranch, timeSlot]);

  useEffect(() => {
    if (prefilledGoal) {
      setGoal(prefilledGoal);
    }
  }, [prefilledGoal]);

  const branchInfo = BRANCHES[activeBranch];
  const formBranchInfo = BRANCHES[formBranch];

  const visibleFaqs = useMemo(
    () => FAQS.filter((f) => !f.branch || f.branch === 'both' || f.branch === activeBranch),
    [activeBranch]
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (honeypot.trim().length > 0) {
      return;
    }

    const cleanName = name.trim();
    const cleanMobile = mobile.replace(/\D/g, '');
    if (cleanName.length < 2) {
      setFormError('Please enter your full name.');
      return;
    }
    if (!/^[6-9]\d{9}$/.test(cleanMobile)) {
      setFormError('Please enter a valid 10-digit Indian mobile number (starting 6–9).');
      return;
    }

    const now = Date.now();
    if (now - lastSubmittedAt < 20_000) {
      setFormError('Please wait a few seconds before submitting another request.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await safeJsonFetch<{ error?: string }>('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: cleanName,
          mobile: cleanMobile,
          branch: formBranch,
          goal,
          timeSlot,
          website: honeypot,
        }),
      });

      if (result.isJson && !result.ok) {
        setFormError(result.data?.error || 'Could not save your trial booking. Please call or WhatsApp.');
        return;
      }

      if (!result.isJson) {
        // Static-host fallback: save locally so WhatsApp handoff never blocks conversion
        try {
          const existing = JSON.parse(localStorage.getItem('heliox_offline_leads') || '[]');
          existing.unshift({
            name: cleanName,
            mobile: cleanMobile,
            branch: formBranch,
            goal,
            timeSlot,
            createdAt: new Date().toISOString(),
          });
          localStorage.setItem('heliox_offline_leads', JSON.stringify(existing.slice(0, 50)));
        } catch {
          // Ignore storage quota errors
        }
      }

      setLastSubmittedAt(Date.now());
      trackEvent('free_trial_lead_submitted', { branch: formBranch, goal, timeSlot });

      const message = `Hi Heliox Fitness Gym (${formBranchInfo.shortName}), I just booked a Free Trial on your website.\nName: ${cleanName}\nMobile: ${cleanMobile}\nGoal: ${goal}\nPreferred Time: ${timeSlot}`;
      const waUrl = `https://wa.me/${formBranchInfo.whatsappDigits}?text=${encodeURIComponent(message)}`;
      setSubmittedWhatsAppUrl(waUrl);

      setTimeout(() => {
        waAnchorRef.current?.click();
      }, 100);
    } catch {
      const message = `Hi Heliox Fitness Gym (${formBranchInfo.shortName}), I want to book a Free Trial.\nName: ${cleanName}\nMobile: ${cleanMobile}\nGoal: ${goal}\nPreferred Time: ${timeSlot}`;
      setSubmittedWhatsAppUrl(
        `https://wa.me/${formBranchInfo.whatsappDigits}?text=${encodeURIComponent(message)}`
      );
    } finally {
      setSubmitting(false);
    }
  };

  const quickWaUrl = `https://wa.me/${branchInfo.whatsappDigits}?text=${encodeURIComponent(
    `Hi Heliox Fitness Gym (${branchInfo.shortName}), I want to book a Free Trial.`
  )}`;

  return (
    <>
      {/* FAQ Section */}
      <section id="faq" className="py-16 md:py-24 bg-[#0B0B0D] border-b border-[#C9A86A]/15">
        <div className="max-w-4xl mx-auto px-4 sm:px-6">
          <div className="mb-10">
            <p className="text-xs uppercase tracking-[0.2em] text-[#C9A86A] mb-2">
              Common Questions
            </p>
            <h2 className="font-display text-4xl sm:text-5xl text-[#F4F1EA] leading-none">
              Before Your First Visit
            </h2>
          </div>

          <div className="divide-y divide-[#C9A86A]/20 border-y border-[#C9A86A]/20">
            {visibleFaqs.map((faq) => {
              const isOpen = openFaqId === faq.id;
              return (
                <div key={faq.id}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                    className="w-full py-5 flex items-center justify-between gap-4 text-left cursor-pointer"
                  >
                    <span className="text-base font-medium text-[#F4F1EA]">{faq.question}</span>
                    <ChevronDown
                      className={`w-5 h-5 text-[#C9A86A] shrink-0 transition-transform duration-200 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                  {isOpen && (
                    <div className="pb-5 pr-8 text-sm text-[#9A9AA0] leading-relaxed">
                      {faq.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Book Free Trial + Map & Directions */}
      <section id="book-trial" className="py-16 md:py-24 bg-[#17181C] border-b border-[#C9A86A]/15">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Free Trial Lead Form */}
            <div className="lg:col-span-6 bg-[#0B0B0D] border border-[#C9A86A]/30 rounded p-6 sm:p-8">
              <p className="text-xs uppercase tracking-[0.2em] text-[#C9A86A] mb-2">
                Free Trial Pass
              </p>
              <h2 className="font-display text-4xl sm:text-5xl text-[#F4F1EA] leading-none mb-3">
                Book Your Free Trial Session
              </h2>
              <p className="text-sm text-[#9A9AA0] mb-6">
                Reserve your visit and continue straight to the selected branch&apos;s WhatsApp desk
                with your slot details prefilled.
              </p>

              <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                {/* Honeypot anti-spam field */}
                <div className="hidden" aria-hidden="true">
                  <label htmlFor="lead-website">Website</label>
                  <input
                    id="lead-website"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={honeypot}
                    onChange={(e) => setHoneypot(e.target.value)}
                  />
                </div>

                <div>
                  <label htmlFor="lead-name" className="block text-xs text-[#9A9AA0] mb-1.5">
                    Full Name
                  </label>
                  <input
                    id="lead-name"
                    type="text"
                    required
                    maxLength={80}
                    placeholder="Enter your name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full bg-[#17181C] border border-[#C9A86A]/25 rounded px-3.5 py-3 text-sm text-[#F4F1EA] placeholder:text-[#9A9AA0]/50 focus:border-[#C9A86A]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="lead-mobile" className="block text-xs text-[#9A9AA0] mb-1.5">
                      10-Digit Mobile Number
                    </label>
                    <input
                      id="lead-mobile"
                      type="tel"
                      inputMode="numeric"
                      required
                      maxLength={10}
                      placeholder="98XXXXXXXX"
                      value={mobile}
                      onChange={(e) => setMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
                      className="w-full bg-[#17181C] border border-[#C9A86A]/25 rounded px-3.5 py-3 text-sm text-[#F4F1EA] placeholder:text-[#9A9AA0]/50 focus:border-[#C9A86A] tabular-nums"
                    />
                  </div>

                  <div>
                    <label htmlFor="lead-branch" className="block text-xs text-[#9A9AA0] mb-1.5">
                      Preferred Agra Branch
                    </label>
                    <select
                      id="lead-branch"
                      value={formBranch}
                      onChange={(e) => {
                        const next = e.target.value as BranchId;
                        setFormBranch(next);
                        onSelectBranch(next);
                      }}
                      className="w-full bg-[#17181C] border border-[#C9A86A]/25 rounded px-3.5 py-3 text-sm text-[#F4F1EA] focus:border-[#C9A86A]"
                    >
                      <option value="kamla-nagar">Kamla Nagar</option>
                      <option value="khandari">Khandari</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor="lead-goal" className="block text-xs text-[#9A9AA0] mb-1.5">
                    Fitness Goal
                  </label>
                  <select
                    id="lead-goal"
                    value={GOAL_OPTIONS.includes(goal) ? goal : 'custom'}
                    onChange={(e) => {
                      if (e.target.value !== 'custom') setGoal(e.target.value);
                    }}
                    className="w-full bg-[#17181C] border border-[#C9A86A]/25 rounded px-3.5 py-3 text-sm text-[#F4F1EA] focus:border-[#C9A86A]"
                  >
                    {GOAL_OPTIONS.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                    {!GOAL_OPTIONS.includes(goal) && <option value="custom">{goal}</option>}
                  </select>
                </div>

                <div>
                  <label htmlFor="lead-slot" className="block text-xs text-[#9A9AA0] mb-1.5">
                    Preferred Time Slot ({formBranchInfo.shortName})
                  </label>
                  <select
                    id="lead-slot"
                    value={timeSlot}
                    onChange={(e) => setTimeSlot(e.target.value)}
                    className="w-full bg-[#17181C] border border-[#C9A86A]/25 rounded px-3.5 py-3 text-sm text-[#F4F1EA] focus:border-[#C9A86A]"
                  >
                    {formBranchInfo.trialTimeSlots.map((slot) => (
                      <option key={slot} value={slot}>
                        {slot}
                      </option>
                    ))}
                  </select>
                </div>

                {formError && (
                  <p role="alert" className="text-xs text-red-300 bg-red-950/40 border border-red-500/40 rounded px-3 py-2">
                    {formError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3.5 px-5 text-sm font-semibold bg-[#C9A86A] text-[#0B0B0D] rounded hover:bg-[#d8b97e] disabled:opacity-60 transition-colors cursor-pointer"
                >
                  {submitting ? 'Saving Request...' : 'Book Free Trial & Open WhatsApp'}
                </button>

                <p className="flex items-center gap-1.5 text-[11px] text-[#9A9AA0]">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#C9A86A] shrink-0" aria-hidden="true" />
                  <span>No spam. Your details go directly to the {formBranchInfo.shortName} desk.</span>
                </p>
              </form>

              {submittedWhatsAppUrl && (
                <div className="mt-5 p-4 bg-[#17181C] border border-[#C9A86A] rounded">
                  <div className="flex items-start gap-2.5 mb-3">
                    <CheckCircle2 className="w-5 h-5 text-[#C9A86A] shrink-0 mt-0.5" aria-hidden="true" />
                    <div>
                      <p className="text-sm font-semibold text-[#F4F1EA]">
                        Free Trial Request Saved
                      </p>
                      <p className="text-xs text-[#9A9AA0] mt-0.5">
                        Click below if WhatsApp did not open automatically.
                      </p>
                    </div>
                  </div>
                  <a
                    ref={waAnchorRef}
                    href={submittedWhatsAppUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 w-full py-2.5 px-4 text-xs font-semibold bg-[#C9A86A] text-[#0B0B0D] rounded hover:bg-[#d8b97e] transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" aria-hidden="true" />
                    <span>Continue on WhatsApp ({formBranchInfo.shortName})</span>
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                </div>
              )}
            </div>

            {/* Map & Directions Panel */}
            <div className="lg:col-span-6 space-y-5">
              <div className="bg-[#0B0B0D] border border-[#C9A86A]/25 rounded p-6 sm:p-8">
                <p className="text-xs uppercase tracking-[0.2em] text-[#C9A86A] mb-2">
                  Visit {branchInfo.shortName}
                </p>
                <h3 className="font-display text-3xl sm:text-4xl text-[#F4F1EA] leading-none mb-4">
                  Directions &amp; Club Hours
                </h3>

                <div className="space-y-4 text-sm mb-6">
                  <div className="flex items-start gap-3">
                    <MapPin className="w-4 h-4 text-[#C9A86A] shrink-0 mt-1" aria-hidden="true" />
                    <div>
                      <p className="font-medium text-[#F4F1EA]">{branchInfo.address}</p>
                      <p className="text-xs text-[#9A9AA0] mt-0.5">{branchInfo.landmarks}</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <Phone className="w-4 h-4 text-[#C9A86A] shrink-0 mt-1" aria-hidden="true" />
                    <div>
                      <a
                        href={`tel:${branchInfo.phoneRaw}`}
                        className="font-medium text-[#F4F1EA] hover:text-[#C9A86A] tabular-nums"
                      >
                        {branchInfo.phoneDisplay}
                      </a>
                      <p className="text-xs text-[#9A9AA0] mt-0.5 tabular-nums">
                        {branchInfo.timingsDisplay}
                      </p>
                      <p className="text-xs text-[#C9A86A] mt-0.5">
                        {activeBranch === 'kamla-nagar'
                          ? overrides.kamlaSundayHoursPlaceholder
                          : overrides.khandariSundayHoursPlaceholder}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Clean Editorial Agra Two-Branch Location Schematic */}
                <div className="border border-[#C9A86A]/20 bg-[#17181C] rounded p-5 mb-5">
                  <div className="flex items-center justify-between text-xs text-[#9A9AA0] mb-3">
                    <span>Agra Branch Locator</span>
                    <span className="font-mono text-[#C9A86A]">Place ID: {branchInfo.placeId.slice(0, 12)}…</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {(['kamla-nagar', 'khandari'] as BranchId[]).map((id) => {
                      const b = BRANCHES[id];
                      const isCurrent = id === activeBranch;
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => onSelectBranch(id)}
                          className={`p-3.5 rounded border text-left transition-colors cursor-pointer ${
                            isCurrent
                              ? 'bg-[#0B0B0D] border-[#C9A86A]'
                              : 'bg-[#0B0B0D]/50 border-[#C9A86A]/15 hover:border-[#C9A86A]/50'
                          }`}
                        >
                          <p className="font-display text-xl text-[#F4F1EA]">{b.shortName}</p>
                          <p className="text-xs text-[#9A9AA0] mt-1 line-clamp-2">{b.address}</p>
                          <p className="text-[11px] text-[#C9A86A] mt-2 tabular-nums">
                            {b.phoneDisplay}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex flex-wrap gap-3">
                  <a
                    href={branchInfo.googleMapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => trackEvent('directions_click', { branch: activeBranch })}
                    className="inline-flex items-center justify-center gap-2 px-5 py-3 text-xs font-semibold bg-[#C9A86A] text-[#0B0B0D] rounded hover:bg-[#d8b97e] transition-colors"
                  >
                    <Navigation className="w-4 h-4" aria-hidden="true" />
                    <span>Get Directions on Google Maps</span>
                  </a>

                  <a
                    href={`tel:${branchInfo.phoneRaw}`}
                    className="inline-flex items-center justify-center gap-2 px-5 py-3 text-xs font-semibold bg-[#17181C] text-[#F4F1EA] border border-[#C9A86A]/45 rounded hover:border-[#C9A86A] transition-colors tabular-nums"
                  >
                    <Phone className="w-4 h-4 text-[#C9A86A]" aria-hidden="true" />
                    <span>Call Branch</span>
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Quiet Editorial Footer */}
      <footer className="bg-[#0B0B0D] pt-14 pb-24 md:pb-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-10 border-b border-[#C9A86A]/15">
            <div className="md:col-span-4">
              <p className="font-display text-3xl text-[#F4F1EA] tracking-wider mb-2">
                HELIOX FITNESS GYM
              </p>
              <p className="text-sm text-[#9A9AA0] leading-relaxed max-w-sm">
                Two dedicated fitness clubs in Agra focused on spacious training floors, well-kept
                equipment, and helpful coaching.
              </p>
            </div>

            {(['kamla-nagar', 'khandari'] as BranchId[]).map((id) => {
              const b = BRANCHES[id];
              return (
                <div key={id} className="md:col-span-4 text-sm space-y-1.5">
                  <p className="font-display text-xl text-[#C9A86A]">{b.shortName} Branch</p>
                  <p className="text-[#9A9AA0] leading-relaxed">{b.address}</p>
                  <p className="text-[#F4F1EA] tabular-nums">{b.timingsDisplay}</p>
                  <p className="text-xs text-[#C9A86A]">
                    {id === 'kamla-nagar'
                      ? overrides.kamlaSundayHoursPlaceholder
                      : overrides.khandariSundayHoursPlaceholder}
                  </p>
                  <a
                    href={`tel:${b.phoneRaw}`}
                    className="inline-block text-[#F4F1EA] hover:text-[#C9A86A] tabular-nums pt-1"
                  >
                    {b.phoneDisplay}
                  </a>
                </div>
              );
            })}
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#9A9AA0]">
            <p>© {new Date().getFullYear()} Heliox Fitness Gym, Agra.</p>
            <div className="flex items-center gap-5">
              <a
                href="/kamla-nagar"
                onClick={(e) => {
                  e.preventDefault();
                  onSelectBranch('kamla-nagar');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="hover:text-[#F4F1EA]"
              >
                Kamla Nagar
              </a>
              <a
                href="/khandari"
                onClick={(e) => {
                  e.preventDefault();
                  onSelectBranch('khandari');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="hover:text-[#F4F1EA]"
              >
                Khandari
              </a>
              <a
                href="/admin"
                onClick={(e) => {
                  e.preventDefault();
                  onOpenAdmin();
                }}
                className="hover:text-[#C9A86A]"
              >
                Staff &amp; Admin
              </a>
            </div>
          </div>
        </div>
      </footer>

      {/* Mobile Sticky Conversion Bar (Call | Free Trial | WhatsApp) */}
      <div className="md:hidden fixed bottom-0 inset-x-0 z-40 h-12 bg-[#0B0B0D]/95 backdrop-blur-md border-t border-[#C9A86A]/30 grid grid-cols-3 divide-x divide-[#C9A86A]/20">
        <a
          href={`tel:${branchInfo.phoneRaw}`}
          onClick={() => trackEvent('mobile_sticky_call', { branch: activeBranch })}
          className="flex items-center justify-center gap-1.5 text-xs font-medium text-[#F4F1EA] active:bg-[#17181C]"
        >
          <Phone className="w-3.5 h-3.5 text-[#C9A86A]" aria-hidden="true" />
          <span>Call</span>
        </a>
        <a
          href="#book-trial"
          onClick={() => trackEvent('mobile_sticky_trial', { branch: activeBranch })}
          className="flex items-center justify-center text-xs font-semibold bg-[#C9A86A] text-[#0B0B0D]"
        >
          Free Trial
        </a>
        <a
          href={quickWaUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => trackEvent('mobile_sticky_whatsapp', { branch: activeBranch })}
          className="flex items-center justify-center gap-1.5 text-xs font-medium text-[#F4F1EA] active:bg-[#17181C]"
        >
          <MessageCircle className="w-3.5 h-3.5 text-[#C9A86A]" aria-hidden="true" />
          <span>WhatsApp</span>
        </a>
      </div>
    </>
  );
};
