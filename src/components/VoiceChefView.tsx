import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bot,
  Check,
  Minus,
  Pause,
  Plus,
  Send,
  Volume2,
} from 'lucide-react';
import type { Recipe } from '../types';
import { ALL_RECIPES } from '../data/recipes';
import {
  getSavedVoiceId,
  getStepTiming,
  processBotCommand,
  speakRecipeText,
  stopAllRecipeSpeech,
} from '../utils/recipeBot';
import { useLanguage } from '../context/LanguageContext';
import { UI_TEXT, localizePersons, localizeStepTimingLabel } from '../i18n/translations';
import { getLocalizedRecipeMeta, getLocalizedScaledSteps } from '../i18n/recipeTelugu';
import { TimedRecipeBotPlayer } from './TimedRecipeBotPlayer';

interface VoiceChefViewProps {
  selectedRecipe: Recipe;
  servings: number;
  ownedPantryIds: Set<string>;
  onSelectRecipe: (recipe: Recipe) => void;
  onChangeServings: (servings: number) => void;
  onOpenRecipeDetail: (recipe: Recipe, servings: number) => void;
}

interface BotMessage {
  id: string;
  role: 'user' | 'bot';
  text: string;
  spokenText?: string;
}

const QUICK_COMMANDS_EN = [
  'Start',
  'Next step',
  'Repeat',
  'Read ingredients',
  'What is missing?',
  'Nutrition',
  'Cook for 6 persons',
];

const QUICK_COMMANDS_TE = [
  'ప్రారంభించు',
  'తర్వాత',
  'మళ్ళీ చెప్పు',
  'పదార్థాలు',
  'లేనివి',
  'పోషకాలు',
  '6 మందికి వండు',
];

