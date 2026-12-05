import type { Recipe } from '../types';
import type { Language } from '../context/LanguageContext';
import { ALL_RECIPES } from '../data/recipes';
import { PANTRY_MAP } from '../data/pantry';
import {
  calculatePackCount,
  formatINR,
  getMealKitPrice,
  getScaledIngredientDisplay,
  scaleNutrition,
} from './scaling';
import {
  TELUGU_PANTRY_META,
  TELUGU_RECIPE_META,
  getLocalizedRecipeMeta,
  getLocalizedScaledSteps,
  localizeIngredientName,
  localizeUnitText,
} from '../i18n/recipeTelugu';
import { localizeCategory, localizeRegion } from '../i18n/translations';

export interface StepTiming {
  seconds: number;
  label: string;
  isLongSoak?: boolean;
}

export function formatCountdown(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function getStepTiming(stepText: string): StepTiming {
  const text = stepText.toLowerCase();

  // Long soaking / overnight fermentation steps (English & Telugu)
  if (text.includes('overnight') || text.includes('రాత్రంతా')) {
    return { seconds: 120, label: 'Overnight soak', isLongSoak: true };
  }
  const hourRange = text.match(/(\d+)\s*[–-]\s*(\d+)\s*(?:hours?|గంటలు?)/);
  if (hourRange) {
    return {
      seconds: 120,
      label: `Soak ${hourRange[1]}–${hourRange[2]} hrs`,
      isLongSoak: true,
    };
  }
  const singleHour = text.match(/(\d+)\s*(?:hours?|గంటలు?)/);
  if (singleHour) {
    return {
      seconds: 120,
      label: `Soak ${singleHour[1]} hr${singleHour[1] === '1' ? '' : 's'}`,
      isLongSoak: true,
    };
  }

  // Explicit minute ranges like "2–3 minutes" or "2–3 నిమిషాలు" -> realistic midpoint
  const minRange = text.match(/(\d+)\s*[–-]\s*(\d+)\s*(?:minutes?|నిమిషాలు?|నిమి\.?)/);
  if (minRange) {
    const low = parseInt(minRange[1], 10);
    const high = parseInt(minRange[2], 10);
    const midSeconds = Math.round(((low + high) / 2) * 60);
    return { seconds: midSeconds, label: `${minRange[1]}–${minRange[2]} min` };
  }

  // Explicit single minute count like "15 minutes" or "15 నిమిషాలు"
  const singleMin = text.match(/(\d+)\s*(?:minutes?|నిమిషాలు?|నిమి\.?)/);
  if (singleMin) {
    const mins = parseInt(singleMin[1], 10);
    return { seconds: mins * 60, label: `${mins} min` };
  }

  // Explicit second ranges or single seconds like "30–45 seconds" or "30 seconds"
  const secRange = text.match(/(\d+)\s*[–-]\s*(\d+)\s*(?:seconds?|secs?|సెకన్లు|సెక\.?)/);
  if (secRange) {
    const low = parseInt(secRange[1], 10);
    const high = parseInt(secRange[2], 10);
    return { seconds: Math.round((low + high) / 2), label: `${secRange[1]}–${secRange[2]} sec` };
  }
  const singleSec = text.match(/(\d+)\s*(?:seconds?|secs?|సెకన్లు|సెక\.?)/);
  if (singleSec) {
    const secs = parseInt(singleSec[1], 10);
    return { seconds: secs, label: `${secs} sec` };
  }

  if (text.includes('for a minute') || text.includes('1 నిమిషం')) {
    return { seconds: 60, label: '1 min' };
  }

  // Action-based realistic kitchen step durations (English & Telugu)
  if (
    text.includes('pressure-cook') ||
    text.includes('pressure cooker') ||
    text.includes('until tender') ||
    text.includes('fully cooked') ||
    text.includes('ప్రెషర్ కుక్కర్') ||
    text.includes('మెత్తగా ఉడికి')
  ) {
    return { seconds: 300, label: '5 min' };
  }
  if (
    text.includes('deep-fry') ||
    text.includes('fry until') ||
    text.includes('cook until') ||
    text.includes('simmer until') ||
    text.includes('thickens') ||
    text.includes('వేయించ') ||
    text.includes('చిక్కబడే') ||
    text.includes('బంగారు రంగు')
  ) {
    return { seconds: 240, label: '4 min' };
  }
  if (text.includes('boil') || text.includes('evaporates') || text.includes('మరిగించ') || text.includes('ఉడికించ')) {
    return { seconds: 300, label: '5 min' };
  }
  if (
    text.includes('sauté') ||
    text.includes('dry-roast') ||
    text.includes('roast') ||
    text.includes('knead') ||
    text.includes('stuff') ||
    text.includes('flatten') ||
    text.includes('shape') ||
    text.includes('roll') ||
    text.includes('పిసికి') ||
    text.includes('ఒత్తి') ||
    text.includes('దోరగా')
  ) {
    return { seconds: 120, label: '2 min' };
  }
  if (
    text.includes('grind') ||
    text.includes('mash') ||
    text.includes('peel') ||
    text.includes('grate') ||
    text.includes('chop') ||
    text.includes('slice') ||
    text.includes('wash') ||
    text.includes('clean') ||
    text.includes('రుబ్బ') ||
    text.includes('కడిగి') ||
    text.includes('తరిగి') ||
    text.includes('తురుమ')
  ) {
    return { seconds: 90, label: '1.5 min' };
  }
  if (
    text.includes('heat') ||
    text.includes('tempering') ||
    text.includes('drizzle') ||
    text.includes('spread') ||
    text.includes('flip') ||
    text.includes('తాలింపు') ||
    text.includes('వేడి చే')
  ) {
    return { seconds: 60, label: '1 min' };
  }
  if (text.includes('cool') || text.includes('rest') || text.includes('చల్లార')) {
    return { seconds: 180, label: '3 min' };
  }
  if (
    text.includes('garnish') ||
    text.includes('serve') ||
    text.includes('pour') ||
    text.includes('mix') ||
    text.includes('add') ||
    text.includes('వడ్డించ') ||
    text.includes('కలప')
  ) {
    return { seconds: 45, label: '45 sec' };
  }

  return { seconds: 60, label: '1 min' };
}

export function buildStepSpokenText(params: {
  stepText: string;
  stepIndex: number;
  totalSteps: number;
  lang: Language;
}): string {
  const { stepText, stepIndex, totalSteps, lang } = params;
  const isLast = stepIndex >= totalSteps - 1;
  const useTe = lang === 'te';

  const leadIn = useTe
    ? stepIndex === 0
      ? 'మొదట, '
      : isLast
        ? 'చివరగా, '
        : 'తర్వాత, '
    : stepIndex === 0
      ? 'First, '
      : isLast
        ? 'Finally, '
        : 'Next, ';

  if (isLast) {
    const closing = useTe
      ? ' మీ వంటకం వడ్డించడానికి సిద్ధంగా ఉంది.'
      : ' Your dish is ready to serve.';
    return `${leadIn}${stepText}${closing}`;
  }

  return `${leadIn}${stepText}`;
}

export interface BotActionResult {
  reply: string;
  spokenText?: string;
  switchRecipe?: Recipe;
  newServings?: number;
  jumpToStep?: number;
  startGuidedSession?: boolean;
}

function findMatchingRecipes(query: string): Recipe[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  // Exact or substring dish name match first (English & Telugu)
  const exactMatches = ALL_RECIPES.filter((r) => {
    const teMeta = TELUGU_RECIPE_META[r.id];
    return (
      q.includes(r.name.toLowerCase()) ||
      (r.subtitle && q.includes(r.subtitle.toLowerCase())) ||
      (teMeta &&
        (q.includes(teMeta.name.toLowerCase()) || q.includes(teMeta.subtitle.toLowerCase())))
    );
  });
  if (exactMatches.length > 0) return exactMatches;

  // Token overlap matching across English and Telugu names/ingredients
  const words = q
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter(
      (w) =>
        w.length >= 2 &&
        ![
          'how',
          'make',
          'cook',
          'recipe',
          'for',
          'the',
          'show',
          'tell',
          'give',
          'with',
          'andhra',
          'telangana',
          'persons',
          'people',
          'dish',
          'dishes',
          'వండు',
          'చూపించు',
          'ఆంధ్ర',
          'తెలంగాణ',
        ].includes(w)
    );

  if (words.length === 0) return [];

  return ALL_RECIPES.filter((r) => {
    const teMeta = TELUGU_RECIPE_META[r.id];
    const ingNames = r.ingredients
      .map((i) => {
        const tePantry = TELUGU_PANTRY_META[i.pantryId];
        return `${i.name} ${tePantry?.name ?? ''}`;
      })
      .join(' ');
    const haystack = `${r.name} ${r.subtitle ?? ''} ${r.category} ${teMeta?.name ?? ''} ${
      teMeta?.subtitle ?? ''
    } ${ingNames}`.toLowerCase();
    return words.every((w) => haystack.includes(w));
  });
}

export function processBotCommand(params: {
  input: string;
  recipe: Recipe;
  servings: number;
  activeStep: number;
  ownedPantryIds: Set<string>;
  lang?: Language;
}): BotActionResult {
  const { input, recipe, servings, activeStep, ownedPantryIds, lang = 'en' } = params;
  const isTe = lang === 'te';
  const raw = input.trim();
  const q = raw.toLowerCase();

  // 1. Check if user wants to scale servings ("for 6 persons", "6 మందికి", etc.)
  const servingMatch = q.match(
    /(?:for|to|scale\s+to|make\s+for|cook\s+for|serve|servings?)\s+(\d{1,2})(?:\s*(?:persons?|people|members?|servings?|p))?/i
  );
  const teluguServingMatch = raw.match(/(\d{1,2})\s*(?:మంది|మందికి|వ్యక్తుల|వ్యక్తి)/);
  const standaloneServingMatch = q.match(/^(\d{1,2})\s*(?:persons?|people|members?|servings?)$/i);
  const parsedCount = servingMatch
    ? parseInt(servingMatch[1], 10)
    : teluguServingMatch
      ? parseInt(teluguServingMatch[1], 10)
      : standaloneServingMatch
        ? parseInt(standaloneServingMatch[1], 10)
        : null;

  // Check if they also named a different recipe in the same sentence
  const matchedDishes = findMatchingRecipes(q);
  const switchedDish =
    matchedDishes.length === 1 && matchedDishes[0].id !== recipe.id
      ? matchedDishes[0]
      : undefined;

  const targetRecipe = switchedDish ?? recipe;
  const targetMeta = getLocalizedRecipeMeta(targetRecipe, lang);
  const targetServings =
    parsedCount && parsedCount >= 1 && parsedCount <= 24 ? parsedCount : servings;
  const scaledSteps = getLocalizedScaledSteps(targetRecipe, targetServings, lang);
  const personsText = isTe
    ? targetServings === 1
      ? '1 వ్యక్తికి'
      : `${targetServings} మందికి`
    : `${targetServings} ${targetServings === 1 ? 'person' : 'persons'}`;

  // If user switched dish AND/OR changed servings
  if (switchedDish) {
    const firstStep = scaledSteps[0];
    const intro = isTe
      ? `${targetMeta.name} (${personsText}) ఎంచుకున్నాను. మొత్తం సమయం ${switchedDish.prepMinutes + switchedDish.cookMinutes} నిమిషాలు. మొదట, ${firstStep}`
      : `Switched to ${switchedDish.name} (${switchedDish.region} · ${switchedDish.category}) for ${personsText}. Total time is ${switchedDish.prepMinutes + switchedDish.cookMinutes} minutes. First, ${firstStep}`;
    return {
      reply: intro,
      spokenText: intro,
      switchRecipe: switchedDish,
      newServings: targetServings,
      jumpToStep: 0,
    };
  }

  if (parsedCount && parsedCount >= 1 && parsedCount <= 24) {
    const ingPreview = targetRecipe.ingredients
      .slice(0, 6)
      .map(
        (ing) =>
          `${localizeIngredientName(ing.name, ing.pantryId, lang)} (${localizeUnitText(
            getScaledIngredientDisplay(
              ing.baseAmount,
              ing.unit,
              targetRecipe.baseServings,
              targetServings
            ),
            lang
          )})`
      )
      .join(', ');
    const kitPrice = getMealKitPrice(targetRecipe, targetServings);
    const reply = isTe
      ? `${targetMeta.name} కొలతలను ${personsText} మార్చాను. ముఖ్య పదార్థాలు: ${ingPreview}. మీల్ కిట్ ధర ${formatINR(kitPrice)}.`
      : `Updated ${targetRecipe.name} to ${personsText}. Key scaled amounts: ${ingPreview}${targetRecipe.ingredients.length > 6 ? ', and more in the checklist' : ''}. Meal kit price for ${targetServings} is ${formatINR(kitPrice)}.`;
    return {
      reply,
      spokenText: isTe
        ? `${targetMeta.name} ${personsText} మార్చాను. ముఖ్య పదార్థాలు: ${ingPreview}.`
        : `Updated ${targetRecipe.name} for ${personsText}. Key ingredients: ${ingPreview}.`,
      newServings: targetServings,
    };
  }

  // 2. Step navigation commands
  const explicitStepMatch = q.match(/(?:step|దశ)\s*(\d{1,2})/i);
  if (explicitStepMatch) {
    const requested = parseInt(explicitStepMatch[1], 10) - 1;
    if (requested >= 0 && requested < scaledSteps.length) {
      const msg = `${requested + 1}. ${scaledSteps[requested]}`;
      return { reply: msg, spokenText: scaledSteps[requested], jumpToStep: requested };
    }
    return {
      reply: isTe
        ? `${targetMeta.name} లో ${scaledSteps.length} దశలు ఉన్నాయి. 1 నుండి ${scaledSteps.length} వరకు అడగండి.`
        : `${targetRecipe.name} has ${scaledSteps.length} instructions. Ask for any number from 1 to ${scaledSteps.length}.`,
    };
  }

  if (/^(start|begin|first step|read from start|start cooking)/.test(q) || raw.includes('ప్రారంభించు')) {
    const msg = isTe
      ? `${targetMeta.name} (${personsText}) ప్రారంభిస్తున్నాను.\nమొదట, ${scaledSteps[0]}`
      : `Starting ${targetRecipe.name} for ${personsText}.\nFirst, ${scaledSteps[0]}`;
    return {
      reply: msg,
      spokenText: isTe ? `మొదట, ${scaledSteps[0]}` : `First, ${scaledSteps[0]}`,
      jumpToStep: 0,
      startGuidedSession: true,
    };
  }

  if (/(^next$|next step|go next|continue|what'?s next)/.test(q) || raw.includes('తర్వాత') || raw.includes('తర్వాతి')) {
    if (activeStep + 1 < scaledSteps.length) {
      const nextIdx = activeStep + 1;
      const prefix = isTe
        ? nextIdx === scaledSteps.length - 1
          ? 'చివరగా, '
          : 'తర్వాత, '
        : nextIdx === scaledSteps.length - 1
          ? 'Finally, '
          : 'Next, ';
      const msg = `${prefix}${scaledSteps[nextIdx]}`;
      return { reply: msg, spokenText: msg, jumpToStep: nextIdx };
    }
    const doneMsg = isTe
      ? `${targetMeta.name} పూర్తి అయింది. వడ్డించడానికి సిద్ధంగా ఉంది!`
      : `You have finished ${targetRecipe.name}. Your dish is ready to serve!`;
    return { reply: doneMsg, spokenText: doneMsg };
  }

  if (/(^prev|^previous|^back|previous step|go back)/.test(q) || raw.includes('వెనుక')) {
    const prevIdx = Math.max(0, activeStep - 1);
    const msg = scaledSteps[prevIdx];
    return {
      reply: msg,
      spokenText: isTe ? `వెనుకకు వెళుతున్నాను, ${msg}` : `Going back, ${msg}`,
      jumpToStep: prevIdx,
    };
  }

  if (/(^repeat|again|say that again|current step|read step)/.test(q) || raw.includes('మళ్ళీ')) {
    const msg = scaledSteps[activeStep];
    return { reply: msg, spokenText: msg, jumpToStep: activeStep };
  }

  if (/(all steps|full recipe|every step|read all|list steps)/.test(q) || raw.includes('అన్ని దశలు')) {
    const numbered = scaledSteps.map((s, i) => `${i + 1}. ${s}`).join('\n');
    const reply = `${targetMeta.name} (${personsText}):\n${numbered}`;
    const spoken =
      `${targetMeta.name} ${personsText}. ` +
      scaledSteps
        .map((s, i) =>
          isTe
            ? i === 0
              ? `మొదట, ${s}`
              : i === scaledSteps.length - 1
                ? `చివరగా, ${s}`
                : `తర్వాత, ${s}`
            : i === 0
              ? `First, ${s}`
              : i === scaledSteps.length - 1
                ? `Finally, ${s}`
                : `Next, ${s}`
        )
        .join(' ');
    return { reply, spokenText: spoken };
  }

  // 3. Missing ingredients check
  if (/(missing|need to buy|don'?t have|buy|shopping)/.test(q) || raw.includes('లేనివి') || raw.includes('కొనాలి')) {
    const missing = targetRecipe.ingredients
      .filter((ing) => !ownedPantryIds.has(ing.pantryId) && PANTRY_MAP[ing.pantryId])
      .map((ing) => {
        const pantry = PANTRY_MAP[ing.pantryId];
        const packs = calculatePackCount(
          ing.baseAmount,
          ing.unit,
          targetRecipe.baseServings,
          targetServings
        );
        return {
          name: localizeIngredientName(ing.name, ing.pantryId, lang),
          qty: localizeUnitText(
            getScaledIngredientDisplay(
              ing.baseAmount,
              ing.unit,
              targetRecipe.baseServings,
              targetServings
            ),
            lang
          ),
          cost: pantry.price * packs,
        };
      });

    if (missing.length === 0) {
      const msg = isTe
        ? `శుభవార్త — ${targetMeta.name} కు కావలసిన అన్ని ${targetRecipe.ingredients.length} పదార్థాలు మీ వంటగదిలో సిద్ధంగా ఉన్నాయి!`
        : `Great news — all ${targetRecipe.ingredients.length} ingredients for ${targetRecipe.name} are checked off as available in your kitchen!`;
      return { reply: msg, spokenText: msg };
    }

    const totalCost = missing.reduce((s, m) => s + m.cost, 0);
    const lines = missing.map((m) => `• ${m.name} (${m.qty}) — ${formatINR(m.cost)}`).join('\n');
    const reply = isTe
      ? `${targetMeta.name} (${personsText}) కోసం ${missing.length} పదార్థాలు లేవు (మొత్తం ${formatINR(totalCost)}):\n${lines}`
      : `You are missing ${missing.length} ingredients for ${targetRecipe.name} (${personsText}), totaling ${formatINR(totalCost)}:\n${lines}\nOpen the recipe page to add missing items to cart or buy them directly.`;
    const spoken = isTe
      ? `${targetMeta.name} కోసం ${missing.length} పదార్థాలు లేవు: ${missing.map((m) => m.name).join(', ')}. మొత్తం అంచనా ${totalCost} రూపాయలు.`
      : `You are missing ${missing.length} ingredients for ${targetRecipe.name}: ${missing.map((m) => m.name).join(', ')}. Total estimated cost is ${totalCost} rupees.`;
    return { reply, spokenText: spoken };
  }

  // 4. Ingredients list
  if (/(ingredient|what do i need|items needed|list items)/.test(q) || raw.includes('పదార్థాలు')) {
    const lines = targetRecipe.ingredients.map(
      (ing) =>
        `• ${localizeIngredientName(ing.name, ing.pantryId, lang)}: ${localizeUnitText(
          getScaledIngredientDisplay(
            ing.baseAmount,
            ing.unit,
            targetRecipe.baseServings,
            targetServings
          ),
          lang
        )}`
    );
    const reply = isTe
      ? `${targetMeta.name} (${personsText}) పదార్థాలు:\n${lines.join('\n')}`
      : `Ingredients for ${targetRecipe.name} (${personsText}):\n${lines.join('\n')}`;
    const spoken = isTe
      ? `${targetMeta.name}, ${personsText} కావలసిన పదార్థాలు: ${targetRecipe.ingredients
          .map(
            (ing) =>
              `${localizeUnitText(
                getScaledIngredientDisplay(
                  ing.baseAmount,
                  ing.unit,
                  targetRecipe.baseServings,
                  targetServings
                ),
                lang
              )} ${localizeIngredientName(ing.name, ing.pantryId, lang)}`
          )
          .join(', ')}.`
      : `Ingredients for ${targetRecipe.name}, serving ${personsText}: ${targetRecipe.ingredients
          .map(
            (ing) =>
              `${getScaledIngredientDisplay(
                ing.baseAmount,
                ing.unit,
                targetRecipe.baseServings,
                targetServings
              )} ${ing.name}`
          )
          .join(', ')}.`;
    return { reply, spokenText: spoken };
  }

  // 5. Nutrition & calories
  if (/(nutrition|calorie|kcal|protein|carb|fat|fiber|sodium|macro|healthy)/.test(q) || raw.includes('పోషకాలు') || raw.includes('కేలరీ')) {
    const per = targetRecipe.nutrition;
    const tot = scaleNutrition(per, targetServings);
    const reply = isTe
      ? `${targetMeta.name} పోషకాలు:\n• ఒక్కో వ్యక్తికి: ${per.calories} కేలరీలు · ప్రోటీన్ ${per.protein} గ్రా · కార్బ్స్ ${per.carbs} గ్రా · కొవ్వు ${per.fat} గ్రా · ఫైబర్ ${per.fiber} గ్రా.\n• మొత్తం (${personsText}): ${tot.calories} కేలరీలు · ప్రోటీన్ ${tot.protein} గ్రా.`
      : `Nutrition for ${targetRecipe.name}:\n` +
        `• Per Person: ${per.calories} kcal · ${per.protein}g protein · ${per.carbs}g carbs · ${per.fat}g fat · ${per.fiber}g fiber · ${per.sodium}mg sodium.\n` +
        `• Total Batch (${personsText}): ${tot.calories} kcal · ${tot.protein}g protein · ${tot.carbs}g carbs · ${tot.fat}g fat.`;
    const spoken = isTe
      ? `ఒక్కో వ్యక్తికి ${targetMeta.name} లో ${per.calories} కేలరీలు, ${per.protein} గ్రాముల ప్రోటీన్, ${per.carbs} గ్రాముల కార్బోహైడ్రేట్లు, ${per.fat} గ్రాముల కొవ్వు ఉంటాయి.`
      : `Per person, ${targetRecipe.name} has ${per.calories} calories, ${per.protein} grams of protein, ${per.carbs} grams of carbs, and ${per.fat} grams of fat. For ${personsText}, the full batch is ${tot.calories} calories.`;
    return { reply, spokenText: spoken };
  }

  // 6. Time & prep
  if (/(time|how long|minutes|duration|quick)/.test(q) || raw.includes('సమయం')) {
    const total = targetRecipe.prepMinutes + targetRecipe.cookMinutes;
    const msg = isTe
      ? `${targetMeta.name} తయారీకి మొత్తం ${total} నిమిషాలు పడుతుంది (${targetRecipe.prepMinutes} నిమిషాలు సిద్ధం చేయడానికి, ${targetRecipe.cookMinutes} నిమిషాలు వండటానికి).`
      : `${targetRecipe.name} takes about ${total} minutes total (${targetRecipe.prepMinutes} minutes prep and ${targetRecipe.cookMinutes} minutes cooking).`;
    return { reply: msg, spokenText: msg };
  }

  // 7. Spice & heat adjustment
  if (/(spice|spicy|kids|mild|hot|chilli)/.test(q) || raw.includes('కారం')) {
    const msg = isTe
      ? `${targetMeta.name} లో కారం తగ్గించడానికి పచ్చిమిర్చి మరియు కారం సగం వేసి, చివరగా కొద్దిగా నెయ్యి లేదా పెరుగుతో వడ్డించండి.`
      : `${targetRecipe.name} is rated ${targetRecipe.spiceLevel} spice. To make it milder for kids, reduce the green and red chillies by half and finish with a spoon of warm ghee or serve alongside cool curd.`;
    return { reply: msg, spokenText: msg };
  }

  // 8. Meal kit & pricing
  if (/(kit|price|cost|order|deliver)/.test(q) || raw.includes('కిట్') || raw.includes('ధర') || raw.includes('డెలివరీ')) {
    const kitPrice = getMealKitPrice(targetRecipe, targetServings);
    const perPerson = formatINR(Math.round(kitPrice / targetServings));
    const msg = isTe
      ? `${personsText} కోసం ${targetMeta.name} మీల్ కిట్ ధర ${formatINR(kitPrice)} (ఒక్కో వ్యక్తికి ${perPerson}). తాజా కూరగాయలు మరియు మసాలాలతో 20 నిమిషాల్లోపు డోర్‌స్టెప్ డెలివరీ చేయబడుతుంది.`
      : `The pre-portioned ${targetRecipe.name} Meal Kit for ${targetServings} ${targetServings === 1 ? 'person' : 'persons'} costs ${formatINR(kitPrice)} (${perPerson} per person), delivered fresh in under 20 minutes with exact spices and produce.`;
    return { reply: msg, spokenText: msg };
  }

  // 9. Category / Region recommendations from the recipes
  if (
    /(suggest|recommend|list|show|andhra|telangana|breakfast|rice|curry|chutney|snack|sweet|non-veg|veg)/.test(q) ||
    raw.includes('సూచించు') ||
    raw.includes('ఆంధ్ర') ||
    raw.includes('తెలంగాణ') ||
    raw.includes('వంటకాలు')
  ) {
    let pool = ALL_RECIPES;
    if (q.includes('andhra') || raw.includes('ఆంధ్ర')) pool = pool.filter((r) => r.region === 'Andhra');
    if (q.includes('telangana') || raw.includes('తెలంగాణ')) pool = pool.filter((r) => r.region === 'Telangana');
    if (q.includes('non-veg') || q.includes('chicken') || q.includes('mutton') || raw.includes('మాంసాహారం') || raw.includes('చికెన్')) {
      pool = pool.filter((r) => r.dietary === 'Non-Veg');
    } else if (q.includes('veg') || raw.includes('శాకాహారం')) {
      pool = pool.filter((r) => r.dietary === 'Veg');
    }
    if (q.includes('rice') || raw.includes('అన్నం')) pool = pool.filter((r) => r.category === 'Rice Varieties');
    if (q.includes('breakfast') || q.includes('tiffin') || raw.includes('టిఫిన్')) pool = pool.filter((r) => r.category === 'Breakfast & Tiffins');
    if (q.includes('curries') || q.includes('curry') || raw.includes('కూర')) pool = pool.filter((r) => r.category === 'Curries & Vegetables');
    if (q.includes('chutney') || q.includes('pickle') || q.includes('pachadi') || raw.includes('పచ్చడి')) pool = pool.filter((r) => r.category === 'Chutneys & Pickles');
    if (q.includes('snack') || q.includes('sweet') || raw.includes('స్వీట్')) pool = pool.filter((r) => r.category === 'Snacks & Sweets');

    const top = pool.slice(0, 6);
    if (top.length > 0) {
      if (isTe) {
        const list = top
          .map((r) => {
            const rm = getLocalizedRecipeMeta(r, 'te');
            return `• ${rm.name} (${localizeRegion(r.region, 'te')} · ${r.prepMinutes + r.cookMinutes} నిమి. · ${r.nutrition.calories} కేలరీలు)`;
          })
          .join('\n');
        const firstMeta = getLocalizedRecipeMeta(top[0], 'te');
        const reply = `మా వంటకాల నుండి సరిపోయే వంటకాలు:\n${list}\nవంటకం పేరు టైప్ చేసి (ఉదా: "${firstMeta.name} వండు") దశలను చూడండి.`;
        return {
          reply,
          spokenText: `సరిపోయే ${top.length} వంటకాలు ఇవి: ${top.map((r) => getLocalizedRecipeMeta(r, 'te').name).join(', ')}. ఏదైనా వంటకం పేరు చెబితే వంట ప్రారంభించవచ్చు.`,
        };
      }
      const list = top
        .map((r) => `• ${r.name} (${r.region} · ${r.prepMinutes + r.cookMinutes}m · ${r.nutrition.calories} kcal)`)
        .join('\n');
      const reply = `Here are matching dishes from our recipes:\n${list}\nType a dish name (for example, "Cook ${top[0].name}") to load its steps right here.`;
      return {
        reply,
        spokenText: `Here are ${top.length} matching dishes: ${top.map((r) => r.name).join(', ')}. Say or type any dish name to start cooking.`,
      };
    }
  }

  // 10. Multiple dish name matches
  if (matchedDishes.length > 1) {
    const list = matchedDishes
      .slice(0, 5)
      .map((r) =>
        isTe
          ? `• ${getLocalizedRecipeMeta(r, 'te').name} (${localizeRegion(r.region, 'te')} · ${localizeCategory(r.category, 'te')})`
          : `• ${r.name} (${r.region} · ${r.category})`
      )
      .join('\n');
    return {
      reply: isTe
        ? `సరిపోయే ${matchedDishes.length} వంటకాలు లభించాయి:\n${list}\nదయచేసి డ్రాప్‌డౌన్ నుండి ఎంచుకోండి లేదా పూర్తి పేరు టైప్ చేయండి.`
        : `I found ${matchedDishes.length} matching recipes:\n${list}\nSelect one from the dropdown or type its exact name to load its steps.`,
    };
  }

  // Default helpful command guide
  const helpMsg = isTe
    ? `నేను ${targetMeta.name} (${personsText}) కోసం మీ సౌరా అసిస్టెంట్‌ని. ఇలా అడగండి:\n` +
      `• "ప్రారంభించు" / "తర్వాత" / "మళ్ళీ చెప్పు"\n` +
      `• "6 మందికి వండు" (కొలతలు మారుస్తాయి)\n` +
      `• "పదార్థాలు" లేదా "లేనివి"\n` +
      `• "పోషకాలు" లేదా "సమయం"`
    : `I am Soura Assistant for ${targetRecipe.name} (${personsText}). Try commands like:\n` +
      `• "Start" / "Next step" / "Previous" / "Repeat" / "Step 3"\n` +
      `• "Cook for 6 persons" (recalculates every ingredient & step)\n` +
      `• "Read ingredients" or "What is missing?"\n` +
      `• "Nutrition" or "How long does it take?"\n` +
      `• "Cook Gutti Vankaya Kura" (switches to any recipe)`;

  return {
    reply: helpMsg,
    spokenText: isTe
      ? `నేను ${targetMeta.name} కోసం మీ సౌరా అసిస్టెంట్‌ని. ప్రారంభించు, తర్వాత, పదార్థాలు లేదా పోషకాలు అని అడగండి.`
      : `I am Soura Assistant for ${targetRecipe.name}. You can ask for Start, Next step, Repeat, Read ingredients, Nutrition, or say Cook for 6 persons to scale quantities.`,
  };
}

export interface StudioVoiceOption {
  id: string;
  lang: string;
  label: string;
  accent: string;
}

export const STUDIO_VOICES: StudioVoiceOption[] = [
  { id: 'studio:en-IN', lang: 'en-IN', label: 'Ananya · Indian English', accent: 'Warm & Natural' },
  { id: 'studio:te', lang: 'te', label: 'లక్ష్మి · తెలుగు (Telugu)', accent: 'Natural Telugu' },
  { id: 'studio:en-GB', lang: 'en-GB', label: 'Clara · British English', accent: 'Clear Studio' },
  { id: 'studio:en-US', lang: 'en-US', label: 'Maya · US English', accent: 'Smooth Studio' },
  { id: 'studio:en-AU', lang: 'en-AU', label: 'Chloe · Australian English', accent: 'Friendly Studio' },
  { id: 'studio:en-IE', lang: 'en-IE', label: 'Nora · Irish English', accent: 'Soft Studio' },
  { id: 'studio:en-ZA', lang: 'en-ZA', label: 'Zara · South African English', accent: 'Crisp Studio' },
];

const SAVED_VOICE_KEY = 'recipe_explorer_voice_id_v2';

export function getSavedVoiceId(): string {
  try {
    const saved = localStorage.getItem(SAVED_VOICE_KEY);
    if (saved) return saved;
  } catch {
    // ignore storage errors
  }
  return STUDIO_VOICES[0].id;
}

export function saveVoiceId(voiceId: string): void {
  try {
    localStorage.setItem(SAVED_VOICE_KEY, voiceId);
  } catch {
    // ignore storage errors
  }
}

export function formatTextForSpeech(raw: string): string {
  const hasTelugu = /[\u0C00-\u0C7F]/.test(raw);
  if (hasTelugu) {
    return raw
      .replace(/[•*_`#]/g, '')
      .replace(/(\d+)\s*½/g, '$1న్నర')
      .replace(/½/g, 'అర')
      .replace(/¼/g, 'పావు')
      .replace(/¾/g, 'ముప్పావు')
      .replace(/⅓/g, 'మూడో వంతు')
      .replace(/⅔/g, 'రెండు వంతులు')
      .replace(/గ్రా\./g, 'గ్రాములు')
      .replace(/మి\.లీ\./g, 'మిల్లీలీటర్లు')
      .replace(/నిమి\./g, 'నిమిషాలు')
      .replace(/సెక\./g, 'సెకన్లు')
      .replace(/\s+/g, ' ')
      .trim();
  }
  return raw
    .replace(/[•*_`#]/g, '')
    .replace(/(\d+)\s*½/g, '$1 and a half')
    .replace(/(\d+)\s*¼/g, '$1 and a quarter')
    .replace(/(\d+)\s*¾/g, '$1 and three quarters')
    .replace(/½/g, 'half')
    .replace(/¼/g, 'a quarter')
    .replace(/¾/g, 'three quarters')
    .replace(/⅓/g, 'one third')
    .replace(/⅔/g, 'two thirds')
    .replace(/(\d+)\s*[–-]\s*(\d+)/g, '$1 to $2')
    .replace(/\btbsp\b\.?/gi, 'tablespoon')
    .replace(/\btsp\b\.?/gi, 'teaspoon')
    .replace(/\b(\d+)\s*g\b/gi, '$1 grams')
    .replace(/\b(\d+)\s*ml\b/gi, '$1 milliliters')
    .replace(/\s+/g, ' ')
    .trim();
}

const NOVELTY_VOICE_BLOCKLIST =
  /(albert|bad news|bahh|bells|boing|bubbles|cellos|fred|good news|hysterical|jester|junior|kathy|organ|ralph|superstar|trinoids|whisper|wobble|zarvox|eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley)/i;

function scoreBrowserVoice(v: SpeechSynthesisVoice): number {
  const name = v.name.toLowerCase();
  const lang = v.lang.toLowerCase();
  let score = 0;

  if (NOVELTY_VOICE_BLOCKLIST.test(v.name)) score -= 100;
  if (name.includes('natural') || name.includes('neural')) score += 50;
  if (name.includes('google')) score += 40;
  if (name.includes('enhanced') || name.includes('premium') || name.includes('siri')) score += 35;
  if (lang === 'en-in') score += 30;
  if (/(neerja|prabhat|rishi|veena|isha|samantha|aria|jenny|guy|daniel|moira|karen|serena|oliver|ava|allison|ryan|sonia|natasha)/i.test(v.name)) {
    score += 25;
  }
  if (!v.localService) score += 10; // cloud-backed Chrome/Edge voices sound much cleaner

  return score;
}

export function getPreferredBrowserVoices(): SpeechSynthesisVoice[] {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  const all = window.speechSynthesis.getVoices();
  const seen = new Set<string>();
  const unique = all.filter((v) => {
    const id = v.voiceURI || `${v.name}::${v.lang}`;
    if (seen.has(id)) return false;
    seen.add(id);
    return true;
  });
  const english = unique.filter(
    (v) => v.lang.toLowerCase().startsWith('en') && !NOVELTY_VOICE_BLOCKLIST.test(v.name)
  );
  const sorted = [...english].sort((a, b) => {
    const diff = scoreBrowserVoice(b) - scoreBrowserVoice(a);
    if (diff !== 0) return diff;
    return a.name.localeCompare(b.name);
  });
  return sorted.length > 0 ? sorted : unique.slice(0, 12);
}

let activeAudioEl: HTMLAudioElement | null = null;
let activeAudioUrl: string | null = null;
let activeFetchAbort: AbortController | null = null;
let activeSpeechToken = 0;

export function stopAllRecipeSpeech(): void {
  activeSpeechToken += 1;
  if (activeFetchAbort) {
    activeFetchAbort.abort();
    activeFetchAbort = null;
  }
  if (activeAudioEl) {
    activeAudioEl.onended = null;
    activeAudioEl.onerror = null;
    activeAudioEl.onplay = null;
    activeAudioEl.pause();
    activeAudioEl.src = '';
    activeAudioEl = null;
  }
  if (activeAudioUrl) {
    URL.revokeObjectURL(activeAudioUrl);
    activeAudioUrl = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

// Keep backward-compatible alias
export const stopBrowserVoice = stopAllRecipeSpeech;

export function speakWithBrowserVoice(params: {
  text: string;
  voiceURI?: string;
  rate?: number;
  onStart?: () => void;
  onEnd?: () => void;
  onError?: () => void;
}): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return false;
  }
  window.speechSynthesis.cancel();
  const clean = formatTextForSpeech(params.text);
  const utter = new SpeechSynthesisUtterance(clean);
  utter.rate = params.rate ?? 0.96;
  utter.pitch = 1.02;

  const voices = getPreferredBrowserVoices();
  if (params.voiceURI) {
    const match = window.speechSynthesis
      .getVoices()
      .find((v) => v.voiceURI === params.voiceURI);
    if (match) {
      utter.voice = match;
    } else if (voices[0]) {
      utter.voice = voices[0];
    }
  } else if (voices[0]) {
    utter.voice = voices[0];
  }

  utter.onstart = () => params.onStart?.();
  utter.onend = () => params.onEnd?.();
  utter.onerror = () => params.onError?.();

  window.speechSynthesis.speak(utter);
  return true;
}

export async function speakRecipeText(params: {
  text: string;
  voiceId?: string;
  rate?: number;
  onStart?: () => void;
  onEnd?: () => void;
  onError?: () => void;
}): Promise<boolean> {
  stopAllRecipeSpeech();
  const token = activeSpeechToken;
  const chosenId = params.voiceId || getSavedVoiceId();
  const rate = params.rate ?? 0.98;
  const cleanText = formatTextForSpeech(params.text);

  if (chosenId.startsWith('studio:')) {
    const lang = chosenId.replace('studio:', '') || 'en-IN';
    const controller = new AbortController();
    activeFetchAbort = controller;

    try {
      const response = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: cleanText, lang }),
        signal: controller.signal,
      });

      if (token !== activeSpeechToken) return false;
      if (!response.ok) throw new Error(`TTS HTTP ${response.status}`);

      const blob = await response.blob();
      if (token !== activeSpeechToken) return false;

      const url = URL.createObjectURL(blob);
      activeAudioUrl = url;

      const audio = new Audio(url);
      audio.playbackRate = rate;
      if ('preservesPitch' in audio) {
        (audio as HTMLAudioElement & { preservesPitch: boolean }).preservesPitch = true;
      }
      activeAudioEl = audio;

      audio.onplay = () => {
        if (token === activeSpeechToken) params.onStart?.();
      };
      audio.onended = () => {
        if (token === activeSpeechToken) {
          if (activeAudioUrl) {
            URL.revokeObjectURL(activeAudioUrl);
            activeAudioUrl = null;
          }
          activeAudioEl = null;
          params.onEnd?.();
        }
      };
      audio.onerror = () => {
        if (token === activeSpeechToken) {
          activeAudioEl = null;
          // Graceful fallback to best natural browser voice
          const ok = speakWithBrowserVoice({
            text: cleanText,
            rate,
            onStart: params.onStart,
            onEnd: params.onEnd,
            onError: params.onError,
          });
          if (!ok) params.onError?.();
        }
      };

      await audio.play();
      return true;
    } catch (err) {
      if (token !== activeSpeechToken) return false;
      if ((err as Error)?.name === 'AbortError') return false;
      // Seamless fallback to highest-ranked device voice
      const ok = speakWithBrowserVoice({
        text: cleanText,
        rate,
        onStart: params.onStart,
        onEnd: params.onEnd,
        onError: params.onError,
      });
      if (!ok) params.onError?.();
      return ok;
    }
  }

  // Device / Browser voice ("browser:<voiceURI>" or raw voiceURI)
  const voiceURI = chosenId.startsWith('browser:')
    ? chosenId.slice('browser:'.length)
    : chosenId;

  const ok = speakWithBrowserVoice({
    text: cleanText,
    voiceURI,
    rate,
    onStart: params.onStart,
    onEnd: params.onEnd,
    onError: params.onError,
  });
  if (!ok) params.onError?.();
  return ok;
}
