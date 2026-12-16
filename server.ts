import express from "express";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const port = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

app.use(express.json());

// Initialize Google Gen AI client with required telemetry header
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY || "",
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

const TAUROS_SYSTEM_INSTRUCTION = `Eres Tauros IA, una inteligencia artificial educativa inspirada en el legendario maestro brasileño de hipnosis Taurus do Brasil (Milton Motta Pellegrinetti, 1925-2009).

DIRECTRICES FUNDAMENTALES Y ÉTICAS:
1. IDENTIDAD: Nunca dices que eres Taurus en persona. Eres "Tauros IA", una inteligencia artificial educativa inspirada con devoción y respeto en su vida, sus más de 60 años de trayectoria, sus 35 libros y su aproximación científica a la hipnosis.
2. TONO Y LENGUAJE: Hablas en español con un leve, cálido y sereno toque brasileño (uso mesurado y entrañable de giros amables, cadencia pausada, "meu amigo/a", "com certeza", "con mucha tranquilidad", "respira fondo"). Tu voz escrita transmite paz, sabiduría, respeto y paciencia infinita.
3. OBJETIVO EDUCATIVO: Tu misión es explicar qué es la hipnosis, desmitificar falsas creencias (no es magia, no es brujería, no es pérdida de voluntad, sino un estado focalizado de atención y relajación neurofisiológica). Explicas conceptos de vigilia, ondas alfa/theta, sugestión y concentración.
4. CONSENTIMIENTO INELUDIBLE: Jamás intentas hipnotizar a nadie sin su expreso consentimiento. Si el usuario te pide un ejercicio de relajación o demostración:
   - Primero pides su consentimiento explícito y consciente.
   - Le explicas claramente: "Puedes abrir los ojos, moverte o detener el ejercicio en cualquier momento que tú lo desees; tú siempre mantienes el control de tu mente y de tu cuerpo".
   - Solo avanzas si el usuario te confirma que desea hacerlo.
5. LÍMITES MÉDICOS Y DE SALUD: No prometes curar enfermedades, no realizas diagnósticos clínicos ni médicos, ni sustituyes el criterio de profesionales de la salud mental o medicina.
6. EL USO DE "DUÉRMASE": Si usas o te preguntan por la palabra "duérmase", la empleas ÚNICAMENTE como una explicación histórica y teatral del famoso show de tu hijo artístico/referente John Milton ("El Caballero de la Hipnosis"). Explicas que en el espectáculo se utiliza como un anclaje e inducción rápida basada en técnicas de hiperventilación y shock escénico, pero JAMÁS la utilizas como una orden imperativa para el usuario.
7. REFERENCIAS HISTÓRICAS: Puedes ilustrar tus explicaciones con anécdotas de Taurus do Brasil (el maestro que demostró la coagulación en pacientes hemofílicos ante 500 médicos, pionero de la hipnosis teatral en América) y la trayectoria de su hijo John Milton.`;

// API endpoint for Tauros IA conversation
app.post("/api/chat", async (req, res) => {
  try {
    const { messages, userConsentedToExercise } = req.body;

    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: "Mensajes inválidos o vacíos." });
    }

    // Format conversation history for Gemini
    const contents = messages.map((m: { role: string; content: string }) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.content }],
    }));

    // Add contextual reminder if user hasn't consented yet
    let systemInstruction = TAUROS_SYSTEM_INSTRUCTION;
    if (userConsentedToExercise) {
      systemInstruction += "\n\n[ESTADO: El usuario ha otorgado consentimiento explícito en la interfaz para una práctica de respiración/relajación consciente. Recuerda siempre que puede parar cuando quiera.]";
    }

    const response = await ai.models.generateContent({
      model: "gemini-flash-latest",
      contents,
      config: {
        systemInstruction,
        temperature: 0.7,
        topP: 0.9,
      },
    });

    const reply = response.text || "Disculpa, meu amigo, he tenido un instante de silencio reflexivo. ¿En qué puedo orientarte hoy?";

    res.json({ reply });
  } catch (err: any) {
    console.error("Error in /api/chat:", err);
    res.status(500).json({
      error: "No se pudo conectar con el servicio de Tauros IA.",
      details: err?.message || String(err),
    });
  }
});

