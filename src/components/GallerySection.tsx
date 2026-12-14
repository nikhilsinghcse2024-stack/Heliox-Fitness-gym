import React, { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Expand, X } from 'lucide-react';
import { BRANCHES, BranchId, GALLERY_ITEMS } from '../data/site';

interface GallerySectionProps {
  activeBranch: BranchId;
}

export const GallerySection: React.FC<GallerySectionProps> = ({ activeBranch }) => {
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const items = useMemo(
    () => GALLERY_ITEMS.filter((item) => item.branch === activeBranch || item.branch === 'both'),
    [activeBranch]
  );

  useEffect(() => {
    if (lightboxIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxIndex(null);
      if (e.key === 'ArrowRight') setLightboxIndex((i) => (i === null ? null : (i + 1) % items.length));
      if (e.key === 'ArrowLeft')
        setLightboxIndex((i) => (i === null ? null : (i - 1 + items.length) % items.length));
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxIndex, items.length]);

  const activeItem = lightboxIndex !== null ? items[lightboxIndex] : null;

  return (
    <section id="gallery" className="py-16 md:py-24 bg-[#17181C] border-b border-[#C9A86A]/15">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-10">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-[#C9A86A] mb-2">
              Club Visuals · {BRANCHES[activeBranch].shortName}
            </p>
            <h2 className="font-display text-4xl sm:text-5xl text-[#F4F1EA] leading-none">
              Inside Heliox Training Spaces
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-[#9A9AA0]">
            Click any image to open full view. Replace preview visuals with live Agra club photography.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {items.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setLightboxIndex(idx)}
              className="group relative aspect-[4/3] overflow-hidden rounded border border-[#C9A86A]/20 bg-[#0B0B0D] text-left cursor-pointer"
              aria-label={`Open ${item.title} in gallery lightbox`}
            >
              <img
                src={item.image}
                alt={item.title}
                loading="lazy"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0B0B0D] via-[#0B0B0D]/25 to-transparent" />
              <div className="absolute top-3 right-3 w-8 h-8 rounded bg-[#0B0B0D]/80 border border-[#C9A86A]/35 flex items-center justify-center text-[#F4F1EA] opacity-80 group-hover:opacity-100">
                <Expand className="w-4 h-4" aria-hidden="true" />
              </div>
              <div className="absolute bottom-3 left-3 right-3">
                <p className="font-display text-xl text-[#F4F1EA] leading-tight">{item.title}</p>
                <p className="text-[11px] text-[#C9A86A] mt-0.5">{item.zone}</p>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Keyboard-Accessible Lightbox */}
      {activeItem && lightboxIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeItem.title}
          className="fixed inset-0 z-50 bg-[#0B0B0D]/95 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setLightboxIndex(null)}
        >
          <div
            className="relative max-w-4xl w-full bg-[#17181C] border border-[#C9A86A]/30 rounded overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-[#C9A86A]/20">
              <div>
                <p className="font-display text-2xl text-[#F4F1EA] leading-none">{activeItem.title}</p>
                <p className="text-xs text-[#9A9AA0] mt-1">{activeItem.zone}</p>
              </div>
              <button
                type="button"
                onClick={() => setLightboxIndex(null)}
                className="p-2 text-[#F4F1EA] hover:text-[#C9A86A] rounded cursor-pointer"
                aria-label="Close lightbox"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="relative bg-[#0B0B0D] flex items-center justify-center max-h-[75vh]">
              <img
                src={activeItem.image}
                alt={activeItem.title}
                referrerPolicy="no-referrer"
                className="max-h-[70vh] w-auto object-contain"
              />
              <button
                type="button"
                onClick={() => setLightboxIndex((lightboxIndex - 1 + items.length) % items.length)}
                className="absolute left-3 p-2.5 bg-[#0B0B0D]/80 border border-[#C9A86A]/40 rounded text-[#F4F1EA] hover:text-[#C9A86A] cursor-pointer"
                aria-label="Previous image"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => setLightboxIndex((lightboxIndex + 1) % items.length)}
                className="absolute right-3 p-2.5 bg-[#0B0B0D]/80 border border-[#C9A86A]/40 rounded text-[#F4F1EA] hover:text-[#C9A86A] cursor-pointer"
                aria-label="Next image"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
