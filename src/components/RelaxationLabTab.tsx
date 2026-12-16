import React, { useState, useEffect, useRef } from "react";
import {
  ShieldAlert,
  Play,
  Square,
  Volume2,
  VolumeX,
  Sparkles,
  Heart,
  Eye,
  CheckCircle2,
  RotateCcw,
  Sliders,
  Wind,
  Activity,
  Loader2
} from "lucide-react";
import { ambientEngine } from "../utils/audioSynthesizer";
import { SentimentTelemetryPanel } from "./SentimentTelemetryPanel";
import { analyzeTextSentiment } from "../utils/sentimentStore";

const TAURUS_LOGO_SRC =
  "/assets/aistudio/1000012441_0_68kn_60537bb9.webp";

export const RelaxationLabTab: React.FC = () => {
  const [consented, setConsented] = useState(false);
  const [activeExercise, setActiveExercise] = useState<"breathing" | "pendulum" | "progressive">("breathing");
  const [isRunning, setIsRunning] = useState(false);
  const [audioAmbientOn, setAudioAmbientOn] = useState(false);
  const [ambientVolume, setAmbientVolume] = useState(0.08);
  const [labReflection, setLabReflection] = useState("");
  const [isAnalyzingLab, setIsAnalyzingLab] = useState(false);
  const [labSentimentError, setLabSentimentError] = useState<string | null>(null);

  // Breathing state: 4s inhale, 7s hold, 8s exhale
  const [breathPhase, setBreathPhase] = useState<"Inhala profundamente" | "Sostén con calma" | "Exhala suavemente">("Inhala profundamente");
  const [breathTimer, setBreathTimer] = useState(4);
  const [breathCycleCount, setBreathCycleCount] = useState(0);

  // Pendulum canvas
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const pendulumAngleRef = useRef(0);
  const pendulumSpeedRef = useRef(0.035);

  // Breathing interval
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (isRunning && activeExercise === "breathing") {
      timer = setInterval(() => {
        setBreathTimer((prev) => {
          if (prev <= 1) {
            // cycle to next phase
            if (breathPhase === "Inhala profundamente") {
              setBreathPhase("Sostén con calma");
              return 7;
            } else if (breathPhase === "Sostén con calma") {
              setBreathPhase("Exhala suavemente");
              return 8;
            } else {
              setBreathPhase("Inhala profundamente");
              setBreathCycleCount((c) => c + 1);
              return 4;
            }
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [isRunning, activeExercise, breathPhase]);

  // Pendulum animation loop
  useEffect(() => {
    if (activeExercise !== "pendulum" || !canvasRef.current) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let running = true;
    const originX = canvas.width / 2;
    const originY = 30;
    const length = canvas.height * 0.65;

    const render = () => {
      if (!running) return;

      if (isRunning) {
        pendulumAngleRef.current += pendulumSpeedRef.current;
      }

      const theta = Math.sin(pendulumAngleRef.current) * (Math.PI / 4.5);
      const bobX = originX + length * Math.sin(theta);
      const bobY = originY + length * Math.cos(theta);

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Pivot
      ctx.beginPath();
      ctx.arc(originX, originY, 6, 0, Math.PI * 2);
      ctx.fillStyle = "#eab308";
      ctx.fill();

      // String
      ctx.beginPath();
      ctx.moveTo(originX, originY);
      ctx.lineTo(bobX, bobY);
      ctx.strokeStyle = "rgba(234, 179, 8, 0.4)";
      ctx.lineWidth = 2;
      ctx.stroke();

      // Glowing trail/bob
      const grad = ctx.createRadialGradient(bobX, bobY, 4, bobX, bobY, 26);
      grad.addColorStop(0, "#fde047");
      grad.addColorStop(0.5, "#d97706");
      grad.addColorStop(1, "rgba(217, 119, 6, 0)");

      ctx.beginPath();
      ctx.arc(bobX, bobY, 26, 0, Math.PI * 2);
      ctx.fillStyle = grad;
      ctx.fill();

      // Solid bob
      ctx.beginPath();
      ctx.arc(bobX, bobY, 14, 0, Math.PI * 2);
      ctx.fillStyle = "#f59e0b";
      ctx.fill();
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Inner center point
      ctx.beginPath();
      ctx.arc(bobX, bobY, 4, 0, Math.PI * 2);
      ctx.fillStyle = "#451a03";
      ctx.fill();

      animationFrameRef.current = requestAnimationFrame(render);
    };

    render();

    return () => {
      running = false;
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [activeExercise, isRunning]);

  const handleStopImmediately = () => {
    setIsRunning(false);
    ambientEngine.stop();
    setAudioAmbientOn(false);
    setBreathPhase("Inhala profundamente");
    setBreathTimer(4);
  };

  const toggleAmbientAudio = () => {
    if (audioAmbientOn) {
      ambientEngine.stop();
      setAudioAmbientOn(false);
    } else {
      ambientEngine.start(432, 6); // 432 Hz carrier, 6 Hz Theta differential
      ambientEngine.setVolume(ambientVolume);
      setAudioAmbientOn(true);
    }
  };

  const handleVolumeChange = (v: number) => {
    setAmbientVolume(v);
    ambientEngine.setVolume(v);
  };

  const handleAnalyzeLabReflection = async (textOverride?: string) => {
    const text = (textOverride ?? labReflection).trim();
    if (!text || isAnalyzingLab) return;

    setIsAnalyzingLab(true);
    setLabSentimentError(null);
    try {
      await analyzeTextSentiment(text, "lab");
      if (!textOverride) {
        setLabReflection("");
      }
    } catch (err: any) {
      setLabSentimentError(err?.message || "Error al analizar tu estado emocional.");
    } finally {
      setIsAnalyzingLab(false);
    }
  };

  if (!consented) {
    return (
      <div className="max-w-3xl mx-auto my-6 p-6 md:p-10 bg-slate-900/90 border border-amber-500/30 rounded-3xl shadow-2xl backdrop-blur-lg">
        <div className="w-16 h-16 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 mb-6 mx-auto">
          <ShieldAlert className="w-8 h-8" />
        </div>

        <div className="text-center max-w-xl mx-auto space-y-3">
          <span className="text-xs font-semibold tracking-wider uppercase text-amber-400 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/20">
            Consentimiento Informado Consciente
          </span>
          <h2 className="text-2xl md:text-3xl font-bold text-slate-100 font-['Cinzel',serif]">
            Laboratorio de Enfoque y Respiración
          </h2>
          <p className="text-sm text-slate-300 leading-relaxed">
            Tauros IA sigue rigurosamente el principio bioético y humanista del maestro Taurus do Brasil:{" "}
            <strong className="text-amber-300 font-medium">la hipnosis y la relajación jamás se imponen</strong>.
          </p>
        </div>

        <div className="mt-8 space-y-3 bg-slate-950/60 p-5 rounded-2xl border border-slate-800 text-xs text-slate-300">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <p>
              <strong>Control Absoluto:</strong> Tú mantienes la consciencia despierta y plena en todo momento. No estás dormido/a ni inconsciente.
            </p>
          </div>
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <p>
              <strong>Libertad de Parar:</strong> Puedes abrir los ojos, moverte o detener la práctica con un solo clic o parpadeo.
            </p>
          </div>
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <p>
              <strong>Sin Promesas Médicas:</strong> Este módulo es una herramienta pedagógica de sincronización neuromuscular y reducción de tensión, no una cura ni terapia médica.
            </p>
          </div>
        </div>

        <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
          <button
            onClick={() => setConsented(true)}
            className="w-full sm:w-auto px-8 py-3.5 bg-gradient-to-r from-amber-600 via-amber-500 to-yellow-400 hover:from-amber-500 hover:to-yellow-300 text-slate-950 font-bold rounded-xl shadow-lg shadow-amber-500/20 transition-all text-sm flex items-center justify-center gap-2"
          >
            <CheckCircle2 className="w-4 h-4" />
            Otorgo mi consentimiento y deseo ingresar
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Top Bar with Status and Emergency Stop */}
      <div className="relative overflow-hidden bg-slate-900/85 border border-slate-800 rounded-2xl p-4 md:p-5 flex flex-wrap items-center justify-between gap-4">
        <img
          src={TAURUS_LOGO_SRC}
          alt=""
          aria-hidden="true"
          className="pointer-events-none select-none absolute inset-0 w-full h-full object-cover object-center opacity-[0.14]"
        />
        <div className="relative z-10 flex items-center gap-3">
          <img
            src={TAURUS_LOGO_SRC}
            alt="TAURUS IA DIGITAL"
            className="w-10 h-10 aspect-square rounded-xl object-cover object-center border border-[#00ffcc]/45 bg-black shadow-md shadow-emerald-500/15"
          />
          <div>
            <h3 className="text-base font-semibold text-slate-100 flex items-center gap-2">
              Práctica de Enfoque Consciente
              {isRunning && (
                <span className="flex items-center gap-1.5 text-xs text-emerald-400 font-normal px-2 py-0.5 bg-emerald-950/60 rounded-full border border-emerald-800/40">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping"></span>
                  En Curso
                </span>
              )}
            </h3>
            <p className="text-xs text-slate-400">
              Regulación autonómica basada en cadencia respiratoria y estímulo visual focal
            </p>
          </div>
        </div>

        {/* Safety Stop Button - Big and prominent */}
        <div className="relative z-10 flex items-center gap-3">
          <button
            onClick={handleStopImmediately}
            className="px-4 py-2.5 bg-rose-600/20 hover:bg-rose-600/30 border border-rose-500/50 text-rose-300 font-medium rounded-xl text-xs flex items-center gap-2 transition-all hover:scale-[1.02]"
            title="Detener el ejercicio inmediatamente y volver a la vigilia"
          >
            <Square className="w-3.5 h-3.5 fill-current" />
            Detener y volver a la alerta plena
          </button>
        </div>
      </div>

      {/* Exercise Selector Tabs */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <button
          onClick={() => {
            setActiveExercise("breathing");
            setIsRunning(false);
          }}
          className={`relative overflow-hidden p-4 rounded-2xl border text-left transition-all ${
            activeExercise === "breathing"
              ? "bg-slate-850 border-amber-500/50 shadow-lg shadow-amber-500/5 text-amber-200"
              : "bg-slate-900/60 border-slate-800 text-slate-400 hover:border-slate-700"
          }`}
        >
          <img
            src={TAURUS_LOGO_SRC}
            alt=""
            aria-hidden="true"
            className="pointer-events-none select-none absolute inset-0 w-full h-full object-cover object-center opacity-[0.11]"
          />
          <div className="relative z-10">
            <div className="flex items-center gap-2.5 font-semibold text-sm mb-1 text-slate-200">
              <Wind className="w-4 h-4 text-amber-400" />
              Respiración Rítmica 4-7-8
            </div>
            <p className="text-xs text-slate-400">
              Regulación del nervio vago y desaceleración del ritmo cardíaco.
            </p>
          </div>
        </button>

        <button
          onClick={() => {
            setActiveExercise("pendulum");
            setIsRunning(false);
          }}
          className={`relative overflow-hidden p-4 rounded-2xl border text-left transition-all ${
            activeExercise === "pendulum"
              ? "bg-slate-850 border-amber-500/50 shadow-lg shadow-amber-500/5 text-amber-200"
              : "bg-slate-900/60 border-slate-800 text-slate-400 hover:border-slate-700"
          }`}
        >
          <img
            src={TAURUS_LOGO_SRC}
            alt=""
            aria-hidden="true"
            className="pointer-events-none select-none absolute inset-0 w-full h-full object-cover object-center opacity-[0.11]"
          />
          <div className="relative z-10">
            <div className="flex items-center gap-2.5 font-semibold text-sm mb-1 text-slate-200">
              <Eye className="w-4 h-4 text-amber-400" />
              Péndulo Óptico de Braid
            </div>
            <p className="text-xs text-slate-400">
              Fijación de la mirada monótona para fatigar la atención periférica.
            </p>
          </div>
        </button>

        <button
          onClick={() => {
            setActiveExercise("progressive");
            setIsRunning(false);
          }}
          className={`relative overflow-hidden p-4 rounded-2xl border text-left transition-all ${
            activeExercise === "progressive"
              ? "bg-slate-850 border-amber-500/50 shadow-lg shadow-amber-500/5 text-amber-200"
              : "bg-slate-900/60 border-slate-800 text-slate-400 hover:border-slate-700"
          }`}
        >
          <img
            src={TAURUS_LOGO_SRC}
            alt=""
            aria-hidden="true"
            className="pointer-events-none select-none absolute inset-0 w-full h-full object-cover object-center opacity-[0.11]"
          />
          <div className="relative z-10">
            <div className="flex items-center gap-2.5 font-semibold text-sm mb-1 text-slate-200">
              <Heart className="w-4 h-4 text-amber-400" />
              Relajación Somática Progresiva
            </div>
            <p className="text-xs text-slate-400">
              Guía de inducción neuromuscular al estilo de Taurus do Brasil.
            </p>
          </div>
        </button>
      </div>

      {/* Main Exercise Interactive Area */}
      <div className="bg-slate-900/70 border border-slate-800 rounded-3xl p-6 md:p-10 shadow-xl backdrop-blur-md relative overflow-hidden">
        {/* Background glow */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-amber-500/5 rounded-full blur-3xl pointer-events-none"></div>

        {/* 1. Breathing Exercise */}
        {activeExercise === "breathing" && (
          <div className="flex flex-col items-center text-center space-y-6">
            <div className="max-w-md space-y-1">
              <span className="text-xs font-semibold text-amber-400 uppercase tracking-wider">
                Sincronización Autonómica
              </span>
              <h4 className="text-xl font-bold text-slate-100">
                Respiración Consciente Guiada
              </h4>
              <p className="text-xs text-slate-400">
                Inhala en 4 segundos, retén el aire con serenidad durante 7, y suelta suavemente en 8.
              </p>
            </div>

            {/* Expanding Pulsing Breathing Orb */}
            <div className="relative w-64 h-64 flex items-center justify-center my-4">
              {/* Outer pulsing wave */}
              <div
                className={`absolute inset-0 rounded-full border border-amber-500/30 transition-all duration-1000 ${
                  isRunning
                    ? breathPhase === "Inhala profundamente"
                      ? "scale-105 opacity-80"
                      : breathPhase === "Sostén con calma"
                      ? "scale-110 opacity-100 border-amber-400"
                      : "scale-75 opacity-30"
                    : "scale-90 opacity-40"
                }`}
              ></div>

              {/* Glowing animated orb */}
              <div
                className={`w-44 h-44 rounded-full flex flex-col items-center justify-center text-slate-950 font-bold shadow-2xl transition-all ${
                  isRunning
                    ? breathPhase === "Inhala profundamente"
                      ? "bg-gradient-to-tr from-amber-600 via-amber-400 to-yellow-200 scale-110 duration-[4000ms] shadow-amber-500/30"
                      : breathPhase === "Sostén con calma"
                      ? "bg-gradient-to-tr from-yellow-300 via-amber-300 to-yellow-100 scale-110 duration-700 shadow-yellow-400/40"
                      : "bg-gradient-to-tr from-amber-800 via-amber-700 to-yellow-600 scale-75 duration-[8000ms] shadow-amber-900/20"
                    : "bg-slate-800 text-slate-300 border border-slate-700"
                }`}
              >
                {isRunning ? (
                  <>
                    <span className="text-xs uppercase tracking-widest text-slate-900 font-semibold mb-1">
                      {breathPhase}
                    </span>
                    <span className="text-4xl font-extrabold text-slate-950 font-mono">
                      {breathTimer}s
                    </span>
                    <span className="text-[10px] text-slate-800 mt-1">
                      Ciclo: {breathCycleCount + 1}
                    </span>
                  </>
                ) : (
                  <div className="text-center p-4">
                    <Wind className="w-8 h-8 text-amber-400 mx-auto mb-2" />
                    <span className="text-xs text-slate-300">Presiona Iniciar para sincronizar</span>
                  </div>
                )}
              </div>
            </div>

            {/* Controls */}
            <div className="flex items-center gap-3">
              <button
                onClick={() => setIsRunning(!isRunning)}
                className="px-6 py-3 bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-500 hover:to-amber-400 text-slate-950 font-bold rounded-xl text-sm flex items-center gap-2 shadow-lg shadow-amber-500/20 transition-all"
              >
                {isRunning ? (
                  <>
                    <Square className="w-4 h-4 fill-current" />
                    Pausar respiración
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 fill-current" />
                    Comenzar ejercicio
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* 2. Pendulum of James Braid */}
        {activeExercise === "pendulum" && (
          <div className="flex flex-col items-center text-center space-y-6">
            <div className="max-w-md space-y-1">
              <span className="text-xs font-semibold text-amber-400 uppercase tracking-wider">
                Fijación Óptica Monótona
              </span>
              <h4 className="text-xl font-bold text-slate-100">
                Péndulo Óptico de Braid
              </h4>
              <p className="text-xs text-slate-400">
                Sigue con suavidad el recorrido dorado sin forzar la vista. Nota cómo los párpados se vuelven naturalmente pesados y serenos.
              </p>
            </div>

            <div className="w-full max-w-lg h-72 bg-slate-950/70 border border-slate-800 rounded-2xl overflow-hidden relative shadow-inner flex items-center justify-center">
              <canvas
                ref={canvasRef}
                width={500}
                height={280}
                className="w-full h-full"
              />
              {!isRunning && (
                <div className="absolute inset-0 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center">
                  <button
                    onClick={() => setIsRunning(true)}
                    className="px-6 py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl text-sm flex items-center gap-2 shadow-lg transition-transform hover:scale-105"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    Activar oscilación del péndulo
                  </button>
                </div>
              )}
            </div>

            {/* Speed slider */}
            <div className="flex items-center gap-4 text-xs text-slate-400 bg-slate-950/60 px-4 py-2 rounded-xl border border-slate-800">
              <Sliders className="w-4 h-4 text-amber-400" />
              <span>Velocidad de oscilación:</span>
              <input
                type="range"
                min="0.015"
                max="0.06"
                step="0.005"
                defaultValue={pendulumSpeedRef.current}
                onChange={(e) => {
                  pendulumSpeedRef.current = parseFloat(e.target.value);
                }}
                className="w-32 accent-amber-500"
              />
            </div>
          </div>
        )}

        {/* 3. Progressive Somatic Relaxation (Taurus do Brasil style) */}
        {activeExercise === "progressive" && (
          <div className="max-w-2xl mx-auto space-y-6">
            <div className="text-center space-y-1">
              <span className="text-xs font-semibold text-amber-400 uppercase tracking-wider">
                Técnica Somática Clásica
              </span>
              <h4 className="text-xl font-bold text-slate-100">
                Inducción Progresiva Neuromuscular
              </h4>
              <p className="text-xs text-slate-400">
                La técnica que Taurus do Brasil enseñaba para relajar el sistema nervioso central.
              </p>
            </div>

            <div className="space-y-3">
              {[
                {
                  step: "1. Postura y anclaje físico",
                  text: "Adopta una postura cómoda, con la espalda apoyada y los pies en contacto sereno con el suelo. Deja caer los hombros, liberando el peso del día.",
                },
                {
                  step: "2. Suavizado de la frente y mandíbula",
                  text: "Lleva tu atención al entrecejo. Despeja cualquier tensión acumulada. Separa ligeramente los dientes y afloja la lengua; cuando la mandíbula se relaja, el cerebro interpreta señal de descanso.",
                },
                {
                  step: "3. Respiración profunda sincrónica",
                  text: "Inhala aire fresco... y al exhalar imagina una suave brisa cálida recorriendo tus brazos, tus manos y la punta de tus dedos.",
                },
                {
                  step: "4. Permiso consciente",
                  text: "Recuerda: nadie puede forzarte a nada. Este estado de tranquilidad es tuyo, creado por ti y para tu bienestar.",
                },
              ].map((item, idx) => (
                <div
                  key={idx}
                  className="p-4 bg-slate-950/60 border border-slate-800 rounded-2xl hover:border-amber-500/30 transition-all text-xs text-slate-300"
                >
                  <p className="font-semibold text-amber-300 mb-1">{item.step}</p>
                  <p className="leading-relaxed text-slate-400">{item.text}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Ambient Sound Module at the bottom */}
        <div className="mt-8 pt-6 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-3">
            <button
              onClick={toggleAmbientAudio}
              className={`p-2.5 rounded-xl border flex items-center gap-2 transition-all ${
                audioAmbientOn
                  ? "bg-amber-500/20 text-amber-300 border-amber-500/40"
                  : "bg-slate-800/80 text-slate-400 border-slate-700 hover:text-slate-200"
              }`}
              title="Ondas Theta binaurales (6Hz) y frecuencia armónica 432Hz"
            >
              {audioAmbientOn ? <Volume2 className="w-4 h-4 text-amber-400 animate-pulse" /> : <VolumeX className="w-4 h-4" />}
              <span>{audioAmbientOn ? "Ondas Theta 432Hz activas" : "Activar sonido ambiental"}</span>
            </button>

            {audioAmbientOn && (
              <div className="flex items-center gap-2 text-slate-400">
                <span>Volumen:</span>
                <input
                  type="range"
                  min="0.01"
                  max="0.2"
                  step="0.01"
                  value={ambientVolume}
                  onChange={(e) => handleVolumeChange(parseFloat(e.target.value))}
                  className="w-20 accent-amber-500"
                />
              </div>
            )}
          </div>

          <div className="text-slate-500 text-[11px] flex items-center gap-1.5">
            <span>Puedes revocar tu consentimiento en cualquier momento:</span>
            <button
              onClick={() => {
                handleStopImmediately();
                setConsented(false);
              }}
              className="text-amber-400/80 hover:text-amber-300 underline"
            >
              Cerrar laboratorio
            </button>
          </div>
        </div>
      </div>

      {/* Quick Post-Practice Emotional Check-In & 128-bit Neon Telemetry */}
      <div className="relative overflow-hidden rounded-2xl bg-[#05080d] border border-[#00ffcc]/25 p-4 sm:p-5 space-y-3">
        <img
          src={TAURUS_LOGO_SRC}
          alt=""
          aria-hidden="true"
          className="pointer-events-none select-none absolute inset-0 w-full h-full object-cover object-center opacity-[0.13]"
        />
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-[#00ffcc]" />
            <h4 className="text-xs sm:text-sm font-semibold uppercase tracking-wide text-white">
              Registro Somático con IA Real
            </h4>
          </div>
          <span className="text-[11px] font-['JetBrains_Mono',monospace] text-[#00ffcc]/75">
            Ciclos 4-7-8 en sesión: {breathCycleCount}
          </span>
        </div>

        <div className="relative z-10 flex flex-wrap gap-2">
          {[
            "Me siento más tranquilo y con la respiración serena.",
            "Noto alivio físico en los hombros y mente despejada.",
            "Siento todavía algo de tensión o inquietud corporal.",
          ].map((preset) => (
            <button
              key={preset}
              type="button"
              disabled={isAnalyzingLab}
              onClick={() => handleAnalyzeLabReflection(preset)}
              className="px-2.5 py-1 rounded-lg bg-white/[0.04] hover:bg-[#00ffcc]/10 border border-white/[0.1] hover:border-[#00ffcc]/35 text-[11px] text-white/80 hover:text-[#00ffcc] transition-colors disabled:opacity-50"
            >
              {preset}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleAnalyzeLabReflection();
          }}
          className="relative z-10 flex flex-col sm:flex-row gap-2"
        >
          <input
            type="text"
            value={labReflection}
            onChange={(e) => setLabReflection(e.target.value)}
            placeholder="Describe brevemente cómo te sientes tras tu práctica de enfoque..."
            disabled={isAnalyzingLab}
            className="flex-1 bg-black/45 border border-white/[0.12] focus:border-[#00ffcc]/50 rounded-xl px-3.5 py-2 text-xs text-white placeholder:text-white/30 outline-none"
          />
          <button
            type="submit"
            disabled={!labReflection.trim() || isAnalyzingLab}
            className="px-4 py-2 rounded-xl bg-[#00ffcc] hover:bg-[#00ffcc]/90 text-black font-semibold text-xs flex items-center justify-center gap-1.5 whitespace-nowrap disabled:opacity-40"
          >
            {isAnalyzingLab ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Analizando...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-3.5 h-3.5" />
                <span>Registrar estado</span>
              </>
            )}
          </button>
        </form>
      </div>

      <SentimentTelemetryPanel
        defaultSource="lab"
        isAnalyzingExternal={isAnalyzingLab}
        externalError={labSentimentError}
        onDismissExternalError={() => setLabSentimentError(null)}
        headingLabel="Pulso Emocional 128-Bit · Laboratorio & Respaldo"
      />
    </div>
  );
};