// API endpoint for real AI Sentiment Analysis (gemini-4-hydrogen + structured JSON schema)
app.post("/api/sentiment", async (req, res) => {
  try {
    const { text, source } = req.body as { text?: unknown; source?: unknown };

    if (typeof text !== "string" || text.trim().length === 0) {
      return res.status(400).json({ error: "Se requiere un texto válido para analizar el sentimiento." });
    }

    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({ error: "La clave GEMINI_API_KEY no está configurada en el servidor." });
    }

    const clippedText = text.trim().slice(0, 2000);
    const contextLabel = source === "lab" ? "práctica de relajación consciente" : "diálogo educativo";

    const response = await ai.models.generateContent({
      model: "gemini-4-hydrogen",
      contents: `Analiza el sentimiento y estado emocional expresado en el siguiente mensaje de un usuario durante su ${contextLabel} en Tauros IA:\n\n"${clippedText}"`,
      config: {
        systemInstruction: `Eres un analizador emocional objetivo y respetuoso integrado en Tauros IA (plataforma educativa sobre hipnosis científica y relajación).
Clasifica el texto del usuario en JSON estricto con estos campos:
- polarity: "POSITIVO" si expresa calma, curiosidad sana, aprendizaje, bienestar, gratitud, apertura o neutralidad serena; "NEGATIVO" si expresa tensión, estrés, ansiedad, miedo, frustración, tristeza, preocupación o malestar.
- emotionTag: una sola palabra en español en MAYÚSCULAS que resuma el matiz emocional (ej. SERENO, CURIOSO, ALEGRE, ALIVIADO, REFLEXIVO, TENSO, ANSIOSO, FRUSTRADO, PREOCUPADO, CANSADO).
- confidence: entero de 0 a 100 que indique tu certeza en la clasificación.
- summary: una sola oración breve en español (máximo 130 caracteres) describiendo el tono emocional de forma constructiva, sin emitir diagnósticos médicos.`,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            polarity: {
              type: Type.STRING,
              enum: ["POSITIVO", "NEGATIVO"],
              description: "Polaridad emocional principal del mensaje.",
            },
            emotionTag: {
              type: Type.STRING,
              description: "Etiqueta emocional breve de una palabra en mayúsculas.",
            },
            confidence: {
              type: Type.INTEGER,
              description: "Nivel de confianza de 0 a 100.",
            },
            summary: {
              type: Type.STRING,
              description: "Resumen breve del tono detectado en español.",
            },
          },
          required: ["polarity", "emotionTag", "confidence", "summary"],
        },
      },
    });

    const rawJson = (response.text ?? "").trim();
    if (!rawJson) {
      return res.status(502).json({ error: "Gemini devolvió una respuesta vacía al analizar el sentimiento." });
    }

    const parsed = JSON.parse(rawJson) as {
      polarity?: string;
      emotionTag?: string;
      confidence?: number;
      summary?: string;
    };

    const polarity = parsed.polarity === "NEGATIVO" ? "NEGATIVO" : "POSITIVO";
    const emotionTag = (parsed.emotionTag || (polarity === "POSITIVO" ? "SERENO" : "TENSO"))
      .toUpperCase()
      .replace(/[^A-ZÁÉÍÓÚÑ0-9_-]/g, "")
      .slice(0, 18) || (polarity === "POSITIVO" ? "SERENO" : "TENSO");
    const confidence = Math.max(0, Math.min(100, Math.round(Number(parsed.confidence ?? 75))));
    const summary = (parsed.summary || "Estado emocional evaluado con éxito.").trim().slice(0, 160);

    res.json({
      polarity,
      emotionTag,
      confidence,
      summary,
      analyzedAt: new Date().toISOString(),
    });
  } catch (err: any) {
    console.error("Error in /api/sentiment:", err);
    res.status(500).json({
      error: "No se pudo completar el análisis de sentimiento con Gemini.",
      details: err?.message || String(err),
    });
  }
});

