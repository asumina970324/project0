import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, ArrowRight } from 'lucide-react';
import { NewsSlide } from '../types';

interface NewsCarouselProps {
  slides: NewsSlide[];
  onSlideAction: (slide: NewsSlide) => void;
}

export const NewsCarousel: React.FC<NewsCarouselProps> = ({ slides, onSlideAction }) => {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const safeIndex = slides.length > 0 ? index % slides.length : 0;

  useEffect(() => {
    if (slides.length <= 1 || paused) return;
    const id = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % slides.length);
    }, 6000);
    return () => window.clearInterval(id);
  }, [slides.length, paused]);

  if (slides.length === 0) return null;

  const prev = () => setIndex((safeIndex - 1 + slides.length) % slides.length);
  const next = () => setIndex((safeIndex + 1) % slides.length);

  return (
    <section
      aria-label="Tin tức và sự kiện nổi bật"
      className="relative rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-sm"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div
        className="flex transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
        style={{ transform: `translateX(-${safeIndex * 100}%)` }}
      >
        {slides.map((slide) => {
          const isLandscapeSplash = slide.imageUrl.includes('aurelle_vesdinagg');
          return (
            <div
              key={slide.id}
              className="w-full shrink-0 grid grid-cols-1 lg:grid-cols-12 items-stretch min-h-[380px] lg:min-h-[430px]"
            >
              {/* Left Editorial Copy */}
              <div className="lg:col-span-5 p-7 md:p-10 flex flex-col justify-between bg-slate-950 text-white">
                <div>
                  <div className="flex items-center gap-2 text-xs text-amber-300 font-medium">
                    <span>{slide.kicker}</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-slate-400">{slide.dateLabel}</span>
                  </div>
                  <h2 className="font-display text-3xl md:text-4xl font-bold text-white mt-3 leading-tight text-balance">
                    {slide.title}
                  </h2>
                  <p className="text-sm md:text-base text-slate-300 mt-4 leading-relaxed max-w-md">
                    {slide.subtitle}
                  </p>
                </div>

                <div className="mt-8 flex items-center gap-4">
                  <button
                    type="button"
                    onClick={() => onSlideAction(slide)}
                    className="inline-flex items-center gap-2 rounded-lg bg-amber-400 hover:bg-amber-300 px-5 py-2.5 text-sm font-semibold text-slate-950 transition-colors whitespace-nowrap shrink-0"
                  >
                    <span>{slide.actionLabel}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Right Visual Stage */}
              <div
                className={`lg:col-span-7 relative flex items-center justify-center overflow-hidden ${
                  isLandscapeSplash ? 'bg-slate-900' : 'bg-white'
                }`}
              >
                <img
                  src={slide.imageUrl}
                  alt={slide.title}
                  referrerPolicy="no-referrer"
                  className={
                    isLandscapeSplash
                      ? 'w-full h-full max-h-[430px] object-cover'
                      : 'w-full h-full max-h-[430px] object-contain p-4 bg-white'
                  }
                />
                {!isLandscapeSplash && (
                  <div className="pointer-events-none absolute inset-y-0 left-0 w-10 bg-gradient-to-r from-slate-950/15 to-transparent" />
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Carousel Controls */}
      {slides.length > 1 && (
        <>
          <div className="absolute bottom-4 right-5 flex items-center gap-2 z-10">
            <button
              type="button"
              onClick={prev}
              aria-label="Tin trước"
              className="w-10 h-10 rounded-full bg-slate-900/80 hover:bg-slate-900 text-white border border-white/15 flex items-center justify-center transition-colors"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={next}
              aria-label="Tin tiếp theo"
              className="w-10 h-10 rounded-full bg-slate-900/80 hover:bg-slate-900 text-white border border-white/15 flex items-center justify-center transition-colors"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>

          <div className="absolute bottom-5 left-5 md:left-10 flex items-center gap-2 z-10 rounded-full bg-slate-900/75 px-3 py-1.5 lg:bg-transparent lg:p-0">
            {slides.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setIndex(idx)}
                aria-label={`Chuyển đến tin ${idx + 1}: ${s.title}`}
                className={`h-2 rounded-full transition-all ${
                  idx === safeIndex
                    ? 'w-8 bg-amber-400'
                    : 'w-2 bg-white/45 hover:bg-white/75'
                }`}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
};
