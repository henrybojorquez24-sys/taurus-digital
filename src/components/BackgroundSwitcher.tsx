import React, { useEffect, useRef, useState } from "react";
import { Check, ChevronRight, Layers, RotateCcw, X } from "lucide-react";

import bgNebulaMatrix from "../assets/images/bg_nebula_matrix_tactical_1797426559489.jpg";
import bgHypnosisAqua from "../assets/images/bg_hypnosis_aqua_waves_1797426561940.jpg";
import bgMatrixAiStar from "../assets/images/bg_matrix_ai_star_blue_1797426562800.jpg";
import bgCyberspaceCity from "../assets/images/bg_cyberspace_city_cyan_mist_1797426560919.jpg";
import bgLaInferno from "../assets/images/bg_la_inferno_neon_flames_1797426563706.jpg";

export type BackdropId =
  | "original"
  | "nebula-matrix-codm"
  | "hypnosis-aqua-waves"
  | "matrix-ai-star-blue"
  | "cyberspace-city-cyan"
  | "la-inferno-flames";

export interface BackdropOption {
  id: BackdropId;
  shortLabel: string;
  title: string;
  description: string;
  imageSrc?: string;
  fallbackGradient: string;
  accentColor: string;
}

export const BACKDROP_OPTIONS: BackdropOption[] = [
  {
    id: "original",
    shortLabel: "Cromo Neón",
    title: "Original · Cromo Neón",
    description: "Fondo oscuro original de TAURUS IA DIGITAL.",
    fallbackGradient: "radial-gradient(circle at 50% 0%, #1e1b4b 0%, #090d16 50%, #030712 100%)",
    accentColor: "#38bdf8",
  },
  {
    id: "nebula-matrix-codm",
    shortLabel: "Nebulosa Matrix",
    title: "1. Nebulosa Matrix & Táctico",
    description: "Nebulosa espacial, lluvia Matrix y emblemas tácticos estilo Call of Duty Mobile.",
    imageSrc: bgNebulaMatrix,
    fallbackGradient:
      "radial-gradient(circle at 25% 25%, rgba(16, 185, 129, 0.28), transparent 55%), linear-gradient(180deg, #020b09 0%, #05080d 100%)",
    accentColor: "#00ffcc",
  },
  {
    id: "hypnosis-aqua-waves",
    shortLabel: "Hipnosis Agua",
    title: "2. Hipnosis & Ondas Cerebrales",
    description: "Círculos concéntricos tipo hipnosis con ondas cerebrales en color agua neón.",
    imageSrc: bgHypnosisAqua,
    fallbackGradient:
      "radial-gradient(circle at 50% 50%, rgba(0, 255, 204, 0.25), rgba(0, 229, 255, 0.12) 45%, #030912 100%)",
    accentColor: "#00e5ff",
  },
  {
    id: "matrix-ai-star-blue",
    shortLabel: "Matrix Estrella IA",
    title: "3. Matrix Estrella IA Azul",
    description: "Códigos Matrix con estrellas de IA azul neón y aura metálica cromada.",
    imageSrc: bgMatrixAiStar,
    fallbackGradient:
      "radial-gradient(circle at 50% 35%, rgba(59, 130, 246, 0.32), transparent 60%), linear-gradient(180deg, #020817 0%, #040b1a 100%)",
    accentColor: "#3b82f6",
  },
  {
    id: "cyberspace-city-cyan",
    shortLabel: "Ciberciudad Cian",
    title: "4. Universo Ciberespacio",
    description: "Universo ciberespacial y ciudad futurista lejana con neblina verde cian.",
    imageSrc: bgCyberspaceCity,
    fallbackGradient:
      "radial-gradient(circle at 50% 60%, rgba(20, 184, 166, 0.28), transparent 60%), linear-gradient(180deg, #030712 0%, #041517 100%)",
    accentColor: "#2dd4bf",
  },
  {
    id: "la-inferno-flames",
    shortLabel: "LA Infierno",
    title: "5. Los Ángeles · Infierno Neón",
    description: "Ciudad estilo Los Ángeles con llamas neón rojo, naranja y amarillo.",
    imageSrc: bgLaInferno,
    fallbackGradient:
      "radial-gradient(circle at 50% 80%, rgba(239, 68, 68, 0.32), rgba(249, 115, 22, 0.18) 45%, #0c0506 100%)",
    accentColor: "#fb923c",
  },
];

export const BACKDROP_STORAGE_KEY = "tauros_ia_backdrop_v1";

export function loadSavedBackdrop(): BackdropId {
  if (typeof window === "undefined") return "original";
  const saved = window.localStorage.getItem(BACKDROP_STORAGE_KEY) as BackdropId | null;
  if (saved && BACKDROP_OPTIONS.some((o) => o.id === saved)) {
    return saved;
  }
  return "original";
}

interface BackgroundBackdropLayerProps {
  activeId: BackdropId;
}

