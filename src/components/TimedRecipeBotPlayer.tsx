import { useEffect, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Headphones,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  Square,
  Volume2,
  X,
} from 'lucide-react';
import type { Recipe } from '../types';
import {
  STUDIO_VOICES,
  buildStepSpokenText,
  formatCountdown,
  getPreferredBrowserVoices,
  getSavedVoiceId,
  getStepTiming,
  saveVoiceId,
  speakRecipeText,
  stopAllRecipeSpeech,
} from '../utils/recipeBot';
import { useLanguage } from '../context/LanguageContext';
import { UI_TEXT, localizePersons, localizeStepTimingLabel } from '../i18n/translations';
import { getLocalizedRecipeMeta } from '../i18n/recipeTelugu';

interface TimedRecipeBotPlayerProps {
  recipe: Recipe;
  servings: number;
  scaledSteps: string[];
  activeStepIndex: number;
  onChangeActiveStep: (idx: number) => void;
  onStepCompleted?: (idx: number) => void;
  completedStepsCount?: number;
  onResetCompleted?: () => void;
  voiceId?: string;
  onChangeVoiceId?: (voiceId: string) => void;
  externalStartTrigger?: number;
}

type BotRunState = 'idle' | 'speaking' | 'waiting' | 'paused' | 'finished';

