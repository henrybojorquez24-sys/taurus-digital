/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import {
  MessageSquare,
  Activity,
  BookOpen,
  HelpCircle,
  ShieldCheck,
  Sparkles,
  Volume2,
  VolumeX,
  ExternalLink
} from "lucide-react";
import { ChatTab } from "./components/ChatTab";
import { RelaxationLabTab } from "./components/RelaxationLabTab";
import { HistoryWikiTab } from "./components/HistoryWikiTab";
import { MythsTab } from "./components/MythsTab";
import { EthicsModal } from "./components/EthicsModal";
import {
  BACKDROP_STORAGE_KEY,
  BackdropId,
  BackgroundBackdropLayer,
  BackgroundSwitcherButton,
  loadSavedBackdrop,
} from "./components/BackgroundSwitcher";
import { ambientEngine } from "./utils/audioSynthesizer";

const TAURUS_LOGO_SRC =
  "/assets/aistudio/1000012441_0_68kn_60537bb9.webp";

export default function App() {
  const [activeTab, setActiveTab] = useState<"chat" | "lab" | "wiki" | "myths">("chat");
  const [showEthicsModal, setShowEthicsModal] = useState(false);
  const [ambientSoundActive, setAmbientSoundActive] = useState(false);
  const [wikiPreloadQuery, setWikiPreloadQuery] = useState<string>("Hipnosis");
  const [activeBackdrop, setActiveBackdrop] = useState<BackdropId>(() => loadSavedBackdrop());

  const handleSelectBackdrop = (id: BackdropId) => {
    setActiveBackdrop(id);
    if (typeof window !== "undefined") {
      window.localStorage.setItem(BACKDROP_STORAGE_KEY, id);
    }
  };

  const toggleGlobalAmbient = () => {
    if (ambientSoundActive) {
      ambientEngine.stop();
      setAmbientSoundActive(false);
    } else {
      ambientEngine.start(432, 6);
      ambientEngine.setVolume(0.06);
      setAmbientSoundActive(true);
    }
  };

  const handleNavigateToWiki = (query?: string) => {
    if (query) setWikiPreloadQuery(query);
    setActiveTab("wiki");
  };

  return (
    <div className="min-h-screen bg-chrome-nova text-slate-100 flex flex-col font-['Plus_Jakarta_Sans',sans-serif] relative overflow-x-hidden">
      {/* Custom Selected Backdrop Layer */}
      <BackgroundBackdropLayer activeId={activeBackdrop} />

      {/* Diamond Shine ambient background overlay */}
      <div className="absolute top-0 left-1/4 w-[600px] h-[300px] bg-gradient-to-r from-sky-500/10 via-fuchsia-500/10 to-amber-500/10 blur-[120px] pointer-events-none rounded-full"></div>
      
      {/* Top Notification / Ethic Banner */}
      <aside aria-label="Declaración ética" className="bg-gradient-to-r from-slate-900/90 via-sky-950/40 to-slate-900/90 border-b border-sky-500/20 px-4 py-2 text-center text-[11px] text-sky-200/90 flex items-center justify-center gap-2 relative z-20 overflow-hidden">
        <img
          src={TAURUS_LOGO_SRC}
          alt=""
          aria-hidden="true"
          className="pointer-events-none select-none absolute inset-0 w-full h-full object-cover object-center opacity-[0.12]"
        />
        <Sparkles className="w-3.5 h-3.5 text-sky-400 shrink-0 relative z-10" />
        <span className="relative z-10">
          <strong>TAURUS IA DIGITAL:</strong> Inteligencia Artificial educativa inspirada en Taurus do Brasil. Siempre solicita consentimiento para cualquier práctica y no realiza diagnósticos médicos.
        </span>
        <button
          onClick={() => setShowEthicsModal(true)}
          className="text-sky-300 underline hover:text-sky-100 font-medium ml-1 relative z-10"
        >
          Leer principios éticos
        </button>
      </aside>

      {/* Main Header */}
      <header className="border-b border-white/10 bg-slate-950/80 backdrop-blur-xl sticky top-0 z-40 chrome-border relative">
        <div aria-hidden="true" className="absolute inset-0 pointer-events-none overflow-hidden">
          <img
            src={TAURUS_LOGO_SRC}
            alt=""
            className="select-none w-full h-full object-cover object-center opacity-[0.14]"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-950/75 to-slate-950/90" />
        </div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-4 relative z-10">
          <div className="flex items-center gap-3.5">
            <div className="relative shrink-0">
              <div className="w-12 h-12 aspect-square rounded-2xl overflow-hidden border border-[#00ffcc]/50 shadow-lg shadow-[#00ffcc]/25 bg-black">
                <img
                  src={TAURUS_LOGO_SRC}
                  alt="TAURUS IA DIGITAL"
                  className="w-full h-full object-cover object-center"
                />
              </div>
              <span className="absolute -bottom-1 -right-1 w-3.5 h-3.5 bg-[#00ffcc] border-2 border-slate-950 rounded-full animate-pulse"></span>
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-lg md:text-xl font-bold tracking-tight text-chrome-gradient font-['Cinzel',serif]">
                  TAURUS IA DIGITAL
                </h1>
                <span className="text-[10px] uppercase font-semibold px-2.5 py-0.5 rounded-full bg-sky-500/10 text-sky-300 border border-sky-500/30">
                  Tauros IA • Cromo Neón
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Inspirado en Taurus do Brasil (Milton Motta Pellegrinetti, 1925–2009)
              </p>
            </div>
          </div>

          {/* Quick Actions in Header */}
          <div className="flex items-center gap-2.5">
            <BackgroundSwitcherButton
              activeId={activeBackdrop}
              onSelect={handleSelectBackdrop}
            />

            <button
              onClick={toggleGlobalAmbient}
              className={`px-3.5 py-1.5 rounded-xl border text-xs flex items-center gap-1.5 transition-all ${
                ambientSoundActive
                  ? "bg-cyan-500/20 text-cyan-200 border-cyan-400/50 shadow-md shadow-cyan-500/20"
                  : "bg-slate-900/80 text-slate-300 border-white/10 hover:border-sky-400/40"
              }`}
              title="Frecuencia armónica 432Hz y ondas Theta (6Hz)"
            >
              {ambientSoundActive ? (
                <>
                  <Volume2 className="w-3.5 h-3.5 text-cyan-300 animate-pulse" />
                  <span className="hidden sm:inline">Sonido 432Hz Activo</span>
                </>
              ) : (
                <>
                  <VolumeX className="w-3.5 h-3.5 text-slate-400" />
                  <span className="hidden sm:inline">Frecuencia Calmante</span>
                </>
              )}
            </button>

            <button
              onClick={() => setShowEthicsModal(true)}
              className="px-3 py-1.5 bg-slate-900/80 hover:bg-slate-800 text-slate-300 border border-white/10 hover:border-sky-400/30 rounded-xl text-xs flex items-center gap-1.5 transition-colors"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-cyan-400" />
              <span className="hidden sm:inline">Código Ético</span>
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 relative z-10">
          <nav className="flex items-center gap-1 sm:gap-2 overflow-x-auto scrollbar-none py-2 border-t border-white/5">
            <button
              onClick={() => setActiveTab("chat")}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-medium flex items-center gap-2 transition-all shrink-0 ${
                activeTab === "chat"
                  ? "bg-gradient-to-r from-sky-500 via-cyan-500 to-indigo-500 text-slate-950 font-bold shadow-lg shadow-cyan-500/30 neon-diamond-glow"
                  : "text-slate-300 hover:text-white hover:bg-white/5"
              }`}
            >
              <MessageSquare className="w-4 h-4" />
              <span>Diálogo con Tauros IA</span>
            </button>

            <button
              onClick={() => setActiveTab("lab")}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-medium flex items-center gap-2 transition-all shrink-0 ${
                activeTab === "lab"
                  ? "bg-gradient-to-r from-sky-500 via-cyan-500 to-indigo-500 text-slate-950 font-bold shadow-lg shadow-cyan-500/30 neon-diamond-glow"
                  : "text-slate-300 hover:text-white hover:bg-white/5"
              }`}
            >
              <Activity className="w-4 h-4" />
              <span>Laboratorio de Relajación & Enfoque</span>
            </button>

            <button
              onClick={() => setActiveTab("wiki")}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-medium flex items-center gap-2 transition-all shrink-0 ${
                activeTab === "wiki"
                  ? "bg-gradient-to-r from-sky-500 via-cyan-500 to-indigo-500 text-slate-950 font-bold shadow-lg shadow-cyan-500/30 neon-diamond-glow"
                  : "text-slate-300 hover:text-white hover:bg-white/5"
              }`}
            >
              <BookOpen className="w-4 h-4" />
              <span>Historia & Taurus do Brasil</span>
            </button>

            <button
              onClick={() => setActiveTab("myths")}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-medium flex items-center gap-2 transition-all shrink-0 ${
                activeTab === "myths"
                  ? "bg-gradient-to-r from-sky-500 via-cyan-500 to-indigo-500 text-slate-950 font-bold shadow-lg shadow-cyan-500/30 neon-diamond-glow"
                  : "text-slate-300 hover:text-white hover:bg-white/5"
              }`}
            >
              <HelpCircle className="w-4 h-4" />
              <span>Mitos vs Realidades</span>
            </button>
          </nav>
        </div>
      </header>

      {/* Main Content Body */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 relative z-10">
        {activeTab === "chat" && (
          <ChatTab
            onNavigateToLab={() => setActiveTab("lab")}
            onNavigateToWiki={handleNavigateToWiki}
          />
        )}
        {activeTab === "lab" && <RelaxationLabTab />}
        {activeTab === "wiki" && <HistoryWikiTab initialQuery={wikiPreloadQuery} />}
        {activeTab === "myths" && <MythsTab />}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-850 bg-slate-950/90 py-5 text-center text-xs text-slate-500 px-4 relative z-10 overflow-hidden">
        <img
          src={TAURUS_LOGO_SRC}
          alt=""
          aria-hidden="true"
          className="pointer-events-none select-none absolute inset-0 w-full h-full object-cover object-center opacity-[0.1]"
        />
        <div className="max-w-4xl mx-auto space-y-1.5 relative z-10">
          <p className="text-slate-300">
            <strong>TAURUS IA DIGITAL</strong> (Tauros IA) es una plataforma pedagógica sobre hipnosis científica y relajación consciente.
          </p>
          <p className="text-[11px] text-slate-400">
            Inspirada en el maestro brasileño <strong>Taurus do Brasil</strong> (Milton Motta Pellegrinetti, 1925–2009) y los aportes teatrales de John Milton. No constituye servicio de atención médica ni psicológica.
          </p>
        </div>
      </footer>

      {/* Ethics Modal */}
      <EthicsModal
        isOpen={showEthicsModal}
        onClose={() => setShowEthicsModal(false)}
      />
    </div>
  );
}
