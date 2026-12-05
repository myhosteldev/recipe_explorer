export type Region = 'Andhra' | 'Telangana';

export type RecipeCategory =
  | 'Rice Varieties'
  | 'Breakfast & Tiffins'
  | 'Curries & Vegetables'
  | 'Chutneys & Pickles'
  | 'Snacks & Sweets';

export type DietaryType = 'Veg' | 'Non-Veg';
export type SpiceLevel = 'Mild' | 'Medium' | 'Spicy';

export type PantryAisle =
  | 'Grains & Dals'
  | 'Fresh Produce'
  | 'Spices & Tempering'
  | 'Meat & Dairy'
  | 'Oils & Sweeteners';

export interface PantryItem {
  id: string;
  name: string;
  aisle: PantryAisle;
  packSize: string;
  price: number; // INR
  isStaple?: boolean;
  originNote: string;
}

export interface RecipeIngredient {
  pantryId: string;
  name: string;
  baseAmount: number | null; // null means "to taste" or "as needed"
  unit: string;
  note?: string;
}

export interface NutritionInfo {
  calories: number; // kcal per serving
  protein: number;  // grams
  carbs: number;    // grams
  fat: number;      // grams
  fiber: number;    // grams
  sodium: number;   // mg
}

export interface Recipe {
  id: string;
  number: number;
  name: string;
  subtitle?: string;
  region: Region;
  category: RecipeCategory;
  dietary: DietaryType;
  spiceLevel: SpiceLevel;
  prepMinutes: number;
  cookMinutes: number;
  baseServings: number;
  kitPricePerServing: number; // INR per person for pre-portioned meal kit
  description: string;
  nutrition: NutritionInfo;
  ingredients: RecipeIngredient[];
  steps: string[]; // supports {{qty:number:unit}} scaling tokens
}

export type DayOfWeek =
  | 'Monday'
  | 'Tuesday'
  | 'Wednesday'
  | 'Thursday'
  | 'Friday'
  | 'Saturday'
  | 'Sunday';

export type MealSlot = 'Breakfast' | 'Lunch' | 'Snack' | 'Dinner';

export interface PlannedMeal {
  recipeId: string;
  servings: number;
}

export type WeeklyMealPlan = Record<DayOfWeek, Partial<Record<MealSlot, PlannedMeal>>>;

export type CartItemKind = 'meal-kit' | 'ingredient';

export interface CartItem {
  key: string; // unique identifier: kit:<recipeId>:<servings> or ing:<pantryId>
  kind: CartItemKind;
  id: string; // recipeId or pantryId
  name: string;
  subtitle: string;
  unitPrice: number; // INR
  quantity: number;
  servings?: number; // for meal kits
  region?: Region;
  category?: RecipeCategory;
  aisle?: PantryAisle;
}

export type PaymentMethodType = 'upi' | 'card' | 'netbanking' | 'cod';

export type DeliverySlot =
  | 'Express (60–90 mins)'
  | 'Tomorrow Morning (7:00 – 10:00 AM)'
  | 'Tomorrow Evening (5:00 – 8:00 PM)';

export interface OrderRecord {
  orderId: string;
  transactionRef: string;
  createdAt: string;
  items: CartItem[];
  subtotal: number;
  deliveryFee: number;
  tax: number;
  total: number;
  paymentMethod: PaymentMethodType;
  paymentSummary: string;
  deliverySlot: DeliverySlot;
  customer: {
    name: string;
    phone: string;
    address: string;
    city: string;
    pincode: string;
  };
  status: string;
}

export interface UserProfileData {
  userId: string;
  username?: string;
  displayName: string;
  email?: string;
  photoURL?: string;
  defaultServings: number;
  preferredVoiceId?: string;
  defaultPhone?: string;
  defaultAddress?: string;
  defaultCity?: string;
  defaultPincode?: string;
}

export type ActiveView = 'recipes' | 'planner' | 'market' | 'voice' | 'account';