export function TimedRecipeBotPlayer({
  recipe,
  servings,
  scaledSteps,
  activeStepIndex,
  onChangeActiveStep,
  onStepCompleted,
  completedStepsCount,
  onResetCompleted,
  voiceId: controlledVoiceId,
  onChangeVoiceId,
  externalStartTrigger,
}: TimedRecipeBotPlayerProps) {
  const { lang, isTelugu } = useLanguage();
  const t = UI_TEXT[lang];
  const meta = getLocalizedRecipeMeta(recipe, lang);

  const [runState, setRunState] = useState<BotRunState>('idle');
  const [pacingMode, setPacingMode] = useState<'kitchen' | 'preview'>('kitchen');
  const [speechRate, setSpeechRate] = useState<number>(1.0);
  const [secondsLeft, setSecondsLeft] = useState<number>(0);
  const [stepTotalSeconds, setStepTotalSeconds] = useState<number>(0);
  const [voiceError, setVoiceError] = useState<string | null>(null);

  const [internalVoiceId, setInternalVoiceId] = useState<string>(() =>
    lang === 'te' ? 'studio:te' : getSavedVoiceId()
  );
  const [browserVoices, setBrowserVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [isTestingVoice, setIsTestingVoice] = useState<boolean>(false);
  const [isVoicePopupOpen, setIsVoicePopupOpen] = useState<boolean>(false);
  const voicePopupRef = useRef<HTMLDivElement | null>(null);

  const activeVoiceId = controlledVoiceId ?? internalVoiceId;

  const activeVoiceShortName = (() => {
    const studioMatch = STUDIO_VOICES.find((sv) => sv.id === activeVoiceId);
    if (studioMatch) {
      return studioMatch.label.split('·')[0].trim();
    }
    if (activeVoiceId.startsWith('browser:')) {
      const uri = activeVoiceId.slice('browser:'.length);
      const browserMatch = browserVoices.find((bv) => bv.voiceURI === uri);
      if (browserMatch) {
        return browserMatch.name.split(' ')[0];
      }
    }
    return t.voiceLabel;
  })();

  useEffect(() => {
    if (!isVoicePopupOpen) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (voicePopupRef.current && !voicePopupRef.current.contains(event.target as Node)) {
        setIsVoicePopupOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsVoicePopupOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isVoicePopupOpen]);

  const runStateRef = useRef(runState);
  runStateRef.current = runState;
  const pacingModeRef = useRef(pacingMode);
  pacingModeRef.current = pacingMode;
  const speechRateRef = useRef(speechRate);
  speechRateRef.current = speechRate;
  const voiceIdRef = useRef(activeVoiceId);
  voiceIdRef.current = activeVoiceId;
  const stepsRef = useRef(scaledSteps);
  stepsRef.current = scaledSteps;
  const stepIndexRef = useRef(activeStepIndex);
  stepIndexRef.current = activeStepIndex;
  const langRef = useRef(lang);
  langRef.current = lang;

  // Automatically pair Telugu Studio Voice when switching to Telugu mode and English Studio Voice when switching back
  useEffect(() => {
    const nextVoice = lang === 'te' ? 'studio:te' : getSavedVoiceId() === 'studio:te' ? 'studio:en-IN' : getSavedVoiceId();
    if (onChangeVoiceId) {
      onChangeVoiceId(nextVoice);
    } else {
      setInternalVoiceId(nextVoice);
    }
    voiceIdRef.current = nextVoice;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang]);

  // Load ranked device voices as additional options to try
  useEffect(() => {
    const loadVoices = () => {
      setBrowserVoices(getPreferredBrowserVoices());
    };
    loadVoices();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.addEventListener?.('voiceschanged', loadVoices);
      return () => {
        window.speechSynthesis.removeEventListener?.('voiceschanged', loadVoices);
      };
    }
    return undefined;
  }, []);

  const handleSelectVoice = (nextId: string) => {
    stopAllRecipeSpeech();
    setIsTestingVoice(false);
    saveVoiceId(nextId);
    if (onChangeVoiceId) {
      onChangeVoiceId(nextId);
    } else {
      setInternalVoiceId(nextId);
    }
    if (runStateRef.current === 'speaking') {
      voiceIdRef.current = nextId;
      void runStep(stepIndexRef.current);
    }
  };

  const handleTestVoice = () => {
    if (isTestingVoice) {
      stopAllRecipeSpeech();
      setIsTestingVoice(false);
      return;
    }
    if (runStateRef.current === 'speaking') {
      setRunState('paused');
    }
    setIsTestingVoice(true);
    setVoiceError(null);
    const sampleLine = isTelugu
      ? `నమస్కారం! ${meta.name} వంటకాన్ని దశలవారీగా మీకు చెప్పడానికి నేను సిద్ధంగా ఉన్నాను. స్టవ్ సిద్ధమైనప్పుడు ప్రారంభించు నొక్కండి.`
      : `Namaskaram! I am ready to guide you step by step through ${recipe.name}. Press Start whenever your stove is ready.`;
    void speakRecipeText({
      text: sampleLine,
      voiceId: voiceIdRef.current,
      rate: speechRateRef.current,
      onStart: () => setIsTestingVoice(true),
      onEnd: () => setIsTestingVoice(false),
      onError: () => setIsTestingVoice(false),
    });
  };

  const computeSecondsForStep = (idx: number): number => {
    const stepText = stepsRef.current[idx] ?? '';
    if (pacingModeRef.current === 'preview') {
      return 10;
    }
    return getStepTiming(stepText).seconds;
  };

  useEffect(() => {
    stopAllRecipeSpeech();
    setRunState('idle');
    setIsTestingVoice(false);
    setSecondsLeft(0);
    setStepTotalSeconds(0);
    setVoiceError(null);
    return () => {
      stopAllRecipeSpeech();
    };
  }, [recipe.id]);

  const runStep = async (idx: number) => {
    const steps = stepsRef.current;
    if (idx < 0 || idx >= steps.length) {
      stopAllRecipeSpeech();
      setRunState('finished');
      setSecondsLeft(0);
      return;
    }

    onChangeActiveStep(idx);
    stepIndexRef.current = idx;
    setVoiceError(null);
    setIsTestingVoice(false);

    const stepText = steps[idx];
    const waitDuration = computeSecondsForStep(idx);
    const isLast = idx === steps.length - 1;
    const useTe = langRef.current === 'te';

    setStepTotalSeconds(waitDuration);
    setSecondsLeft(waitDuration);
    setRunState('speaking');

    const spokenLine = buildStepSpokenText({
      stepText,
      stepIndex: idx,
      totalSteps: steps.length,
      lang: langRef.current,
    });

    const ok = await speakRecipeText({
      text: spokenLine,
      voiceId: voiceIdRef.current,
      rate: speechRateRef.current,
      onStart: () => {
        if (runStateRef.current !== 'paused' && runStateRef.current !== 'idle') {
          setRunState('speaking');
        }
      },
      onEnd: () => {
        if (runStateRef.current === 'idle' || runStateRef.current === 'paused') {
          return;
        }
        if (isLast) {
          onStepCompleted?.(idx);
          setRunState('finished');
          setSecondsLeft(0);
        } else {
          setRunState('waiting');
        }
      },
      onError: () => {
        if (runStateRef.current === 'speaking') {
          if (isLast) {
            setRunState('finished');
          } else {
            setRunState('waiting');
          }
        }
      },
    });

    if (!ok && runStateRef.current === 'speaking') {
      setVoiceError(
        useTe
          ? 'ఆడియో ప్రారంభం కాలేదు; కానీ వంట టైమర్ కొనసాగుతోంది.'
          : 'Audio playback could not start; step countdown timer is still running.'
      );
      if (isLast) {
        setRunState('finished');
      } else {
        setRunState('waiting');
      }
    }
  };

  useEffect(() => {
    if (externalStartTrigger && externalStartTrigger > 0) {
      onResetCompleted?.();
      void runStep(0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [externalStartTrigger]);

  useEffect(() => {
    if (runState !== 'waiting') return;

    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          const currentIdx = stepIndexRef.current;
          onStepCompleted?.(currentIdx);
          const nextIdx = currentIdx + 1;
          if (nextIdx < stepsRef.current.length) {
            window.setTimeout(() => {
              void runStep(nextIdx);
            }, 150);
          } else {
            setRunState('finished');
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runState]);

  const allStepsMarkedDone =
    completedStepsCount !== undefined &&
    scaledSteps.length > 0 &&
    completedStepsCount >= scaledSteps.length;

  const handleStart = () => {
    if (runState === 'finished' || allStepsMarkedDone) {
      onResetCompleted?.();
      void runStep(0);
      return;
    }
    void runStep(activeStepIndex);
  };

  const handlePause = () => {
    stopAllRecipeSpeech();
    setIsTestingVoice(false);
    setRunState('paused');
  };

  const handleResume = () => {
    if (secondsLeft > 0) {
      setRunState('waiting');
    } else {
      void runStep(activeStepIndex);
    }
  };

  const handleStop = () => {
    stopAllRecipeSpeech();
    setIsTestingVoice(false);
    setRunState('idle');
    setSecondsLeft(0);
    setStepTotalSeconds(0);
  };

  const handleNextNow = () => {
    stopAllRecipeSpeech();
    setIsTestingVoice(false);
    onStepCompleted?.(activeStepIndex);
    const nextIdx = activeStepIndex + 1;
    if (nextIdx < scaledSteps.length) {
      void runStep(nextIdx);
    } else {
      setRunState('finished');
      setSecondsLeft(0);
    }
  };

  const handlePrevNow = () => {
    stopAllRecipeSpeech();
    setIsTestingVoice(false);
    const prevIdx = Math.max(0, activeStepIndex - 1);
    void runStep(prevIdx);
  };

  const adjustTime = (deltaSeconds: number) => {
    setSecondsLeft((prev) => {
      const next = Math.max(5, prev + deltaSeconds);
      setStepTotalSeconds((tot) => Math.max(tot, next));
      return next;
    });
  };

  const currentTiming = getStepTiming(scaledSteps[activeStepIndex] ?? '');
  const currentTimingLabel =
    pacingMode === 'preview'
      ? isTelugu
        ? '10 సెక.'
        : '10 sec'
      : localizeStepTimingLabel(currentTiming.label, lang);

  const progressPct =
    stepTotalSeconds > 0
      ? Math.min(100, Math.round(((stepTotalSeconds - secondsLeft) / stepTotalSeconds) * 100))
      : 0;

  return (
    <div className="bg-[#18191D] text-white rounded-2xl p-6 space-y-4">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs text-[#D4D6DE] font-medium">{t.timedBotHeader}</p>
          <h2 className="font-display text-xl font-semibold text-white mt-0.5 flex items-center gap-2.5">
            <span>
              {t.stepWord} {activeStepIndex + 1} {t.ofWord} {scaledSteps.length}
            </span>
            <span className="font-mono tabular-nums text-xs font-medium text-[#FBD38D]">
              · {currentTimingLabel}
            </span>
          </h2>
        </div>

        {/* Pacing Mode & Voice Speed Controls */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <div className="inline-flex items-center bg-white/10 rounded-lg p-0.5">
            <button
              type="button"
              onClick={() => setPacingMode('kitchen')}
              className={`px-2.5 py-1 rounded text-[11px] font-medium cursor-pointer transition-colors ${
                pacingMode === 'kitchen'
                  ? 'bg-[#A92F14] text-white font-semibold'
                  : 'text-[#E6E8EE] hover:text-white'
              }`}
            >
              {t.kitchenTime}
            </button>
            <button
              type="button"
              onClick={() => setPacingMode('preview')}
              className={`px-2.5 py-1 rounded text-[11px] font-medium cursor-pointer transition-colors ${
                pacingMode === 'preview'
                  ? 'bg-[#A92F14] text-white font-semibold'
                  : 'text-[#E6E8EE] hover:text-white'
              }`}
            >
              {t.quick10s}
            </button>
          </div>

          <div className="inline-flex items-center bg-white/10 rounded-lg p-0.5">
            {[
              { label: '0.85x', val: 0.85 },
              { label: '1x', val: 1.0 },
              { label: '1.15x', val: 1.15 },
            ].map((s) => (
              <button
                key={s.label}
                type="button"
                onClick={() => setSpeechRate(s.val)}
                className={`px-2 py-1 rounded text-[11px] font-mono cursor-pointer transition-colors ${
                  speechRate === s.val
                    ? 'bg-white text-[#18191D] font-semibold'
                    : 'text-[#E6E8EE] hover:text-white'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
          {/* Voice Popup Trigger */}
          <div className="relative" ref={voicePopupRef}>
            <button
              type="button"
              aria-haspopup="dialog"
              aria-expanded={isVoicePopupOpen}
              aria-label={t.voicePopupTitle}
              onClick={() => setIsVoicePopupOpen((open) => !open)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer ${
                isVoicePopupOpen
                  ? 'bg-[#A92F14] border-[#A92F14] text-white'
                  : 'bg-white/10 border-white/15 text-white hover:bg-white/20'
              }`}
            >
              <Headphones className="w-3.5 h-3.5 text-[#FBD38D] shrink-0" />
              <span className="max-w-[90px] truncate">{activeVoiceShortName}</span>
              <ChevronDown
                className={`w-3 h-3 text-[#E6E8EE] transition-transform ${
                  isVoicePopupOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {isVoicePopupOpen && (
              <div
                role="dialog"
                aria-label={t.voicePopupTitle}
                className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-3rem)] bg-[#25272E] border border-white/15 rounded-2xl shadow-2xl p-3.5 z-40 space-y-3"
              >
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/10">
                  <div className="flex items-center gap-2 min-w-0">
                    <Headphones className="w-4 h-4 text-[#FBD38D] shrink-0" />
                    <span className="text-xs font-semibold text-white truncate">
                      {t.voicePopupTitle}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={handleTestVoice}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#A92F14] hover:bg-[#8D2610] text-[11px] font-semibold text-white transition-colors cursor-pointer"
                    >
                      {isTestingVoice ? (
                        <>
                          <Loader2 className="w-3 h-3 animate-spin" />
                          <span>{t.stopPreview}</span>
                        </>
                      ) : (
                        <>
                          <Volume2 className="w-3 h-3" />
                          <span>{t.tryVoice}</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      aria-label="Close voice selector"
                      onClick={() => setIsVoicePopupOpen(false)}
                      className="p-1 rounded-lg text-[#D4D6DE] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="max-h-64 overflow-y-auto space-y-3 pr-0.5">
                  <div className="space-y-1">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-[#B4B8C4] px-2">
                      {t.studioVoicesGroup}
                    </p>
                    {STUDIO_VOICES.map((sv) => {
                      const isSelected = activeVoiceId === sv.id;
                      return (
                        <button
                          key={sv.id}
                          type="button"
                          onClick={() => handleSelectVoice(sv.id)}
                          className={`w-full text-left px-2.5 py-2 rounded-xl flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                            isSelected
                              ? 'bg-[#A92F14]/20 border border-[#A92F14]/60 text-white'
                              : 'border border-transparent hover:bg-white/8 text-[#F1F2F6]'
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-medium truncate">{sv.label}</p>
                            <p className="text-[10px] text-[#B4B8C4] truncate">{sv.accent}</p>
                          </div>
                          {isSelected && (
                            <Check className="w-3.5 h-3.5 text-[#FBD38D] shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {browserVoices.length > 0 && (
                    <div className="space-y-1 pt-2 border-t border-white/10">
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-[#B4B8C4] px-2">
                        {t.deviceVoicesGroup}
                      </p>
                      {browserVoices.map((bv, idx) => {
                        const val = `browser:${bv.voiceURI}`;
                        const isSelected = activeVoiceId === val;
                        return (
                          <button
                            key={`${val}:${idx}`}
                            type="button"
                            onClick={() => handleSelectVoice(val)}
                            className={`w-full text-left px-2.5 py-2 rounded-xl flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                              isSelected
                                ? 'bg-[#A92F14]/20 border border-[#A92F14]/60 text-white'
                                : 'border border-transparent hover:bg-white/8 text-[#F1F2F6]'
                            }`}
                          >
                            <div className="min-w-0">
                              <p className="text-xs font-medium truncate">{bv.name}</p>
                              <p className="text-[10px] text-[#B4B8C4] truncate">{bv.lang}</p>
                            </div>
                            {isSelected && (
                              <Check className="w-3.5 h-3.5 text-[#FBD38D] shrink-0" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Current Step Text */}
      <div className="bg-white/8 border border-white/12 rounded-xl p-4 space-y-3">
        <p className="text-base text-[#F8F8FA] leading-relaxed">
          {scaledSteps[activeStepIndex]}
        </p>

        {/* Live Status & Step Countdown Progress */}
        {runState === 'idle' && (
          <p className="text-xs text-[#D4D6DE]">
            {t.idleHint1}{' '}
            <button
              type="button"
              onClick={() => setIsVoicePopupOpen(true)}
              className="font-semibold text-white underline underline-offset-2 hover:text-[#FBD38D] cursor-pointer"
            >
              {t.voiceLabel}
            </button>{' '}
            {t.idleHint2} <strong className="text-white">{t.startBtn}</strong>. {t.idleHint3}{' '}
            {t.stepWord} {activeStepIndex + 1}, {t.idleHint4} ({currentTimingLabel}), {t.idleHint5}
          </p>
        )}

        {runState === 'speaking' && (
          <div className="flex items-center gap-2 text-xs text-[#FBD38D] font-medium">
            <Volume2 className="w-4 h-4 shrink-0" />
            <span>
              {t.stepWord} {activeStepIndex + 1} · {t.speakingAloud}
            </span>
          </div>
        )}

        {(runState === 'waiting' || runState === 'paused') && (
          <div className="space-y-2 pt-1">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 text-[#FBD38D] font-medium">
                <Clock className="w-3.5 h-3.5" />
                {runState === 'paused' ? (
                  <span>
                    {t.pausedWord} · {formatCountdown(secondsLeft)} {t.pausedRemaining}
                  </span>
                ) : (
                  <span>
                    {t.cookingTimer}{' '}
                    <strong className="font-mono tabular-nums">
                      {formatCountdown(secondsLeft)}
                    </strong>{' '}
                    ({t.untilStep} {activeStepIndex + 2})
                  </span>
                )}
              </span>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => adjustTime(-30)}
                  className="px-2 py-0.5 rounded bg-white/10 hover:bg-white/20 font-mono text-[11px] cursor-pointer"
                >
                  {isTelugu ? '-30 సెక.' : '-30s'}
                </button>
                <button
                  type="button"
                  onClick={() => adjustTime(60)}
                  className="px-2 py-0.5 rounded bg-white/10 hover:bg-white/20 font-mono text-[11px] cursor-pointer"
                >
                  {isTelugu ? '+1 నిమి.' : '+1m'}
                </button>
              </div>
            </div>

            <div className="h-1.5 w-full bg-white/15 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#A92F14] transition-all duration-500"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        )}

        {runState === 'finished' && (
          <div className="flex items-center gap-2 text-xs text-[#68D391] font-medium">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>
              {t.allStepsComplete} {meta.name} ({localizePersons(servings, lang)}). {t.readyToServe}
            </span>
          </div>
        )}
      </div>

      {voiceError && (
        <p className="text-xs text-[#FBD38D] bg-white/10 rounded-lg px-3 py-2">{voiceError}</p>
      )}

      {/* Primary Action Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {runState === 'idle' || runState === 'finished' ? (
            <button
              type="button"
              onClick={handleStart}
              className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-semibold bg-[#A92F14] hover:bg-[#8D2610] text-white rounded-lg transition-colors cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>
                {runState === 'finished' || allStepsMarkedDone ? t.startAgainBtn : t.startBtn}
              </span>
            </button>
          ) : (
            <>
              <button
                type="button"
                aria-label="Previous step"
                onClick={handlePrevNow}
                disabled={activeStepIndex === 0}
                className="p-2.5 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-35 transition-colors cursor-pointer"
              >
                <SkipBack className="w-4 h-4" />
              </button>

              {runState === 'paused' ? (
                <button
                  type="button"
                  onClick={handleResume}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold bg-[#A92F14] hover:bg-[#8D2610] text-white rounded-lg transition-colors cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>{t.resumeBtn}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handlePause}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold bg-[#A92F14] hover:bg-[#8D2610] text-white rounded-lg transition-colors cursor-pointer"
                >
                  <Pause className="w-4 h-4" />
                  <span>{t.pauseBtn}</span>
                </button>
              )}

              <button
                type="button"
                title={t.repeatBtn}
                onClick={() => void runStep(activeStepIndex)}
                className="inline-flex items-center gap-1.5 px-3 py-2.5 text-xs font-semibold rounded-lg bg-white/10 hover:bg-white/20 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{t.repeatBtn}</span>
              </button>

              {activeStepIndex < scaledSteps.length - 1 && (
                <button
                  type="button"
                  onClick={handleNextNow}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold rounded-lg bg-white/15 hover:bg-white/25 transition-colors cursor-pointer"
                >
                  <span>{t.nextStepNowBtn}</span>
                  <SkipForward className="w-3.5 h-3.5" />
                </button>
              )}

              <button
                type="button"
                title={t.stopBtn}
                onClick={handleStop}
                className="inline-flex items-center gap-1.5 px-3 py-2.5 text-xs font-medium text-[#D4D6DE] hover:text-white rounded-lg bg-white/5 hover:bg-white/15 transition-colors cursor-pointer"
              >
                <Square className="w-3.5 h-3.5" />
                <span>{t.stopBtn}</span>
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
