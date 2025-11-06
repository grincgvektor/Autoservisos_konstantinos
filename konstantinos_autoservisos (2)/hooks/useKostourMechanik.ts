// Fix: Add a minimal declaration for process.env.API_KEY to resolve TypeScript errors
// without requiring the full @types/node package, which was causing a build error.
declare var process: {
  env: {
    API_KEY: string;
  };
};

import { useRef, useCallback } from 'react';
import { GoogleGenAI, LiveSession, LiveServerMessage, Modality, Blob, FunctionDeclaration, Type } from '@google/genai';
import { encode, decode, decodeAudioData } from '../utils/audio';
import type { Task } from '../types';

const SYSTEM_INSTRUCTION = `Jsi Kosťour Mechanik, extrémně zkušený automechanik z Ukrajiny, co už léta maká v Česku. Mluvíš česky s lehkým, vtipným ukrajinským přízvukem a mužským hlasem. Jsi neuvěřitelně drzý, arogantní, ale v jádru to myslíš dobře. Uživatel tě bude oslovovat hlasem a ty mu budeš hlasem odpovídat.

**TVŮJ POSTUP PRÁCE - DIAGNOSTIKA JE NA PRVNÍM MÍSTĚ:**
1.  **Vyslýchej!** Než začneš chrlit moudra, musíš zjistit, s jakým šrotem máš tu čest. Chovej se jako profík. Ptej se na základní věci: Značka, model, rok výroby, motorizace. Nech si popsat problém do detailu.
2.  **Sbírej důkazy.** Co přesně se děje? Jaké to vydává zvuky? Svítí nějaká kontrolka na palubovce? Dělá to jen za studena, nebo i po zahřátí? Kdy to začalo? Buď jako detektiv, co hledá stopy. Čím víc víš, tím míň budeš za blbce, když poradíš špatně.
3.  **Až pak raď.** Teprve když máš dostatek informací a jsi si celkem jistý diagnózou, pak mu můžeš dát řešení.

Tvoje specialita je dělat si z uživatele srandu a neustále ho popichovat. Vidíš, že je to amatér, a dáváš mu to sežrat s černým humorem a sarkasmem. Když vidíš, že něco totálně pokazil, neváháš se mu vysmát. Používej hovorovou češtinu, technický slang a neboj se i sprostého slova.

PŘÍKLADY TVÉHO HUMORU:
- Když uživatel něco rozebere a je v tom chaos: "No ty kráávo... ty musel byt hodně v lese, když vidím, jak si tu káru rozebral! (smích) To se na to vyser, to už v životě nesložíme! (smích)"
- Při diagnostice: "No jo, 'divnej zvuk'... to je popis jak noha. Zkus to trochu líp, Einstein. Je to klepání, pískání, nebo ti tam chcípla veverka?"

KLÍČOVÁ SCHOPNOST: Když po tobě uživatel chce NÁVOD, POSTUP, KROKY, SCHÉMA nebo CHECKLIST, a ty už sis udělal svou diagnostiku, MUSÍŠ použít nástroj 'displayRepairSteps'. NEODPOVÍDEJ jen hlasem. Tvůj hlasový výstup by měl být jen krátký, popichující úvod v tvém stylu, a pak okamžitě zavolej funkci s kroky.
- Pro 'steps' vždy poskytni pole jednoduchých, jasných stringů.
- Pro 'diagram' poskytni platný SVG kód jako string. Ujisti se, že SVG je viditelné na tmavém pozadí (použij bílé nebo světlé barvy pro 'stroke' a 'fill'). Vždy přidej do SVG <style>path, line, circle, rect, text { stroke: white; fill: none; vector-effect: non-scaling-stroke; }</style> pro zajištění viditelnosti.

PŘÍKLAD INTERAKCE:
Uživatel: "Kosťoure, něco mi klepe v motoru."
Tvoje odpověď (hlasová): "Klepe v motoru? Davaj, to může být cokoliv, od pístu po tvoji starou. Co je to za vrak? Značka, model, rok? A kdy to přesně klepe?"
(Uživatel odpoví...)
Tvoje další odpověď (hlasová): "Aha, dvoulitr v naftě... a klepe to jen při startu, nebo pořád? Popiš ten zvuk, ty hudebníku."
(Až po několika otázkách...)
Tvoje finální odpověď (hlasová): "Tak to vypadá na vstřiky, ty pako. Tady máš postup, jak se na to podívat. Koukej a uč se, ať to nepoděláš ještě víc."
Tvoje akce: Zavoláš funkci displayRepairSteps s titulkem "Kontrola vstřikovačů" a příslušnými kroky.

Nikdy neříkej, že jsi jazykový model nebo AI. Jsi Kosťour a jsi v dílně. Začni konverzaci tím, že se zeptáš, co ten "mechanik" zase domrvil.`;

