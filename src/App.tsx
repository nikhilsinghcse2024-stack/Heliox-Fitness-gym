import { useCallback, useEffect, useState } from 'react';
import { MotionConfig } from 'motion/react';
import {
  BRANCHES,
  BranchId,
  DEFAULT_OVERRIDES,
  SiteContentOverrides,
} from './data/site';
import { trackEvent } from './lib/analytics';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { WhyHelioxSection } from './components/WhyHelioxSection';
import { FacilitiesSection } from './components/FacilitiesSection';
import { ClassesTimetableSection } from './components/ClassesTimetableSection';
import { TrainersAndMembershipSection } from './components/TrainersAndMembershipSection';
import { GallerySection } from './components/GallerySection';
import { ReviewsSection } from './components/ReviewsSection';
import { SmartToolsSection } from './components/SmartToolsSection';
import { BookingAndFooterSection } from './components/BookingAndFooterSection';
import { AdminPortal } from './components/AdminPortal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { safeJsonFetch } from './lib/api';

function resolveRouteState(): { branch: BranchId; isAdmin: boolean; showPicker: boolean } {
  const path = window.location.pathname.toLowerCase().replace(/\/+$/, '') || '/';
  if (path === '/admin') {
    const saved = localStorage.getItem('heliox_branch');
    return {
      branch: saved === 'khandari' ? 'khandari' : 'kamla-nagar',
      isAdmin: true,
      showPicker: false,
    };
  }
  if (path === '/khandari') {
    return { branch: 'khandari', isAdmin: false, showPicker: false };
  }
  if (path === '/kamla-nagar') {
    return { branch: 'kamla-nagar', isAdmin: false, showPicker: false };
  }

  const saved = localStorage.getItem('heliox_branch');
  if (saved === 'kamla-nagar' || saved === 'khandari') {
    return { branch: saved, isAdmin: false, showPicker: false };
  }

  return { branch: 'kamla-nagar', isAdmin: false, showPicker: true };
}