export const BackgroundBackdropLayer: React.FC<BackgroundBackdropLayerProps> = ({ activeId }) => {
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const option = BACKDROP_OPTIONS.find((o) => o.id === activeId) || BACKDROP_OPTIONS[0];

  if (option.id === "original") {
    return null;
  }

  const imageFailed = failedImages[option.id];

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none overflow-hidden transition-opacity duration-300"
      style={{ background: option.fallbackGradient }}
    >
      {option.imageSrc && !imageFailed && (
        <img
          src={option.imageSrc}
          alt={option.title}
          referrerPolicy="no-referrer"
          onError={() => setFailedImages((prev) => ({ ...prev, [option.id]: true }))}
          className="w-full h-full object-cover object-center opacity-75 scale-[1.02]"
        />
      )}
      {/* Measured contrast scrim so all foreground cards, Markdown text, and 128-bit panels maintain >=4.5:1 legibility */}
      <div className="absolute inset-0 bg-gradient-to-b from-slate-950/70 via-slate-950/55 to-slate-950/80 backdrop-blur-[1px]" />
    </div>
  );
};

interface BackgroundSwitcherButtonProps {
  activeId: BackdropId;
  onSelect: (id: BackdropId) => void;
}

export const BackgroundSwitcherButton: React.FC<BackgroundSwitcherButtonProps> = ({
  activeId,
  onSelect,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const activeOption = BACKDROP_OPTIONS.find((o) => o.id === activeId) || BACKDROP_OPTIONS[0];

  useEffect(() => {
    if (!isOpen) return;

    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsOpen(false);
    };

    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, [isOpen]);

  const handleCycleNext = () => {
    const idx = BACKDROP_OPTIONS.findIndex((o) => o.id === activeId);
    const nextIdx = (idx + 1) % BACKDROP_OPTIONS.length;
    onSelect(BACKDROP_OPTIONS[nextIdx].id);
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        title="Cambiar fondo visual de la plataforma"
        className={`px-3 py-1.5 rounded-xl border text-xs flex items-center gap-1.5 transition-all whitespace-nowrap shrink-0 ${
          activeId !== "original"
            ? "bg-[#05080d]/90 text-[#00ffcc] border-[#00ffcc]/45 shadow-md shadow-[#00ffcc]/10"
            : "bg-slate-900/80 hover:bg-slate-800 text-slate-300 border-white/10 hover:border-[#00ffcc]/40"
        }`}
      >
        <Layers className="w-3.5 h-3.5 shrink-0" style={{ color: activeOption.accentColor }} />
        <span className="hidden sm:inline">Fondos</span>
        <span className="text-[10px] font-['JetBrains_Mono',monospace] opacity-80">
          {activeId === "original" ? "5" : activeOption.shortLabel}
        </span>
      </button>

      {isOpen && (
        <div
          role="listbox"
          aria-label="Selector de fondos visuales"
          className="absolute right-0 mt-2 w-[320px] sm:w-[370px] rounded-2xl bg-[#05080d]/95 border border-[#00ffcc]/30 shadow-2xl shadow-black/80 backdrop-blur-xl z-50 overflow-hidden"
        >
          <div className="px-4 py-3 border-b border-white/[0.08] flex items-center justify-between gap-2 bg-white/[0.02]">
            <div>
              <h3 className="text-xs font-semibold text-white">Fondos Visuales</h3>
              <p className="text-[11px] text-white/50">Elige un ambiente visual o alterna rápido</p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={handleCycleNext}
                className="px-2.5 py-1 rounded-lg bg-[#00ffcc]/15 hover:bg-[#00ffcc]/25 text-[#00ffcc] border border-[#00ffcc]/30 text-[11px] flex items-center gap-1 whitespace-nowrap"
                title="Pasar al siguiente fondo"
              >
                <span>Siguiente</span>
                <ChevronRight className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1 text-white/50 hover:text-white rounded-lg hover:bg-white/[0.06]"
                aria-label="Cerrar selector de fondos"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="p-2.5 space-y-1.5 max-h-[65vh] overflow-y-auto">
            {BACKDROP_OPTIONS.map((option) => {
              const isSelected = option.id === activeId;
              return (
                <button
                  key={option.id}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => {
                    onSelect(option.id);
                    setIsOpen(false);
                  }}
                  className={`w-full text-left p-2 rounded-xl border flex items-center gap-3 transition-colors ${
                    isSelected
                      ? "bg-[#00ffcc]/10 border-[#00ffcc]/45 text-white"
                      : "bg-white/[0.02] hover:bg-white/[0.06] border-white/[0.06] text-slate-200"
                  }`}
                >
                  <div
                    className="w-16 h-10 rounded-lg overflow-hidden border border-white/15 shrink-0 flex items-center justify-center relative"
                    style={{ background: option.fallbackGradient }}
                  >
                    {option.imageSrc ? (
                      <img
                        src={option.imageSrc}
                        alt={option.shortLabel}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <RotateCcw className="w-3.5 h-3.5 text-sky-400" />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold truncate">{option.title}</span>
                      {isSelected && <Check className="w-3.5 h-3.5 text-[#00ffcc] shrink-0" />}
                    </div>
                    <p className="text-[11px] text-white/55 line-clamp-2 mt-0.5 leading-snug">
                      {option.description}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
