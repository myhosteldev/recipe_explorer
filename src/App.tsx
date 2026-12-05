import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Loader2 } from 'lucide-react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import type {
  ActiveView,
  CartItem,
  DayOfWeek,
  MealSlot,
  OrderRecord,
  Recipe,
  UserProfileData,
  WeeklyMealPlan,
} from './types';
import { ALL_RECIPES, BRASS_VESSEL_STILL_LIFE, LOGO_IMAGE } from './data/recipes';
import { DEFAULT_OWNED_STAPLE_IDS } from './data/pantry';
import { getMealKitPrice } from './utils/scaling';
import { auth, isFirestoreOfflineError } from './firebase';
import {
  buildFallbackUserProfile,
  ensureAndLoadUserProfile,
  loadKitchenStateFromFirestore,
  loadOrdersFromFirestore,
  registerWithUserId,
  saveKitchenStateToFirestore,
  saveOrderToFirestore,
  signInWithUserId,
  signOutFirebase,
  updateUserProfileInFirestore,
} from './services/firebaseStorage';
import { LanguageProvider, useLanguage } from './context/LanguageContext';
import { UI_TEXT, localizeDay, localizeMealSlot } from './i18n/translations';
import { getLocalizedRecipeMeta } from './i18n/recipeTelugu';
import { FirebaseErrorBoundary } from './components/FirebaseErrorBoundary';
import { Navbar } from './components/Navbar';
import { RecipeBrowser } from './components/RecipeBrowser';
import { RecipeDetailView } from './components/RecipeDetailView';
import { MealPlannerView } from './components/MealPlannerView';
import { GroceryMarketView } from './components/GroceryMarketView';
import { VoiceChefView } from './components/VoiceChefView';
import { LoginPage } from './components/LoginPage';
import { CartDrawer } from './components/CartDrawer';
import { CheckoutModal } from './components/CheckoutModal';
import { BrandEmblem } from './components/BrandEmblem';

const STORAGE_KEYS = {
  cart: 're_cart_v1',
  mealPlan: 're_meal_plan_v1',
  ownedPantry: 're_owned_pantry_v1',
  orders: 're_orders_v1',
};

const EMPTY_WEEK: WeeklyMealPlan = {
  Monday: {},
  Tuesday: {},
  Wednesday: {},
  Thursday: {},
  Friday: {},
  Saturday: {},
  Sunday: {},
};

const STARTER_TELUGU_WEEK: WeeklyMealPlan = {
  Monday: {
    Breakfast: { recipeId: 'andhra-7-pesarattu', servings: 4 },
    Lunch: { recipeId: 'andhra-17-dosakaya-pappu', servings: 4 },
    Snack: { recipeId: 'andhra-25-allam-pachadi', servings: 4 },
    Dinner: { recipeId: 'andhra-14-bendakaya-fry', servings: 4 },
  },
  Tuesday: {
    Breakfast: { recipeId: 'andhra-12-atukula-upma', servings: 4 },
    Lunch: { recipeId: 'andhra-1-pulihora', servings: 4 },
    Snack: { recipeId: 'telangana-6-sarva-pindi', servings: 4 },
    Dinner: { recipeId: 'telangana-19-vankaya-tomato-kura', servings: 4 },
  },
  Wednesday: {
    Breakfast: { recipeId: 'telangana-10-jonna-rotte', servings: 4 },
    Lunch: { recipeId: 'telangana-20-telangana-pappu', servings: 4 },
    Snack: { recipeId: 'andhra-21-gongura-pachadi', servings: 4 },
    Dinner: { recipeId: 'telangana-13-kodi-kura', servings: 4 },
  },
  Thursday: {
    Breakfast: { recipeId: 'andhra-8-upma-pesarattu', servings: 4 },
    Lunch: { recipeId: 'andhra-18-palakura-pappu', servings: 4 },
    Snack: { recipeId: 'andhra-27-chekkalu', servings: 4 },
    Dinner: { recipeId: 'andhra-15-dondakaya-fry', servings: 4 },
  },
  Friday: {
    Breakfast: { recipeId: 'telangana-11-biyyam-pindi-dosa', servings: 4 },
    Lunch: { recipeId: 'andhra-13-gutti-vankaya', servings: 4 },
    Snack: { recipeId: 'andhra-26-andhra-punugulu', servings: 4 },
    Dinner: { recipeId: 'andhra-5-daddojanam', servings: 4 },
  },
  Saturday: {
    Breakfast: { recipeId: 'andhra-9-minapa-garelu', servings: 4 },
    Lunch: { recipeId: 'telangana-1-bagara-annam', servings: 4 },
    Snack: { recipeId: 'telangana-12-uggani', servings: 4 },
    Dinner: { recipeId: 'andhra-16-aloo-tomato-kura', servings: 4 },
  },
  Sunday: {
    Breakfast: { recipeId: 'andhra-11-dibba-rotti', servings: 4 },
    Lunch: { recipeId: 'telangana-14-natu-kodi-pulusu', servings: 6 },
    Snack: { recipeId: 'andhra-30-pootharekulu', servings: 6 },
    Dinner: { recipeId: 'andhra-4-kobbari-annam', servings: 4 },
  },
};

function loadJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function RecipeExplorerApp() {
  const { lang, isTelugu } = useLanguage();
  const t = UI_TEXT[lang];

  // Firebase Auth & Cloud Firestore State
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfileData | null>(null);
  const [guestMode, setGuestMode] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [dbHydrated, setDbHydrated] = useState(false);
  const [fatalError, setFatalError] = useState<Error | null>(null);
  const kitchenDocExistsRef = useRef<boolean>(false);
  const lastSavedFingerprintRef = useRef<string>('');

  // App Navigation & UI State
  const [activeView, setActiveView] = useState<ActiveView>('recipes');
  const [marketTab, setMarketTab] = useState<'items' | 'kits' | 'orders'>('items');
  const [selectedRecipe, setSelectedRecipe] = useState<Recipe | null>(null);
  const [selectedServings, setSelectedServings] = useState<number>(4);
  const [voiceChefRecipe, setVoiceChefRecipe] = useState<Recipe>(ALL_RECIPES[0]);

  const [cart, setCart] = useState<CartItem[]>(() => loadJSON(STORAGE_KEYS.cart, []));
  const [mealPlan, setMealPlan] = useState<WeeklyMealPlan>(() =>
    loadJSON(STORAGE_KEYS.mealPlan, EMPTY_WEEK)
  );
  const [ownedPantryList, setOwnedPantryList] = useState<string[]>(() =>
    loadJSON(STORAGE_KEYS.ownedPantry, DEFAULT_OWNED_STAPLE_IDS)
  );
  const [orders, setOrders] = useState<OrderRecord[]>(() =>
    loadJSON(STORAGE_KEYS.orders, [])
  );

  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutState, setCheckoutState] = useState<{
    open: boolean;
    items: CartItem[];
    sourceLabel: string;
    isCartCheckout: boolean;
  }>({
    open: false,
    items: [],
    sourceLabel: '',
    isCartCheckout: false,
  });

  const [toast, setToast] = useState<string | null>(null);

  if (fatalError) {
    throw fatalError;
  }

  const ownedPantryIds = useMemo(() => new Set(ownedPantryList), [ownedPantryList]);

  const plannedMealsCount = useMemo(() => {
    let count = 0;
    for (const daySlots of Object.values(mealPlan)) {
      count += Object.values(daySlots).filter(Boolean).length;
    }
    return count;
  }, [mealPlan]);

  // Keep latest local state accessible during initial auth hydration without re-subscribing auth listener
  const localStateRef = useRef({ ownedPantryList, mealPlan, cart });
  localStateRef.current = { ownedPantryList, mealPlan, cart };

  // Subscribe to Firebase Auth state
  useEffect(() => {
    let active = true;
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!active) return;
      setFirebaseUser(user);

      if (!user) {
        setProfile(null);
        setDbHydrated(false);
        kitchenDocExistsRef.current = false;
        lastSavedFingerprintRef.current = '';
        setAuthReady(true);
        return;
      }

      setIsSyncing(true);
      try {
        const loadedProfile = await ensureAndLoadUserProfile(user);
        if (!active) return;

        setProfile(loadedProfile);
        setSelectedServings(loadedProfile.defaultServings || 4);
        setGuestMode(true);

        const [cloudKitchen, cloudOrders] = await Promise.all([
          loadKitchenStateFromFirestore(user.uid),
          loadOrdersFromFirestore(user.uid),
        ]);
        if (!active) return;

        if (cloudKitchen) {
          kitchenDocExistsRef.current = true;
          setOwnedPantryList(cloudKitchen.ownedPantryIds);
          setMealPlan(cloudKitchen.mealPlan);
          setCart(cloudKitchen.cart);
          lastSavedFingerprintRef.current = JSON.stringify(cloudKitchen);
        } else {
          const initialKitchen = {
            ownedPantryIds: localStateRef.current.ownedPantryList,
            mealPlan: localStateRef.current.mealPlan,
            cart: localStateRef.current.cart,
          };
          await saveKitchenStateToFirestore(user.uid, initialKitchen, false);
          if (!active) return;
          kitchenDocExistsRef.current = true;
          lastSavedFingerprintRef.current = JSON.stringify(initialKitchen);
        }

        setOrders(cloudOrders);
        setDbHydrated(true);
      } catch (err) {
        if (!active) return;
        if (isFirestoreOfflineError(err)) {
          // Keep the authenticated user inside the app using local cache if Cloud Firestore is temporarily offline
          setProfile((prev) => prev ?? buildFallbackUserProfile(user));
          setGuestMode(true);
          setDbHydrated(false);
        } else {
          setFatalError(err instanceof Error ? err : new Error(String(err)));
        }
      } finally {
        if (active) {
          setIsSyncing(false);
          setAuthReady(true);
        }
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  // Persist local cache for guest sessions
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.cart, JSON.stringify(cart));
    } catch {
      // ignore
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.mealPlan, JSON.stringify(mealPlan));
    } catch {
      // ignore
    }
  }, [mealPlan]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.ownedPantry, JSON.stringify(ownedPantryList));
    } catch {
      // ignore
    }
  }, [ownedPantryList]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.orders, JSON.stringify(orders));
    } catch {
      // ignore
    }
  }, [orders]);

  // Debounced Cloud Firestore sync whenever a signed-in user updates pantry, meal plan, or basket
  useEffect(() => {
    if (!authReady || !firebaseUser || !dbHydrated) return;

    const payload = {
      ownedPantryIds: ownedPantryList,
      mealPlan,
      cart,
    };
    const fingerprint = JSON.stringify(payload);
    if (fingerprint === lastSavedFingerprintRef.current) return;

    const timer = window.setTimeout(() => {
      setIsSyncing(true);
      void saveKitchenStateToFirestore(firebaseUser.uid, payload, kitchenDocExistsRef.current)
        .then(() => {
          kitchenDocExistsRef.current = true;
          lastSavedFingerprintRef.current = fingerprint;
        })
        .catch((err) => {
          if (!isFirestoreOfflineError(err)) {
            setFatalError(err instanceof Error ? err : new Error(String(err)));
          }
        })
        .finally(() => {
          setIsSyncing(false);
        });
    }, 1200);

    return () => window.clearTimeout(timer);
  }, [authReady, firebaseUser, dbHydrated, ownedPantryList, mealPlan, cart]);

  const showToast = (msg: string) => {
    setToast(msg);
  };

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(id);
  }, [toast]);

  const handleLogin = async (userId: string, password: string) => {
    const user = await signInWithUserId(userId, password);
    showToast(
      isTelugu
        ? `స్వాగతం, ${user.displayName || userId}!`
        : `Welcome back, ${user.displayName || userId}!`
    );
    setActiveView('recipes');
  };

  const handleRegister = async (userId: string, password: string, displayName: string) => {
    const user = await registerWithUserId(userId, password, displayName);
    showToast(
      isTelugu
        ? `ఖాతా సిద్ధమైంది — స్వాగతం, ${displayName || user.displayName || userId}!`
        : `Account created — welcome, ${displayName || user.displayName || userId}!`
    );
    setActiveView('recipes');
  };

  const handleSignOut = async () => {
    await signOutFirebase();
    setProfile(null);
    setDbHydrated(false);
    setGuestMode(false);
    kitchenDocExistsRef.current = false;
    lastSavedFingerprintRef.current = '';
    setActiveView('account');
    showToast(isTelugu ? 'లాగ్ అవుట్ అయింది' : 'Signed out cleanly');
  };

  const handleContinueAsGuest = () => {
    setGuestMode(true);
    setActiveView('recipes');
  };

  const handleSaveProfile = async (
    updates: Partial<Omit<UserProfileData, 'userId' | 'username'>>
  ) => {
    if (!firebaseUser || !profile) return;
    await updateUserProfileInFirestore(firebaseUser.uid, updates);
    const updated: UserProfileData = { ...profile, ...updates };
    setProfile(updated);
    if (typeof updated.defaultServings === 'number') {
      setSelectedServings(updated.defaultServings);
    }
    showToast(isTelugu ? 'ప్రొఫైల్ క్లౌడ్ ఫైర్‌స్టోర్‌లో సేవ్ అయింది' : 'Profile saved to Cloud Firestore');
  };

  // Cart Handlers
  const addItemsToCart = (newItems: CartItem[], toastMsg?: string) => {
    setCart((prev) => {
      const next = [...prev];
      for (const incoming of newItems) {
        const idx = next.findIndex((i) => i.key === incoming.key);
        if (idx >= 0) {
          next[idx] = { ...next[idx], quantity: next[idx].quantity + incoming.quantity };
        } else {
          next.push({ ...incoming });
        }
      }
      return next;
    });
    if (toastMsg) showToast(toastMsg);
  };

  const addMealKitToCart = (recipe: Recipe, servings: number) => {
    const kitPrice = getMealKitPrice(recipe, servings);
    const meta = getLocalizedRecipeMeta(recipe, lang);
    const entry: CartItem = {
      key: `kit:${recipe.id}:${servings}`,
      kind: 'meal-kit',
      id: recipe.id,
      name: `${meta.name} ${t.mealKitSuffix}`,
      subtitle: isTelugu
        ? `${servings} మందికి సరిపడా`
        : `${recipe.region} · Serves ${servings} ${servings === 1 ? 'person' : 'persons'}`,
      unitPrice: kitPrice,
      quantity: 1,
      servings,
      region: recipe.region,
      category: recipe.category,
    };
    addItemsToCart(
      [entry],
      isTelugu
        ? `${meta.name} మీల్ కిట్ (${servings} మందికి) కార్ట్‌లో జతచేయబడింది`
        : `Added ${recipe.name} Meal Kit (${servings} ${servings === 1 ? 'person' : 'persons'}) to basket`
    );
  };

  const handleDirectBuyMealKit = (recipe: Recipe, servings: number) => {
    const kitPrice = getMealKitPrice(recipe, servings);
    const meta = getLocalizedRecipeMeta(recipe, lang);
    const entry: CartItem = {
      key: `kit:${recipe.id}:${servings}`,
      kind: 'meal-kit',
      id: recipe.id,
      name: `${meta.name} ${t.mealKitSuffix}`,
      subtitle: isTelugu
        ? `${servings} మందికి సరిపడా`
        : `${recipe.region} · Serves ${servings} ${servings === 1 ? 'person' : 'persons'}`,
      unitPrice: kitPrice,
      quantity: 1,
      servings,
      region: recipe.region,
      category: recipe.category,
    };
    setCheckoutState({
      open: true,
      items: [entry],
      sourceLabel: isTelugu
        ? `నేరుగా కొనుగోలు · ${meta.name} మీల్ కిట్ (${servings} మందికి)`
        : `Direct Purchase · ${recipe.name} Meal Kit (${servings}p)`,
      isCartCheckout: false,
    });
  };

  const handleDirectBuyItems = (items: CartItem[], sourceLabel: string) => {
    if (items.length === 0) return;
    setCheckoutState({
      open: true,
      items,
      sourceLabel: isTelugu ? `నేరుగా కొనుగోలు · ${sourceLabel}` : `Direct Purchase · ${sourceLabel}`,
      isCartCheckout: false,
    });
  };

  const handleUpdateCartQuantity = (key: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((i) => (i.key === key ? { ...i, quantity: i.quantity + delta } : i))
        .filter((i) => i.quantity > 0)
    );
  };

  const handleRemoveCartItem = (key: string) => {
    setCart((prev) => prev.filter((i) => i.key !== key));
  };

  // Pantry Ownership Handlers
  const handleToggleOwned = (pantryId: string) => {
    setOwnedPantryList((prev) =>
      prev.includes(pantryId) ? prev.filter((id) => id !== pantryId) : [...prev, pantryId]
    );
  };

  const handleSetOwnedBulk = (ids: string[], owned: boolean) => {
    setOwnedPantryList((prev) => {
      const set = new Set(prev);
      for (const id of ids) {
        if (owned) set.add(id);
        else set.delete(id);
      }
      return Array.from(set);
    });
  };

  // Meal Plan Handlers
  const handleAssignMeal = (
    day: DayOfWeek,
    slot: MealSlot,
    recipeId: string,
    servings: number
  ) => {
    setMealPlan((prev) => ({
      ...prev,
      [day]: {
        ...prev[day],
        [slot]: { recipeId, servings },
      },
    }));
    showToast(
      isTelugu
        ? `${localizeDay(day, lang)} ${localizeMealSlot(slot, lang)} లో సేవ్ అయింది`
        : `Saved to ${day} ${slot}`
    );
  };

  const handleRemoveMeal = (day: DayOfWeek, slot: MealSlot) => {
    setMealPlan((prev) => {
      const nextDay = { ...prev[day] };
      delete nextDay[slot];
      return { ...prev, [day]: nextDay };
    });
  };

  // Navigation Helpers
  const handleSelectRecipe = (recipe: Recipe, servings?: number) => {
    setSelectedRecipe(recipe);
    setSelectedServings(servings ?? profile?.defaultServings ?? recipe.baseServings);
    setVoiceChefRecipe(recipe);
    setActiveView('recipes');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenVoiceChef = (recipe?: Recipe, servings?: number) => {
    if (recipe) setVoiceChefRecipe(recipe);
    if (servings) setSelectedServings(servings);
    setActiveView('voice');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleChangeView = (view: ActiveView) => {
    setActiveView(view);
    if (view !== 'recipes') {
      setSelectedRecipe(null);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cartItemCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  // Brief Firebase auth readiness check before deciding landing screen
  if (!authReady) {
    return (
      <div className="min-h-screen bg-canvas flex items-center justify-center p-6">
        <div className="flex items-center gap-3 text-sm text-[#5B5E68] font-medium">
          <Loader2 className="w-5 h-5 animate-spin text-[#A92F14]" />
          <span>{t.brandName}</span>
        </div>
      </div>
    );
  }

  // Dedicated User ID + Password Sign-In Gate on first open
  if (!profile && !guestMode) {
    return (
      <LoginPage
        profile={null}
        plannedMealsCount={plannedMealsCount}
        ownedPantryCount={ownedPantryList.length}
        ordersCount={orders.length}
        isSyncing={isSyncing}
        isLandingGate
        onLogin={handleLogin}
        onRegister={handleRegister}
        onSignOut={handleSignOut}
        onSaveProfile={handleSaveProfile}
        onContinueAsGuest={handleContinueAsGuest}
      />
    );
  }

  return (
    <div className="relative min-h-screen flex flex-col bg-canvas text-[#18191D] overflow-x-clip">
      {/* Warm sunlit feel-good culinary photography glow & visible corner emblem accents */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[420px] overflow-hidden z-0"
      >
        <img
          src={BRASS_VESSEL_STILL_LIFE}
          alt=""
          referrerPolicy="no-referrer"
          onError={(e) => {
            e.currentTarget.style.display = 'none';
          }}
          className="w-full h-full object-cover opacity-[0.18] blur-xl scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#FFF9F0]/35 via-[#FFFBF4]/55 to-transparent" />
      </div>

      {/* Visible subtle side emblem seals framing the main workspace on desktop */}
      <div
        aria-hidden="true"
        className="pointer-events-none hidden xl:flex fixed left-5 bottom-6 z-0 items-center gap-2 px-3 py-2 rounded-2xl bg-white/80 backdrop-blur-sm border border-[#E8E0D2] shadow-sm opacity-90"
      >
        <BrandEmblem className="w-9 h-9" title="" />
        <img
          src={LOGO_IMAGE}
          alt=""
          referrerPolicy="no-referrer"
          onError={(e) => {
            e.currentTarget.style.display = 'none';
          }}
          className="w-8 h-8 rounded-full object-cover border border-[#D4A44A]/50"
        />
      </div>

      <Navbar
        activeView={activeView}
        onChangeView={handleChangeView}
        cartCount={cartItemCount}
        onOpenCart={() => setCartOpen(true)}
        userDisplayName={profile?.displayName}
        isSignedIn={Boolean(profile)}
      />

      <main className="relative z-10 flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-6 py-8">
        {activeView === 'account' && (
          <LoginPage
            profile={profile}
            plannedMealsCount={plannedMealsCount}
            ownedPantryCount={ownedPantryList.length}
            ordersCount={orders.length}
            isSyncing={isSyncing}
            onLogin={handleLogin}
            onRegister={handleRegister}
            onSignOut={handleSignOut}
            onSaveProfile={handleSaveProfile}
            onContinueAsGuest={() => handleChangeView('recipes')}
            onNavigate={(view) => {
              if (view === 'market') setMarketTab('orders');
              handleChangeView(view);
            }}
          />
        )}

        {activeView === 'recipes' && !selectedRecipe && (
          <RecipeBrowser
            onSelectRecipe={(r) => handleSelectRecipe(r)}
            onAddMealKit={addMealKitToCart}
            onOpenVoiceChef={(r) => handleOpenVoiceChef(r)}
          />
        )}

        {activeView === 'recipes' && selectedRecipe && (
          <RecipeDetailView
            recipe={selectedRecipe}
            servings={selectedServings}
            onChangeServings={setSelectedServings}
            ownedPantryIds={ownedPantryIds}
            onToggleOwned={handleToggleOwned}
            onSetOwnedBulk={handleSetOwnedBulk}
            onAddMealKit={addMealKitToCart}
            onDirectBuyMealKit={handleDirectBuyMealKit}
            onAddIngredientItems={addItemsToCart}
            onDirectBuyItems={handleDirectBuyItems}
            onAddToMealPlan={handleAssignMeal}
            onAskChef={(r, s) => handleOpenVoiceChef(r, s)}
            onBack={() => setSelectedRecipe(null)}
          />
        )}

        {activeView === 'planner' && (
          <MealPlannerView
            mealPlan={mealPlan}
            ownedPantryIds={ownedPantryIds}
            onToggleOwned={handleToggleOwned}
            onAssignMeal={handleAssignMeal}
            onRemoveMeal={handleRemoveMeal}
            onLoadStarterWeek={() => {
              setMealPlan(STARTER_TELUGU_WEEK);
              showToast(
                isTelugu ? 'ఆంధ్ర & తెలంగాణ వారపు మెనూ లోడ్ అయింది' : 'Loaded curated Andhra & Telangana week'
              );
            }}
            onClearWeek={() => {
              setMealPlan(EMPTY_WEEK);
              showToast(
                isTelugu ? 'వారపు భోజన ప్రణాళిక క్లియర్ అయింది' : 'Cleared weekly meal plan'
              );
            }}
            onOpenRecipe={(r, s) => handleSelectRecipe(r, s)}
            onAddItemsToCart={addItemsToCart}
            onDirectBuyItems={handleDirectBuyItems}
          />
        )}

        {activeView === 'market' && (
          <GroceryMarketView
            activeTab={marketTab}
            onChangeTab={setMarketTab}
            ownedPantryIds={ownedPantryIds}
            orders={orders}
            onToggleOwned={handleToggleOwned}
            onAddItemsToCart={addItemsToCart}
            onDirectBuyItems={handleDirectBuyItems}
            onOpenRecipe={(r, s) => handleSelectRecipe(r, s)}
          />
        )}

        {activeView === 'voice' && (
          <VoiceChefView
            selectedRecipe={voiceChefRecipe}
            servings={selectedServings}
            ownedPantryIds={ownedPantryIds}
            onSelectRecipe={(r) => {
              setVoiceChefRecipe(r);
              setSelectedServings(profile?.defaultServings ?? r.baseServings);
            }}
            onChangeServings={setSelectedServings}
            onOpenRecipeDetail={(r, s) => handleSelectRecipe(r, s)}
          />
        )}
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="relative z-10 border-t border-[#E4E5EA] bg-white/95 backdrop-blur-sm mt-12">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#5B5E68]">
          <div className="flex items-center gap-3">
            <img
              src={LOGO_IMAGE}
              alt="Recipe Explorer"
              referrerPolicy="no-referrer"
              className="w-8 h-8 rounded-full object-cover border border-[#E4E5EA]"
            />
            <BrandEmblem className="w-8 h-8 shrink-0" title="" />
            <div>
              <p className="font-display font-semibold text-[#18191D]">{t.brandName}</p>
              <p>{t.brandTagline}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-5">
            <button
              type="button"
              onClick={() => handleChangeView('recipes')}
              className="hover:text-[#18191D] cursor-pointer"
            >
              {t.footer60Recipes}
            </button>
            <button
              type="button"
              onClick={() => handleChangeView('planner')}
              className="hover:text-[#18191D] cursor-pointer"
            >
              {t.navPlanner}
            </button>
            <button
              type="button"
              onClick={() => handleChangeView('market')}
              className="hover:text-[#18191D] cursor-pointer"
            >
              {t.footerPantryKits}
            </button>
            <button
              type="button"
              onClick={() => handleChangeView('voice')}
              className="hover:text-[#18191D] cursor-pointer"
            >
              {t.navBot}
            </button>
            <button
              type="button"
              onClick={() => handleChangeView('account')}
              className="hover:text-[#18191D] cursor-pointer"
            >
              {profile ? profile.displayName : t.navSignIn}
            </button>
          </div>
        </div>
      </footer>

      {/* Slide-Over Shopping Bag */}
      <CartDrawer
        open={cartOpen}
        items={cart}
        onClose={() => setCartOpen(false)}
        onUpdateQuantity={handleUpdateCartQuantity}
        onRemoveItem={handleRemoveCartItem}
        onClearCart={() => setCart([])}
        onProceedToCheckout={() => {
          setCartOpen(false);
          setCheckoutState({
            open: true,
            items: cart,
            sourceLabel: isTelugu
              ? `బాస్కెట్ చెక్అవుట్ · ${cartItemCount} వస్తువులు`
              : `Basket Checkout · ${cartItemCount} ${cartItemCount === 1 ? 'item' : 'items'}`,
            isCartCheckout: true,
          });
        }}
      />

      {/* Realistic Doorstep Payment Checkout Modal */}
      <CheckoutModal
        open={checkoutState.open}
        items={checkoutState.items}
        sourceLabel={checkoutState.sourceLabel}
        defaultCustomer={
          profile
            ? {
                name: profile.displayName,
                phone: profile.defaultPhone,
                address: profile.defaultAddress,
                city: profile.defaultCity,
                pincode: profile.defaultPincode,
              }
            : undefined
        }
        onClose={() => setCheckoutState((prev) => ({ ...prev, open: false }))}
        onOrderComplete={(newOrder) => {
          setOrders((prev) => [newOrder, ...prev]);
          if (checkoutState.isCartCheckout) {
            setCart([]);
          }
          showToast(
            lang === 'te'
              ? `ఆర్డర్ ${newOrder.orderId} విజయవంతంగా ప్లేస్ చేయబడింది!`
              : `Order ${newOrder.orderId} placed successfully!`
          );
          if (firebaseUser) {
            void saveOrderToFirestore(firebaseUser.uid, newOrder).catch((err) => {
              if (!isFirestoreOfflineError(err)) {
                setFatalError(err instanceof Error ? err : new Error(String(err)));
              }
            });
          }
        }}
        onViewOrderHistory={() => {
          setMarketTab('orders');
          setActiveView('market');
        }}
      />

      {/* Subtle Action Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 bg-[#18191D] text-white text-xs font-medium px-4 py-3 rounded-xl shadow-lg flex items-center gap-2 border border-white/10"
        >
          <Check className="w-4 h-4 text-[#68D391] shrink-0" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <FirebaseErrorBoundary>
      <LanguageProvider>
        <RecipeExplorerApp />
      </LanguageProvider>
    </FirebaseErrorBoundary>
  );
}