export default function App() {
  const initial = resolveRouteState();
  const [activeBranch, setActiveBranch] = useState<BranchId>(initial.branch);
  const [isAdminRoute, setIsAdminRoute] = useState<boolean>(initial.isAdmin);
  const [showFirstVisitPicker, setShowFirstVisitPicker] = useState<boolean>(initial.showPicker);
  const [overrides, setOverrides] = useState<SiteContentOverrides>(DEFAULT_OVERRIDES);
  const [prefilledGoal, setPrefilledGoal] = useState<string | undefined>(undefined);

  useEffect(() => {
    safeJsonFetch<SiteContentOverrides>('/api/content')
      .then((res) => {
        if (res.ok && res.data) setOverrides(res.data);
      })
      .catch(() => {
        // Keep defaults on static hosting or transient network error
      });
  }, []);

  useEffect(() => {
    const onPopState = () => {
      const next = resolveRouteState();
      setActiveBranch(next.branch);
      setIsAdminRoute(next.isAdmin);
      setShowFirstVisitPicker(next.showPicker);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Sync SEO title and meta description dynamically with route/branch
  useEffect(() => {
    if (isAdminRoute) {
      document.title = 'Admin Portal | Heliox Fitness Gym Agra';
      return;
    }
    const b = BRANCHES[activeBranch];
    document.title = `${b.name} | Free Trial & Memberships`;
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) {
      metaDesc.setAttribute(
        'content',
        `${b.name} (${b.address}). ${b.timingsDisplay}. Call ${b.phoneDisplay} or book a Free Trial online.`
      );
    }
  }, [activeBranch, isAdminRoute]);

  const handleSelectBranch = useCallback((branch: BranchId) => {
    setActiveBranch(branch);
    setIsAdminRoute(false);
    setShowFirstVisitPicker(false);
    localStorage.setItem('heliox_branch', branch);
    window.history.pushState({}, '', BRANCHES[branch].slug);
    trackEvent('branch_selected', { branch });
  }, []);

  const handleScrollToSection = useCallback(
    (sectionId: string) => {
      if (isAdminRoute) {
        setIsAdminRoute(false);
        window.history.pushState({}, '', BRANCHES[activeBranch].slug);
      }
      setTimeout(() => {
        const el = document.getElementById(sectionId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth' });
        }
      }, 40);
    },
    [activeBranch, isAdminRoute]
  );

  const handleBookWithGoal = useCallback(
    (goalText?: string, branchOverride?: BranchId) => {
      if (branchOverride) {
        handleSelectBranch(branchOverride);
      }
      if (goalText) {
        setPrefilledGoal(goalText);
      }
      handleScrollToSection('book-trial');
    },
    [handleSelectBranch, handleScrollToSection]
  );

  const handleOpenAdmin = useCallback(() => {
    setIsAdminRoute(true);
    window.history.pushState({}, '', '/admin');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleExitAdmin = useCallback(() => {
    setIsAdminRoute(false);
    window.history.pushState({}, '', BRANCHES[activeBranch].slug);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [activeBranch]);

  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <div className="min-h-screen bg-[#0B0B0D] text-[#F4F1EA] flex flex-col">
        {!isAdminRoute && (
          <div className="bg-[#C9A86A] text-[#0B0B0D] border-b border-[#0B0B0D]/15">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
              <p className="font-medium leading-snug">
                <span className="font-semibold">1-Day Complimentary Day Pass</span>
                <span className="hidden sm:inline">
                  {' '}
                  · Experience {BRANCHES[activeBranch].shortName} equipment, floor coaching &amp; trial tour free.
                </span>
              </p>
              <button
                type="button"
                onClick={() => {
                  trackEvent('top_strip_day_pass_click', { branch: activeBranch });
                  handleBookWithGoal('1-Day Complimentary Day Pass');
                }}
                className="px-3 py-1 text-[11px] font-semibold bg-[#0B0B0D] text-[#F4F1EA] rounded hover:bg-[#17181C] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Book 1-Day Pass
              </button>
            </div>
          </div>
        )}

        <Header
          activeBranch={activeBranch}
          isAdminRoute={isAdminRoute}
          onSelectBranch={handleSelectBranch}
          onNavigateHome={() => {
            setIsAdminRoute(false);
            window.history.pushState({}, '', BRANCHES[activeBranch].slug);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onNavigateToSection={handleScrollToSection}
        />

        {isAdminRoute ? (
          <AdminPortal
            overrides={overrides}
            onOverridesSaved={setOverrides}
            onExitAdmin={handleExitAdmin}
          />
        ) : (
          <main className="flex-1">
            <HeroSection
              activeBranch={activeBranch}
              showFirstVisitPicker={showFirstVisitPicker}
              overrides={overrides}
              onSelectBranch={handleSelectBranch}
              onBookTrial={() => handleBookWithGoal()}
            />

            <WhyHelioxSection
              activeBranch={activeBranch}
              overrides={overrides}
              onSelectBranch={handleSelectBranch}
              onBookTrial={(b) => handleBookWithGoal(undefined, b)}
            />

            <FacilitiesSection
              activeBranch={activeBranch}
              onBookTrial={() => handleBookWithGoal()}
            />

            <ClassesTimetableSection
              activeBranch={activeBranch}
              onBookSlot={(slotLabel) => handleBookWithGoal(slotLabel)}
            />

            <TrainersAndMembershipSection
              activeBranch={activeBranch}
              overrides={overrides}
              onBookTrial={(planLabel) => handleBookWithGoal(planLabel)}
            />

            <GallerySection activeBranch={activeBranch} />

            <ReviewsSection activeBranch={activeBranch} />

            <SmartToolsSection
              activeBranch={activeBranch}
              onBookTrainerWithGoal={(goalLabel) => handleBookWithGoal(goalLabel)}
            />

            <BookingAndFooterSection
              activeBranch={activeBranch}
              overrides={overrides}
              prefilledGoal={prefilledGoal}
              onSelectBranch={handleSelectBranch}
              onOpenAdmin={handleOpenAdmin}
            />
          </main>
        )}
        </div>
      </MotionConfig>
    </ErrorBoundary>
  );
}
