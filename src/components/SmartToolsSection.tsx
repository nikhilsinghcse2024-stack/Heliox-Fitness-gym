import React, { useMemo, useState } from 'react';
import { Calculator, Loader2, Sparkles, UserCheck } from 'lucide-react';
import { BRANCHES, BranchId } from '../data/site';
import { trackEvent } from '../lib/analytics';
import { safeJsonFetch } from '../lib/api';

interface CoachPlanDay {
  day: string;
  sessionType: string;
  workoutFocus: string;
  mealFocus: string;
}

interface CoachPlanResponse {
  headline: string;
  weeklyOverview: string;
  days: CoachPlanDay[];
  disclaimer: string;
}

interface SmartToolsSectionProps {
  activeBranch: BranchId;
  onBookTrainerWithGoal: (goalLabel: string) => void;
}

const GOALS = [
  'Fat Loss',
  'Muscle Gain',
  'Strength & Conditioning',
  'General Fitness & Stamina',
] as const;

const LEVELS = ['Beginner', 'Intermediate', 'Advanced'] as const;
const DIETS = ['Vegetarian', 'Non-Vegetarian', 'Eggetarian'] as const;

export const SmartToolsSection: React.FC<SmartToolsSectionProps> = ({
  activeBranch,
  onBookTrainerWithGoal,
}) => {
  // AI Coach State
  const [goal, setGoal] = useState<(typeof GOALS)[number]>('Fat Loss');
  const [level, setLevel] = useState<(typeof LEVELS)[number]>('Beginner');
  const [daysPerWeek, setDaysPerWeek] = useState<number>(4);
  const [diet, setDiet] = useState<(typeof DIETS)[number]>('Vegetarian');
  const [coachLoading, setCoachLoading] = useState(false);
  const [coachError, setCoachError] = useState<string | null>(null);
  const [coachPlan, setCoachPlan] = useState<CoachPlanResponse | null>(null);

  // BMI & Calorie Calculator State
  const [age, setAge] = useState<number>(26);
  const [gender, setGender] = useState<'male' | 'female'>('male');
  const [heightCm, setHeightCm] = useState<number>(173);
  const [weightKg, setWeightKg] = useState<number>(74);
  const [activityFactor, setActivityFactor] = useState<number>(1.55);
  const [calcGoal, setCalcGoal] = useState<'cut' | 'maintain' | 'bulk'>('cut');

  const handleGeneratePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    setCoachLoading(true);
    setCoachError(null);
    trackEvent('ai_coach_submit', { branch: activeBranch, goal, level, daysPerWeek, diet });

    try {
      const result = await safeJsonFetch<CoachPlanResponse & { error?: string }>('/api/coach/plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          goal,
          level,
          daysPerWeek,
          diet,
          branchId: activeBranch,
        }),
      });
      if (!result.isJson) {
        setCoachError(
          'AI Fitness Coach requires the Node backend server running with GEMINI_API_KEY configured.'
        );
        setCoachPlan(null);
      } else if (!result.ok || !result.data) {
        setCoachError(result.data?.error || 'Could not generate your plan right now.');
        setCoachPlan(null);
      } else {
        setCoachPlan(result.data);
      }
    } catch {
      setCoachError('Network error reaching the AI Fitness Coach.');
      setCoachPlan(null);
    } finally {
      setCoachLoading(false);
    }
  };

  const metrics = useMemo(() => {
    const hMeters = Math.max(heightCm, 100) / 100;
    const bmi = weightKg / (hMeters * hMeters);
    let bmiCategory = 'Healthy Range (WHO)';
    if (bmi < 18.5) bmiCategory = 'Underweight';
    else if (bmi >= 23 && bmi < 27.5) bmiCategory = 'Overweight (South Asian / WHO Context)';
    else if (bmi >= 27.5) bmiCategory = 'High Risk Range (Consult Coach/Physician)';

    // Mifflin-St Jeor BMR
    const bmr =
      gender === 'male'
        ? 10 * weightKg + 6.25 * heightCm - 5 * age + 5
        : 10 * weightKg + 6.25 * heightCm - 5 * age - 161;
    const tdee = Math.round(bmr * activityFactor);
    const targetCalories =
      calcGoal === 'cut' ? Math.max(1200, tdee - 450) : calcGoal === 'bulk' ? tdee + 300 : tdee;
    const proteinGrams = Math.round(weightKg * (calcGoal === 'cut' ? 1.8 : 1.6));

    return {
      bmi: Number.isFinite(bmi) ? bmi.toFixed(1) : '0.0',
      bmiCategory,
      bmr: Math.round(bmr),
      tdee,
      targetCalories,
      proteinGrams,
    };
  }, [age, gender, heightCm, weightKg, activityFactor, calcGoal]);

  return (
    <section id="tools" className="py-16 md:py-24 bg-[#17181C] border-b border-[#C9A86A]/15">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="mb-12">
          <p className="text-xs uppercase tracking-[0.2em] text-[#C9A86A] mb-2">
            Smart Training Tools
          </p>
          <h2 className="font-display text-4xl sm:text-5xl text-[#F4F1EA] leading-none mb-3">
            Plan Your Week &amp; Know Your Daily Numbers
          </h2>
          <p className="text-sm sm:text-base text-[#9A9AA0] max-w-2xl">
            Generate a sample 7-day routine tailored to {BRANCHES[activeBranch].shortName}, or
            calculate your BMI and daily calorie target before stepping onto the floor.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* AI Fitness Coach */}
          <div className="lg:col-span-7 bg-[#0B0B0D] border border-[#C9A86A]/25 rounded p-6 sm:p-8">
            <div className="flex items-center gap-2.5 mb-4">
              <Sparkles className="w-5 h-5 text-[#C9A86A]" aria-hidden="true" />
              <h3 className="font-display text-3xl text-[#F4F1EA] leading-none">
                AI Fitness Coach (7-Day Sample Plan)
              </h3>
            </div>
            <p className="text-xs sm:text-sm text-[#9A9AA0] mb-6">
              Select your goal, experience, weekly frequency, and Indian diet style for a structured
              sample week built around {BRANCHES[activeBranch].shortName} equipment.
            </p>

            <form onSubmit={handleGeneratePlan} className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
              <div>
                <label htmlFor="coach-goal" className="block text-xs text-[#9A9AA0] mb-1.5">
                  Primary Goal
                </label>
                <select
                  id="coach-goal"
                  value={goal}
                  onChange={(e) => setGoal(e.target.value as (typeof GOALS)[number])}
                  className="w-full bg-[#17181C] border border-[#C9A86A]/25 rounded px-3 py-2.5 text-sm text-[#F4F1EA] focus:border-[#C9A86A]"
                >
                  {GOALS.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="coach-level" className="block text-xs text-[#9A9AA0] mb-1.5">
                  Experience Level
                </label>
                <select
                  id="coach-level"
                  value={level}
                  onChange={(e) => setLevel(e.target.value as (typeof LEVELS)[number])}
                  className="w-full bg-[#17181C] border border-[#C9A86A]/25 rounded px-3 py-2.5 text-sm text-[#F4F1EA] focus:border-[#C9A86A]"
                >
                  {LEVELS.map((l) => (
                    <option key={l} value={l}>
                      {l}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="coach-days" className="block text-xs text-[#9A9AA0] mb-1.5">
                  Gym Days Per Week
                </label>
                <select
                  id="coach-days"
                  value={daysPerWeek}
                  onChange={(e) => setDaysPerWeek(Number(e.target.value))}
                  className="w-full bg-[#17181C] border border-[#C9A86A]/25 rounded px-3 py-2.5 text-sm text-[#F4F1EA] focus:border-[#C9A86A] tabular-nums"
                >
                  {[3, 4, 5, 6].map((d) => (
                    <option key={d} value={d}>
                      {d} Days / Week
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="coach-diet" className="block text-xs text-[#9A9AA0] mb-1.5">
                  Diet Preference
                </label>
                <select
                  id="coach-diet"
                  value={diet}
                  onChange={(e) => setDiet(e.target.value as (typeof DIETS)[number])}
                  className="w-full bg-[#17181C] border border-[#C9A86A]/25 rounded px-3 py-2.5 text-sm text-[#F4F1EA] focus:border-[#C9A86A]"
                >
                  {DIETS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2 pt-1">
                <button
                  type="submit"
                  disabled={coachLoading}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 text-xs font-semibold bg-[#C9A86A] text-[#0B0B0D] rounded hover:bg-[#d8b97e] disabled:opacity-60 transition-colors cursor-pointer"
                >
                  {coachLoading && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
                  <span>{coachLoading ? 'Building Sample Plan...' : 'Generate 7-Day Sample Plan'}</span>
                </button>
              </div>
            </form>

            {coachError && (
              <div
                role="alert"
                className="p-4 rounded bg-[#17181C] border border-red-500/40 text-xs sm:text-sm text-red-200"
              >
                {coachError}
              </div>
            )}

            {coachPlan && (
              <div className="border-t border-[#C9A86A]/20 pt-6 space-y-4">
                <div>
                  <h4 className="font-display text-2xl text-[#C9A86A]">{coachPlan.headline}</h4>
                  <p className="text-sm text-[#F4F1EA]/90 mt-1">{coachPlan.weeklyOverview}</p>
                </div>

                <div className="divide-y divide-[#C9A86A]/15 border border-[#C9A86A]/20 rounded bg-[#17181C]">
                  {coachPlan.days.map((d) => (
                    <div key={d.day} className="p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                        <span className="font-mono text-xs font-semibold text-[#C9A86A]">
                          {d.day}
                        </span>
                        <span className="text-xs text-[#9A9AA0]">{d.sessionType}</span>
                      </div>
                      <p className="text-sm text-[#F4F1EA]">{d.workoutFocus}</p>
                      <p className="text-xs text-[#9A9AA0] mt-1">Nutrition: {d.mealFocus}</p>
                    </div>
                  ))}
                </div>

                <div className="p-4 rounded bg-[#17181C] border border-[#C9A86A]/20 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <p className="text-xs text-[#9A9AA0] leading-relaxed">{coachPlan.disclaimer}</p>
                  <button
                    type="button"
                    onClick={() => onBookTrainerWithGoal(`${goal} (${level}, ${daysPerWeek}d/wk)`)}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold bg-[#C9A86A] text-[#0B0B0D] rounded hover:bg-[#d8b97e] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <UserCheck className="w-4 h-4" aria-hidden="true" />
                    <span>Review With a Heliox Trainer</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* BMI & Daily Calorie Calculator */}
          <div className="lg:col-span-5 bg-[#0B0B0D] border border-[#C9A86A]/25 rounded p-6 sm:p-8">
            <div className="flex items-center gap-2.5 mb-4">
              <Calculator className="w-5 h-5 text-[#C9A86A]" aria-hidden="true" />
              <h3 className="font-display text-3xl text-[#F4F1EA] leading-none">
                BMI &amp; Calorie Calculator
              </h3>
            </div>
            <p className="text-xs sm:text-sm text-[#9A9AA0] mb-6">
              Instant Mifflin-St Jeor estimate for your daily maintenance calories and target protein.
            </p>

            <div className="grid grid-cols-2 gap-3.5 mb-6">
              <div>
                <label htmlFor="calc-age" className="block text-xs text-[#9A9AA0] mb-1">
                  Age (yrs)
                </label>
                <input
                  id="calc-age"
                  type="number"
                  min={14}
                  max={85}
                  value={age}
                  onChange={(e) => setAge(Math.max(14, Math.min(85, Number(e.target.value) || 25)))}
                  className="w-full bg-[#17181C] border border-[#C9A86A]/25 rounded px-3 py-2 text-sm text-[#F4F1EA] tabular-nums"
                />
              </div>

              <div>
                <label htmlFor="calc-gender" className="block text-xs text-[#9A9AA0] mb-1">
                  Sex
                </label>
                <select
                  id="calc-gender"
                  value={gender}
                  onChange={(e) => setGender(e.target.value as 'male' | 'female')}
                  className="w-full bg-[#17181C] border border-[#C9A86A]/25 rounded px-3 py-2 text-sm text-[#F4F1EA]"
                >
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                </select>
              </div>

              <div>
                <label htmlFor="calc-height" className="block text-xs text-[#9A9AA0] mb-1">
                  Height (cm)
                </label>
                <input
                  id="calc-height"
                  type="number"
                  min={120}
                  max={230}
                  value={heightCm}
                  onChange={(e) =>
                    setHeightCm(Math.max(120, Math.min(230, Number(e.target.value) || 170)))
                  }
                  className="w-full bg-[#17181C] border border-[#C9A86A]/25 rounded px-3 py-2 text-sm text-[#F4F1EA] tabular-nums"
                />
              </div>

              <div>
                <label htmlFor="calc-weight" className="block text-xs text-[#9A9AA0] mb-1">
                  Weight (kg)
                </label>
                <input
                  id="calc-weight"
                  type="number"
                  min={35}
                  max={200}
                  value={weightKg}
                  onChange={(e) =>
                    setWeightKg(Math.max(35, Math.min(200, Number(e.target.value) || 70)))
                  }
                  className="w-full bg-[#17181C] border border-[#C9A86A]/25 rounded px-3 py-2 text-sm text-[#F4F1EA] tabular-nums"
                />
              </div>

              <div className="col-span-2">
                <label htmlFor="calc-activity" className="block text-xs text-[#9A9AA0] mb-1">
                  Weekly Activity Level
                </label>
                <select
                  id="calc-activity"
                  value={activityFactor}
                  onChange={(e) => setActivityFactor(Number(e.target.value))}
                  className="w-full bg-[#17181C] border border-[#C9A86A]/25 rounded px-3 py-2 text-sm text-[#F4F1EA]"
                >
                  <option value={1.2}>Sedentary (Desk job, minimal exercise)</option>
                  <option value={1.375}>Lightly Active (1–3 gym days/week)</option>
                  <option value={1.55}>Moderately Active (3–5 gym days/week)</option>
                  <option value={1.725}>Very Active (6–7 intense sessions/week)</option>
                </select>
              </div>

              <div className="col-span-2">
                <span className="block text-xs text-[#9A9AA0] mb-1.5">Calorie Target Mode</span>
                <div className="grid grid-cols-3 gap-1.5 bg-[#17181C] p-1 rounded border border-[#C9A86A]/20">
                  {[
                    { id: 'cut', label: 'Fat Loss' },
                    { id: 'maintain', label: 'Maintain' },
                    { id: 'bulk', label: 'Muscle Gain' },
                  ].map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setCalcGoal(item.id as 'cut' | 'maintain' | 'bulk')}
                      className={`py-1.5 text-xs font-medium rounded-[3px] transition-colors cursor-pointer ${
                        calcGoal === item.id
                          ? 'bg-[#C9A86A] text-[#0B0B0D]'
                          : 'text-[#9A9AA0] hover:text-[#F4F1EA]'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Live Results Readout */}
            <div className="bg-[#17181C] border border-[#C9A86A]/20 rounded p-5 space-y-4">
              <div className="flex items-baseline justify-between border-b border-[#C9A86A]/15 pb-3">
                <div>
                  <p className="text-xs text-[#9A9AA0]">Estimated BMI</p>
                  <p className="text-xs text-[#C9A86A] mt-0.5">{metrics.bmiCategory}</p>
                </div>
                <span className="font-display text-4xl text-[#F4F1EA] tabular-nums">
                  {metrics.bmi}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="bg-[#0B0B0D] p-3 rounded border border-[#C9A86A]/15">
                  <p className="text-[11px] text-[#9A9AA0]">BMR</p>
                  <p className="font-mono text-base font-semibold text-[#F4F1EA] tabular-nums mt-0.5">
                    {metrics.bmr}
                  </p>
                </div>
                <div className="bg-[#0B0B0D] p-3 rounded border border-[#C9A86A]/15">
                  <p className="text-[11px] text-[#9A9AA0]">Target kcal</p>
                  <p className="font-mono text-base font-semibold text-[#C9A86A] tabular-nums mt-0.5">
                    {metrics.targetCalories}
                  </p>
                </div>
                <div className="bg-[#0B0B0D] p-3 rounded border border-[#C9A86A]/15">
                  <p className="text-[11px] text-[#9A9AA0]">Protein (g)</p>
                  <p className="font-mono text-base font-semibold text-[#F4F1EA] tabular-nums mt-0.5">
                    {metrics.proteinGrams}g
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() =>
                  onBookTrainerWithGoal(
                    `Body Assessment (${metrics.targetCalories} kcal target, BMI ${metrics.bmi})`
                  )
                }
                className="w-full py-2.5 text-xs font-semibold border border-[#C9A86A]/50 text-[#F4F1EA] hover:border-[#C9A86A] hover:text-[#C9A86A] rounded transition-colors cursor-pointer"
              >
                Book In-Gym Assessment For These Targets
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
