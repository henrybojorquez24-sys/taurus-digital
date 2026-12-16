import React from "react";
import {
  ExternalLink,
  Sparkles,
  Award,
  Lightbulb,
  Globe,
  BookOpen
} from "lucide-react";

const SXCANERBOOK_TAURUS_URL =
  "https://aistudio.google.com/apps/43f96e21-a83a-4f2c-b3bd-c2ced62e2d74?showPreview=true#taurus-do-brasil";

const TAURUS_LOGO_SRC =
  "/assets/aistudio/1000012441_0_68kn_60537bb9.webp";

export const HistoryWikiTab: React.FC<{ initialQuery?: string }> = () => {
  return (
    <div className="space-y-8 max-w-5xl mx-auto">
      {/* Spotlight: Taurus do Brasil and John Milton's 'Duérmase' explanation */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Card 1: Taurus do Brasil */}
        <div className="bg-gradient-to-br from-slate-900 via-slate-900 to-amber-950/30 border border-amber-500/30 rounded-3xl p-6 md:p-8 shadow-xl relative overflow-hidden">
          <img
            src={TAURUS_LOGO_SRC}
            alt=""
            aria-hidden="true"
            className="pointer-events-none select-none absolute inset-0 w-full h-full object-cover object-center opacity-[0.1]"
          />
          <div className="relative z-10">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 mb-5">
              <Award className="w-6 h-6" />
            </div>
          <span className="text-xs uppercase tracking-wider font-semibold text-amber-400">
            Figura Histórica (1925–2009)
          </span>
          <h3 className="text-2xl font-bold text-slate-100 mt-1 mb-3 font-['Cinzel',serif]">
            Taurus do Brasil
          </h3>
          <p className="text-xs text-amber-200/80 mb-3 font-medium">
            Milton Motta Pellegrinetti • Maestro de la Hipnosis Teatral y Clínica
          </p>
          <div className="space-y-2.5 text-xs text-slate-300 leading-relaxed">
            <p>
              Nacido el 11 de mayo de 1925 en Brasil, Taurus dedicó más de 60 años al estudio divulgativo y experimental de la hipnosis, hipnotizando a más de 800,000 personas en América y Europa.
            </p>
            <p>
              Autor de <strong>35 libros</strong> de hipnología, despojó la hipnosis de supersticiones y dogmas esotéricos, presentándola ante facultades médicas. Es legendaria su demostración de inducción analgésica y hemostasia ante más de 500 médicos colegiados.
            </p>
          </div>
          <div className="mt-5 pt-4 border-t border-slate-800 flex items-center justify-between gap-2 text-[11px] text-amber-400">
            <div className="flex items-center gap-2">
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>Tauros IA se inspira con respeto en su legado bioético y científico.</span>
            </div>
          </div>
          </div>
        </div>

        {/* Card 2: The theatrical expression 'Duérmase' & John Milton */}
        <div className="bg-gradient-to-br from-slate-900 via-slate-900 to-blue-950/30 border border-blue-500/30 rounded-3xl p-6 md:p-8 shadow-xl relative overflow-hidden">
          <img
            src={TAURUS_LOGO_SRC}
            alt=""
            aria-hidden="true"
            className="pointer-events-none select-none absolute inset-0 w-full h-full object-cover object-center opacity-[0.1]"
          />
          <div className="relative z-10">
            <div className="w-12 h-12 rounded-2xl bg-blue-500/10 border border-blue-500/30 flex items-center justify-center text-blue-400 mb-5">
              <Lightbulb className="w-6 h-6" />
            </div>
          <span className="text-xs uppercase tracking-wider font-semibold text-blue-400">
            Análisis Teatral vs Científico
          </span>
          <h3 className="text-2xl font-bold text-slate-100 mt-1 mb-3 font-['Cinzel',serif]">
            El Grito de «¡Duérmase!»
          </h3>
          <p className="text-xs text-blue-200/80 mb-3 font-medium">
            John Milton ("El Caballero de la Hipnosis") y la hipnosis sincrónica
          </p>
          <div className="space-y-2.5 text-xs text-slate-300 leading-relaxed">
            <p>
              John Milton, hijo de Taurus do Brasil, popularizó en escenarios internacionales su famoso grito: <strong className="text-blue-300">"¡DUÉRMASE!"</strong>.
            </p>
            <p>
              <strong>La explicación científica:</strong> En el escenario, los voluntarios participan previamente en ejercicios intensos de hiperventilación guiada (técnica de respiración que altera los niveles de dióxido de carbono en sangre y propicia un ligero aturdimiento físico). En ese instante de sobrecarga sensorial, un estímulo verbal súbito y rotundo actúa como <em>inducción de shock</em>.
            </p>
            <p className="text-amber-300/90 bg-amber-500/10 p-2.5 rounded-xl border border-amber-500/20">
              <strong>Regla de Tauros IA:</strong> La palabra "duérmase" se explica solo como técnica histórica de espectáculo, <em>nunca como orden imperativa</em> para los usuarios.
            </p>
          </div>
          </div>
        </div>
      </div>

      {/* sxcanerbook GIA Reference Section (Brief Summary + External Link) */}
      <div className="relative overflow-hidden bg-slate-900/80 border border-slate-800 rounded-3xl p-6 md:p-8 shadow-xl space-y-5">
        <img
          src={TAURUS_LOGO_SRC}
          alt=""
          aria-hidden="true"
          className="pointer-events-none select-none absolute inset-0 w-full h-full object-cover object-center opacity-[0.09]"
        />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800/80 pb-5">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-amber-400 uppercase tracking-wider">
              <Globe className="w-4 h-4" />
              <span>Archivo y Fuente Oficial: sxcanerbook GIA</span>
            </div>
            <h4 className="text-xl font-bold text-slate-100 mt-1 font-['Cinzel',serif]">
              Resumen Biográfico de Taurus do Brasil
            </h4>
          </div>

          <a
            href={SXCANERBOOK_TAURUS_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl text-xs flex items-center gap-2 transition-all shadow-md shrink-0"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Ver artículo completo en sxcanerbook GIA</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>

        <div className="relative z-10 text-xs md:text-sm text-slate-300 leading-relaxed bg-slate-950/75 p-5 rounded-2xl border border-slate-800/80 space-y-3">
          <p>
            <strong className="text-amber-300">Milton Motta Pellegrinetti (1925–2009)</strong>, conocido mundialmente como{" "}
            <strong className="text-slate-100">Taurus do Brasil</strong>, fue un referente histórico de la{" "}
            <strong className="text-slate-100">hipnosis teatral y clínica</strong>. A lo largo de más de seis décadas de trayectoria, escribió{" "}
            <strong className="text-slate-100">35 libros</strong> dedicados a explicar la hipnosis desde una perspectiva racional, educativa y libre de supersticiones.
          </p>
          <p>
            Su trabajo incluyó recordadas <strong className="text-slate-100">demostraciones</strong> ante médicos, universidades y teatros —como pruebas de analgesia y control fisiológico frente a más de 500 especialistas—, consolidando un <strong className="text-slate-100">legado</strong> centrado en la ética, el consentimiento y la divulgación seria que continúa inspirando a nuevas generaciones.
          </p>
          <p className="text-amber-200/90 text-xs pt-1">
            Para consultar la biografía extensa, referencias y contexto documental completo, visita el registro dedicado en{" "}
            <a
              href={SXCANERBOOK_TAURUS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="text-amber-400 hover:text-amber-300 underline underline-offset-2 font-semibold inline-flex items-center gap-1"
            >
              <span>sxcanerbook GIA</span>
              <ExternalLink className="w-3 h-3" />
            </a>
            .
          </p>
        </div>

        <div className="relative z-10 text-[11px] text-slate-400 pt-1 flex flex-wrap items-center justify-between gap-2">
          <span>
            Fuente documental:{" "}
            <a
              href={SXCANERBOOK_TAURUS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="text-amber-400 hover:text-amber-300 underline underline-offset-2 inline-flex items-center gap-1"
            >
              <span>sxcanerbook GIA — Taurus do Brasil</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </span>
        </div>
      </div>
    </div>
  );
};
