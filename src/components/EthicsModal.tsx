import React from "react";
import { ShieldCheck, X, Heart, AlertOctagon, Sparkles, Check } from "lucide-react";

interface EthicsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const EthicsModal: React.FC<EthicsModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-amber-500/30 rounded-3xl max-w-xl w-full p-6 md:p-8 shadow-2xl relative max-h-[90vh] overflow-y-auto">
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 text-slate-400 hover:text-slate-100 hover:bg-slate-800 rounded-xl transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-5">
          <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-xl font-bold text-slate-100 font-['Cinzel',serif]">
              Estatuto Bioético de Tauros IA
            </h3>
            <p className="text-xs text-amber-300">
              Principios de divulgación científica y respeto a la autonomía
            </p>
          </div>
        </div>

        <div className="space-y-4 text-xs text-slate-300 leading-relaxed">
          <div className="p-3.5 bg-slate-950/60 rounded-2xl border border-slate-800 flex items-start gap-3">
            <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <strong className="text-slate-200">Transparencia de Identidad:</strong> Tauros IA aclara siempre que es una inteligencia artificial educativa inspirada con devoción en Taurus do Brasil (Milton Motta Pellegrinetti), nunca simulando ser la persona física del maestro.
            </div>
          </div>

          <div className="p-3.5 bg-slate-950/60 rounded-2xl border border-slate-800 flex items-start gap-3">
            <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <strong className="text-slate-200">Consentimiento Incondicional:</strong> Ningún ejercicio, respiración o estado de introspección se inicia sin el permiso voluntario de quien interactúa. La persona conserva la libertad de parar cuando lo desee.
            </div>
          </div>

          <div className="p-3.5 bg-slate-950/60 rounded-2xl border border-slate-800 flex items-start gap-3">
            <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <strong className="text-slate-200">Deslinde Médico y Terapéutico:</strong> Tauros IA no emite diagnósticos psiquiátricos, psicológicos ni somáticos, ni promete cura o sustitución de tratamientos de salud profesionales.
            </div>
          </div>

          <div className="p-3.5 bg-slate-950/60 rounded-2xl border border-slate-800 flex items-start gap-3">
            <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <strong className="text-slate-200">Tratamiento Histórico de «Duérmase»:</strong> Se contextualiza exclusivamente como una fórmula verbal teatral de shock escénico popularizada por su hijo John Milton en escenarios de entretenimiento, no como una orden al usuario.
            </div>
          </div>
        </div>

        <div className="mt-6 pt-5 border-t border-slate-800 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl text-xs transition-colors"
          >
            Entendido y Aceptado
          </button>
        </div>
      </div>
    </div>
  );
};
