import type { Language } from '../context/LanguageContext';
import type {
  DayOfWeek,
  DeliverySlot,
  DietaryType,
  MealSlot,
  PantryAisle,
  RecipeCategory,
  Region,
  SpiceLevel,
} from '../types';

export function localizeRegion(region: Region, lang: Language): string {
  if (lang === 'en') return region;
  return region === 'Andhra' ? 'ఆంధ్ర' : 'తెలంగాణ';
}

export function localizeCategory(category: RecipeCategory, lang: Language): string {
  if (lang === 'en') return category;
  const map: Record<RecipeCategory, string> = {
    'Rice Varieties': 'అన్నం రకాలు',
    'Breakfast & Tiffins': 'టిఫిన్లు & అల్పాహారం',
    'Curries & Vegetables': 'కూరలు & పప్పులు',
    'Chutneys & Pickles': 'పచ్చళ్ళు & చట్నీలు',
    'Snacks & Sweets': 'స్నాక్స్ & స్వీట్లు',
  };
  return map[category] ?? category;
}

export function localizeDietary(dietary: DietaryType, lang: Language): string {
  if (lang === 'en') return dietary;
  return dietary === 'Veg' ? 'శాకాహారం' : 'మాంసాహారం';
}

export function localizeSpice(spice: SpiceLevel, lang: Language): string {
  if (lang === 'en') return spice;
  const map: Record<SpiceLevel, string> = {
    Mild: 'తక్కువ కారం',
    Medium: 'మధ్యస్థం',
    Spicy: 'కారం',
  };
  return map[spice] ?? spice;
}

export function localizeAisle(aisle: PantryAisle, lang: Language): string {
  if (lang === 'en') return aisle;
  const map: Record<PantryAisle, string> = {
    'Fresh Produce': 'తాజా కూరగాయలు & ఆకుకూరలు',
    'Grains & Dals': 'బియ్యం, పిండి & పప్పులు',
    'Spices & Tempering': 'మసాలాలు & తాలింపు దినుసులు',
    'Meat & Dairy': 'మాంసం & పాల ఉత్పత్తులు',
    'Oils & Sweeteners': 'నూనెలు & బెల్లం/చక్కెర',
  };
  return map[aisle] ?? aisle;
}

export function localizeDay(day: DayOfWeek, lang: Language): string {
  if (lang === 'en') return day;
  const map: Record<DayOfWeek, string> = {
    Monday: 'సోమవారం',
    Tuesday: 'మంగళవారం',
    Wednesday: 'బుధవారం',
    Thursday: 'గురువారం',
    Friday: 'శుక్రవారం',
    Saturday: 'శనివారం',
    Sunday: 'ఆదివారం',
  };
  return map[day] ?? day;
}

export function localizeMealSlot(slot: MealSlot, lang: Language): string {
  if (lang === 'en') return slot;
  const map: Record<MealSlot, string> = {
    Breakfast: 'అల్పాహారం',
    Lunch: 'మధ్యాహ్న భోజనం',
    Snack: 'సాయంత్రం స్నాక్',
    Dinner: 'రాత్రి భోజనం',
  };
  return map[slot] ?? slot;
}

export function localizeDeliverySlot(slot: DeliverySlot | string, lang: Language): string {
  if (lang === 'en') {
    if (slot === 'Express (60–90 mins)') return 'Express (Under 20 mins)';
    return slot;
  }
  const map: Record<string, string> = {
    'Express (Under 20 mins)': 'ఎక్స్‌ప్రెస్ డెలివరీ (20 నిమి. లోపు)',
    'Priority Quick (10–14 mins)': 'సూపర్ ఫాస్ట్ డెలివరీ (10–14 నిమిషాలు)',
    'Instant Dispatch (15–19 mins)': 'తక్షణ డెలివరీ (15–19 నిమిషాలు)',
    'Express (60–90 mins)': 'ఎక్స్‌ప్రెస్ డెలివరీ (20 నిమి. లోపు)',
    'Tomorrow Morning (7:00 – 10:00 AM)': 'రేపు ఉదయం (7:00 – 10:00)',
    'Tomorrow Evening (5:00 – 8:00 PM)': 'రేపు సాయంత్రం (5:00 – 8:00)',
  };
  return map[slot] ?? slot;
}

export function localizePersons(count: number, lang: Language): string {
  if (lang === 'te') {
    return count === 1 ? '1 వ్యక్తి' : `${count} మంది`;
  }
  return count === 1 ? '1 person' : `${count} persons`;
}

export function localizePersonWord(count: number, lang: Language): string {
  if (lang === 'te') {
    return count === 1 ? 'వ్యక్తి' : 'మంది';
  }
  return count === 1 ? 'Person' : 'Persons';
}

export function localizeStepTimingLabel(label: string, lang: Language): string {
  if (lang === 'en') return label;
  return label
    .replace(/Overnight soak/i, 'రాత్రంతా నానబెట్టండి')
    .replace(/Soak\s+(\d+[–-]\d+)\s*hrs?/i, '$1 గంటలు నానబెట్టండి')
    .replace(/Soak\s+(\d+)\s*hrs?/i, '$1 గంటలు నానబెట్టండి')
    .replace(/(\d+[–-]\d+)\s*min/i, '$1 నిమిషాలు')
    .replace(/(\d+(?:\.\d+)?)\s*min/i, '$1 నిమి.')
    .replace(/(\d+)\s*sec/i, '$1 సెక.');
}

