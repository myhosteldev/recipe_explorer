import type { NutritionInfo, Recipe } from '../types';

const FRACTION_MAP: Array<{ dec: number; sym: string }> = [
  { dec: 0.125, sym: '⅛' },
  { dec: 0.25, sym: '¼' },
  { dec: 0.333, sym: '⅓' },
  { dec: 0.5, sym: '½' },
  { dec: 0.667, sym: '⅔' },
  { dec: 0.75, sym: '¾' },
];

export function formatCookingAmount(value: number, unit: string): string {
  const normalizedUnit = unit.trim().toLowerCase();

  // Handle grams / kg cleanly
  if (normalizedUnit === 'g' || normalizedUnit === 'grams') {
    const rounded = Math.round(value / 5) * 5 || Math.max(5, Math.round(value));
    if (rounded >= 1000) {
      const kg = rounded / 1000;
      const kgStr = Number.isInteger(kg) ? String(kg) : kg.toFixed(2).replace(/\.?0+$/, '');
      return `${kgStr} kg`;
    }
    return `${rounded} g`;
  }

  if (normalizedUnit === 'kg') {
    if (value < 1) {
      const grams = Math.round((value * 1000) / 25) * 25;
      return `${grams} g`;
    }
    const kgStr = Number.isInteger(value) ? String(value) : value.toFixed(2).replace(/\.?0+$/, '');
    return `${kgStr} kg`;
  }

  if (normalizedUnit === 'ml') {
    const rounded = Math.round(value / 5) * 5 || Math.max(5, Math.round(value));
    return `${rounded} ml`;
  }

  // Handle culinary fractions for cups, tbsp, tsp, pieces, bunches, etc.
  const whole = Math.floor(value);
  const remainder = value - whole;

  let closestFrac = '';
  let minDiff = 0.09;
  for (const f of FRACTION_MAP) {
    const diff = Math.abs(remainder - f.dec);
    if (diff < minDiff) {
      minDiff = diff;
      closestFrac = f.sym;
    }
  }

  let formattedNum: string;
  if (remainder < 0.08) {
    formattedNum = String(Math.max(1, whole));
    if (whole === 0 && value > 0) {
      formattedNum = '⅛';
    }
  } else if (remainder > 0.92) {
    formattedNum = String(whole + 1);
  } else if (closestFrac) {
    formattedNum = whole > 0 ? `${whole}${closestFrac}` : closestFrac;
  } else {
    formattedNum = value.toFixed(1).replace(/\.0$/, '');
  }

  if (!unit) return formattedNum;

  // Smart pluralization for common countable units
  const isSingular = value <= 1.05;
  let displayUnit = unit;
  if (isSingular && unit.endsWith('s') && !['tbsps', 'tsps'].includes(normalizedUnit)) {
    if (unit === 'cups') displayUnit = 'cup';
    else if (unit === 'bunches') displayUnit = 'bunch';
    else if (unit === 'tomatoes') displayUnit = 'tomato';
    else if (unit === 'potatoes') displayUnit = 'potato';
    else if (unit === 'brinjals') displayUnit = 'brinjal';
    else if (unit === 'drumsticks') displayUnit = 'drumstick';
    else if (unit === 'chillies') displayUnit = 'chilli';
    else if (unit === 'mangoes') displayUnit = 'mango';
    else if (unit === 'onions') displayUnit = 'onion';
    else if (unit === 'pieces') displayUnit = 'piece';
    else if (unit === 'small brinjals') displayUnit = 'small brinjal';
    else if (unit === 'medium potatoes') displayUnit = 'medium potato';
    else if (unit === 'medium tomatoes') displayUnit = 'medium tomato';
    else if (unit === 'medium ridge gourds') displayUnit = 'medium ridge gourd';
    else if (unit === 'green chillies') displayUnit = 'green chilli';
    else if (unit === 'dried red chillies') displayUnit = 'dried red chilli';
    else if (unit === 'fresh red chillies') displayUnit = 'fresh red chilli';
  } else if (!isSingular) {
    if (unit === 'cup') displayUnit = 'cups';
    else if (unit === 'bunch') displayUnit = 'bunches';
    else if (unit === 'medium raw mango') displayUnit = 'medium raw mangoes';
    else if (unit === 'raw mango') displayUnit = 'raw mangoes';
    else if (unit === 'medium yellow cucumber') displayUnit = 'medium yellow cucumbers';
    else if (unit === 'yellow cucumber') displayUnit = 'yellow cucumbers';
  }

  return `${formattedNum} ${displayUnit}`.trim();
}

export function scaleStepText(stepTemplate: string, baseServings: number, targetServings: number): string {
  const ratio = targetServings / baseServings;
  return stepTemplate.replace(/\{\{qty:([0-9.]+):([^}]*)\}\}/g, (_match, rawNum, unit) => {
    const baseNum = parseFloat(rawNum);
    if (Number.isNaN(baseNum)) return rawNum;
    return formatCookingAmount(baseNum * ratio, unit);
  });
}

export function getScaledSteps(recipe: Recipe, targetServings: number): string[] {
  return recipe.steps.map((s) => scaleStepText(s, recipe.baseServings, targetServings));
}

export function getScaledIngredientDisplay(
  baseAmount: number | null,
  unit: string,
  baseServings: number,
  targetServings: number
): string {
  if (baseAmount === null) {
    return unit || 'to taste';
  }
  const ratio = targetServings / baseServings;
  return formatCookingAmount(baseAmount * ratio, unit);
}

export function calculatePackCount(
  baseAmount: number | null,
  unit: string,
  baseServings: number,
  targetServings: number
): number {
  const ratio = targetServings / baseServings;
  if (baseAmount === null) {
    return ratio > 2.2 ? 2 : 1;
  }
  const scaled = baseAmount * ratio;
  const u = unit.toLowerCase();
  if (u === 'g' || u === 'grams') {
    return Math.max(1, Math.ceil(scaled / 500));
  }
  if (u === 'kg') {
    return Math.max(1, Math.ceil(scaled));
  }
  if (u.includes('bunch')) {
    return Math.max(1, Math.ceil(scaled / 2));
  }
  if (u.includes('cup')) {
    return Math.max(1, Math.ceil(scaled / 4));
  }
  return Math.max(1, Math.ceil(ratio / 2));
}

export function scaleNutrition(nutrition: NutritionInfo, multiplier: number): NutritionInfo {
  return {
    calories: Math.round(nutrition.calories * multiplier),
    protein: Math.round(nutrition.protein * multiplier * 10) / 10,
    carbs: Math.round(nutrition.carbs * multiplier * 10) / 10,
    fat: Math.round(nutrition.fat * multiplier * 10) / 10,
    fiber: Math.round(nutrition.fiber * multiplier * 10) / 10,
    sodium: Math.round(nutrition.sodium * multiplier),
  };
}

export function getMealKitPrice(recipe: Recipe, servings: number): number {
  // Subtle family-pack volume savings for 6+ persons
  const raw = recipe.kitPricePerServing * servings;
  if (servings >= 8) return Math.round(raw * 0.92);
  if (servings >= 6) return Math.round(raw * 0.95);
  return Math.round(raw);
}

export function formatINR(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}
