import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { BRANCHES, BranchId } from '../data/site';

interface HeaderProps {
  activeBranch: BranchId;
  isAdminRoute: boolean;
  onSelectBranch: (branch: BranchId) => void;
  onNavigateHome: () => void;
  onNavigateToSection: (sectionId: string) => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeBranch,
  isAdminRoute,
  onSelectBranch,
  onNavigateHome,
  onNavigateToSection,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems = [
    { id: 'facilities', label: 'Facilities' },
    { id: 'classes', label: 'Classes' },
    { id: 'membership', label: 'Plans' },
    { id: 'tools', label: 'Tools' },
    { id: 'reviews', label: 'Reviews' },
  ];

  const handleNavClick = (id: string) => {
    setMobileMenuOpen(false);
    onNavigateToSection(id);
  };

  return (
    <header className="sticky top-0 z-40 h-12 md:h-16 bg-[#0B0B0D]/90 backdrop-blur-md border-b border-[#C9A86A]/20">
      <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4 lg:gap-8">
        {/* Zone 1: Single-element brand wordmark */}
        <a
          href={BRANCHES[activeBranch].slug}
          onClick={(e) => {
            e.preventDefault();
            onNavigateHome();
          }}
          className="font-display text-2xl md:text-[28px] tracking-wider text-[#F4F1EA] hover:text-[#C9A86A] transition-colors whitespace-nowrap shrink-0"
          aria-label="Heliox Fitness Gym Home"
        >
          HELIOX
        </a>

        {/* Zone 2: Persistent Branch Switcher + Concise Single-Line Links */}
        {!isAdminRoute ? (
          <div className="hidden lg:flex items-center gap-6">
            <div
              className="flex items-center p-0.5 bg-[#17181C] border border-[#C9A86A]/25 rounded"
              role="group"
              aria-label="Select Agra gym branch"
            >
              {(['kamla-nagar', 'khandari'] as BranchId[]).map((id) => {
                const isActive = activeBranch === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => onSelectBranch(id)}
                    aria-pressed={isActive}
                    className={`px-3 py-1 text-xs font-medium rounded-[3px] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive
                        ? 'bg-[#C9A86A] text-[#0B0B0D]'
                        : 'text-[#9A9AA0] hover:text-[#F4F1EA]'
                    }`}
                  >
                    {BRANCHES[id].shortName}
                  </button>
                );
              })}
            </div>

            <nav className="flex items-center gap-5" aria-label="Primary navigation">
              {navItems.map((item) => (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    handleNavClick(item.id);
                  }}
                  className="text-sm font-medium text-[#9A9AA0] hover:text-[#F4F1EA] underline-offset-4 hover:underline transition-colors whitespace-nowrap shrink-0"
                >
                  {item.label}
                </a>
              ))}
            </nav>
          </div>
        ) : (
          <div className="hidden lg:flex items-center">
            <a
              href={BRANCHES[activeBranch].slug}
              onClick={(e) => {
                e.preventDefault();
                onNavigateHome();
              }}
              className="text-sm font-medium text-[#9A9AA0] hover:text-[#F4F1EA] whitespace-nowrap shrink-0"
            >
              Return to Public Site
            </a>
          </div>
        )}

        {/* Zone 3: Mobile branch toggle + Primary CTA */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {!isAdminRoute && (
            <div className="flex lg:hidden items-center p-0.5 bg-[#17181C] border border-[#C9A86A]/25 rounded">
              {(['kamla-nagar', 'khandari'] as BranchId[]).map((id) => {
                const isActive = activeBranch === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => onSelectBranch(id)}
                    aria-pressed={isActive}
                    className={`px-2 py-1 text-[11px] font-medium rounded-[3px] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive
                        ? 'bg-[#C9A86A] text-[#0B0B0D]'
                        : 'text-[#9A9AA0] hover:text-[#F4F1EA]'
                    }`}
                  >
                    {id === 'kamla-nagar' ? 'Kamla Ngr' : 'Khandari'}
                  </button>
                );
              })}
            </div>
          )}

          {!isAdminRoute && (
            <button
              type="button"
              onClick={() => handleNavClick('book-trial')}
              className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-xs font-semibold tracking-wide bg-[#C9A86A] text-[#0B0B0D] rounded hover:bg-[#d8b97e] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Book Free Trial
            </button>
          )}

          {!isAdminRoute && (
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="lg:hidden inline-flex items-center justify-center w-9 h-9 text-[#F4F1EA] hover:text-[#C9A86A] rounded cursor-pointer"
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          )}
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && !isAdminRoute && (
        <div className="lg:hidden bg-[#0B0B0D] border-b border-[#C9A86A]/20 px-4 py-4">
          <nav className="flex flex-col gap-3" aria-label="Mobile navigation">
            {navItems.map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  handleNavClick(item.id);
                }}
                className="py-2 text-base font-medium text-[#F4F1EA] hover:text-[#C9A86A] border-b border-[#17181C]"
              >
                {item.label}
              </a>
            ))}
            <button
              type="button"
              onClick={() => handleNavClick('book-trial')}
              className="mt-2 w-full py-3 text-sm font-semibold bg-[#C9A86A] text-[#0B0B0D] rounded text-center cursor-pointer"
            >
              Book Free Trial
            </button>
          </nav>
        </div>
      )}
    </header>
  );
};
