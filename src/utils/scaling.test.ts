import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  calculatePackCount,
  formatCookingAmount,
  formatINR,
  getMealKitPrice,
  getScaledSteps,
  scaleNutrition,
  scaleStepText,
} from './scaling';
import { buildStepSpokenText, formatCountdown, getStepTiming } from './recipeBot';
import { ALL_RECIPES, RECIPE_MAP, getRecipeImage } from '../data/recipes';
import { DEFAULT_OWNED_STAPLE_IDS, PANTRY_ITEMS, PANTRY_MAP } from '../data/pantry';
import {
  TELUGU_PANTRY_META,
  TELUGU_RECIPE_META,
  getLocalizedScaledSteps,
  matchesRecipeSearch,
} from '../i18n/recipeTelugu';

test('all 94 recipes match TELUGU_RECIPE_META 1-to-1 and reference valid pantry IDs and existing image files', () => {
  const teluguIds = Object.keys(TELUGU_RECIPE_META).sort();
  const recipeIds = ALL_RECIPES.map((r) => r.id).sort();
  assert.deepEqual(recipeIds, teluguIds);
  assert.equal(ALL_RECIPES.length, 94);

  for (const recipe of ALL_RECIPES) {
    assert.ok(RECIPE_MAP[recipe.id], `RECIPE_MAP missing ${recipe.id}`);
    assert.ok(recipe.ingredients.length >= 2, `${recipe.id} must have ingredients`);
    assert.ok(recipe.steps.length >= 4, `${recipe.id} must have steps`);
    const imgPath = getRecipeImage(recipe);
    assert.ok(imgPath.startsWith('/src/assets/images/'), `${recipe.id} image path`);
    const diskPath = path.resolve(process.cwd(), imgPath.slice(1));
    assert.ok(fs.existsSync(diskPath), `Missing image file on disk for ${recipe.id}: ${diskPath}`);

    for (const ing of recipe.ingredients) {
      assert.ok(
        PANTRY_MAP[ing.pantryId],
        `Recipe ${recipe.id} references unknown pantryId "${ing.pantryId}"`
      );
    }
  }
});

test('all 87 pantry items match TELUGU_PANTRY_META 1-to-1', () => {
  const teluguPantryIds = Object.keys(TELUGU_PANTRY_META).sort();
  const pantryIds = PANTRY_ITEMS.map((p) => p.id).sort();
  assert.deepEqual(pantryIds, teluguPantryIds);
  assert.equal(PANTRY_ITEMS.length, 87);
  assert.ok(DEFAULT_OWNED_STAPLE_IDS.length > 0);
  for (const id of DEFAULT_OWNED_STAPLE_IDS) {
    assert.ok(PANTRY_MAP[id], `Default staple ${id} missing from PANTRY_MAP`);
  }
});

test('formatCookingAmount formats grams, kg, fractions, and singular/plural units cleanly', () => {
  assert.equal(formatCookingAmount(500, 'g'), '500 g');
  assert.equal(formatCookingAmount(1250, 'g'), '1.25 kg');
  assert.equal(formatCookingAmount(0.5, 'cups'), '½ cup');
  assert.equal(formatCookingAmount(2, 'cup'), '2 cups');
  assert.equal(formatCookingAmount(1, 'onions'), '1 onion');
});

test('scaleStepText and getScaledSteps scale serving quantities accurately', () => {
  const scaled = scaleStepText('Soak {{qty:2:cups}} rice and {{qty:50:g}} tamarind.', 4, 8);
  assert.equal(scaled, 'Soak 4 cups rice and 100 g tamarind.');

  const pulihora = RECIPE_MAP['andhra-1-pulihora'];
  const doubledEn = getScaledSteps(pulihora, 8);
  assert.ok(doubledEn[0].includes('4 cups'));

  const doubledTe = getLocalizedScaledSteps(pulihora, 8, 'te');
  assert.ok(doubledTe[0].includes('4 కప్పులు'));
});

test('getMealKitPrice applies tiered volume discounts at 4+, 6+, 8+, and 12+ servings', () => {
  const recipe = RECIPE_MAP['telangana-13-kodi-kura'];
  assert.equal(getMealKitPrice(recipe, 2), recipe.kitPricePerServing * 2);
  assert.equal(getMealKitPrice(recipe, 4), Math.round(recipe.kitPricePerServing * 4 * 0.95));
  assert.equal(getMealKitPrice(recipe, 6), Math.round(recipe.kitPricePerServing * 6 * 0.92));
  assert.equal(getMealKitPrice(recipe, 8), Math.round(recipe.kitPricePerServing * 8 * 0.88));
  assert.equal(getMealKitPrice(recipe, 12), Math.round(recipe.kitPricePerServing * 12 * 0.82));
  assert.equal(formatINR(1250), '₹1,250');
});

test('scaleNutrition and calculatePackCount compute expected values', () => {
  const scaled = scaleNutrition(
    { calories: 300, protein: 10.2, carbs: 40, fat: 8.5, fiber: 4, sodium: 400 },
    2
  );
  assert.equal(scaled.calories, 600);
  assert.equal(scaled.protein, 20.4);
  assert.equal(calculatePackCount(750, 'g', 4, 4), 2);
  assert.equal(calculatePackCount(null, 'to taste', 4, 4), 1);
});

test('recipeBot timing, silent-wait speech, and bilingual search work cleanly', () => {
  assert.equal(formatCountdown(125), '02:05');
  assert.equal(getStepTiming('Simmer for 10 minutes until thick.').seconds, 600);
  assert.equal(getStepTiming('Sauté onions for 2–3 minutes until translucent.').seconds, 150);
  assert.equal(getStepTiming('Soak overnight in cool water.').isLongSoak, true);
  assert.equal(getStepTiming('బంగారు రంగు వచ్చేవరకు వేయించండి.').seconds, 240);

  const enSpoken = buildStepSpokenText({
    stepText: 'Heat oil and splutter mustard seeds.',
    stepIndex: 0,
    totalSteps: 5,
    lang: 'en',
  });
  assert.equal(enSpoken, 'First, Heat oil and splutter mustard seeds.');
  assert.equal(/waiting|next in/i.test(enSpoken), false);

  const teSpoken = buildStepSpokenText({
    stepText: 'నూనె వేడి చేసి ఆవాలు వేయండి.',
    stepIndex: 1,
    totalSteps: 5,
    lang: 'te',
  });
  assert.equal(teSpoken, 'తర్వాత, నూనె వేడి చేసి ఆవాలు వేయండి.');
  assert.equal(teSpoken.includes('వేచి'), false);

  const sangati = RECIPE_MAP['andhra-31-ragi-sangati'];
  assert.equal(matchesRecipeSearch(sangati, 'ragi'), true);
  assert.equal(matchesRecipeSearch(sangati, 'రాగి'), true);
  assert.equal(matchesRecipeSearch(sangati, 'mutton'), false);
});