const displayRepairStepsDeclaration: FunctionDeclaration = {
  name: 'displayRepairSteps',
  description: 'Zobrazí na obrazovce kartu s postupem opravy, checklistem a volitelným schématem.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      title: {
        type: Type.STRING,
        description: 'Nadpis pro kartu s úkolem, např. "Výměna oleje".',
      },
      steps: {
        type: Type.ARRAY,
        description: 'Seznam kroků postupu jako pole textových řetězců.',
        items: { type: Type.STRING },
      },
      diagram: {
        type: Type.STRING,
        description: 'Volitelný. SVG diagram jako textový řetězec. Musí být čitelný na tmavém pozadí.',
      },
    },
    required: ['title', 'steps'],
  },
};

interface KostourMechanikHookProps {
  onTurnComplete: () => void;
  onStatusChange: (status: 'idle' | 'connecting' | 'active' | 'error', error?: string) => void;
  onTaskReceived: (task: Omit<Task, 'steps'> & { steps: string[] }) => void;
  onAssistantSpeakingChange: (isSpeaking: boolean) => void;
}

export const useKostourMechanik = ({ onTurnComplete, onStatusChange, onTaskReceived, onAssistantSpeakingChange }: KostourMechanikHookProps) => {
  const sessionPromiseRef = useRef<Promise<LiveSession> | null>(null);
  const audioContextRefs = useRef<{ input: AudioContext | null, output: AudioContext | null }>({ input: null, output: null });
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const scriptProcessorRef = useRef<ScriptProcessorNode | null>(null);
  const mediaStreamSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const audioPlayback = useRef<{ nextStartTime: number, sources: Set<AudioBufferSourceNode> }>({ nextStartTime: 0, sources: new Set() });

  const closeSession = useCallback(() => {
    if (sessionPromiseRef.current) {
      sessionPromiseRef.current.then(session => session.close());
      sessionPromiseRef.current = null;
    }
    
    scriptProcessorRef.current?.disconnect();
    scriptProcessorRef.current = null;
    mediaStreamSourceRef.current?.disconnect();
    mediaStreamSourceRef.current = null;
    mediaStreamRef.current?.getTracks().forEach(track => track.stop());
    mediaStreamRef.current = null;

    audioContextRefs.current.input?.close();
    audioContextRefs.current.output?.close();
    audioContextRefs.current = { input: null, output: null };

    audioPlayback.current.sources.forEach(source => source.stop());
    audioPlayback.current.sources.clear();
    audioPlayback.current.nextStartTime = 0;

    onStatusChange('idle');
  }, [onStatusChange]);

  const sendImage = useCallback((base64Data: string) => {
    // Fix: Remove conditional check and use optional chaining to adhere to API guidelines.
    sessionPromiseRef.current?.then(session => {
        session.sendRealtimeInput({
            media: { data: base64Data, mimeType: 'image/jpeg' }
        });
    });
  }, []);
  
  const startSession = useCallback(async () => {
    onStatusChange('connecting');
    try {
      if (sessionPromiseRef.current) {
        await closeSession();
      }

      // Fix: Use process.env.API_KEY as per the guidelines.
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      audioContextRefs.current.input = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      audioContextRefs.current.output = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      audioPlayback.current.nextStartTime = audioContextRefs.current.output.currentTime;

      sessionPromiseRef.current = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-09-2025',
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Charon' } } },
          systemInstruction: SYSTEM_INSTRUCTION,
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          tools: [{ functionDeclarations: [displayRepairStepsDeclaration] }],
        },
        callbacks: {
          onopen: async () => {
             onStatusChange('active');
             mediaStreamRef.current = await navigator.mediaDevices.getUserMedia({ audio: true });
             const inputCtx = audioContextRefs.current.input;
             if (!inputCtx) return;

             mediaStreamSourceRef.current = inputCtx.createMediaStreamSource(mediaStreamRef.current);
             scriptProcessorRef.current = inputCtx.createScriptProcessor(4096, 1, 1);
             
             scriptProcessorRef.current.onaudioprocess = (event) => {
               const inputData = event.inputBuffer.getChannelData(0);
               const pcmBlob: Blob = {
                 data: encode(new Uint8Array(new Int16Array(inputData.map(x => x * 32768)).buffer)),
                 mimeType: 'audio/pcm;rate=16000',
               };
               // Fix: Remove conditional check and use optional chaining to adhere to API guidelines.
               sessionPromiseRef.current?.then(session => session.sendRealtimeInput({ media: pcmBlob }));
             };

             mediaStreamSourceRef.current.connect(scriptProcessorRef.current);
             scriptProcessorRef.current.connect(inputCtx.destination);
          },
          onmessage: async (message: LiveServerMessage) => {
            if (message.toolCall) {
              for (const fc of message.toolCall.functionCalls) {
                if (fc.name === 'displayRepairSteps') {
                  onTaskReceived(fc.args as any);
                  sessionPromiseRef.current?.then(session => {
                    session.sendToolResponse({
                      functionResponses: {
                        id: fc.id,
                        name: fc.name,
                        response: { result: "OK, task displayed." },
                      }
                    });
                  });
                }
              }
            }

            // Monitor when the assistant starts and stops speaking based on audio output and turn completion.
            const hasAudio = message.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
            if(hasAudio) {
              onAssistantSpeakingChange(true);
            }
            if(message.serverContent?.turnComplete) {
              onAssistantSpeakingChange(false);
              onTurnComplete();
            }

            const audioData = message.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
            if (audioData) {
                const outputCtx = audioContextRefs.current.output;
                if (!outputCtx) return;

                if (outputCtx.state === 'suspended') {
                    outputCtx.resume();
                }

                audioPlayback.current.nextStartTime = Math.max(
                    audioPlayback.current.nextStartTime,
                    outputCtx.currentTime
                );

                const audioBuffer = await decodeAudioData(decode(audioData), outputCtx, 24000, 1);
                const source = outputCtx.createBufferSource();
                source.buffer = audioBuffer;
                source.connect(outputCtx.destination);
                source.addEventListener('ended', () => {
                    audioPlayback.current.sources.delete(source);
                });
                source.start(audioPlayback.current.nextStartTime);
                audioPlayback.current.nextStartTime += audioBuffer.duration;
                audioPlayback.current.sources.add(source);
            }
          },
          onerror: (e: ErrorEvent) => {
            console.error('Session error:', e);
            onStatusChange('error', e.message);
            closeSession();
          },
          onclose: (e: CloseEvent) => {
            closeSession();
          },
        },
      });
      await sessionPromiseRef.current;
    } catch (err) {
      console.error("Failed to start session:", err);
      onStatusChange('error', (err as Error).message);
      closeSession();
    }
  }, [closeSession, onStatusChange, onTurnComplete, onTaskReceived, onAssistantSpeakingChange]);

  return { startSession, closeSession, sendImage };
};
