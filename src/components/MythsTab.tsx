import React, { useState } from "react";
import {
  CheckCircle2,
  XCircle,
  HelpCircle,
  Shield,
  Brain,
  Sparkles,
  ChevronDown
} from "lucide-react";

const TAURUS_LOGO_SRC =
  "/assets/aistudio/1000012441_0_68kn_60537bb9.webp";

interface MythItem {
  id: number;
  myth: string;
  reality: string;
  scientificInsight: string;
  tag: string;
}

const MYTHS_DATA: MythItem[] = [
  {
    id: 1,
    tag: "Voluntad y Control",
    myth: "«El hipnotista toma el control total de mi voluntad y puede obligarme a revelar secretos o hacer cosas contra mi moral.»",
    reality: "El sujeto siempre mantiene el control voluntario y la censura ética activa.",
    scientificInsight:
      "Los estudios con resonancia magnética funcional (fMRI) demuestran que la corteza prefrontal dorsolateral y la red de control ejecutivo siguen evaluando la congruencia ética de cualquier sugestión. Si una sugerencia entra en conflicto con tus valores fundamentales, sales del estado o simplemente la ignoras.",
  },
  {
    id: 2,
    tag: "Estado de Consciencia",
    myth: "«La hipnosis es dormir profundamente o caer en un desmayo o coma transitorio.»",
    reality: "La hipnosis es un estado de hiperfoco y concentración despierta, no sueño biológico.",
    scientificInsight:
      "En el electroencefalograma (EEG), el sueño natural muestra ondas delta lentas (0.5–4 Hz). La hipnosis se caracteriza por ondas Alfa (8–12 Hz) y Theta (4–8 Hz), idénticas a las que experimentas cuando estás absorto leyendo una novela apasionante o conduciendo sin pensar.",
  },
  {
    id: 3,
    tag: "El Fenómeno '¡Duérmase!'",
    myth: "«La palabra '¡Duérmase!' es un comando hipnótico que apaga la mente por arte de magia.»",
    reality: "Es un anclaje teatral de inducción rápida por shock en los espectáculos de John Milton.",
    scientificInsight:
      "En el show escénico de John Milton, los participantes pasan varios minutos hiperventilando. Al interrumpir súbitamente el equilibrio postural con un jalón suave de brazo y la orden repentina '¡Duérmase!', el sistema vestibular y sensorial experimenta una breve sobrecarga que relaja el tono muscular. Tauros IA nunca la usa como orden.",
  },
  {
    id: 4,
    tag: "Riesgos Ficticios",
    myth: "«Es posible quedarse atrapado para siempre en el trance hipnótico si el hipnotista se va.»",
    reality: "Es fisiológicamente imposible quedar atrapado en hipnosis.",
    scientificInsight:
      "Como explicó durante décadas Taurus do Brasil, si cesa la estimulación del facilitador, el cerebro automáticamente o bien recupera la vigilia plena en cuestión de minutos, o se desliza hacia un sueño reparador ordinario del cual despiertas por ti mismo.",
  },
  {
    id: 5,
    tag: "Salud y Medicina",
    myth: "«La hipnosis puede curar el cáncer, diabetes o cualquier enfermedad física por sí sola.»",
    reality: "La hipnosis NO es una cura mágica ni sustituye la atención médica o psicológica.",
    scientificInsight:
      "En medicina y odontología se utiliza como coadyuvante complementario para manejo del dolor crónico, relajación preoperatoria o reducción del estrés. Tauros IA no realiza diagnósticos ni promete sanaciones.",
  },
  {
    id: 6,
    tag: "Personalidad",
    myth: "«Solo las personas con mente débil, crédulas o sumisas pueden ser hipnotizadas.»",
    reality: "Las personas con mayor capacidad de concentración e inteligencia focal responden mejor.",
    scientificInsight:
      "La hipnosis requiere cooperación voluntaria activa. Cuanto mayor sea tu capacidad para seguir instrucciones, imaginar escenarios vívidos y mantener la atención sostenida, más profundo y enriquecedor resulta el ejercicio.",
  },
];

export const MythsTab: React.FC = () => {
  const [openId, setOpenId] = useState<number | null>(1);

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="text-center space-y-2 max-w-xl mx-auto">
        <span className="text-xs font-semibold uppercase tracking-wider text-amber-400 px-3 py-1 bg-amber-500/10 rounded-full border border-amber-500/20">
          Divulgación Científica
        </span>
        <h2 className="text-2xl md:text-3xl font-bold text-slate-100 font-['Cinzel',serif]">
          Mitos vs Realidades de la Hipnosis
        </h2>
        <p className="text-xs text-slate-400">
          Despejando los tabúes que el maestro Taurus do Brasil combatió durante más de medio siglo.
        </p>
      </div>

      <div className="space-y-3">
        {MYTHS_DATA.map((item) => {
          const isOpen = openId === item.id;
          return (
            <div
              key={item.id}
              className={`relative rounded-2xl border transition-all overflow-hidden ${
                isOpen
                  ? "bg-slate-900/90 border-amber-500/40 shadow-xl shadow-amber-500/5"
                  : "bg-slate-900/50 border-slate-800 hover:border-slate-700"
              }`}
            >
              <img
                src={TAURUS_LOGO_SRC}
                alt=""
                aria-hidden="true"
                className="pointer-events-none select-none absolute inset-0 w-full h-full object-cover object-center opacity-[0.09]"
              />
              <button
                onClick={() => setOpenId(isOpen ? null : item.id)}
                className="relative z-10 w-full text-left p-5 flex items-center justify-between gap-4"
              >
                <div className="space-y-1.5 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-amber-400 px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/20">
                      {item.tag}
                    </span>
                  </div>
                  <h3 className="font-semibold text-slate-200 text-sm md:text-base flex items-start gap-2">
                    <XCircle className="w-4 h-4 text-rose-400 shrink-0 mt-1" />
                    <span>{item.myth}</span>
                  </h3>
                </div>
                <div
                  className={`w-7 h-7 rounded-xl bg-slate-800 flex items-center justify-center text-slate-400 shrink-0 transition-transform ${
                    isOpen ? "rotate-180 text-amber-400" : ""
                  }`}
                >
                  <ChevronDown className="w-4 h-4" />
                </div>
              </button>

              {isOpen && (
                <div className="relative z-10 px-5 pb-5 pt-1 space-y-4 text-xs border-t border-slate-800/80 animate-in fade-in duration-200">
                  <div className="p-3.5 bg-emerald-950/30 border border-emerald-500/30 rounded-xl flex items-start gap-3">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold text-emerald-200 text-xs">La Realidad:</p>
                      <p className="text-emerald-100/90 text-xs mt-0.5">{item.reality}</p>
                    </div>
                  </div>

                  <div className="p-3.5 bg-slate-950/60 rounded-xl border border-slate-800 space-y-1">
                    <p className="font-semibold text-amber-300 flex items-center gap-1.5 text-xs">
                      <Brain className="w-3.5 h-3.5" />
                      Fundamento Neurocientífico:
                    </p>
                    <p className="text-slate-300 leading-relaxed text-xs">
                      {item.scientificInsight}
                    </p>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