export function VoiceChefView({
  selectedRecipe,
  servings,
  ownedPantryIds,
  onSelectRecipe,
  onChangeServings,
  onOpenRecipeDetail,
}: VoiceChefViewProps) {
  const { lang, isTelugu } = useLanguage();
  const t = UI_TEXT[lang];
  const activeMeta = useMemo(
    () => getLocalizedRecipeMeta(selectedRecipe, lang),
    [selectedRecipe, lang]
  );

  const [selectedVoiceId, setSelectedVoiceId] = useState<string>(() =>
    lang === 'te' ? 'studio:te' : getSavedVoiceId()
  );
  const [activeStep, setActiveStep] = useState(0);
  const [completedSteps, setCompletedSteps] = useState<Set<number>>(new Set());
  const [externalStartTrigger, setExternalStartTrigger] = useState(0);
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);

  const buildWelcomeText = (recipeName: string, count: number, language: 'en' | 'te') =>
    language === 'te'
      ? `నమస్కారం! నేను మీ సౌరా అసిస్టెంట్. ${recipeName} (${localizePersons(count, 'te')}) వండటానికి "ప్రారంభించు" నొక్కండి — ఎప్పుడైనా వాయిస్ మార్చడానికి "వాయిస్" బటన్ నొక్కవచ్చు. ప్రతి దశను దాని వంట సమయానికి తగ్గట్టుగా చెబుతాను. పదార్థాలు, లేనివి, పోషకాలు లేదా "6 మందికి వండు" అని కూడా అడగవచ్చు.`
      : `Namaskaram! I am Soura Assistant. Press Start whenever you are ready to cook ${recipeName} for ${localizePersons(count, 'en')} — you can click the Voice button anytime to switch or preview narrators. I will speak each step according to its cooking timer. You can also ask me for ingredients, missing items, nutrition, or type "Cook for 6 persons" to scale quantities.`;

  const [messages, setMessages] = useState<BotMessage[]>(() => [
    {
      id: 'welcome',
      role: 'bot',
      text: buildWelcomeText(activeMeta.name, servings, lang),
    },
  ]);
  const [input, setInput] = useState('');

  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const selectedVoiceRef = useRef(selectedVoiceId);
  selectedVoiceRef.current = selectedVoiceId;

  const scaledSteps = useMemo(
    () => getLocalizedScaledSteps(selectedRecipe, servings, lang),
    [selectedRecipe, servings, lang]
  );

  useEffect(() => {
    setMessages((prev) => {
      if (prev.length === 1 && prev[0].id === 'welcome') {
        return [
          {
            id: 'welcome',
            role: 'bot',
            text: buildWelcomeText(activeMeta.name, servings, lang),
          },
        ];
      }
      return prev;
    });
  }, [lang, activeMeta.name, servings]);

  useEffect(() => {
    return () => {
      stopAllRecipeSpeech();
    };
  }, []);

  useEffect(() => {
    setActiveStep(0);
    setCompletedSteps(new Set());
    setSpeakingMsgId(null);
  }, [selectedRecipe.id]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const speakMessage = (id: string, textToSpeak: string) => {
    if (speakingMsgId === id) {
      stopAllRecipeSpeech();
      setSpeakingMsgId(null);
      return;
    }
    setSpeakingMsgId(id);
    void speakRecipeText({
      text: textToSpeak,
      voiceId: selectedVoiceRef.current,
      rate: 1.0,
      onStart: () => setSpeakingMsgId(id),
      onEnd: () => setSpeakingMsgId(null),
      onError: () => setSpeakingMsgId(null),
    });
  };

  const handleRunCommand = (commandText?: string) => {
    const text = (commandText ?? input).trim();
    if (!text) return;

    setInput('');
    const userMsg: BotMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text,
    };

    const result = processBotCommand({
      input: text,
      recipe: selectedRecipe,
      servings,
      activeStep,
      ownedPantryIds,
      lang,
    });

    if (result.switchRecipe) {
      onSelectRecipe(result.switchRecipe);
    }
    if (typeof result.newServings === 'number') {
      onChangeServings(result.newServings);
    }
    if (typeof result.jumpToStep === 'number') {
      setActiveStep(result.jumpToStep);
    }
    if (result.startGuidedSession) {
      setExternalStartTrigger((n) => n + 1);
    }

    const botMsgId = `b-${Date.now() + 1}`;
    const botMsg: BotMessage = {
      id: botMsgId,
      role: 'bot',
      text: result.reply,
      spokenText: result.spokenText ?? result.reply,
    };

    setMessages((prev) => [...prev, userMsg, botMsg]);
  };

  const quickCommands = isTelugu ? QUICK_COMMANDS_TE : QUICK_COMMANDS_EN;

  return (
    <div className="space-y-6">
      {/* Recipe Bot Header */}
      <div className="bg-white border border-[#E4E5EA] rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#A92F14] text-white flex items-center justify-center shrink-0">
            <Bot className="w-6 h-6" />
          </div>
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#18191D]">
              {t.botPageTitle}
            </h1>
            <p className="text-sm text-[#5B5E68] mt-0.5">{t.botPageSubtitle}</p>
          </div>
        </div>
      </div>

      {/* Main Split: Left Timed Start Bot & Step Schedule, Right Command Bot */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-6 space-y-5">
          {/* Dish & Person Selector */}
          <div className="bg-white border border-[#E4E5EA] rounded-2xl p-5 space-y-3">
            <div>
              <label className="block text-xs font-medium text-[#5B5E68] mb-1">
                {t.activeDishLabel}
              </label>
              <select
                value={selectedRecipe.id}
                onChange={(e) => {
                  const found = ALL_RECIPES.find((r) => r.id === e.target.value);
                  if (found) onSelectRecipe(found);
                }}
                className="w-full px-3 py-2.5 text-sm font-medium bg-[#F8F8FA] border border-[#E4E5EA] rounded-lg text-[#18191D] focus:outline-none focus:border-[#A92F14]"
              >
                <optgroup label={t.andhraRecipesGroup}>
                  {ALL_RECIPES.filter((r) => r.region === 'Andhra').map((r) => {
                    const rm = getLocalizedRecipeMeta(r, lang);
                    return (
                      <option key={r.id} value={r.id}>
                        {r.number}. {rm.name} {rm.subtitle ? `(${rm.subtitle})` : ''}
                      </option>
                    );
                  })}
                </optgroup>
                <optgroup label={t.telanganaRecipesGroup}>
                  {ALL_RECIPES.filter((r) => r.region === 'Telangana').map((r) => {
                    const rm = getLocalizedRecipeMeta(r, lang);
                    return (
                      <option key={r.id} value={r.id}>
                        {r.number}. {rm.name} {rm.subtitle ? `(${rm.subtitle})` : ''}
                      </option>
                    );
                  })}
                </optgroup>
              </select>
            </div>

            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs">
                <span className="text-[#5B5E68] font-medium">{t.cookingForLabel}</span>
                <div className="inline-flex items-center gap-1 bg-[#F8F8FA] border border-[#E4E5EA] rounded-lg p-1">
                  <button
                    type="button"
                    aria-label="Decrease persons"
                    onClick={() => onChangeServings(Math.max(1, servings - 1))}
                    className="w-6 h-6 rounded hover:bg-[#E4E5EA] flex items-center justify-center cursor-pointer"
                  >
                    <Minus className="w-3 h-3" />
                  </button>
                  <span className="font-mono tabular-nums font-semibold px-2 text-[#18191D]">
                    {localizePersons(servings, lang)}
                  </span>
                  <button
                    type="button"
                    aria-label="Increase persons"
                    onClick={() => onChangeServings(Math.min(24, servings + 1))}
                    className="w-6 h-6 rounded hover:bg-[#E4E5EA] flex items-center justify-center cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onOpenRecipeDetail(selectedRecipe, servings)}
                className="text-xs font-semibold text-[#A92F14] hover:underline cursor-pointer"
              >
                {t.openNutritionBuy}
              </button>
            </div>
          </div>

          {/* Timed Step-by-Step Start Bot */}
          <TimedRecipeBotPlayer
            recipe={selectedRecipe}
            servings={servings}
            scaledSteps={scaledSteps}
            activeStepIndex={activeStep}
            onChangeActiveStep={setActiveStep}
            onStepCompleted={(idx) =>
              setCompletedSteps((prev) => new Set(prev).add(idx))
            }
            completedStepsCount={completedSteps.size}
            onResetCompleted={() => setCompletedSteps(new Set())}
            voiceId={selectedVoiceId}
            onChangeVoiceId={setSelectedVoiceId}
            externalStartTrigger={externalStartTrigger}
          />

          {/* Timed Steps Overview */}
          <div className="bg-white border border-[#E4E5EA] rounded-2xl p-5 space-y-2.5">
            <div className="flex items-center justify-between pb-2 border-b border-[#E4E5EA]">
              <h2 className="font-display text-base font-semibold text-[#18191D]">
                {t.stepSchedule} ({scaledSteps.length} {t.stepsWord})
              </h2>
              <div className="flex items-center gap-3 text-xs">
                <span className="font-mono tabular-nums text-[#5B5E68]">
                  {completedSteps.size}/{scaledSteps.length} {t.doneWord}
                </span>
                {completedSteps.size > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setCompletedSteps(new Set());
                      setActiveStep(0);
                    }}
                    className="font-semibold text-[#A92F14] hover:underline cursor-pointer"
                  >
                    {t.resetWord}
                  </button>
                )}
              </div>
            </div>
            <div className="max-h-[300px] overflow-y-auto space-y-2 pr-1">
              {scaledSteps.map((step, idx) => {
                const isCurrent = idx === activeStep;
                const isDone = completedSteps.has(idx);
                const timing = getStepTiming(step);
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setActiveStep(idx)}
                    className={`w-full text-left p-3 rounded-lg border text-xs leading-relaxed flex items-start justify-between gap-3 transition-colors cursor-pointer ${
                      isCurrent
                        ? 'bg-[#F8F8FA] border-[#A92F14] text-[#18191D]'
                        : 'bg-white border-[#F1F2F6] text-[#5B5E68] hover:border-[#E4E5EA] hover:text-[#18191D]'
                    }`}
                  >
                    <div className="flex items-start gap-2 min-w-0">
                      {isDone ? (
                        <span className="w-4 h-4 rounded-full bg-[#1E6B43] text-white flex items-center justify-center shrink-0 mt-0.5">
                          <Check className="w-2.5 h-2.5" />
                        </span>
                      ) : (
                        <span className="font-mono tabular-nums font-semibold text-[#A92F14] shrink-0">
                          {idx + 1}.
                        </span>
                      )}
                      <span className={isDone ? 'line-through text-[#6E727E]' : ''}>{step}</span>
                    </div>
                    <span className="font-mono tabular-nums text-[11px] text-[#5B5E68] whitespace-nowrap shrink-0">
                      {localizeStepTimingLabel(timing.label, lang)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Right: Interactive Zero-Token Recipe Command Bot */}
        <section className="lg:col-span-6 bg-white border border-[#E4E5EA] rounded-2xl flex flex-col h-[690px] overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E4E5EA]">
            <h2 className="font-display text-lg font-semibold text-[#18191D]">
              {t.quickCommandBot}
            </h2>
            <p className="text-xs text-[#5B5E68]">{t.quickCommandSub}</p>
          </div>

          <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-[#F8F8FA]">
            {messages.map((msg) => {
              const isBot = msg.role === 'bot';
              const isSpeakingThis = speakingMsgId === msg.id;

              return (
                <div
                  key={msg.id}
                  className={`flex ${isBot ? 'justify-start' : 'justify-end'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed space-y-2 ${
                      isBot
                        ? 'bg-white border border-[#E4E5EA] text-[#18191D]'
                        : 'bg-[#18191D] text-white'
                    }`}
                  >
                    <p className="whitespace-pre-line">{msg.text}</p>

                    {isBot && (
                      <div className="pt-1 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => speakMessage(msg.id, msg.spokenText || msg.text)}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#A92F14] hover:text-[#8D2610] cursor-pointer"
                        >
                          {isSpeakingThis ? (
                            <>
                              <Pause className="w-3.5 h-3.5" />
                              <span>{t.stopAudioBtn}</span>
                            </>
                          ) : (
                            <>
                              <Volume2 className="w-3.5 h-3.5" />
                              <span>{t.speakBtn}</span>
                            </>
                          )}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
            <div ref={chatEndRef} />
          </div>

          <div className="p-4 border-t border-[#E4E5EA] bg-white space-y-3">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {quickCommands.map((cmd) => (
                <button
                  key={cmd}
                  type="button"
                  onClick={() => handleRunCommand(cmd)}
                  className="px-3 py-1.5 text-xs font-medium bg-[#F1F2F6] hover:bg-[#E4E5EA] text-[#18191D] rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                >
                  {cmd}
                </button>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleRunCommand();
              }}
              className="flex items-center gap-2"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={t.botInputPlaceholder}
                className="flex-1 px-4 py-2.5 text-sm bg-[#F8F8FA] border border-[#E4E5EA] rounded-xl text-[#18191D] placeholder:text-[#6E727E] focus:outline-none focus:border-[#A92F14] focus:bg-white"
              />
              <button
                type="submit"
                disabled={!input.trim()}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-white bg-[#A92F14] hover:bg-[#8D2610] disabled:opacity-40 rounded-xl transition-colors cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span>{t.sendBtn}</span>
              </button>
            </form>
          </div>
        </section>
      </div>
    </div>
  );
}
