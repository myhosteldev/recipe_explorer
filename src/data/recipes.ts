import type { Recipe, RecipeCategory } from '../types';
import { ANDHRA_RECIPES } from './andhraRecipes';
import { TELANGANA_RECIPES } from './telanganaRecipes';

export const HERO_IMAGE = '/src/assets/images/hero_andhra_telangana_feast_1796420367079.jpg';
export const LOGO_IMAGE = '/assets/aistudio/WhatsApp_Image_2026-12-05_at_2.57.05_AM_33710db7.jpeg';
export const LOGIN_BACKDROP_IMAGE =
  '/src/assets/images/login_kitchen_backdrop_1796469692593.jpg';
export const BRASS_VESSEL_STILL_LIFE =
  '/src/assets/images/brass_vessel_still_life_1796469693349.jpg';

export const RECIPE_CATEGORIES: RecipeCategory[] = [
  'Rice Varieties',
  'Breakfast & Tiffins',
  'Curries & Vegetables',
  'Chutneys & Pickles',
  'Snacks & Sweets',
];

export const ALL_RECIPES: Recipe[] = [...ANDHRA_RECIPES, ...TELANGANA_RECIPES];

export const RECIPE_MAP: Record<string, Recipe> = Object.fromEntries(
  ALL_RECIPES.map((recipe) => [recipe.id, recipe])
);