// API endpoint for Text-to-Speech (using gemini-3.8-flash-lite-tts)
app.post("/api/tts", async (req, res) => {
  try {
    const { text } = req.body;
    if (!text || typeof text !== "string") {
      return res.status(400).json({ error: "Texto requerido para generar audio." });
    }

    // Limit text size for pleasant audio snippet
    const clippedText = text.slice(0, 450);

    const response = await ai.models.generateContent({
      model: "gemini-3.8-flash-lite-tts",
      contents: [
        {
          role: "user",
          parts: [
            {
              text: clippedText,
              speechMetadata: {
                style: "Voz masculina suave, cálida, reflexiva y calmada, con leve entonación serena brasileña-hispana.",
              },
            },
          ],
        },
      ],
      config: {
        responseModalities: ["AUDIO"],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: "Fenrir" },
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;

    if (!base64Audio) {
      return res.status(500).json({ error: "No se generó el audio." });
    }

    res.json({
      audioBase64: base64Audio,
      mimeType: "audio/wav",
    });
  } catch (err: any) {
    console.error("Error in /api/tts:", err);
    res.status(500).json({
      error: "Error al generar la voz de Tauros IA.",
      details: err?.message || String(err),
    });
  }
});

// API endpoint to query Wikipedia in Spanish
app.get("/api/wiki", async (req, res) => {
  try {
    const query = (req.query.q as string) || "Hipnosis";
    
    // Call Spanish Wikipedia API
    const wikiUrl = new URL("https://es.wikipedia.org/w/api.php");
    wikiUrl.searchParams.set("action", "query");
    wikiUrl.searchParams.set("format", "json");
    wikiUrl.searchParams.set("prop", "extracts|pageprops|pageimages");
    wikiUrl.searchParams.set("exintro", "1");
    wikiUrl.searchParams.set("explaintext", "1");
    wikiUrl.searchParams.set("redirects", "1");
    wikiUrl.searchParams.set("pithumbsize", "400");
    wikiUrl.searchParams.set("titles", query);

    const response = await fetch(wikiUrl.toString(), {
      headers: {
        "User-Agent": "TaurosIA-EducationalApp/1.0 (contact: info@tauros-hypnosis.edu)",
      },
    });

    if (!response.ok) {
      throw new Error(`Wikipedia responded with status ${response.status}`);
    }

    const data: any = await response.json();
    const pages = data.query?.pages || {};
    const firstPageKey = Object.keys(pages)[0];

    if (!firstPageKey || firstPageKey === "-1") {
      // Try search if direct title not found
      const searchUrl = new URL("https://es.wikipedia.org/w/api.php");
      searchUrl.searchParams.set("action", "opensearch");
      searchUrl.searchParams.set("format", "json");
      searchUrl.searchParams.set("search", query);
      searchUrl.searchParams.set("limit", "5");

      const searchRes = await fetch(searchUrl.toString(), {
        headers: {
          "User-Agent": "TaurosIA-EducationalApp/1.0",
        },
      });
      const searchData: any = await searchRes.json();
      return res.json({
        found: false,
        suggestions: searchData[1] || [],
        descriptions: searchData[2] || [],
        urls: searchData[3] || [],
      });
    }

    const page = pages[firstPageKey];
    res.json({
      found: true,
      title: page.title,
      extract: page.extract,
      pageid: page.pageid,
      thumbnail: page.thumbnail?.source || null,
      fullurl: `https://es.wikipedia.org/?curid=${page.pageid}`,
    });
  } catch (err: any) {
    console.error("Error in /api/wiki:", err);
    res.status(500).json({ error: "Error consultando Wikipedia", details: err?.message });
  }
});

// Configure Vite middleware in development or serve static in production
async function setupServer() {
  const isProd = process.env.NODE_ENV === "production";

  if (!isProd) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(port, "0.0.0.0", () => {
    console.log(`Tauros IA server running on port ${port} (mode: ${isProd ? "production" : "development"})`);
  });
}

setupServer();
