import { BRANCHES, BranchId } from '../data/site';

export interface BranchOpenStatus {
  isOpen: boolean;
  label: string;
  detail: string;
  istTimeDisplay: string;
}

/**
 * Computes live Open/Closed status in IST (Asia/Kolkata) using verified Mon-Sat timings.
 * Sunday returns a clear verification note because Sunday hours are a placeholder.
 */
export function getBranchOpenStatus(branchId: BranchId, now: Date = new Date()): BranchOpenStatus {
  const branch = BRANCHES[branchId];

  const istParts = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(now);

  const partMap = Object.fromEntries(istParts.map((p) => [p.type, p.value]));
  const weekday = partMap.weekday ?? 'Mon';
  const hour = Number(partMap.hour ?? '10');
  const minute = Number(partMap.minute ?? '0');
  const minutesSinceMidnight = hour * 60 + minute;

  const istTimeDisplay = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(now);

  if (weekday === 'Sun') {
    return {
      isOpen: false,
      label: 'Closed Today',
      detail: `Closed Sundays · Opens Monday at ${formatHourMinute(
        branch.weekdayIntervals[0].openHour,
        branch.weekdayIntervals[0].openMinute
      )}`,
      istTimeDisplay,
    };
  }

  for (const interval of branch.weekdayIntervals) {
    const startMins = interval.openHour * 60 + interval.openMinute;
    const endMins = interval.closeHour * 60 + interval.closeMinute;
    if (minutesSinceMidnight >= startMins && minutesSinceMidnight < endMins) {
      return {
        isOpen: true,
        label: 'Open Now',
        detail: `${interval.label} IST`,
        istTimeDisplay,
      };
    }
  }

  const nextInterval = branch.weekdayIntervals.find(
    (interval) => interval.openHour * 60 + interval.openMinute > minutesSinceMidnight
  );

  return {
    isOpen: false,
    label: 'Closed Now',
    detail: nextInterval
      ? `Reopens today at ${formatHourMinute(nextInterval.openHour, nextInterval.openMinute)}`
      : `Opens Mon–Sat at ${formatHourMinute(
          branch.weekdayIntervals[0].openHour,
          branch.weekdayIntervals[0].openMinute
        )}`,
    istTimeDisplay,
  };
}

function formatHourMinute(hour24: number, minute: number): string {
  const period = hour24 >= 12 ? 'PM' : 'AM';
  const h12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  const mm = String(minute).padStart(2, '0');
  return `${h12}:${mm} ${period}`;
}