export const UI_TEXT = {
  en: {
    brandName: 'Recipe Explorer',
    brandTagline: 'Discover · Cook · Enjoy — Authentic Andhra & Telangana Recipes',
    navRecipes: 'Recipes',
    navPlanner: 'Meal Planner',
    navMarket: 'Grocery & Kits',
    navBot: 'Soura Assistant',
    navSignIn: 'Sign In',
    navCart: 'Cart',
    footer60Recipes: 'Recipes',
    footerPantryKits: 'Pantry & Kits',

    // Hero
    heroDiscover: 'Discover · Cook · Enjoy',
    heroKitchen: 'Andhra Pradesh & Telangana Kitchen',
    heroTitle: 'Authentic Telugu recipes, scaled for your table and delivered fresh.',
    heroBody:
      'Adjust any Andhra or Telangana dish for 1 to 12+ persons with automatic ingredient scaling, live nutrition charts, missing-item direct checkout, pre-portioned meal kits, and hands-free spoken step-by-step guidance.',
    heroExploreBtn: 'Explore Recipes',
    heroBotBtn: 'Open Soura Assistant',
    statDishes: 'Authentic Telugu recipes',
    statScaling: 'Live person scaling',
    statDelivery: 'Fresh kit & pantry delivery',

    // Browser filters
    searchPlaceholder:
      'Search dishes or ingredients (e.g. Gongura, Pesarattu, Peanuts, Natu Kodi)...',
    allRegions: 'All Regions',
    filtersBtn: 'Filters',
    allCategories: 'All Categories',
    dietaryLabel: 'Dietary',
    allDiets: 'All Diets',
    vegOption: 'Vegetarian',
    nonVegOption: 'Non-Vegetarian',
    spiceLevelLabel: 'Spice Level',
    anySpice: 'Any Spice',
    totalTimeLabel: 'Total Time',
    anyTime: 'Any Time',
    quickTime: 'Quick (Under 30 min)',
    standardTime: 'Standard (30–45 min)',
    slowTime: 'Slow & Traditional (45+ min)',
    calPerPersonLabel: 'Calories / Person',
    anyCalories: 'Any Calories',
    lightCal: 'Light (Under 200 kcal)',
    balancedCal: 'Balanced (200–350 kcal)',
    heartyCal: 'Hearty (350+ kcal)',
    sortByLabel: 'Sort By',
    sortFeatured: 'Featured Order',
    sortQuickest: 'Quickest to Cook',
    sortLowCal: 'Lowest Calories',
    sortHighProtein: 'Highest Protein',
    sortLowPrice: 'Lowest Kit Price',
    showingLabel: 'Showing',
    ofRecipesLabel: 'authentic recipes',
    resetFilters: 'Reset filters',
    noRecipesTitle: 'No matching recipes found',
    noRecipesBody:
      'Try clearing one of your spice, calorie, or time filters to explore more Andhra and Telangana dishes.',
    showAll60: 'Show All Recipes',
    mealKit2p: 'Meal Kit (2 persons)',
    addKitShort: '+ Kit',
    cookAndScale: 'Cook & Scale',
    proteinShort: 'protein',

    // Recipe Detail
    backToAll: 'Back to all recipes',
    cuisineSuffix: 'Cuisine',
    prepLabel: 'Prep',
    cookLabel: 'Cook',
    totalLabel: 'total',
    spicePrefix: 'Spice',
    stepsWord: 'steps',
    cookForHowMany: 'Cook for How Many Persons?',
    baseLabel: 'Base',
    scalingHint:
      'Ingredients, step amounts, nutrition totals, voice readout, and kit price calculate per person automatically.',
    prePortionedKit: 'Pre-Portioned Meal Kit',
    kitDescPrefix: 'Exact fresh produce, whole spices & tempering for',
    perPersonSuffix: '/person',
    addKit: 'Add Kit',
    buyKitNow: 'Buy Kit Now',
    addToMealPlan: 'Add to Meal Plan',
    saveToSlotPrefix: 'Save to',
    ingredientCheck: 'Ingredient Check',
    forLabel: 'For',
    ingredientCheckHintStart:
      'Tick off items you already have in your kitchen. Unchecked items are marked',
    missingWord: 'Missing',
    ingredientCheckHintEnd: 'and ready to add to cart or buy directly.',
    haveStaples: 'Have Pantry Staples',
    haveAll: 'Have All',
    uncheckAll: 'Uncheck All',
    inYourKitchen: 'In your kitchen',
    addShort: '+ Add',
    allIngAvailable: 'All ingredients available',
    allIngAvailableBody: 'You have everything checked off to cook',
    ingredientsMissing: 'ingredients missing',
    scaledPacksFor: 'Scaled packs for',
    addMissingToCart: 'Add Missing to Cart',
    buyMissingNow: 'Buy Missing Now',
    prepMethod: 'Preparation Method',
    doneWord: 'done',
    resetWord: 'Reset',
    stepTimeLabel: 'Step time',

    // Nutrition Chart
    nutritionChart: 'Nutrition Chart',
    perPersonSub: 'Values per 1 person serving · % Daily Value (2,000 kcal basis)',
    totalBatchSub: 'Total cooked batch for',
    perPersonTab: 'Per Person',
    totalTab: 'Total',
    carbsShort: 'Carbs',
    proteinLabel: 'Protein',
    carbsLabel: 'Carbohydrates',
    fatLabel: 'Total Fat',
    fatShort: 'Fat',
    fiberLabel: 'Dietary Fiber',
    sodiumLabel: 'Sodium',

    // Timed Soura Assistant Player
    timedBotHeader: 'Soura Assistant · Speaks One Step Per Cooking Timer',
    stepWord: 'Step',
    ofWord: 'of',
    kitchenTime: 'Kitchen Time',
    quick10s: 'Quick (10s)',
    voiceLabel: 'Voice',
    voicePopupTitle: 'Choose Narrator Voice',
    studioVoicesGroup: 'Natural Studio Voices (Recommended)',
    deviceVoicesGroup: 'Device Voices (More Accents)',
    tryVoice: 'Try Voice',
    stopPreview: 'Stop Preview',
    idleHint1: 'Click',
    idleHint2: 'to change narrator, or press',
    idleHint3: 'Soura Assistant will speak',
    idleHint4: 'wait for its cooking time',
    idleHint5: 'and then automatically speak the next step.',
    speakingAloud: 'Speaking aloud…',
    pausedRemaining: 'remaining',
    pausedWord: 'Paused',
    cookingTimer: 'Cooking timer:',
    untilStep: 'until Step',
    allStepsComplete: 'All steps complete for',
    readyToServe: 'Ready to serve!',
    startBtn: 'Start',
    startAgainBtn: 'Start Again',
    resumeBtn: 'Resume',
    pauseBtn: 'Pause',
    repeatBtn: 'Repeat',
    nextStepNowBtn: 'Next Step Now',
    stopBtn: 'Stop',

    // Soura Assistant View
    botPageTitle: 'Soura Assistant · Timed Step-by-Step Guide',
    botPageSubtitle:
      'Press Start to begin cooking — Soura Assistant calculates quantities per person and speaks each step according to its cooking timer, never all at once.',
    activeDishLabel: 'Active Dish',
    andhraRecipesGroup: 'Andhra Recipes',
    telanganaRecipesGroup: 'Telangana Recipes',
    cookingForLabel: 'Cooking for:',
    openNutritionBuy: 'Open Nutrition & Buy',
    stepSchedule: 'Step Schedule',
    quickCommandBot: 'Soura Assistant Commands',
    quickCommandSub: 'Ask for scaled ingredients, missing items, nutrition, or switch dishes anytime',
    speakBtn: 'Speak',
    stopAudioBtn: 'Stop audio',
    botInputPlaceholder:
      'Type "Start", "Cook for 6 persons", "Read ingredients", "Nutrition"...',
    sendBtn: 'Send',

    // Meal Planner
    plannerTitle: 'Weekly Meal Planner',
    plannerSub:
      'Plan authentic Andhra & Telangana meals across the week, track daily nutrition, and buy only missing ingredients or ready-to-cook kits.',
    loadCuratedWeek: 'Load Curated Telugu Week',
    clearWord: 'Clear',
    openWord: 'Open',
    addDish: 'Add dish',
    weeklyCheckoutTitle: 'Weekly Consolidated Grocery & Kit Checkout',
    weeklyEmptyHint:
      'Add dishes to your weekly calendar above to generate your consolidated ingredient checklist.',
    plannedMealsWord: 'planned meals',
    uniqueItemsWord: 'unique pantry items',
    addMissingItems: 'Add Missing Items',
    addAllMealKits: 'Add All Meal Kits',
    inKitchenShort: 'In kitchen',
    usedInWord: 'Used in',
    mealWord: 'meal',
    mealsWord: 'meals',
    selectDishTitle: 'Select Dish',
    chooseFrom60: 'Choose any Andhra & Telangana recipe and set servings.',
    filterDishesPlaceholder: 'Filter dishes...',
    personsLabel: 'Persons:',
    selectBtn: 'Select',

    // Market
    marketTitle: 'Fresh Pantry & Doorstep Meal Kits',
    marketSub:
      'Shop authentic Andhra & Telangana individual ingredients or pre-portioned meal kits—delivered fresh to your door in under 20 minutes.',
    tabIndividualItems: 'Individual Items',
    tabFullMealKits: 'Full Meal Kits',
    tabOrders: 'Orders',
    searchItemsPlaceholder:
      'Search individual items (e.g. Gongura, Guntur Chilli, Natu Kodi, Jaggery)...',
    searchKitsPlaceholder: 'Search ready-to-cook meal kits...',
    allWord: 'All',
    packForLabel: 'Pack for:',
    inKitchenBadge: 'In Kitchen',
    markOwned: 'Mark Owned',
    addCartShort: '+ Cart',
    buyNow: 'Buy Now',
    preMeasuredItems: 'pre-measured items',
    mealKitSuffix: 'Meal Kit',
    portionedFor: 'Portioned for',
    includesFreshNote: 'Includes fresh produce, spice blend & printed card.',
    noOrdersTitle: 'No doorstep orders yet',
    noOrdersSub:
      'Order individual missing ingredients or full pre-portioned meal kits and your confirmed receipts will appear here.',
    orderWord: 'Order',
    phoneWord: 'Phone',

    // Cart Drawer
    yourBasket: 'Your Basket',
    freeDeliveryUnlocked: 'Free Under-20-Min Express Delivery unlocked',
    addMoreForFreePrefix: 'Add',
    addMoreForFreeSuffix: 'more for free doorstep delivery',
    basketEmptyTitle: 'Your basket is empty',
    basketEmptySub:
      'Open any Andhra or Telangana recipe to add missing ingredients or a pre-portioned meal kit.',
    groupMealKits: 'Pre-Portioned Meal Kits',
    groupPantryItems: 'Individual Pantry & Fresh Items',
    removeWord: 'Remove',
    eachWord: 'each',
    itemsSubtotal: 'Items subtotal',
    bulkOfferSavings: 'Quantity Offer Savings',
    doorstepDelivery: 'Doorstep delivery',
    freeWord: 'Free',
    estimatedGst: 'Estimated GST (5%)',
    totalPayable: 'Total Payable',
    proceedToCheckout: 'Proceed to Checkout',
    quantityOfferBanner:
      'More Quantity, Less Price: Buy 2+ packs save 5% · 3+ save 10% · 5+ save 15% (Meal kits save up to 18% for 4–12+ persons)',
    kitVolumeHint: 'More persons, less per person: 4+ 5% off · 6+ 8% off · 8+ 12% off · 12+ 18% off',

    // Checkout Modal
    orderConfirmedTitle: 'Order Confirmed',
    doorstepCheckoutTitle: 'Doorstep Checkout',
    deliveryAddressStep: 'Delivery Address',
    paymentConfirmStep: 'Payment & Confirm',
    deliveryDetails: 'Delivery Details',
    fullNameLabel: 'Full Name',
    mobileNumberLabel: 'Mobile Number',
    flatAddressLabel: 'Flat / House No., Building & Street',
    cityStateLabel: 'City & State',
    pinCodeLabel: 'PIN Code',
    selectDeliveryWindow: 'Select Delivery Window',
    orderSummary: 'Order Summary',
    itemsWord: 'items',
    subtotalWord: 'Subtotal',
    deliveryWord: 'Delivery',
    totalWord: 'Total',
    chooseUpiApp: 'Choose UPI App',
    enterUpiId: 'Enter UPI ID (VPA)',
    verifyId: 'Verify ID',
    upiVerifiedMsg: 'UPI ID verified · Ready for instant approval on',
    cardNumberLabel: 'Card Number',
    expiryDateLabel: 'Expiry Date',
    nameOnCardLabel: 'Name on Card',
    selectYourBank: 'Select Your Bank',
    payAtDoorstep: 'Pay at Your Doorstep',
    codNote1: 'Pay',
    codNote2: 'by cash or scan the delivery partner’s UPI QR code when your fresh items arrive.',
    deliveringTo: 'Delivering to',
    editWord: 'Edit',
    amountPayable: 'Amount Payable',
    doNotCloseWindow: 'Please do not close or refresh this window while we confirm your transaction.',
    thankYouWord: 'Thank you,',
    scheduledArrival: 'Scheduled arrival:',
    orderIdLabel: 'Order ID',
    itemsConfirmed: 'Items Confirmed',
    totalPaid: 'Total Paid',
    cancelWord: 'Cancel',
    continueToPayment: 'Continue to Payment',
    backToAddress: 'Back to Address',
    placeOrder: 'Place Order',
    payWord: 'Pay',
    viewOrderHistory: 'View Order History',
    continueCooking: 'Continue Cooking',

    // Login & Account
    loginKitchenSub: 'Andhra & Telangana Kitchen',
    loginHeroTitle: 'Your personal Telugu kitchen, saved in one place.',
    loginFeature1Title: 'Weekly Meal Plan',
    loginFeature1Sub: 'Saved automatically',
    loginFeature2Title: 'Order History',
    loginFeature2Sub: 'Receipts & meal kits',
    loginFeature3Title: 'Pantry & Basket',
    loginFeature3Sub: 'Always synced',
    loginFeature4Title: 'Authentic Telugu Dishes',
    loginFeature4Sub: 'Timed voice guide',
    kitchenAccountLabel: 'Kitchen Account',
    signInWithIdTitle: 'Sign in with User ID',
    createAccountTitle: 'Create your Kitchen Account',
    signInSub:
      'Enter your User ID and password to sync your meal plan, pantry checklist, and orders securely in Google Cloud Firestore.',
    registerSub:
      'Pick a User ID and password to save your recipes, weekly meal plan, and doorstep orders in Google Cloud Firestore.',
    continueWithGoogleBtn: 'Continue with Google',
    tabSignIn: 'Sign In',
    tabCreateAccount: 'Create Account',
    userIdLabel: 'User ID',
    displayNameOptLabel: 'Display Name (optional)',
    passwordLabel: 'Password',
    passwordPlaceholder: 'Enter password (min 6 characters)',
    confirmPasswordLabel: 'Confirm Password',
    reenterPasswordPlaceholder: 'Re-enter password',
    signingInBtn: 'Signing in…',
    creatingAccountBtn: 'Creating account…',
    createAccountStartBtn: 'Create Account & Start Cooking',
    exploreGuestBtn: 'Explore Recipes as Guest',
    saltedHashedNote: 'Password-protected with Google Firebase Authentication',
    sqliteDbNote: 'Backed by Google Cloud Firestore for your meal plan, pantry & orders',
    savingToDb: 'Syncing with Cloud Firestore…',
    connectedToDb: 'Connected to Cloud Firestore',
    signOutBtn: 'Sign Out',
    savedWeeklyMealPlan: 'Saved Weekly Meal Plan',
    openMealPlannerArrow: 'Open Meal Planner →',
    pantryItemsChecked: 'Kitchen Pantry Items Checked',
    browse60Arrow: 'Browse Recipes →',
    savedDoorstepOrders: 'Saved Doorstep Orders',
    viewOrdersMarketArrow: 'View Orders & Market →',
    profileFormTitle: 'Kitchen Preferences & Saved Delivery Details',
    profileFormSub:
      'Stored privately in Google Cloud Firestore under your account and auto-filled whenever you order ingredients or meal kits.',
    displayNameLabel: 'Display Name',
    defaultServingsLabel: 'Default Persons to Cook For (1–24)',
    cityLabel: 'City',
    doorstepAddressLabel: 'Doorstep Delivery Address',
    savedToDbMsg: 'Saved to Cloud Firestore',
    savingWord: 'Saving…',
    saveProfileBtn: 'Save Profile',
  },
  te: {
    brandName: 'రెసిపీ ఎక్స్‌ప్లోరర్',
    brandTagline: 'తెలుసుకోండి · వండండి · ఆస్వాదించండి — అసలైన ఆంధ్ర & తెలంగాణ వంటకాలు',
    navRecipes: 'వంటకాలు',
    navPlanner: 'భోజన ప్రణాళిక',
    navMarket: 'కిరాణా & కిట్లు',
    navBot: 'సౌరా అసిస్టెంట్',
    navSignIn: 'లాగిన్',
    navCart: 'కార్ట్',
    footer60Recipes: 'వంటకాలు',
    footerPantryKits: 'కిరాణా & కిట్లు',

    // Hero
    heroDiscover: 'తెలుసుకోండి · వండండి · ఆస్వాదించండి',
    heroKitchen: 'ఆంధ్రప్రదేశ్ & తెలంగాణ వంటశాల',
    heroTitle: 'అసలైన తెలుగు వంటకాలు, మీ కుటుంబానికి తగ్గట్టుగా కొలతలు & తాజా డెలివరీ.',
    heroBody:
      'ఏ ఆంధ్ర లేదా తెలంగాణ వంటకాన్నైనా 1 నుండి 12+ మందికి తగ్గట్టుగా మార్చుకోండి — ఆటోమేటిక్ పదార్థాల కొలతలు, పోషకాల చార్ట్, లేని వస్తువుల నేరుగా కొనుగోలు, మీల్ కిట్లు మరియు వంట టైమర్‌తో వాయిస్ గైడ్.',
    heroExploreBtn: 'వంటకాలు చూడండి',
    heroBotBtn: 'సౌరా అసిస్టెంట్ తెరవండి',
    statDishes: 'అసలైన తెలుగు వంటకాలు',
    statScaling: 'వ్యక్తుల సంఖ్యకు కొలతలు',
    statDelivery: 'తాజా కిట్ & కిరాణా డెలివరీ',

    // Browser filters
    searchPlaceholder:
      'వంటకాలు లేదా పదార్థాలు వెతకండి (ఉదా: గోంగూర, పెసరట్టు, పల్లీలు, నాటు కోడి)...',
    allRegions: 'అన్ని ప్రాంతాలు',
    filtersBtn: 'ఫిల్టర్లు',
    allCategories: 'అన్ని రకాలు',
    dietaryLabel: 'ఆహార రకం',
    allDiets: 'అన్నీ',
    vegOption: 'శాకాహారం',
    nonVegOption: 'మాంసాహారం',
    spiceLevelLabel: 'కారం స్థాయి',
    anySpice: 'ఏదైనా కారం',
    totalTimeLabel: 'మొత్తం సమయం',
    anyTime: 'ఏదైనా సమయం',
    quickTime: 'త్వరగా (30 నిమిషాల లోపు)',
    standardTime: 'సాధారణం (30–45 నిమిషాలు)',
    slowTime: 'సంప్రదాయ వంట (45+ నిమిషాలు)',
    calPerPersonLabel: 'కేలరీలు / వ్యక్తికి',
    anyCalories: 'ఏవైనా కేలరీలు',
    lightCal: 'తేలికపాటి (200 కేలరీల లోపు)',
    balancedCal: 'సమతుల్యం (200–350 కేలరీలు)',
    heartyCal: 'సమృద్ధిగా (350+ కేలరీలు)',
    sortByLabel: 'క్రమం',
    sortFeatured: 'ప్రత్యేక క్రమం',
    sortQuickest: 'తక్కువ సమయంలో అయ్యేవి',
    sortLowCal: 'తక్కువ కేలరీలు',
    sortHighProtein: 'ఎక్కువ ప్రోటీన్',
    sortLowPrice: 'తక్కువ కిట్ ధర',
    showingLabel: 'చూపిస్తున్నవి',
    ofRecipesLabel: 'అసలైన వంటకాలలో',
    resetFilters: 'ఫిల్టర్లు తొలగించు',
    noRecipesTitle: 'సరిపోయే వంటకాలు లభించలేదు',
    noRecipesBody:
      'మరిన్ని ఆంధ్ర మరియు తెలంగాణ వంటకాలను చూడటానికి కారం, కేలరీలు లేదా సమయం ఫిల్టర్లను మార్చండి.',
    showAll60: 'అన్ని వంటకాలు చూపించు',
    mealKit2p: 'మీల్ కిట్ (2 మందికి)',
    addKitShort: '+ కిట్',
    cookAndScale: 'వంట & కొలతలు',
    proteinShort: 'ప్రోటీన్',

    // Recipe Detail
    backToAll: 'అన్ని వంటకాలకు తిరిగి వెళ్ళండి',
    cuisineSuffix: 'వంటకం',
    prepLabel: 'తయారీ',
    cookLabel: 'వంట',
    totalLabel: 'మొత్తం',
    spicePrefix: 'కారం',
    stepsWord: 'దశలు',
    cookForHowMany: 'ఎంత మందికి వండుతున్నారు?',
    baseLabel: 'మూలం',
    scalingHint:
      'వ్యక్తుల సంఖ్య మార్చగానే పదార్థాలు, వంట దశల కొలతలు, పోషకాలు, వాయిస్ గైడ్ మరియు కిట్ ధర ఆటోమేటిక్‌గా మారుతాయి.',
    prePortionedKit: 'కొలతలతో సిద్ధం చేసిన మీల్ కిట్',
    kitDescPrefix: 'తాజా కూరగాయలు, మసాలాలు & తాలింపు దినుసులు —',
    perPersonSuffix: '/వ్యక్తికి',
    addKit: 'కిట్ జతచేయి',
    buyKitNow: 'ఇప్పుడే కొనండి',
    addToMealPlan: 'భోజన ప్రణాళికలో జతచేయి',
    saveToSlotPrefix: 'సేవ్ చేయి:',
    ingredientCheck: 'పదార్థాల జాబితా',
    forLabel: 'కొలతలు:',
    ingredientCheckHintStart:
      'మీ వంటగదిలో ఇప్పటికే ఉన్న వస్తువులకు టిక్ పెట్టండి. టిక్ పెట్టనివి',
    missingWord: 'లేవు',
    ingredientCheckHintEnd: 'అని చూపిస్తాయి — వాటిని కార్ట్‌లో వేయవచ్చు లేదా నేరుగా కొనవచ్చు.',
    haveStaples: 'సాధారణ దినుసులు ఉన్నాయి',
    haveAll: 'అన్నీ ఉన్నాయి',
    uncheckAll: 'అన్నీ తీసేయి',
    inYourKitchen: 'వంటగదిలో ఉంది',
    addShort: '+ జతచేయి',
    allIngAvailable: 'అన్ని పదార్థాలు సిద్ధంగా ఉన్నాయి',
    allIngAvailableBody: 'ఈ వంటకం వండటానికి కావలసినవన్నీ మీ దగ్గర ఉన్నాయి:',
    ingredientsMissing: 'పదార్థాలు లేవు',
    scaledPacksFor: 'ప్యాక్‌ల అంచనా —',
    addMissingToCart: 'లేనివి కార్ట్‌లో వేయి',
    buyMissingNow: 'లేనివి ఇప్పుడే కొనండి',
    prepMethod: 'తయారీ విధానం',
    doneWord: 'పూర్తయ్యాయి',
    resetWord: 'రీసెట్',
    stepTimeLabel: 'సమయం',

    // Nutrition Chart
    nutritionChart: 'పోషకాల చార్ట్',
    perPersonSub: 'ఒక్కో వ్యక్తికి విలువలు · % రోజువారీ విలువ (2,000 కేలరీల ఆధారం)',
    totalBatchSub: 'మొత్తం వంటకానికి పోషకాలు —',
    perPersonTab: 'ఒక్కో వ్యక్తికి',
    totalTab: 'మొత్తం',
    carbsShort: 'కార్బ్స్',
    proteinLabel: 'ప్రోటీన్',
    carbsLabel: 'కార్బోహైడ్రేట్లు',
    fatLabel: 'మొత్తం కొవ్వు',
    fatShort: 'కొవ్వు',
    fiberLabel: 'పీచు పదార్థం (ఫైబర్)',
    sodiumLabel: 'సోడియం',

    // Timed Soura Assistant Player
    timedBotHeader: 'సౌరా అసిస్టెంట్ · ప్రతి దశను సమయానికి తగ్గట్టుగా చెబుతుంది',
    stepWord: 'దశ',
    ofWord: '/',
    kitchenTime: 'అసలు వంట సమయం',
    quick10s: 'త్వరిత (10 సె.)',
    voiceLabel: 'వాయిస్',
    voicePopupTitle: 'వాయిస్ ఎంచుకోండి',
    studioVoicesGroup: 'సహజ స్టూడియో వాయిస్‌లు (సిఫార్సు)',
    deviceVoicesGroup: 'పరికర వాయిస్‌లు (మరిన్ని)',
    tryVoice: 'వాయిస్ వినండి',
    stopPreview: 'ఆపండి',
    idleHint1: 'వాయిస్ మార్చడానికి',
    idleHint2: 'నొక్కండి, లేదా',
    idleHint3: 'నొక్కండి. సౌరా అసిస్టెంట్',
    idleHint4: 'వంట సమయం వేచి ఉండి',
    idleHint5: 'ఆటోమేటిక్‌గా తర్వాతి దశను చెబుతుంది.',
    speakingAloud: 'మాట్లాడుతోంది…',
    pausedRemaining: 'మిగిలి ఉంది',
    pausedWord: 'విరామం',
    cookingTimer: 'వంట టైమర్:',
    untilStep: 'తర్వాతి దశకు',
    allStepsComplete: 'అన్ని దశలు పూర్తయ్యాయి —',
    readyToServe: 'వడ్డించడానికి సిద్ధంగా ఉంది!',
    startBtn: 'ప్రారంభించు',
    startAgainBtn: 'మళ్ళీ ప్రారంభించు',
    resumeBtn: 'కొనసాగించు',
    pauseBtn: 'ఆపు',
    repeatBtn: 'మళ్ళీ చెప్పు',
    nextStepNowBtn: 'తర్వాతి దశ ఇప్పుడే',
    stopBtn: 'పూర్తిగా ఆపు',

    // Soura Assistant View
    botPageTitle: 'సౌరా అసిస్టెంట్ · సమయానుసారం దశలవారీ గైడ్',
    botPageSubtitle:
      'ప్రారంభించు నొక్కండి — సౌరా అసిస్టెంట్ వ్యక్తుల సంఖ్యకు తగ్గట్టుగా కొలతలు లెక్కించి, ప్రతి దశను దాని వంట సమయానికి అనుగుణంగా చెబుతుంది.',
    activeDishLabel: 'ఎంచుకున్న వంటకం',
    andhraRecipesGroup: 'ఆంధ్ర వంటకాలు',
    telanganaRecipesGroup: 'తెలంగాణ వంటకాలు',
    cookingForLabel: 'ఎంత మందికి:',
    openNutritionBuy: 'పోషకాలు & కొనుగోలు చూడండి',
    stepSchedule: 'వంట దశల క్రమం',
    quickCommandBot: 'సౌరా అసిస్టెంట్ కమాండ్స్',
    quickCommandSub: 'పదార్థాలు, లేని వస్తువులు, పోషకాలు అడగండి లేదా వంటకం మార్చండి',
    speakBtn: 'వినండి',
    stopAudioBtn: 'ఆడియో ఆపు',
    botInputPlaceholder: '"ప్రారంభించు", "6 మందికి వండు", "పదార్థాలు", "పోషకాలు" అని టైప్ చేయండి...',
    sendBtn: 'పంపు',

    // Meal Planner
    plannerTitle: 'వారపు భోజన ప్రణాళిక',
    plannerSub:
      'వారానికి ఆంధ్ర & తెలంగాణ భోజనాలను ప్లాన్ చేయండి, రోజువారీ పోషకాలు చూసుకోండి, లేని పదార్థాలు లేదా మీల్ కిట్లను నేరుగా కొనండి.',
    loadCuratedWeek: 'తెలుగు వారపు మెనూ లోడ్ చేయి',
    clearWord: 'తొలగించు',
    openWord: 'ఖాళీ',
    addDish: 'వంటకం జతచేయి',
    weeklyCheckoutTitle: 'వారపు ఉమ్మడి కిరాణా & కిట్ కొనుగోలు',
    weeklyEmptyHint: 'వారపు క్యాలెండర్‌లో వంటకాలను జతచేస్తే ఉమ్మడి కిరాణా జాబితా తయారవుతుంది.',
    plannedMealsWord: 'భోజనాలు',
    uniqueItemsWord: 'కిరాణా వస్తువులు',
    addMissingItems: 'లేని వస్తువులు కార్ట్‌లో వేయి',
    addAllMealKits: 'అన్ని మీల్ కిట్లు జతచేయి',
    inKitchenShort: 'వంటగదిలో ఉంది',
    usedInWord: 'వాడుక:',
    mealWord: 'భోజనం',
    mealsWord: 'భోజనాలు',
    selectDishTitle: 'వంటకం ఎంచుకోండి',
    chooseFrom60: 'ఏదైనా ఆంధ్ర & తెలంగాణ వంటకాన్ని ఎంచుకుని వ్యక్తుల సంఖ్య సెట్ చేయండి.',
    filterDishesPlaceholder: 'వంటకం వెతకండి...',
    personsLabel: 'వ్యక్తులు:',
    selectBtn: 'ఎంచుకోండి',

    // Market
    marketTitle: 'తాజా కిరాణా & డోర్‌స్టెప్ మీల్ కిట్లు',
    marketSub:
      'అసలైన ఆంధ్ర & తెలంగాణ కిరాణా సరుకులు లేదా కొలతలతో సిద్ధం చేసిన మీల్ కిట్లు — 20 నిమిషాల్లోపు మీ ఇంటి వద్దకు.',
    tabIndividualItems: 'విడి సరుకులు',
    tabFullMealKits: 'పూర్తి మీల్ కిట్లు',
    tabOrders: 'ఆర్డర్లు',
    searchItemsPlaceholder:
      'సరుకులు వెతకండి (ఉదా: గోంగూర, గుంటూరు మిర్చి, నాటు కోడి, బెల్లం)...',
    searchKitsPlaceholder: 'వండటానికి సిద్ధంగా ఉన్న మీల్ కిట్లు వెతకండి...',
    allWord: 'అన్నీ',
    packForLabel: 'ప్యాక్ పరిమాణం:',
    inKitchenBadge: 'వంటగదిలో ఉంది',
    markOwned: 'ఉందని గుర్తించు',
    addCartShort: '+ కార్ట్',
    buyNow: 'ఇప్పుడే కొనండి',
    preMeasuredItems: 'కొలిచిన పదార్థాలు',
    mealKitSuffix: 'మీల్ కిట్',
    portionedFor: 'కొలతలు:',
    includesFreshNote: 'తాజా కూరగాయలు, మసాలా పొడి & రెసిపీ కార్డ్ ఉంటాయి.',
    noOrdersTitle: 'ఇంకా ఆర్డర్లు లేవు',
    noOrdersSub:
      'లేని పదార్థాలు లేదా మీల్ కిట్లు ఆర్డర్ చేస్తే మీ రసీదులు ఇక్కడ కనిపిస్తాయి.',
    orderWord: 'ఆర్డర్',
    phoneWord: 'ఫోన్',

    // Cart Drawer
    yourBasket: 'మీ కార్ట్',
    freeDeliveryUnlocked: 'ఉచిత 20 నిమి. లోపు ఎక్స్‌ప్రెస్ డెలివరీ లభించింది',
    addMoreForFreePrefix: 'ఉచిత డెలివరీ కోసం మరో',
    addMoreForFreeSuffix: 'జతచేయండి',
    basketEmptyTitle: 'మీ కార్ట్ ఖాళీగా ఉంది',
    basketEmptySub:
      'ఏదైనా ఆంధ్ర లేదా తెలంగాణ వంటకం తెరిచి లేని పదార్థాలు లేదా మీల్ కిట్ జతచేయండి.',
    groupMealKits: 'సిద్ధం చేసిన మీల్ కిట్లు',
    groupPantryItems: 'విడి కిరాణా & తాజా సరుకులు',
    removeWord: 'తొలగించు',
    eachWord: 'ఒక్కోటి',
    itemsSubtotal: 'వస్తువుల మొత్తం',
    bulkOfferSavings: 'అధిక పరిమాణం ఆఫర్ తగ్గింపు',
    doorstepDelivery: 'డోర్‌స్టెప్ డెలివరీ',
    freeWord: 'ఉచితం',
    estimatedGst: 'అంచనా జీఎస్టీ (5%)',
    totalPayable: 'చెల్లించాల్సిన మొత్తం',
    proceedToCheckout: 'చెక్‌అవుట్‌కు వెళ్ళండి',
    quantityOfferBanner:
      'ఎక్కువ కొంటే తక్కువ ధర: 2+ ప్యాక్‌లపై 5% · 3+ పై 10% · 5+ పై 15% ఆదా (మీల్ కిట్లపై 4–12+ మందికి 18% వరకు తగ్గింపు)',
    kitVolumeHint: 'ఎక్కువ మందికి కొంటే తక్కువ ధర: 4+ మంది 5% · 6+ 8% · 8+ 12% · 12+ 18% ఆదా',

    // Checkout Modal
    orderConfirmedTitle: 'ఆర్డర్ నిర్ధారించబడింది',
    doorstepCheckoutTitle: 'డోర్‌స్టెప్ చెక్‌అవుట్',
    deliveryAddressStep: 'డెలివరీ చిరునామా',
    paymentConfirmStep: 'చెల్లింపు & నిర్ధారణ',
    deliveryDetails: 'డెలివరీ వివరాలు',
    fullNameLabel: 'పూర్తి పేరు',
    mobileNumberLabel: 'మొబైల్ నంబర్',
    flatAddressLabel: 'ఇంటి నంబర్, భవనం & వీధి',
    cityStateLabel: 'నగరం & రాష్ట్రం',
    pinCodeLabel: 'పిన్ కోడ్',
    selectDeliveryWindow: 'డెలివరీ సమయం ఎంచుకోండి',
    orderSummary: 'ఆర్డర్ సారాంశం',
    itemsWord: 'వస్తువులు',
    subtotalWord: 'ఉపమొత్తం',
    deliveryWord: 'డెలివరీ',
    totalWord: 'మొత్తం',
    chooseUpiApp: 'యూపీఐ యాప్ ఎంచుకోండి',
    enterUpiId: 'యూపీఐ ఐడీ నమోదు చేయండి',
    verifyId: 'తనిఖీ చేయి',
    upiVerifiedMsg: 'యూపీఐ ఐడీ ధృవీకరించబడింది · తక్షణ చెల్లింపుకు సిద్ధం:',
    cardNumberLabel: 'కార్డు నంబర్',
    expiryDateLabel: 'గడువు తేదీ',
    nameOnCardLabel: 'కార్డుపై ఉన్న పేరు',
    selectYourBank: 'మీ బ్యాంక్ ఎంచుకోండి',
    payAtDoorstep: 'డెలివరీ సమయంలో చెల్లించండి',
    codNote1: 'మీ తాజా వస్తువులు ఇంటికి వచ్చాక',
    codNote2: 'నగదుగా లేదా డెలివరీ పార్టనర్ యూపీఐ క్యూఆర్ ద్వారా చెల్లించండి.',
    deliveringTo: 'డెలివరీ చిరునామా',
    editWord: 'మార్చు',
    amountPayable: 'చెల్లించాల్సిన మొత్తం',
    doNotCloseWindow: 'మీ చెల్లింపు నిర్ధారణ అవుతోంది, దయచేసి ఈ విండోను మూసివేయవద్దు.',
    thankYouWord: 'ధన్యవాదాలు,',
    scheduledArrival: 'డెలివరీ సమయం:',
    orderIdLabel: 'ఆర్డర్ ఐడీ',
    itemsConfirmed: 'నిర్ధారించబడిన వస్తువులు',
    totalPaid: 'మొత్తం చెల్లింపు',
    cancelWord: 'రద్దు చేయి',
    continueToPayment: 'చెల్లింపుకు వెళ్ళండి',
    backToAddress: 'చిరునామాకు తిరిగి',
    placeOrder: 'ఆర్డర్ చేయి',
    payWord: 'చెల్లించు',
    viewOrderHistory: 'ఆర్డర్ల చరిత్ర చూడండి',
    continueCooking: 'వంట కొనసాగించు',

    // Login & Account
    loginKitchenSub: 'ఆంధ్ర & తెలంగాణ వంటశాల',
    loginHeroTitle: 'మీ వ్యక్తిగత తెలుగు వంటశాల, ఒకే చోట భద్రంగా.',
    loginFeature1Title: 'వారపు భోజన ప్రణాళిక',
    loginFeature1Sub: 'ఆటోమేటిక్‌గా సేవ్ అవుతుంది',
    loginFeature2Title: 'ఆర్డర్ల చరిత్ర',
    loginFeature2Sub: 'రసీదులు & మీల్ కిట్లు',
    loginFeature3Title: 'కిరాణా & కార్ట్',
    loginFeature3Sub: 'ఎప్పుడూ సింక్ అవుతుంది',
    loginFeature4Title: 'అసలైన తెలుగు వంటకాలు',
    loginFeature4Sub: 'టైమర్ వాయిస్ గైడ్',
    kitchenAccountLabel: 'వంటశాల ఖాతా',
    signInWithIdTitle: 'యూజర్ ఐడీ తో లాగిన్ అవ్వండి',
    createAccountTitle: 'మీ వంటశాల ఖాతా సృష్టించండి',
    signInSub:
      'మీ భోజన ప్రణాళిక, కిరాణా జాబితా మరియు ఆర్డర్లను గూగుల్ క్లౌడ్ ఫైర్‌స్టోర్‌లో సురక్షితంగా సింక్ చేయడానికి మీ యూజర్ ఐడీ మరియు పాస్‌వర్డ్ నమోదు చేయండి.',
    registerSub:
      'మీ వంటకాలు, భోజన ప్రణాళిక మరియు ఆర్డర్లను గూగుల్ క్లౌడ్ ఫైర్‌స్టోర్‌లో సేవ్ చేయడానికి ఒక యూజర్ ఐడీ మరియు పాస్‌వర్డ్ ఎంచుకోండి.',
    continueWithGoogleBtn: 'గూగుల్‌తో కొనసాగండి',
    tabSignIn: 'లాగిన్',
    tabCreateAccount: 'ఖాతా సృష్టించు',
    userIdLabel: 'యూజర్ ఐడీ',
    displayNameOptLabel: 'మీ పేరు (ఐచ్ఛికం)',
    passwordLabel: 'పాస్‌వర్డ్',
    passwordPlaceholder: 'పాస్‌వర్డ్ నమోదు చేయండి (కనీసం 6 అక్షరాలు)',
    confirmPasswordLabel: 'పాస్‌వర్డ్ నిర్ధారించండి',
    reenterPasswordPlaceholder: 'పాస్‌వర్డ్ మళ్ళీ నమోదు చేయండి',
    signingInBtn: 'లాగిన్ అవుతోంది…',
    creatingAccountBtn: 'ఖాతా సృష్టిస్తోంది…',
    createAccountStartBtn: 'ఖాతా సృష్టించి వంట ప్రారంభించండి',
    exploreGuestBtn: 'అతిథిగా వంటకాలు చూడండి',
    saltedHashedNote: 'గూగుల్ ఫైర్‌బేస్ ఆథెంటికేషన్‌తో పాస్‌వర్డ్ సురక్షితం',
    sqliteDbNote: 'మీ భోజన ప్రణాళిక, కిరాణా & ఆర్డర్ల కోసం గూగుల్ క్లౌడ్ ఫైర్‌స్టోర్',
    savingToDb: 'క్లౌడ్ ఫైర్‌స్టోర్‌లో సేవ్ అవుతోంది…',
    connectedToDb: 'క్లౌడ్ ఫైర్‌స్టోర్‌కు కనెక్ట్ అయింది',
    signOutBtn: 'లాగ్ అవుట్',
    savedWeeklyMealPlan: 'సేవ్ చేసిన వారపు భోజనాలు',
    openMealPlannerArrow: 'భోజన ప్రణాళిక తెరవండి →',
    pantryItemsChecked: 'వంటగదిలో ఉన్న సరుకులు',
    browse60Arrow: 'వంటకాలు చూడండి →',
    savedDoorstepOrders: 'సేవ్ చేసిన ఆర్డర్లు',
    viewOrdersMarketArrow: 'ఆర్డర్లు & మార్కెట్ చూడండి →',
    profileFormTitle: 'వంటశాల ప్రాధాన్యతలు & డెలివరీ చిరునామా',
    profileFormSub:
      'మీ ఖాతా కింద గూగుల్ క్లౌడ్ ఫైర్‌స్టోర్‌లో భద్రంగా సేవ్ అవుతుంది మరియు ఆర్డర్ చేసినప్పుడు ఆటోమేటిక్‌గా నిండిపోతుంది.',
    displayNameLabel: 'మీ పేరు',
    defaultServingsLabel: 'సాధారణంగా వండే వ్యక్తుల సంఖ్య (1–24)',
    cityLabel: 'నగరం',
    doorstepAddressLabel: 'డోర్‌స్టెప్ డెలివరీ చిరునామా',
    savedToDbMsg: 'క్లౌడ్ ఫైర్‌స్టోర్‌లో సేవ్ అయింది',
    savingWord: 'సేవ్ అవుతోంది…',
    saveProfileBtn: 'ప్రొఫైల్ సేవ్ చేయి',
  },
} as const;

export type UiDictionary = typeof UI_TEXT.en;