const DISH_IMAGE_BY_ID: Record<string, string> = {
  // ==================== ANDHRA RECIPES (1–31) ====================
  'andhra-1-pulihora': '/src/assets/images/dish_pulihora.jpg',
  'andhra-2-mamidikaya-pulihora': '/src/assets/images/dish_mamidikaya_pulihora.jpg',
  'andhra-3-nimmakaya-pulihora': '/src/assets/images/dish_nimmakaya_pulihora.jpg',
  'andhra-4-kobbari-annam': '/src/assets/images/dish_kobbari_annam.jpg',
  'andhra-5-daddojanam': '/src/assets/images/dish_daddojanam.jpg',
  'andhra-6-avakaya-annam': '/src/assets/images/dish_avakaya_tomato_rice.jpg',
  'andhra-7-pesarattu': '/src/assets/images/pesarattu_plain_1796471129241.jpg',
  'andhra-8-upma-pesarattu': '/src/assets/images/upma_pesarattu_stuffed_1796471129300.jpg',
  'andhra-9-minapa-garelu': '/src/assets/images/minapa_garelu_vada_1796471129181.jpg',
  'andhra-10-rava-upma': '/src/assets/images/dish_rava_upma.jpg',
  'andhra-11-dibba-rotti': '/src/assets/images/dish_dibba_rotti.jpg',
  'andhra-12-atukula-upma': '/src/assets/images/dish_atukula_uggani.jpg',
  'andhra-13-gutti-vankaya': '/src/assets/images/dish_gutti_vankaya.jpg',
  'andhra-14-bendakaya-fry': '/src/assets/images/dish_bendakaya_fry.jpg',
  'andhra-15-dondakaya-fry': '/src/assets/images/dish_dondakaya_fry.jpg',
  'andhra-16-aloo-tomato-kura': '/src/assets/images/dish_aloo_tomato_kura.jpg',
  'andhra-17-dosakaya-pappu': '/src/assets/images/dish_andhra_pappu_dal_1796445806643.jpg',
  'andhra-18-palakura-pappu': '/src/assets/images/dish_palakura_menthi_pappu.jpg',
  'andhra-19-tomato-pappu': '/src/assets/images/dish_tomato_pappu.jpg',
  'andhra-20-mudda-pappu': '/src/assets/images/dish_andhra_pappu_dal_1796445806643.jpg',
  'andhra-21-gongura-pachadi': '/src/assets/images/dish_gongura_pachadi.jpg',
  'andhra-22-tomato-pachadi': '/src/assets/images/dish_tomato_red_pachadi.jpg',
  'andhra-23-kobbari-pachadi': '/src/assets/images/dish_kobbari_pachadi.jpg',
  'andhra-24-palli-chutney': '/src/assets/images/dish_palli_chutney.jpg',
  'andhra-25-allam-pachadi': '/src/assets/images/dish_allam_pachadi.jpg',
  'andhra-26-andhra-punugulu': '/src/assets/images/dish_punugulu.jpg',
  'andhra-27-chekkalu': '/src/assets/images/dish_chekkalu.jpg',
  'andhra-28-boorelu': '/src/assets/images/dish_poornam_boorelu.jpg',
  'andhra-29-bobbatlu': '/src/assets/images/dish_bobbatlu.jpg',
  'andhra-30-pootharekulu': '/src/assets/images/dish_pootharekulu.jpg',
  'andhra-31-ragi-sangati': '/src/assets/images/dish_ragi_sangati_1796445805472.jpg',

  // ==================== TELANGANA RECIPES (1–31) ====================
  'telangana-1-bagara-annam': '/src/assets/images/dish_bagara_jeera_rice.jpg',
  'telangana-2-telangana-pulihora': '/src/assets/images/dish_pulihora.jpg',
  'telangana-3-jeera-rice': '/src/assets/images/dish_bagara_jeera_rice.jpg',
  'telangana-4-tomato-bath': '/src/assets/images/dish_avakaya_tomato_rice.jpg',
  'telangana-5-pudina-annam': '/src/assets/images/dish_pudina_annam.jpg',
  'telangana-6-sarva-pindi': '/src/assets/images/dish_sarva_pindi.jpg',
  'telangana-7-sakinalu': '/src/assets/images/dish_sakinalu.jpg',
  'telangana-8-makka-garelu': '/src/assets/images/dish_makka_garelu.jpg',
  'telangana-9-sajja-rotte': '/src/assets/images/dish_jonna_sajja_rotte.jpg',
  'telangana-10-jonna-rotte': '/src/assets/images/dish_jonna_sajja_rotte.jpg',
  'telangana-11-biyyam-pindi-dosa': '/src/assets/images/dish_biyyam_pindi_dosa.jpg',
  'telangana-12-uggani': '/src/assets/images/dish_atukula_uggani.jpg',
  'telangana-13-kodi-kura': '/src/assets/images/dish_telangana_meat_curry_1796445806164.jpg',
  'telangana-14-natu-kodi-pulusu': '/src/assets/images/dish_natu_kodi_pulusu.jpg',
  'telangana-15-mutton-kura': '/src/assets/images/dish_telangana_mutton_kura_1796452570201.jpg',
  'telangana-16-pachi-pulusu': '/src/assets/images/dish_pachi_pulusu.jpg',
  'telangana-17-dappalam': '/src/assets/images/dish_telangana_dappalam.jpg',
  'telangana-18-pappu-charu': '/src/assets/images/dish_andhra_pappu_dal_1796445806643.jpg',
  'telangana-19-vankaya-tomato-kura': '/src/assets/images/dish_vankaya_tomato_kura.jpg',
  'telangana-20-telangana-pappu': '/src/assets/images/dish_palakura_menthi_pappu.jpg',
  'telangana-21-nuvvula-pachadi': '/src/assets/images/dish_allam_palli_pachadi.jpg',
  'telangana-22-palli-pachadi': '/src/assets/images/dish_palli_chutney.jpg',
  'telangana-23-beerakaya-pachadi': '/src/assets/images/dish_chintakaya_beerakaya_pachadi.jpg',
  'telangana-24-chintakaya-pachadi': '/src/assets/images/dish_chintakaya_beerakaya_pachadi.jpg',
  'telangana-25-red-chilli-pachadi': '/src/assets/images/dish_tomato_red_pachadi.jpg',
  'telangana-26-garijelu': '/src/assets/images/dish_garijelu.jpg',
  'telangana-27-ariselu': '/src/assets/images/dish_ariselu.jpg',
  'telangana-28-kudumulu': '/src/assets/images/dish_kudumulu.jpg',
  'telangana-29-bellam-annam': '/src/assets/images/dish_bellam_paramannam.jpg',
  'telangana-30-rail-palaram': '/src/assets/images/dish_rail_palaram.jpg',
  'telangana-31-veg-pulav': '/src/assets/images/dish_veg_pulav_bagara_1796445805600.jpg',
};

const CATEGORY_IMAGE_MAP: Record<RecipeCategory, string> = {
  'Rice Varieties': '/src/assets/images/dish_pulihora.jpg',
  'Breakfast & Tiffins': '/src/assets/images/pesarattu_plain_1796471129241.jpg',
  'Curries & Vegetables': '/src/assets/images/dish_gutti_vankaya.jpg',
  'Chutneys & Pickles': '/src/assets/images/dish_gongura_pachadi.jpg',
  'Snacks & Sweets': '/src/assets/images/dish_bobbatlu.jpg',
};

export function getRecipeImage(recipe: Recipe): string {
  return DISH_IMAGE_BY_ID[recipe.id] ?? CATEGORY_IMAGE_MAP[recipe.category];
}
