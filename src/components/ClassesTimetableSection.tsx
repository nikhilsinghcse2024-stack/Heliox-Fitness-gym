import React, { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, Calendar, X } from 'lucide-react';
import { BRANCHES, BranchId, CLASSES, WEEKLY_TIMETABLE } from '../data/site';
import { trackEvent } from '../lib/analytics';

interface ClassesTimetableSectionProps {
  activeBranch: BranchId;
  onBookSlot: (goalOrClass: string) => void;
}

const DAYS = ['All', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

export const ClassesTimetableSection: React.FC<ClassesTimetableSectionProps> = ({
  activeBranch,
  onBookSlot,
}) => {
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [selectedDay, setSelectedDay] = useState<(typeof DAYS)[number]>('All');
  const [selectedDiscipline, setSelectedDiscipline] = useState<string>('All');

  useEffect(() => {
    if (!scheduleOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setScheduleOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [scheduleOpen]);

  const branchClasses = useMemo(
    () => CLASSES.filter((c) => c.branches.includes(activeBranch)),
    [activeBranch]
  );

  const disciplines = useMemo(() => {
    const unique = Array.from(new Set(branchClasses.map((c) => c.discipline)));
    return ['All', ...unique];
  }, [branchClasses]);

  const filteredSlots = useMemo(() => {
    return WEEKLY_TIMETABLE.filter((slot) => {
      if (slot.branch !== activeBranch) return false;
      if (selectedDay !== 'All' && slot.day !== selectedDay) return false;
      if (selectedDiscipline !== 'All' && slot.discipline !== selectedDiscipline) return false;
      return true;
    });
  }, [activeBranch, selectedDay, selectedDiscipline]);

  return (
    <section id="classes" className="py-16 md:py-24 bg-[#0B0B0D] border-b border-[#C9A86A]/15">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 mb-12">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-[#C9A86A] mb-2">
              Programs &amp; Disciplines
            </p>
            <h2 className="font-display text-4xl sm:text-5xl text-[#F4F1EA] leading-none mb-3">
              Programs At {BRANCHES[activeBranch].shortName}
            </h2>
            <p className="text-sm sm:text-base text-[#9A9AA0] max-w-2xl">
              Available training disciplines adapt to your selected branch. Book a free trial session
              or view the weekly batch schedule.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setScheduleOpen(true);
              trackEvent('open_weekly_schedule', { branch: activeBranch });
            }}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold bg-[#17181C] text-[#F4F1EA] border border-[#C9A86A]/45 rounded hover:border-[#C9A86A] transition-colors whitespace-nowrap self-start md:self-auto cursor-pointer"
          >
            <Calendar className="w-4 h-4 text-[#C9A86A]" aria-hidden="true" />
            <span>View Weekly Schedule</span>
          </button>
        </div>

        {/* Classes Overview Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {branchClasses.map((item) => (
            <div
              key={item.id}
              className="bg-[#17181C] border border-[#C9A86A]/20 rounded p-6 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center gap-2 text-xs text-[#9A9AA0] mb-3">
                  <span className="text-[#C9A86A] font-medium">{item.discipline}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{item.duration}</span>
                  <span aria-hidden="true">·</span>
                  <span>{item.intensity}</span>
                </div>
                <h3 className="font-display text-2xl text-[#F4F1EA] mb-2">{item.name}</h3>
                <p className="text-sm text-[#9A9AA0] leading-relaxed mb-5">{item.summary}</p>
              </div>
              <button
                type="button"
                onClick={() => onBookSlot(item.name)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C9A86A] hover:underline self-start cursor-pointer"
              >
                <span>Try This Program</span>
                <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* On-Demand Weekly Schedule Modal */}
      {scheduleOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${BRANCHES[activeBranch].shortName} Weekly Schedule`}
          className="fixed inset-0 z-50 bg-[#0B0B0D]/90 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setScheduleOpen(false)}
        >
          <div
            className="max-w-4xl w-full max-h-[85vh] flex flex-col border border-[#C9A86A]/30 bg-[#17181C] rounded overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-[#C9A86A]/20 bg-[#0B0B0D]/60">
              <div className="flex items-center gap-2.5">
                <Calendar className="w-5 h-5 text-[#C9A86A]" aria-hidden="true" />
                <div>
                  <h3 className="font-display text-2xl text-[#F4F1EA] leading-none">
                    {BRANCHES[activeBranch].shortName} Weekly Schedule
                  </h3>
                  <p className="text-xs text-[#9A9AA0] mt-1">
                    Sample batch timings (PLACEHOLDER: confirm live batch openings with front desk)
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setScheduleOpen(false)}
                className="p-2 text-[#F4F1EA] hover:text-[#C9A86A] rounded cursor-pointer"
                aria-label="Close weekly schedule"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="px-5 py-3.5 border-b border-[#C9A86A]/15 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-1 bg-[#0B0B0D] p-1 rounded border border-[#C9A86A]/20">
                {DAYS.map((day) => (
                  <button
                    key={day}
                    type="button"
                    onClick={() => setSelectedDay(day)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-[3px] transition-colors cursor-pointer ${
                      selectedDay === day
                        ? 'bg-[#C9A86A] text-[#0B0B0D]'
                        : 'text-[#9A9AA0] hover:text-[#F4F1EA]'
                    }`}
                  >
                    {day}
                  </button>
                ))}
              </div>

              <div>
                <label className="sr-only" htmlFor="discipline-filter-modal">
                  Filter by discipline
                </label>
                <select
                  id="discipline-filter-modal"
                  value={selectedDiscipline}
                  onChange={(e) => setSelectedDiscipline(e.target.value)}
                  className="bg-[#0B0B0D] border border-[#C9A86A]/25 text-xs text-[#F4F1EA] rounded px-3 py-2 focus:border-[#C9A86A]"
                >
                  {disciplines.map((disc) => (
                    <option key={disc} value={disc}>
                      {disc === 'All' ? 'All Disciplines' : disc}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="overflow-y-auto px-5 py-2 flex-1">
              {filteredSlots.length === 0 ? (
                <div className="py-10 text-center text-sm text-[#9A9AA0]">
                  No scheduled classes match that filter. Try selecting &ldquo;All&rdquo; days or
                  disciplines.
                </div>
              ) : (
                <div className="divide-y divide-[#C9A86A]/15">
                  {filteredSlots.map((slot) => (
                    <div
                      key={slot.id}
                      className="py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                    >
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                        <span className="font-mono text-xs text-[#C9A86A] w-10 shrink-0">
                          {slot.day}
                        </span>
                        <span className="font-mono text-sm text-[#F4F1EA] tabular-nums w-24 shrink-0">
                          {slot.time}
                        </span>
                        <div>
                          <p className="text-sm font-semibold text-[#F4F1EA]">{slot.className}</p>
                          <p className="text-xs text-[#9A9AA0]">
                            {slot.discipline} · {slot.coachLabel}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setScheduleOpen(false);
                          onBookSlot(`${slot.className} (${slot.day} ${slot.time})`);
                        }}
                        className="self-start sm:self-center px-3.5 py-1.5 text-xs font-medium border border-[#C9A86A]/40 text-[#F4F1EA] hover:border-[#C9A86A] hover:text-[#C9A86A] rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Book Trial Slot
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
