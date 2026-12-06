// Every user-facing name and line of copy, for both modes. Nothing else should hardcode them.

import { APPLIANCE_CUTS } from "@/config/appliances";
import { DELHI_SUBSIDY, DELHI_TARIFF, ELECTRICITY_TAX } from "@/config/tariff-delhi";
import type { Mode } from "./types";

type Pair = Record<Mode, string>;

function pair(hero: string, plain: string): Pair {
  return { hero, plain };
}

export const LABELS = {
  homeTab: pair("Base", "Home"),
  airTab: pair("Air Today", "Air Today"),
  checkinTab: pair("Daily Check-in", "Check-in"),
  footprintTab: pair("Footprint", "My Footprint"),
  progressTab: pair("Ranks", "Progress"),
  family: pair("Squad", "Family"),
  assistant: pair("EDITH", "EDITH"),
  aqiCard: pair("Air Now", "Air Now"),
  hearts: pair("Lung Health", "Lung Health"),
  bestWindow: pair("Go Time", "Best Time Out"),
  healthAlert: pair("Alert", "Health Alert"),
  mission: pair("Today's Mission", "Today's Tip"),
  footprintMeter: pair("Footprint Meter", "My Footprint"),
  forecast: pair("Smog Forecast", "Next 24 Hours"),
  exposure: pair("Damage Taken", "What You Breathed Today"),
  protection: pair("Defence", "Stay Safe"),
  pollutants: pair("Pollutants", "What's in the Air"),
  history: pair("Past 7 Days", "Past 7 Days"),
  breakdown: pair("Damage Report", "Breakdown"),
  cuts: pair("Counter-Moves", "Ways to Cut"),
  familyAlerts: pair("Squad Alerts", "Family Alerts"),
  familyFootprint: pair("Squad Footprint", "Family Footprint"),
  weeklyGoal: pair("Squad Goal", "Family Challenge"),
  diwali: pair("Diwali Watch", "Diwali air guide"),
};

export const INSTALL_TEXT = {
  install: "Install EDITH on this phone",
  installing: "Installing…",
  installed: "Installed ✓ Open EDITH from your home screen.",
  ios: "To install on iPhone: tap Share, then “Add to Home Screen”.",
};

export const LOADING_TEXT = {
  steps: ["Waking EDITH up…", "Checking the air over your city…", "Loading your footprint…", "Almost there…"],
  slow: "The first open takes a little longer. After that it's quick.",
};

export const SIGN_IN = {
  sticker: "Every city needs one.",
  name: "EDITH",
  taglineOne: "Dodge the smog.",
  taglineTwo: "Shrink your share of it.",
  airPrefix: (place: string) => `${place} right now:`,
  airDefaultPlace: "Delhi",
  google: "Continue with Google",
  guest: "Try without an account",
  guestNote: "Guest mode keeps your data on this device. Sign in later to save streaks and add your family.",
  googleMissing: "Google sign-in isn't set up yet. Try without an account for now.",
  googleFailed: "Google sign-in didn't work. Please try again, or try without an account.",
};

export const STYLE_PICK = {
  sticker: "Issue #0 · Origin",
  title: "Pick your style",
  intro: "Same app, same features. You can switch any time in Settings.",
  picked: "Picked",
  heroName: "Hero",
  heroLine: "Comic-book city, missions and ranks.",
  plainName: "Plain",
  plainLine: "Clean and calm. Just the facts.",
  button: "Suit up",
  note: "About 15 quick screens · 90 seconds",
};

export const SECTION_NAMES = {
  base: pair("Your Base", "Your Home"),
  patrol: pair("Your Patrol", "Your Routine"),
  power: pair("Your Power", "Energy at Home"),
  fuel: pair("Your Fuel", "Food & Lifestyle"),
};

export const STEP_COPY = {
  location: {
    title: pair("Where's your base, hero?", "Where do you live?"),
    why: pair("To show the air on your street, not just your city.", "To show the air on your street, not just your city."),
  },
  home: {
    title: pair("Tell me about your base.", "Tell us about your home"),
    why: pair(
      "To split home energy fairly. Pets feel bad air too, so we'll tell you when it's safe to take them out.",
      "To split home energy fairly. Pets feel bad air too, so we'll tell you when it's safe to take them out.",
    ),
  },
  care: {
    title: pair("Anyone at base who needs extra cover?", "Does anyone at home need extra care on bad air days?"),
    why: pair("So we can warn you before the air turns risky for them.", "So we can warn you before the air turns risky for them."),
  },
  trip: {
    title: pair("Where does your daily patrol take you?", "Where do you go most days?"),
    why: pair("Your daily trip shapes both your footprint and your air.", "Your daily trip shapes both your footprint and your air."),
  },
  distance: {
    title: pair("How far, and how often?", "How far is it, and how often do you go?"),
    why: pair("To work out your savings in ₹ and CO₂.", "To work out your savings in ₹ and CO₂."),
  },
  mode: {
    title: pair("How do you get there?", "How do you usually get there?"),
    why: pair("Pick what covers most of the distance.", "Pick what covers most of the distance."),
  },
  fuel: {
    title: pair("What powers your ride?", "What fuel does your vehicle use?"),
    why: pair("Skip mileage and we'll use a typical value.", "Skip mileage and we'll use a typical value."),
  },
  outdoors: {
    title: pair("When are you out in the city?", "When are you usually outdoors?"),
    why: pair("This is how we predict your Go Time.", "So we can find your best time to go out."),
  },
  exercise: {
    title: pair("Do you train outdoors?", "Do you exercise outdoors?"),
    why: pair("You breathe in much more air when you exercise.", "You breathe in much more air when you exercise."),
  },
  acs: {
    title: pair("How many ACs at base?", "How many ACs do you have?"),
    why: pair("ACs are usually a home's biggest power user.", "ACs are usually a home's biggest power user."),
  },
  cooking: {
    title: pair("What fires up your kitchen?", "What do you cook with?"),
    why: pair("Cooking gas adds to every home's footprint.", "Cooking gas adds to every home's footprint."),
  },
  purifier: {
    title: pair("Got an air purifier on guard?", "Do you use an air purifier?"),
    why: pair("A purifier cuts what you breathe indoors.", "A purifier cuts what you breathe indoors."),
  },
  bill: {
    title: pair("Show EDITH your electricity bill.", "Add your last electricity bill"),
    why: pair("Your bill shows exactly how much power you used.", "Your bill shows exactly how much power you used."),
  },
  diet: {
    title: pair("What fuels you?", "What do you usually eat?"),
    why: pair("Food counts too. Only you see this.", "Food counts too. Only you see this."),
  },
  orders: {
    title: pair("How many deliveries hit your base each week?", "How many online orders do you get a week?"),
    why: pair("Packaging and delivery trips add up.", "Packaging and delivery trips add up."),
  },
  flights: {
    title: pair("Any flights in the last 12 months?", "How many flights in the last 12 months?"),
    why: pair("One flight can outweigh months of commuting.", "One flight can outweigh months of commuting."),
  },
};

export const SETUP_TEXT = {
  back: "Back",
  later: "Later",
  whyWeAsk: "Why we ask",
  next: pair("Next", "Continue"),
  finish: "Finish",
  saveEdit: "Save",
  issue: "Issue",
  progressHero: (step: number, total: number, seconds: number) =>
    `${step} of ${total} in this issue · about ${seconds} sec left`,
  progressPlain: (step: number, total: number, seconds: number) =>
    `${step} of ${total} · about ${seconds} seconds left`,
  useLocation: pair("Use my location", "Use my location"),
  locationFound: "Using your location",
  locationFoundIn: (area: string) => `Using your location: ${area}`,
  locationFailed: "Couldn't get your location. Pick your area instead.",
  pickArea: "Or pick your area",
  otherPlaceholder: "Type your area or city",
  otherSearch: "Search",
  otherNone: "No match found. Check the spelling, or pick a nearby area.",
  otherOffline: "Couldn't search right now, so we'll use Delhi's air for this area.",
  whoLives: "Who lives here, including you",
  people: "people",
  homeType: pair("What kind of home", "Type of home"),
  pets: "Any pets at home?",
  pickAll: pair("Pick all that apply.", "Choose all that apply."),
  kmOneWay: "km one way",
  address: "Or type the area, we'll estimate it",
  addressPlaceholder: "Area, like Rohini",
  addressFind: "Find",
  addressRouted: (km: number) => `${km} km by road. Move the slider if your route is different.`,
  addressFound: (km: number) => `About ${km} km, estimated. Move the slider if that's off.`,
  addressFailed: "Couldn't find that place nearby. Try the area name, or use the slider.",
  addressNeedsBase: "Pick an exact location first to measure this, or use the slider.",
  daysWeek: "Days a week",
  fuelLabel: "Fuel",
  mileage: "Mileage in km per litre (optional)",
  acsUnit: "ACs",
  acHours: "Hours a day in summer",
  cylinder: "One cylinder lasts about",
  snap: "Add a photo or PDF",
  snapSoon: "You can add the bill itself from My Footprint after setup. Pick a rough amount for now.",
  noBill: "No bill handy? Pick a rough monthly amount",
  howOften: "How often?",
  domestic: "Domestic round trips",
  international: "International round trips",
  saveFailed: "Couldn't save your answers. Check your connection and try again.",
};

export const FINISH = {
  hero: {
    sticker: "Issue #4 · Complete",
    title: "That's a wrap!",
    intro: "EDITH knows your city now. Here's your origin story recap.",
    cardSticker: "Origin story",
    rows: ["Base", "Patrol", "Pets", "Power", "Fuel"],
    readyTitle: "Your city is ready.",
    ready: ["Scanning the air on your street...", "Counting your footprint...", "Picking your first mission..."],
    button: "Enter the city",
    loading: "Suiting up…",
    note: "",
  },
  plain: {
    sticker: "",
    title: "You're all set.",
    intro: "That took about a minute. Here's a quick recap of what EDITH now knows.",
    cardSticker: "",
    rows: ["Home", "Routine", "Pets", "Energy", "Food"],
    readyTitle: "Ready.",
    ready: ["Getting the air for your street", "Working out your footprint", "Choosing today's tip"],
    button: "Go to Home",
    loading: "Getting ready…",
    note: "You can change these any time in Settings › My details.",
  },
};

export const OPTIONS = {
  homeType: { flat: "Flat", house: "House", pg: "PG / hostel" },
  extraCare: {
    children: "Young children",
    elderly: "Elderly (60+)",
    breathing: "Asthma or breathing issues",
    heart: "Heart condition",
    pregnant: "Pregnant",
    none: "No one",
  },
  trip: { college: "College", office: "Office", school: "School", wfh: "Work from home" },
  mode: {
    metro: "Metro",
    bus: "Bus",
    auto: "Auto",
    cab: "Cab",
    "two-wheeler": "Two-wheeler",
    car: "Car",
    walk: "Walk",
    cycle: "Cycle",
  },
  fuel: { petrol: "Petrol", diesel: "Diesel", cng: "CNG", electric: "Electric" },
  outdoor: {
    early: "Early morning · 5–8 AM",
    morning: "Morning commute · 8–11 AM",
    afternoon: "Afternoon · 11 AM–4 PM",
    evening: "Evening commute · 4–8 PM",
    night: "Night · after 8 PM",
    indoors: "Mostly indoors",
  },
  exercise: { no: "No", mornings: "Yes, mornings", evenings: "Yes, evenings", both: "Both" },
  acHours: { "1-3": "1–3", "4-6": "4–6", "7-10": "7–10", "10+": "10+" },
  cooking: { lpg: "LPG cylinder", png: "Piped gas (PNG)", induction: "Induction / electric" },
  cookingShort: { lpg: "LPG", png: "PNG", induction: "Induction" },
  cylinder: { "1": "1 month", "2": "2 months", "3+": "3+ months" },
  purifier: { no: "No", one: "Yes, in one room", most: "Yes, in most rooms" },
  bill: {
    under1000: "Under ₹1,000",
    "1000-2500": "₹1,000–2,500",
    "2500-5000": "₹2,500–5,000",
    over5000: "Over ₹5,000",
  },
  diet: { veg: "Vegetarian", egg: "Eggetarian", "non-veg": "Non-veg" },
  frequency: { daily: "Daily", few: "Few times a week", rarely: "Rarely" },
  orders: { none: "None", "1-3": "1–3", "4-7": "4–7", "8+": "8+" },
  domestic: { "0": "0", "1-2": "1–2", "3-5": "3–5", "6+": "6+" },
  international: { "0": "0", "1": "1", "2-3": "2–3", "4+": "4+" },
  pets: { dog: "Dog", cat: "Cat", bird: "Bird", other: "Other" },
};

export const RECAP_TEXT = {
  person: (n: number) => (n === 1 ? "1 person" : `${n} people`),
  wfh: "Works from home",
  noPets: "No pets",
  petNames: { dog: ["dog", "dogs"], cat: ["cat", "cats"], bird: ["bird", "birds"], other: ["other pet", "other pets"] },
  noAc: "No AC",
  ac: (n: number) => (n === 1 ? "1 AC" : `${n} ACs`),
  deliveries: pair("deliveries a week", "orders a week"),
  noDeliveries: pair("No deliveries", "No orders"),
};


export const LEGAL = {
  home: "← EDITH home",
  updated: "Last updated: 11 November 2026",
  contactPrefix: "Questions or requests:",
  email: "arora.19ashima@gmail.com",
  privacyTitle: "Privacy Policy",
  termsTitle: "Terms of Use",
  privacy: [
    {
      heading: "Who I am",
      body: "EDITH is a student project built and run by Ashima Arora. This policy explains what the app collects and why.",
    },
    {
      heading: "Using EDITH as a guest",
      body: "If you choose \"Try without an account\", your answers stay in your browser on this device. I don't receive them, and clearing your browser data removes them.",
    },
    {
      heading: "Signing in with Google",
      body: "If you sign in with Google, I receive your name and email address, and a unique account ID. I use these only to sign you in and keep your data under your account. I don't ask for access to your Gmail, contacts or files.",
    },
    {
      heading: "What you tell me",
      body: "When signed in, I store your setup answers: your area or location, household size, home type, pets, routine, travel, energy use, food and deliveries. This includes whether someone at home is a child, elderly, pregnant, or has a breathing or heart condition, which is used only to show air quality warnings.",
    },
    {
      heading: "Family",
      body: "If you join a household, other members see your name and your daily footprint totals. Electricity bills you add (units and dates, not the photo) apply to the whole household. They don't see your meals, trips or setup answers. Profiles you add for elders, children or pets can be seen and edited by everyone in the household. You can leave at any time.",
    },
    {
      heading: "How I use it",
      body: "Only to run EDITH for you: showing the air where you are, estimating your footprint, and giving advice that fits your life. I don't sell your data or use it for advertising.",
    },
    {
      heading: "Services that handle data for me",
      body: "Supabase stores accounts and signed-in data. Vercel hosts the app. Google provides sign-in. Open-Meteo receives place names you search for, and coordinates, to return air quality and locations. If road distance is turned on, Google Maps receives your base location and the address you type. If AI features are turned on, Google Gemini receives your biggest footprint source and a list of possible daily tips to choose today's tip; any question you type to EDITH, with your air readings, routine, household and footprint numbers (including the names you gave family profiles, but not your own name, email or coordinates); any electricity bill photo or PDF you choose to upload, so it can read the units, dates and charges (I don't store the file, only those details); and the bill plan and air tips EDITH works out for you, so it can word them more naturally. Those tips can include a family profile's name. A bill can show your name and address, so crop a photo if you prefer. If you use location access, your browser asks your permission first, and BigDataCloud receives your coordinates and IP address to name your area. Where you are right now is kept only on this device, never in your account, and only changes which air EDITH shows. The sign-in screen uses the rough location Vercel works out from your IP address to show your city's air, and doesn't save it.",
    },
    {
      heading: "Keeping and deleting your data",
      body: "I keep signed-in data until you ask me to delete it. Email me from your account's address and I'll delete your account and data.",
    },
    {
      heading: "Google user data",
      body: "EDITH's use of information received from Google is limited to the sign-in purposes above. I don't transfer it to others except the services named here, and I don't use it for advertising.",
    },
    {
      heading: "Changes",
      body: "As features are added I'll update this page and the date above. Features that use new data will be described here before they go live.",
    },
  ],
  terms: [
    {
      heading: "Using EDITH",
      body: "EDITH is a free student project, offered as it is. Features may change or stop working while it's being built.",
    },
    {
      heading: "Not medical advice",
      body: "Air quality and cigarette equivalents are planning guides, not medical advice. For breathing trouble or chest pain, get medical help. In an emergency in India, call 112.",
    },
    {
      heading: "Estimates",
      body: "Air quality comes from modelled data and can differ from nearby monitoring stations. Footprint numbers are estimates and shouldn't be relied on for legal, financial or compliance purposes.",
    },
    {
      heading: "Your account",
      body: "Please use your own Google account and don't misuse the app or try to access other people's data.",
    },
    {
      heading: "Open source",
      body: "EDITH's code is available under the MIT License. Data sources are credited in the app, under Settings › How we calculate.",
    },
  ],
};

export const SAMPLE_TEXT = {
  banner: "Sample data, not a real person's history",
  exit: "Exit",
  loading: "Loading sample data…",
};

export const BRAND = { name: "EDITH", homeLabel: "EDITH home page" };

export const NAV = {
  home: { hero: "Base", plain: "Home", href: "/app" },
  air: { hero: "Air Today", plain: "Air Today", href: "/app/air" },
  checkin: { hero: "Daily Check-in", plain: "Check-in", href: "/app/checkin" },
  footprint: { hero: "Footprint", plain: "Footprint", href: "/app/footprint" },
  progress: { hero: "Ranks", plain: "Progress", href: "/app/progress" },
};

export const HOME_TEXT = {
  meanwhile: (area: string) => `Meanwhile, in ${area}…`,
  meanwhileNoArea: "Meanwhile, in your city…",
  yourLocation: "Your location",
  date: (date: string) =>
    new Date(`${date}T00:00:00Z`).toLocaleDateString("en-IN", {
      weekday: "long",
      day: "numeric",
      month: "long",
      timeZone: "UTC",
    }),
  headFamily: pair("Squad", "Family"),
  headAssistant: pair("EDITH", "Assistant"),
  headProfile: pair("You", "Profile"),
  youInitial: "Y",
  says: "EDITH says",
  alertTag: pair("Squad Alert", "Health alert"),
  threatTag: pair("Air level · AQI", "Air quality"),
  footprintTag: pair("My footprint", "My footprint"),
  footprintUnit: pair("kg CO₂ this month", "kg CO₂ this month"),
  headline: {
    hero: {
      unknown: "Can't reach the air data right now. Try again in a bit.",
      clean: "Clean skies! Perfect day for a walk.",
      okay: (when: string) => `Not bad out there. Best time to head out is ${when}.`,
      okayTomorrow: (when: string) => `Not bad out there. Tomorrow's best time is ${when}.`,
      okayNoWindow: "Not bad out there today.",
      heavyUntil: (hour: string) => `Heavy air today! Stay in till ${hour}, then you're good to go.`,
      heavyAllDay: (when: string) => `Heavy air all day! If you must head out, ${when} is the least bad.`,
      heavyTomorrow: (when: string) => `Heavy air tonight! Stay in. Tomorrow's best time is ${when}.`,
      heavyNoWindow: "Heavy air today! Stay in if you can.",
      windowOpen: (until: string) => `Heavy air today, but your window's open! Head out till ${until}.`,
    },
    plain: {
      unknown: "We can't get the air data right now. Please try again soon.",
      clean: "The air is clean today. It's a good day for a walk.",
      okay: (when: string) => `The air is okay today. The best time to go out is ${when}.`,
      okayTomorrow: (when: string) => `The air is okay now. Tomorrow's best time is ${when}.`,
      okayNoWindow: "The air is okay today.",
      heavyUntil: (hour: string) => `The air is heavy today. Stay in till ${hour}, then it's fine to go out.`,
      heavyAllDay: (when: string) => `The air is heavy all day. If you have to go out, ${when} is the least bad.`,
      heavyTomorrow: (when: string) => `The air is heavy tonight. Stay in if you can. Tomorrow's best time is ${when}.`,
      heavyNoWindow: "The air is heavy today. Stay in if you can.",
      windowOpen: (until: string) => `The air is heavy today, but this is your best time. Go out before ${until}.`,
    },
  },
  alert: {
    hero: {
      children: "the little ones",
      elderly: "elders",
      breathing: "anyone with breathing or heart trouble",
      insideTill: (who: string, hour: string) => `Keep ${who} inside till ${hour}.`,
      insideToday: (who: string) => `Keep ${who} inside today.`,
      dog: (n: number) => `Walk the ${n === 1 ? "dog" : "dogs"} during Go Time, and keep it short.`,
      namedDog: (names: string) => `Walk ${names} during Go Time, and keep it short.`,
      bird: "Keep birds away from open windows and smoke.",
      otherPets: "Keep other pets indoors.",
    },
    plain: {
      children: "the children",
      elderly: "older family members",
      breathing: "anyone with breathing or heart problems",
      insideTill: (who: string, hour: string) => `Keep ${who} inside till ${hour}.`,
      insideToday: (who: string) => `Keep ${who} inside today.`,
      dog: (n: number) => `Walk the ${n === 1 ? "dog" : "dogs"} at the best time, and keep it short.`,
      namedDog: (names: string) => `Walk ${names} at the best time, and keep it short.`,
      bird: "Keep birds away from open windows and smoke.",
      otherPets: "Keep other pets indoors.",
    },
  },
  cigarettes: {
    hero: (n: number) => `≈ ${n} ${n === 1 ? "cigarette" : "cigarettes"} if you're out all day`,
    plain: (n: number) => `≈ ${n} ${n === 1 ? "cigarette" : "cigarettes"} if out all day`,
  },
  staleAir: (at: number) =>
    `Last updated ${new Date(at).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" })}`,
  airUnavailable: "Air data is unavailable right now.",
  airLoading: "Getting the air…",
  footprint: {
    loading: "Adding it up…",
    firstMonth: "Your first month: we're learning your routine.",
    diff: (kg: number, less: boolean) => `${kg} kg ${less ? "less" : "more"}`,
    thanLastMonth: "than this date last month.",
    change: (kg: number, less: boolean) => `${less ? "↓" : "↑"} ${kg} kg vs last month`,
    byDate: (kg: number) => `${kg} kg by this date`,
  },
  goToday: {
    hero: (aqi: number) => `Cleanest window · AQI ${aqi}`,
    plain: (aqi: number) => `Cleanest today · AQI ${aqi}`,
  },
  goTomorrow: (aqi: number) => `Tomorrow's cleanest · AQI ${aqi}`,
  chartStart: pair("6a", "6 AM"),
  chartEnd: pair("10p", "10 PM"),
  youSave: "You save",
  kgUnit: pair("kg CO₂", "kg CO₂"),
  inrUnit: pair("today", "today"),
  costsMore: (inr: number) => `Costs about ₹${inr} more today`,
  missionAccept: pair("Accept", "I'll do this"),
  missionDone: pair("Done!", "Done ✓"),
  missionLoading: "Picking today's mission…",
  billTitle: pair("New month!", "New month."),
  billText: pair("Snap your electricity bill. EDITH reads it.", "Add your electricity bill."),
  billButton: pair("Snap", "Add"),
  streak: {
    hero: (n: number) => `${n}-day streak`,
    plain: (n: number) => `${n}-day streak`,
  },
  streakSub: pair("Quick check-in · 30 sec", "Quick check-in · 30 sec"),
  checkinButton: pair("Log today's check-in", "Do today's check-in"),
};

export const CHECK_SECTIONS = ["base", "patrol", "power", "fuel"] as const;

export const RANKS_TEXT = {
  subtitle: pair("Your hero journey. Only you against your own start.", "Measured against your own start, never other people."),
  loadFailed: "Couldn't load your progress. Check your connection and try again.",
  rankNames: ["Origin Story", "Friendly Neighbour", "Rooftop Runner", "Masked Vigilante", "City Guardian", "Clean Air Legend"],
  level: (n: number) => `Level ${n}`,
  levelWord: "Level",
  currentRank: "Current rank",
  topRank: "You've reached the top rank.",
  toNext: (xp: number, name: string) => `${xp} XP to ${name}`,
  cityLights: "Your city lights up",
  streak: (n: number) => `${n}-day streak`,
  longest: (n: number) => `Longest: ${n} ${n === 1 ? "day" : "days"}`,
  currentStreak: "Current streak",
  longestLabel: "Longest",
  days: (n: number) => `${n} ${n === 1 ? "day" : "days"}`,
  heatmapAlt: (n: number) => `Check-in history for the last 12 weeks. ${n} check-ins in total.`,
  axisStart: "12 weeks ago",
  axisEnd: "Today",
  axisRange: "Last 12 weeks",
  missed: "Missed",
  checkedIn: "Checked in",
  missionDone: pair("+ mission done", "+ tip done"),
  challengeTag: "This week's challenge",
  challenge: {
    metro: (n: number) => `Take the Metro ${n} days this week.`,
    "no-delivery": (n: number) => `Go ${n} days without a delivery this week.`,
    "check-in": (n: number) => `Check in ${n} days this week.`,
  },
  challengeNote: {
    hero: (done: number, target: number, kind: "metro" | "no-delivery" | "check-in") => {
      const left = target - done;
      if (left === 0) return `${done} of ${target} done. Challenge complete!`;
      const unit = { metro: "Metro day", "no-delivery": "delivery-free day", "check-in": "check-in" }[kind];
      return `${done} of ${target} done. ${left} more ${unit}${left === 1 ? "" : "s"} to go.`;
    },
    plain: (done: number, target: number) => `${done} of ${target} done`,
  },
  badgesTag: "Badges",
  badgeCount: {
    hero: (earned: number, total: number) => `${earned} / ${total}`,
    plain: (earned: number, total: number) => `${earned} of ${total}`,
  },
  diyasLocked: "Unlocks after Diwali week",
  badges: {
    "suit-up": { name: "Suit Up", how: "First check-in", progress: undefined },
    "seven-day": { name: "Seven-Day Saga", how: "7-day streak", progress: undefined },
    "great-responsibility": { name: "Great Responsibility", how: "30-day streak", progress: (n: number, of: number) => `${n} / ${of} days` },
    "rail-rider": { name: "Rail Rider", how: "3+ Metro days in a week", progress: undefined },
    "cool-head": { name: "Cool Head", how: "AC under your average for a week", progress: undefined },
    "fewer-drops": { name: "Fewer Drops", how: "Half your usual deliveries for a week", progress: (n: number, of: number) => `${n} / ${of} week` },
    "diyas-only": { name: "Diyas Only", how: "No crackers logged in Diwali week", progress: undefined },
    assemble: { name: "Assemble!", how: "Create a Squad with 2+ members", progress: undefined },
    "paper-trail": { name: "Paper Trail", how: "Upload 3 electricity bills", progress: (n: number, of: number) => `${n} / ${of} bills` },
    "clean-escape": { name: "Clean Escape", how: "Go out during Go Time 5 times", progress: (n: number, of: number) => `${n} / ${of} times` },
  },
  xpToggle: "How you earn XP",
  xpRows: [
    ["Daily check-in", "checkin"],
    ["Mission done", "mission"],
    ["Weekly challenge", "weeklyChallenge"],
    ["Bill uploaded", "bill"],
    ["7-day streak", "streak7"],
    ["30-day streak", "streak30"],
    ["Squad Goal completed (each member)", "squadGoal"],
  ] as const,
};

export const DETAIL_TEXT = {
  purifier: { no: "no purifier", one: "purifier in one room", most: "purifiers in most rooms" },
  orders: pair("deliveries", "orders"),
  noOrders: pair("no deliveries", "no orders"),
  flights: (domestic: string, international: string) => {
    const parts: string[] = [];
    if (domestic !== "0") parts.push(`${domestic} flights`);
    if (international !== "0") parts.push(`${international} international`);
    return parts.length ? parts.join(", ") : "no flights";
  },
};

export const SETTINGS_TEXT = {
  title: "Settings",
  back: "Back",
  fallbackName: "You",
  yourLocation: "Your location",
  loadFailed: "Couldn't load your settings. Check your connection and try again.",
  lookFailed: "Your look changed on this device, but couldn't be saved to your account.",
  guestTitle: pair("You're in guest mode", "You're using EDITH as a guest"),
  guestText: pair(
    "Your data lives on this device only. Sign in to save your data, keep your streak and set up your Squad.",
    "Your data is saved on this device only. Sign in to keep your streak and set up your family.",
  ),
  signInSave: "Sign in to save your data",
  myDetails: "My details",
  look: "Look",
  lookNames: pair("Hero", "Plain"),
  lookNote: "Same app, same features. Only the style and tab names change.",
  location: "Location",
  locationAccess: "Location access",
  access: { granted: "Allowed", denied: "Not allowed", prompt: "Not asked yet", unknown: "Unknown" },
  changeCity: pair("Change home", "Change home"),
  squad: pair("Squad", "Family"),
  squadGuest: pair("Sign in to create your Squad", "Sign in to set up your family"),
  squadSetup: pair("Set up your Squad", "Set up your family"),
  squadSummary: (name: string, count: number) => `${name} · ${count} ${count === 1 ? "member" : "members"}`,
  account: "Account",
  signedIn: pair("Signed in with Google", "Google"),
  guestWord: "Guest",
  onThisPhone: "On this device",
  signOut: "Sign out",
  startOver: pair("Start over", "Start over"),
  startOverRow: pair("Clear my data and start over", "Clear my data and start over"),
  startOverText: pair(
    "This wipes your check-ins, bills, missions, XP and setup answers, then takes you back to the very first screen. Your Squad stays as it is. This can't be undone.",
    "This deletes your check-ins, bills, missions, points and setup answers, then takes you back to the first screen. Your family group stays as it is. This can't be undone.",
  ),
  startOverYes: pair("Yes, clear everything", "Clear everything"),
  startOverCancel: "Cancel",
  startOverBusy: "Clearing…",
  startOverFailed: "Couldn't clear your data. Check your connection and try again.",
  about: "About",
  version: "Version",
  versionValue: pair("1.1", "1.1"),
  github: "Source code on GitHub",
  githubUrl: "https://github.com/ashima19arora/edith",
  howWeCalculate: "How we calculate",
};

export const CALCULATE = {
  title: "How we calculate",
  back: "Settings",
  intro: "Where every number in EDITH comes from. Tap a section to open it.",
  sections: [
    {
      title: "Your carbon footprint",
      points: [
        "Every activity is multiplied by an emission factor.",
        "Electricity: 0.727 kg CO₂ per unit, from India's Central Electricity Authority. Home electricity and cooking gas are split between the people living there.",
        "Own vehicle: distance ÷ mileage × fuel factor. Petrol is about 2.3 kg CO₂ per litre. If you skip mileage we assume 45 km/l for a two-wheeler and 15 km/l for a car.",
        "Bus, auto and cab use published Indian figures per km. Metro is EDITH's estimate.",
        "Food: about 0.6 kg a day on a vegetarian Indian diet and 1 kg on a non-vegetarian one, from published studies. Per-meal values are built from these.",
        "Domestic flights use an Indian figure of about 0.12 kg CO₂ per km. Parcels use about 0.29 kg per delivery in India.",
        "International flights, big purchases, party food and crackers are rough estimates.",
      ],
    },
    {
      title: "How your monthly number stays accurate",
      points: [
        "During the month, electricity is an estimate from your household and appliances. It starts at about 180 units a month for 4 people, near a typical Delhi home.",
        "Your bill arrives after the month ends, so it can correct that month's estimate and improve later ones.",
        "Add a bill as a photo or PDF, or type the units yourself.",
      ],
    },
    {
      title: "Air quality (AQI)",
      points: [
        "We use India's CPCB National AQI scale, on 24-hour averages (8-hour for ozone and carbon monoxide).",
        "Pollutant data comes from Open-Meteo. It's modelled, so it can differ from a monitoring station near you.",
        "Hourly charts use the same scale on each hour's reading, so they can differ from the headline number.",
      ],
    },
    {
      title: "Cigarettes",
      points: [
        "Cigarettes: 24-hour average PM2.5 ÷ 22. Berkeley Earth found 22 µg/m³ for a day is about one cigarette.",
      ],
    },
    {
      title: "What these numbers are and aren't",
      points: [
        "They're estimates to help you plan, not measurements.",
        "Cigarettes are a guide to exposure, not medical advice. For breathing trouble or chest pain, get medical help.",
        "Your progress is only ever compared with your own start.",
      ],
    },
  ],
  sourcesTitle: "Sources",
  sources: [
    ["CEA (Central Electricity Authority)", "CO₂ Baseline Database v20.0, India's grid factor"],
    ["CPCB", "National Air Quality Index, the AQI scale"],
    ["Open-Meteo", "Air quality data and place search"],
    ["Berkeley Earth", "The cigarette equivalent"],
    ["AQLI 2025, University of Chicago", "Life expectancy figures"],
    ["CSE", "Typical Delhi household electricity use"],
    ["DMRC", "Delhi Metro fares"],
  ] as const,
};


const monthName = (month: string, style: "long" | "short") =>
  new Date(`${month}-01T00:00:00Z`).toLocaleDateString("en-IN", { month: style, timeZone: "UTC" });

export const BILL_TEXT = {
  title: pair("Snap your bill", "Snap your bill"),
  text: pair("Add a photo or PDF to make your numbers exact. One bill covers the whole home.", "Add a photo or PDF to make your numbers exact. One bill covers the whole home."),
  button: pair("Add", "Add"),
  reading: "Reading…",
  readFailed: "We couldn't read that file. Type the units from your bill instead.",
  tooBig: "That PDF is too large to read. Type the units from your bill instead.",
  saveFailed: "Couldn't save your bill. Check your connection and try again.",
  badUnits: "Enter the units as a number, like 320.",
  unitsPlaceholder: "Units used, e.g. 320",
  saveButton: "Save",
  readTag: "Bill read ✓",
  readUnits: (units: number, month: string) => `${units} units in ${monthName(month, "long")}`,
  readNote: (estimate: number) => `Our estimate was ${estimate}, so we've updated that month and tuned your future estimates.`,
};

const inr = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;
const unitsOf = (n: number) => `${Math.round(n)} ${Math.round(n) === 1 ? "unit" : "units"}`;
const slabList = () =>
  DELHI_TARIFF.slabs
    .map((s, i, all) => (i === 0 ? `₹${s.rate.toFixed(2)} for the first ${s.upTo}` : s.upTo === null ? `₹${s.rate.toFixed(2)} above ${all[i - 1].upTo}` : `₹${s.rate.toFixed(2)} up to ${s.upTo}`))
    .join(", ");

export const BILL_INSIGHTS_TEXT = {
  iconLabel: "Bill insights",
  title: pair("Bill Intel", "Your bill"),
  close: "Close",
  snapNew: "Snap a new bill",
  emptyTitle: "No bill yet",
  emptyText: "Snap your electricity bill to see what each charge means, check it against the tariff, and plan this month.",
  billFor: (units: number, start: string, end: string) =>
    `${unitsOf(units)} · ${new Date(start).toLocaleDateString("en-IN", { day: "numeric", month: "short" })} – ${new Date(end).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}`,
  alreadyAdded: (month: string) => `Your household already has the bill for ${monthName(month, "long")}, so it wasn't added twice. Here it is.`,
  manualOnly: "This bill was typed in, so only the units are known. Snap the bill itself to decode and check each charge.",
  discom: { BRPL: "BSES Rajdhani", BYPL: "BSES Yamuna", TPDDL: "Tata Power-DDL", NDMC: "NDMC", other: "Your DISCOM" } as Record<string, string>,
  dueBy: (date: string) => `Due ${new Date(date).toLocaleDateString("en-IN", { day: "numeric", month: "long" })}`,
  amount: inr,

  decode: {
    title: pair("Decoded", "What each charge means"),
    names: {
      energyCharges: "Energy charges",
      fixedCharges: "Fixed charges",
      ppac: "PPAC",
      deficitSurcharge: `${DELHI_TARIFF.deficitSurchargePct}% surcharge`,
      pensionSurcharge: "Pension surcharge",
      electricityTax: "Electricity tax",
      otherCharges: "Other charges",
      subsidy: "Government subsidy",
      arrears: "Arrears",
      totalPayable: "Total payable",
    },
    why: {
      energyCharges: () => `What your units cost. Each unit costs more the more you use in a month: ${slabList()} units.`,
      fixedCharges: () => "A monthly charge for your sanctioned load, the kW your connection is approved for. You pay it even if you use nothing.",
      ppac: () => "Power purchase adjustment. It passes on changes in what your DISCOM pays for power, and DERC resets it every few months.",
      deficitSurcharge: () => `${DELHI_TARIFF.deficitSurchargePct}% of energy and fixed charges, towards Delhi's old power deficit.`,
      pensionSurcharge: () => `${DELHI_TARIFF.pensionSurchargePct}% of energy and fixed charges, for pensions of former DVB staff.`,
      electricityTax: () => `${ELECTRICITY_TAX.pct}% on your energy charges and the surcharges on them.`,
      otherCharges: () => "Anything else billed this time, like meter rent or a late fee.",
      subsidy: () =>
        `Delhi government pays the whole bill up to ${DELHI_SUBSIDY.freeUpTo} units a month, and up to ₹${DELHI_SUBSIDY.cap} of it up to ${DELHI_SUBSIDY.capUpTo} units, if you've opted in.`,
      arrears: () => "Money left over from earlier bills. A minus means you're in credit.",
      totalPayable: () => "What to pay by the due date.",
    },
  },

  check: {
    title: pair("Fact Check", "Is it right?"),
    allOk: "Everything EDITH could check matches the tariff.",
    someDiffer: (n: number) => (n === 1 ? "1 line doesn't match. Look at it on the bill, then ask your DISCOM if it's still off." : `${n} lines don't match. Look at them on the bill, then ask your DISCOM if they're still off.`),
    misread: "Several lines don't match, which usually means the photo was misread. Try a clearer, flatter photo.",
    nothing: "Not enough was readable on this bill to check it.",
    ok: "Matches the tariff",
    differs: (printed: number, expected: number) => `${inr(printed)} on the bill, ${inr(expected)} expected`,
    noLoad: "Sanctioned load wasn't readable, so this can't be checked.",
    ppacRate: (pct: number) => `${pct.toFixed(1)}% of energy and fixed charges this time. DERC sets it, so there's nothing to check.`,
    notOptedIn: (expected: number) =>
      `No subsidy on this bill. At this usage it would take off about ${inr(expected)}. It's opt-in each year, through your DISCOM.`,
    partsMissing: (parts: number) => `The charges add up to ${inr(parts)}. A line may not have been read.`,
    source: `Rates from the ${DELHI_TARIFF.scheduleName}.`,
  },

  plan: {
    title: pair("Game Plan", "This month's plan"),
    keepGoing: (projected: number, rupees: number) =>
      `If you keep going like this, you'll use ~${unitsOf(projected)} this cycle, a bill of about ${inr(rupees)}.`,
    // Limits are prorated by days billed, so a 30-day cycle in a 31-day month has a 194-unit free limit.
    // Name the familiar figure, and the cycle's own one when it differs, so "N over" adds up.
    limitName: (kind: "free" | "capped" | "slab", nominal: number, units: number, days: number) => {
      const name = kind === "free" ? `${nominal} free-units limit` : kind === "capped" ? `${nominal}-unit subsidy limit` : `${nominal}-unit slab`;
      return Math.round(units) === nominal ? name : `${name} (${Math.round(units)} for this ${days}-day cycle)`;
    },
    overLine: (over: number, limit: string, extra: number) => `That's ${Math.round(over)} over the ${limit}, which costs ~${inr(extra)} more.`,
    underLine: (under: number, limit: string) => `That's ${Math.round(under)} under the ${limit}.`,
    target: (perDay: number, days: number) => `Keep below ${perDay.toFixed(1)} units a day for the next ${days} ${days === 1 ? "day" : "days"}.`,
    basisBill: "Based on your last bill. Daily check-ins make this sharper.",
    basisCheckins: (n: number) => `Based on your last bill and ${n} check-ins this cycle.`,
    subsidyAssumed: "Assumes you get the Delhi subsidy. Snap the bill itself to know for sure.",
    noSubsidy: "Your last bill had no subsidy, so this uses the full tariff.",
    stale: "Your latest bill is a while old. Snap a newer one to plan this cycle.",
    tip: {
      acSetting: (acs: number, units: number, rupees: number) =>
        `Set your ${acs === 1 ? "AC" : `${acs} ACs`} to ${APPLIANCE_CUTS.acSuggestedSetting} °C instead of ${APPLIANCE_CUTS.acUsualSetting} °C: about ${unitsOf(units)} and ${inr(rupees)} less this cycle.`,
      acHour: (acs: number, units: number, rupees: number) =>
        `Run ${acs === 1 ? "the AC" : "each AC"} ${APPLIANCE_CUTS.acHoursLess} hour less a day: about ${unitsOf(units)} and ${inr(rupees)} less this cycle.`,
      geyser: (_acs: number, units: number, rupees: number) =>
        `Keep the geyser to ${APPLIANCE_CUTS.geyserShortMinutes} min instead of ${APPLIANCE_CUTS.geyserLongMinutes}: about ${unitsOf(units)} and ${inr(rupees)} less this cycle.`,
      heater: (_acs: number, units: number, rupees: number) =>
        `Run the heater ${APPLIANCE_CUTS.heaterHoursLess} hour less a day: about ${unitsOf(units)} and ${inr(rupees)} less this cycle.`,
    },
    cutsUnder: (units: number) => `Together these save ~${unitsOf(units)}, enough to stay under the limit.`,
    cutsShort: (units: number) => `Together these save ~${unitsOf(units)}, not quite enough to get under the limit.`,
    cutsTotal: (units: number, rupees: number) => `Together these save ~${unitsOf(units)}, about ${inr(rupees)}.`,
    noCuts: "No appliance changes fit your home this cycle. Check in daily so EDITH can spot some.",
    estimateNote: "Estimates from the DERC tariff, your last bill's PPAC and your setup answers.",
  },
};

const clockAt = (minutes: number) => {
  const h = Math.floor(minutes / 60) % 24;
  const m = minutes % 60;
  const twelve = h % 12 === 0 ? 12 : h % 12;
  return `${twelve}${m ? `:${String(m).padStart(2, "0")}` : ""} ${h < 12 ? "am" : "pm"}`;
};
const hourClock = (hour: number) => clockAt(hour * 60);
const pct = (share: number) => `~${Math.round(share * 100)}%`;
const RIDE: Record<string, string> = {
  metro: "metro ride",
  bus: "bus ride",
  auto: "auto ride",
  cab: "cab ride",
  "two-wheeler": "ride",
  car: "drive",
  walk: "walk",
  cycle: "cycle ride",
};
const joinNames = (names: string[]) => (names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}` : names[0]);

const partNames = (names: string[]) => (names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}` : names[0]);

export const HEARTS_TEXT = {
  count: { hero: (n: number) => `${n} / 5`, plain: (n: number) => `${n} of 5` },
  aria: (n: number) => `Lung Health ${n} of 5`,
  rule: "Each heart is a part of your day. Being outside in Poor or worse air costs that one.",
  allKept: "Your usual routine keeps all 5 hearts today. Enjoy it.",
  indoors: "You're mostly indoors today, so all 5 hearts are safe.",
  lost: (parts: string[], n: number) => `Being out in the ${partNames(parts)} today costs ${n === 1 ? "1 heart" : `${n} hearts`}.`,
  move: (when: string) => ` Go out during ${when} instead to keep them.`,
  rowLost: "−1 heart",
  rowSafe: "Safe",
  rowAqi: (aqi: number) => `AQI ~${aqi}`,
  part: { early: "early morning", morning: "morning", afternoon: "afternoon", evening: "evening", night: "night" } as Record<string, string>,
};

export const ELECTRICITY_TEXT = {
  button: "Where your electricity goes",
  title: pair("Power Report", "Your electricity"),
  close: "Close",
  biggest: (kg: string, pct: number) => `Electricity is your biggest source this month: ${kg} kg CO₂, ${pct}% of your footprint.`,
  share: (kg: string, pct: number) => `Electricity this month: ${kg} kg CO₂, ${pct}% of your footprint.`,
  splitTitle: "Where it went this month",
  appliance: {
    base: "Lights, fans, fridge and the rest",
    ac: "AC",
    heater: "Room heater",
    geyser: "Geyser",
    induction: "Induction cooking",
  } as Record<string, string>,
  usage: (kwh: number, pct: number) => `${Math.round(kwh)} kWh · ${pct}%`,
  none: "Check in daily and EDITH will show where your electricity goes.",
  note: "Split estimated from this month's check-ins and your setup. Your bill sets the total.",
  seeBill: "See your bill",
};

export const FORECAST_SOURCE_TEXT = {
  // Rounded down, so the app never claims more than the test set showed.
  edith: (improvement: number) => `EDITH model · ${Math.floor(improvement * 100)}% more accurate than standard forecast`,
  standard: "Standard forecast",
};

export const LOCATION_TEXT = {
  askTitle: "Show the air where you are?",
  askText: "When you travel, EDITH can show the air around you. Your home stays the same for your commute, footprint and bill, and your exact spot stays on this device.",
  allow: "Use my location",
  notNow: "Not now",
  here: "your location",
  showing: (here: string, home: string) => `Showing air for ${here} · Home: ${home}`,
  showingHome: (home: string, here: string) => `Showing air for home (${home}) · You're in ${here}`,
  seeHome: "See home air",
  seeHere: (here: string) => `See ${here} air`,
};

export const TIPS_TEXT = {
  title: pair("Your Moves", "Tips for you"),
  commute: (t: { leg?: "out" | "back"; mode?: string; day: "today" | "tomorrow"; usualHour: number; bestHour: number; usualAqi: number; bestAqi: number; cut: number }) =>
    t.leg === "back"
      ? `Your ${hourClock(t.usualHour)} ${RIDE[t.mode ?? "walk"]} home ${t.day} hits AQI ~${t.usualAqi}. Leaving at ${hourClock(t.bestHour)} (AQI ~${t.bestAqi}) cuts your exposure by ${pct(t.cut)}.`
      : `Your ${hourClock(t.usualHour)} ${RIDE[t.mode ?? "walk"]} ${t.day} hits AQI ~${t.usualAqi}. Leaving at ${hourClock(t.bestHour)} (AQI ~${t.bestAqi}) cuts your exposure by ${pct(t.cut)}.`,
  exercise: (t: { exercise?: "mornings" | "evenings"; day: "today" | "tomorrow"; usualHour: number; bestHour: number; usualAqi: number; bestAqi: number; cut: number }) =>
    `Your usual ${t.exercise === "mornings" ? "morning" : "evening"} workout ${t.day} is in AQI ~${t.usualAqi}. ${hourClock(t.bestHour)}–${hourClock(t.bestHour + 1)} is the cleanest hour (AQI ~${t.bestAqi}), ${pct(t.cut)} less exposure.` +
    (t.bestAqi >= 301 ? " Or work out indoors." : ""),
  dog: (t: { name?: string; day: "today" | "tomorrow"; usualHour: number; bestHour: number; usualAqi: number; bestAqi: number }) =>
    `Walk ${t.name ?? "your dog"} at ${hourClock(t.bestHour)} ${t.day}, the cleanest hour (AQI ~${t.bestAqi}, against ~${t.usualAqi} at ${hourClock(t.usualHour)}).`,
  purifier: (t: { day: "today" | "tomorrow"; turnHour: number; turnAqi: number; startMinutes: number; who: string[] }) =>
    `Air turns Very Poor around ${hourClock(t.turnHour)} ${t.day === "today" ? "tonight" : "tomorrow night"} (AQI ~${t.turnAqi}). Start the purifier at ${clockAt(t.startMinutes)} so the room is clean before ${t.who.length ? joinNames(t.who) : "everyone"} ${t.who.length === 1 ? "sleeps" : "sleep"}.`,
  // Generic lines a specific tip already covers, so the list doesn't say the same thing twice.
  covers: { exercise: "skipExercise", dog: "dog", purifier: "purifierOn" } as Record<string, string>,
};

export const AIR_TEXT = {
  yourLocation: "Your location",
  diwaliButton: "Diwali",
  updated: (at: number) =>
    `Updated ${new Date(at).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" })}`,
  refresh: "Refresh",
  loading: "Getting the air…",
  unavailable: "Air data is unavailable right now. Tap refresh to try again.",
  nowTag: pair("Air now · AQI", "Air now"),
  mostly: (name: string) => `Mostly ${name}`,
  next24: " · next 24 hrs",
  worstLabel: "Worst",
  goIsTomorrow: "Today's clean hours have passed, so this is tomorrow's best time.",
  // Written out for easy reading, including by older users: "10 PM", not "10P"
  hourShort: (h: number) => `${h % 12 === 0 ? 12 : h % 12} ${h < 12 ? "AM" : "PM"}`,
  tomorrow: "Tomorrow",
  tomorrowLine: (category: string, best: string | null) => (best ? `${category} overall · best ${best}` : `${category} overall`),
  today: " today",
  blockName: (block: keyof typeof OPTIONS.outdoor) => OPTIONS.outdoor[block].split(" · ")[0],
  blockTime: (block: keyof typeof OPTIONS.outdoor) => OPTIONS.outdoor[block].split(" · ")[1] ?? "",
  planned: " · planned",
  indoorsAllDay: "You're mostly indoors today, so you're breathing less of it.",
  soFar: "Your day so far",
  allDay: "If out all day",
  cigarettesWord: (n: number) => (n === 1 ? "cigarette" : "cigarettes"),
  saved: (n: number) => `Your routine has saved you about ${n} ${n === 1 ? "cigarette's" : "cigarettes'"} worth so far.`,
  forAir: {
    hero: (category: string) => ` · for ${category} air`,
    plain: () => " today",
  },
  tipTag: { family: "Your family", pet: "Your pet" },
  tips: {
    n95: "Wear an N95 outside. A cloth mask won't stop PM2.5.",
    windowsTill: (when: string) => `Keep windows shut for now, then air the house at ${when}.`,
    windowsShut: "Keep windows shut as much as you can today.",
    purifierOn: "Run the purifier in the room you use most.",
    cleanRoom: "Keep one room closed up, with doors and windows shut, as your clean room.",
    skipExercise: "Skip outdoor exercise today.",
    family: (when: string | null) => (when ? `Keep the people at home who need extra care inside until ${when}.` : "Keep the people at home who need extra care inside today."),
    sensitive: "If anyone has breathing trouble, keep their time outside short.",
    moderateOutdoors: (when: string | null) => (when ? `Save long walks for ${when}, when the air is cleanest.` : "Keep long walks short today."),
    cleanWindows: "Good time to open the windows.",
    cleanOutside: "Enjoy being outside today.",
    dog: (n: number, when: string) => `Walk your ${n === 1 ? "dog" : "dogs"} during ${when}, and keep it short.`,
    bird: "Keep birds away from open windows and smoke.",
    otherPets: "Keep other pets indoors.",
  },
  pollutantCount: {
    hero: (n: number, top: string) => `${n} pollutants · ${top} is leading the attack`,
    plain: (n: number, top: string) => `${n} pollutants · ${top} is the main one`,
  },
  concentration: (value: number, id: string) =>
    id === "co" ? `${value.toFixed(1)} mg/m³` : `${Math.round(value)} µg/m³`,
  pollutants: {
    pm25: { name: "PM2.5", plain: "Tiny dust and smoke particles that go deep into your lungs." },
    pm10: { name: "PM10", plain: "Coarser dust from roads and construction that irritates your nose and throat." },
    no2: { name: "NO₂", plain: "A gas mostly from traffic that inflames your airways." },
    o3: { name: "O₃", plain: "Ground-level ozone, formed in sunlight, that makes breathing harder." },
    co: { name: "CO", plain: "A gas from burning fuel that cuts how much oxygen your blood carries." },
    so2: { name: "SO₂", plain: "A gas from burning coal and fuel that irritates your lungs." },
  },
  dayName: (date: string) =>
    new Date(`${date}T00:00:00Z`).toLocaleDateString("en-IN", { weekday: "short", timeZone: "UTC" }),
  trend: {
    worse: "This week was worse than last week.",
    better: "This week was better than last week.",
    same: "This week was about the same as last week.",
  },
  whyTitle: "Why is our number different from other apps?",
  whyAnswer: "Many apps show the US AQI. EDITH uses India's official CPCB scale, so the number and category may differ from other apps. Our readings come from modelled data, so they can also differ from a nearby monitoring station.",
  diwali: {
    close: "Close",
    rulesTitle: (year: number) => `Cracker rules in your area · ${year}`,
    firecrackers: "Firecrackers",
    hours: "Permitted hours",
    readNotice: "Read official notice",
    worstTitle: "When it'll be worst",
    worst: "Festival nights are usually worst after 8 PM, and the next morning stays heavy.",
    familyTitle: "Protect your family",
    family: [
      "Close all windows before evening.",
      "Make one clean room, with the purifier running if you have one.",
      "Keep elders, kids and anyone with breathing issues in that room.",
      "Wear an N95 if you have to step out.",
    ],
    emergency: "Trouble breathing or chest pain? Get medical help now.",
    call: (number: string) => `Call ${number}`,
    petsTitle: "Protect your pets",
    pets: [
      "Keep them in a quiet inner room with windows closed.",
      "Make sure dogs and cats wear an ID tag. Loud noise makes them bolt.",
      "Keep birds well away from smoke.",
    ],
    reportTitle: "Report a violation",
    noise: "Noise pollution portal",
    reportNote: "Report without confronting anyone.",
  },
};

export const CHECKIN_TEXT = {
  title: pair("Today's Check-in", "Daily check-in"),
  close: "Close",
  back: "Back",
  count: {
    hero: (n: number, total: number, name: string) => `${n} / ${total} · ${name}`,
    plain: (n: number, total: number) => `${n} of ${total}`,
  },
  stepNames: { meals: "Meals", travel: "Travel", energy: "Energy", deliveries: "Deliveries", outdoors: "Outdoors", mission: "Mission" },
  intro: "Every small choice today changes your city's air.",
  saveFailed: "Couldn't save your check-in. Check your connection and try again.",
  steps: {
    meals: { question: pair("What did you eat today?", "What did you eat today?"), hint: pair("We filled in your usual. Tap a row to change it.", "We've filled in your usual. Tap anything that was different."), hintEmpty: undefined },
    travel: {
      question: pair("Where did you swing today?", "How did you travel today?"),
      hint: pair("Your usual trips. Tap one to edit, or add one.", "Your usual trips are filled in. Tap one to edit it."),
      hintEmpty: pair("Not a usual travel day. Add any trips you made.", "Not one of your usual travel days. Add any trips you made."),
    },
    energy: { question: pair("How hard did the AC work?", "How much did you use the AC?"), hint: pair("Same as yesterday. Slide or tap to adjust.", "Same as yesterday. Adjust if today was different."), hintEmpty: undefined },
    energyWinter: { question: pair("How did you fight the cold?", "Heater and hot water today"), hint: pair("Same as yesterday. Slide or tap to adjust.", "Same as yesterday. Adjust if today was different."), hintEmpty: undefined },
    deliveries: { question: pair("Anything land at your base?", "Any deliveries today?"), hint: pair("Same as yesterday. Tap + or −.", "Same as yesterday. Use + or − to change."), hintEmpty: undefined },
    outdoors: { question: pair("When were you out in the city?", "When were you outdoors today?"), hint: pair("Your usual hours. Tap to match today.", "Your usual times are ticked. Change them to match today."), hintEmpty: undefined },
    mission: { question: pair("Did you pull off today's mission?", "Did you follow today's tip?"), hint: pair("Be honest. Partly still counts.", "Partly still counts."), hintEmpty: undefined },
  },
  mealNames: ["Breakfast", "Lunch", "Dinner"],
  extraMeal: "Snack or extra",
  meals: { veg: "Veg", "veg-dairy": "Veg + dairy", egg: "Egg", chicken: "Chicken", fish: "Fish", mutton: "Mutton", skipped: "Skipped" },
  dairyNote: "Veg + dairy = paneer, cheese or a milk-heavy meal.",
  addMeal: pair("+ Add a snack or extra meal", "+ Add a snack or extra meal"),
  noTrips: pair("Quiet day at base? No trips logged yet.", "No trips added yet."),
  tripWhen: ["Morning", "Evening"],
  tripExtra: "Extra trip",
  tripTitle: (mode: keyof typeof OPTIONS.mode, index: number, setup: { trip: { kind: keyof typeof OPTIONS.trip } }) => {
    const name = OPTIONS.mode[mode];
    if (setup.trip.kind === "wfh" || index > 1) return `${name} trip`;
    return index === 0 ? `${name} to ${OPTIONS.trip[setup.trip.kind].toLowerCase()}` : `${name} back home`;
  },
  tripMeta: (minutes: number, km: number) => `${minutes} min · ≈ ${km} km`,
  removeTrip: "Remove this trip",
  tripMode: "How you travelled",
  alone: "Alone",
  shared: "Shared",
  howLong: (minutes: number) => `How long: ${minutes} min`,
  addTrip: pair("+ Add a trip", "+ Add a trip"),
  acDay: "AC during the day",
  acNight: "AC at night",
  acNightOptions: { off: "Off", part: "Part of the night", whole: "Whole night" },
  heater: "Room heater",
  geyser: "Geyser",
  geyserOptions: { no: "No", short: "Short shower", long: "Long shower" },
  hoursUnit: "hours",
  summerFoot: pair("You only see this because your setup says you have one.", "Shown because your setup says you have one."),
  winterFoot: "No heater or geyser? Leave these at zero and No.",
  foodOrders: "Food orders",
  foodSub: "From restaurants",
  groceries: "Quick groceries",
  groceriesSub: "10-minute delivery apps",
  parcels: "Parcels",
  parcelsSub: "Online shopping",
  tipLabel: "Today's tip",
  worth: {
    hero: (kg: number, inr: number) => `Worth ${kg.toFixed(1)} kg CO₂${inr >= 1 ? ` and ₹${Math.round(inr)}` : ""}.`,
    plain: (kg: number, inr: number) => `Saves ${kg.toFixed(1)} kg CO₂${inr >= 1 ? ` and ₹${Math.round(inr)}` : ""}.`,
  },
  missionAnswers: { yes: "Yes", partly: "Partly", no: "No" },
  looksRight: pair("Looks right →", "Looks right"),
  noTripsButton: pair("No trips today →", "No trips today"),
  kgUnit: "kg CO₂",
  streak: (n: number) => `${n}-day streak`,
  done: {
    hero: {
      sticker: "Check-in · Logged",
      title: "Today's story is written.",
      intro: "",
      streakSub: "+1 today. See you tomorrow.",
      recapTag: "Today's recap",
      footprint: "Footprint today",
      mission: "Mission",
      button: "Back to Base",
    },
    plain: {
      sticker: "",
      title: "Check-in done.",
      intro: "Every small choice adds up. Here's today.",
      streakSub: "One more day added.",
      recapTag: "",
      footprint: "Footprint today",
      mission: "Today's tip",
      button: "Back to Home",
    },
  },
};

export const FOOTPRINT_TEXT = {
  subtitle: "The carbon your lifestyle leaves behind.",
  loadFailed: "Couldn't load your footprint. Check your connection and try again.",
  viewLabel: "Time period",
  thisMonth: "This month",
  sixMonths: "Last 6 months",
  soFar: "kg CO₂ so far this month",
  lastSix: "kg CO₂ in the last 6 months",
  average: (kg: number) => `About ${kg.toLocaleString("en-IN")} kg a month on average.`,
  firstMonth: "Your first month.",
  firstMonthText: "We're learning your routine, so comparisons start next month.",
  compare: {
    hero: (kg: number, previous: number, less: boolean) => `${kg} kg ${less ? "less" : "more"} than this date last month (${previous} kg).${less ? " You're ahead." : ""}`,
    plain: (_kg: number, previous: number, less: boolean) => `By this date last month: ${previous} kg.${less ? " You're ahead." : " You're a little behind."}`,
  },
  biggest: {
    hero: (source: string) => `Your biggest source: ${source}.`,
    plain: (source: string) => `Your biggest source: ${source}.`,
  },
  nothingYet: "Do a check-in and your breakdown will start here.",
  sources: { electricity: "Electricity", cooking: "Cooking gas", travel: "Travel", food: "Food", deliveries: "Deliveries", oneOffs: "Flights & one-offs" },
  estimated: "Estimated",
  fromBill: "From your bill ✓",
  fromBills: (n: number, of: number) => `From your bills ✓ (${n} of ${of})`,
  easiest: " · easiest cuts",
  aMonth: "a month",
  costs: (inr: number) => `· costs about ₹${inr} more`,
  fits: (sector: string, setup: { people: number; acs: number; diet: string; trip: { kmOneWay: number; kind: keyof typeof OPTIONS.trip; mode: keyof typeof OPTIONS.mode } }) => {
    if (sector === "travel") return `Fits you: ${setup.trip.kmOneWay} km each way to ${OPTIONS.trip[setup.trip.kind].toLowerCase()} by ${OPTIONS.mode[setup.trip.mode].toLowerCase()}.`;
    if (sector === "electricity") return setup.acs > 0 ? `Fits you: ${setup.acs} ${setup.acs === 1 ? "AC" : "ACs"} at home.` : `Fits you: ${setup.people} ${setup.people === 1 ? "person" : "people"} at home.`;
    if (sector === "cooking") return "Fits you: you cook with gas.";
    if (sector === "food") return setup.diet === "non-veg" ? "Fits you: you eat non-veg." : "Fits you: an easy swap in your meals.";
    return "Fits you: you get regular deliveries.";
  },
  makeMission: pair("Make it a mission", "Make it today's tip"),
  missionSet: pair("Mission set!", "Added"),
  trendTitle: pair("Footprint over 6 months", "Last 6 months"),
  monthShort: (month: string) => monthName(month, "short"),
  billMark: pair("Bill ✓", "bill ✓"),
  estMark: pair("Est.", "est."),
  perspective: "In perspective",
  yourPace: "Your yearly pace",
  averageIndian: "Average Indian",
  tonnes: {
    hero: (value: string) => `${value} T`,
    plain: (value: string) => `${value} t`,
  },
  tonnesLine: "tonnes of CO₂",
  paceSoon: "Your yearly pace appears after a few check-ins.",
  trees: {
    hero: (kg: number, trees: number) => `Your ${kg} kg cut this month is about what ${trees === 1 ? "one tree soaks" : `${trees} trees soak`} up in a year.`,
    plain: (kg: number, trees: number) => `Your ${kg} kg cut this month is about what ${trees === 1 ? "one tree absorbs" : `${trees} trees absorb`} in a year.`,
  },
  below: "You're on pace to stay under the average Indian's footprint.",
  above: "You're on pace to go over the average Indian's footprint. The cuts above are the quickest way down.",
  howTitle: "How we calculate this",
  how: [
    "Each check-in multiplies what you did by an emission factor, then adds it to your month.",
    "Electricity and cooking gas are shared, so you carry your share of the home's total.",
    "Bills replace our electricity estimate for their month, and tune later estimates.",
  ],
  howLast: "Estimates, not exact measurements.",
};

export const HUB_TEXT = {
  loadFailed: "Couldn't load your check-ins. Check your connection and try again.",
  todayTag: "Today",
  doneToday: pair("Today's story is written.", "Check-in done."),
  doneLine: (kg: string, streak: number) => `≈ ${kg} kg CO₂ · ${streak}-day streak`,
  edit: "Change today's answers",
  notYet: pair("Today's check-in is waiting.", "You haven't checked in today."),
  notYetLine: (streak: number) => (streak > 0 ? `Keep your ${streak}-day streak going. 30 seconds.` : "It only takes 30 seconds."),
  start: pair("Log today's check-in", "Do today's check-in"),
  weekTag: "Last 7 days",
  fillDay: (day: string) => `Fill in ${day}`,
  lateNote: "Missed a day? You can fill it in up to 2 days late. Tap the +.",
  oneOffTitle: pair("Rare Event", "Log something extra"),
  oneOffLine: "A flight, a long trip, a big purchase or guests over? Log it here.",
  addOneOff: "+ Log a one-off",
  billDone: "Last month's electricity bill is in. ✓",
  close: "Close",
  kinds: { flight: "Flight", "long-trip": "Long train or bus trip", purchase: "Big purchase", guests: "Guests or a party", crackers: "Crackers" },
  from: "From (optional)",
  to: "To (optional)",
  route: "Route",
  domestic: "Domestic",
  international: "International",
  tripType: "Trip",
  returnTrip: "Return",
  oneWay: "One way",
  train: "Train",
  bus: "Bus",
  kmPlaceholder: "Distance in km",
  badKm: "Enter the distance as a number of km.",
  sizes: { small: "Clothes or shoes", medium: "Phone or small appliance", large: "Fridge, TV or AC" },
  guestCount: "How many guests",
  fewerGuests: "Fewer guests",
  moreGuests: "More guests",
  estimateNote: "These are rough estimates, and count towards this month.",
  save: "Save",
  saveFailed: "Couldn't save that. Check your connection and try again.",
};

export const FAMILY_TEXT = {
  member: "Member",
  you: "You",
  back: "Back",
  backHome: "Home",
  close: "Close",
  cancel: "Cancel",
  loadFailed: "Couldn't load your household. Check your connection and try again.",
  saveFailed: "Couldn't save that. Check your connection and try again.",
  joinFailed: "That invite didn't work. Check the link and try again.",
  joinNeeded: "Paste your invite link or code first.",
  signInFailed: "Google sign-in didn't work. Please try again.",
  alerts: {
    insideTill: (hour: string, label: string) => `Stay inside till ${hour.includes("M") ? hour : `${hour} ${label.slice(-2)}`}.`,
    insideToday: "Stay inside today.",
    dogWalk: {
      hero: (when: string) => `Short walk only, at Go Time (${when}).`,
      plain: (when: string) => `Short walk only, between ${when.replace("–", " and ")}.`,
    },
    dogShort: "Keep walks very short today.",
    bird: "Keep away from open windows and smoke.",
    otherPet: "Keep indoors today.",
  },
  guestTitle: pair("Sign in to create your Squad", "Sign in to set up your family"),
  guestBody: pair(
    "and protect your family. Guest mode keeps everything on this device, so it can't be shared with family yet.",
    "and protect them on bad air days. Guest mode keeps everything on this device, so it can't be shared yet.",
  ),
  google: "Continue with Google",
  guestNote: "Your streak and history come with you.",
  createTitle: pair("Assemble your Squad", "Set up your family"),
  createBody: pair(
    "You share the air and the electricity at home. Protect each other, and cut pollution as a team. Never a competition.",
    "You share the air and the electricity at home. EDITH can look after everyone and help you cut pollution together.",
  ),
  createButton: pair("Create a household", "Create a household"),
  createSub: "You'll get a link to invite your family",
  joinButton: pair("Join with an invite link", "Join with an invite link"),
  joinSub: "Someone in your family already set one up",
  joinLabel: "Invite link or code",
  joinSubmit: "Join",
  defaultName: "Our home",
  createdTag: "Squad created",
  createdTitle: pair("Now bring in the team.", "Household created"),
  createdSub: "Now add the people you live with.",
  householdName: "Household name",
  appUsers: pair("For family who use the app", "Family who use the app"),
  appUsersLine: "They tap the link, sign in with Google, and they're in.",
  inviteButton: pair("Invite via WhatsApp", "Invite via WhatsApp"),
  invite: (link: string) => `Join our family on EDITH: ${link}`,
  nonUsers: pair("For family who don't use it", "Family who don't use it"),
  nonUsersLine: pair("Elders, young kids and pets. You manage their alerts for them.", "Elders, young kids and pets. You manage their alerts."),
  addProfile: "+ Add a profile",
  finish: pair("Go to your Squad", "Go to Family"),
  addTitle: pair("Add a profile", "Add a profile"),
  editProfileTitle: "Edit profile",
  addSub: pair(
    "For someone who doesn't use the app. EDITH estimates their alerts from this.",
    "For someone who doesn't use the app. Their alerts are estimated from this.",
  ),
  typeLabel: "Type of profile",
  kinds: { elder: "Elder", child: "Child", pet: "Pet" },
  nameLabel: "Name",
  namePlaceholder: "e.g. Dadi",
  nameNeeded: "Add a name first.",
  careLabel: "Care needs",
  care: { elderly: "Elderly", child: "Child", breathing: "Breathing issues", pregnant: "Pregnant", none: "None" },
  whichPet: "Which pet?",
  pets: { dog: "Dog", cat: "Cat", bird: "Bird", other: "Other" },
  outsideLabel: "Usually outside",
  outside: { early: "Morning walk", morning: "School / college", afternoon: "Afternoon out", evening: "Evening walk", indoors: "Mostly indoors" },
  addSubmit: pair("Add to Squad", "Add to family"),
  saveProfile: "Save",
  removeProfile: "Remove this profile",
  editName: "Edit",
  saveName: "Save",
  aqiToday: (aqi: number) => ` · AQI ${aqi} today`,
  aqiTodayPlain: (aqi: number) => `AQI ${aqi} today`,
  co2Tag: " · CO₂ footprint",
  thisMonth: "kg CO₂ this month",
  diff: (kg: number, less: boolean) => `${kg} kg ${less ? "less" : "more"}`,
  thanLastMonth: (kg: number) => `than this date last month (${kg} kg).`,
  changePlain: (kg: number, less: boolean) => `${less ? "↓" : "↑"} ${kg} kg vs this date last month`,
  shared: "Shared",
  personal: "Personal",
  sharedPlain: (kg: number) => `Shared ${kg} kg · power + gas`,
  personalPlain: (kg: number) => `Personal ${kg} kg`,
  sharedNote: "Shared = electricity + LPG, added once for the home. Anyone here can add the bill.",
  personalBars: pair("Personal · travel, food, deliveries", "Personal: travel, food and deliveries"),
  noFootprint: "Your family's footprint starts with the first check-in.",
  privacy: "Everyone sees totals, never each other's details.",
  thisWeekTag: " · this week",
  thisWeek: "This week",
  goals: {
    ac: {
      title: () => "Cut AC by 1 hour a night",
      why: pair("Picked because AC is usually a home's biggest power user.", "AC is usually a home's biggest power user."),
      progress: (done: number, target: number) => `${done} of ${target} nights`,
    },
    delivery: {
      title: (target: number) => `Go ${target} days without a delivery`,
      why: pair("Picked because delivery trips and packaging add up.", "Delivery trips and packaging add up."),
      progress: (done: number, target: number) => `${done} of ${target} days`,
    },
    checkin: {
      title: () => "Check in every day this week",
      why: pair("Picked because you can't cut what you can't see.", "You can't cut what you can't see."),
      progress: (done: number, target: number) => `${done} of ${target} days`,
    },
  },
  joinedCount: (joined: number, total: number) => `${joined} of ${total} joined`,
  saves: (kg: string) => `Saves ${kg} kg CO₂`,
  savesInr: (inr: number) => `and ₹${inr} a week`,
  goalOff: pair("I'm in", "Join the challenge"),
  goalOn: pair("You're in!", "You're in"),
  streak: {
    hero: (n: number) => `${n}-day Squad streak`,
    plain: (n: number) => `${n}-day family streak`,
  },
  streakSub: pair("Days when everyone who uses the app checked in.", "Days when everyone using the app checked in."),
  streakFoot: "Today counts once everyone has checked in.",
  nudge: "Don't break our EDITH streak! Do today's check-in: it takes 30 seconds.",
  nudgeButton: (names: string) => `Nudge ${names} on WhatsApp`,
  manage: "Manage",
  editHousehold: "Edit household",
  editProfiles: "Edit profiles",
  billWho: "Who can add the electricity bill",
  billEveryone: "Everyone",
  leave: "Leave household",
  leaveConfirm: "Leave this household? Your own check-ins stay with you.",
};

export const ASSISTANT_TEXT = {
  close: "Close",
  done: "Done",
  watching: (area: string) => `Watching the air in ${area}`,
  thinking: "Thinking…",
  mic: "Speak your question",
  send: "Send",
  placeholder: pair("Ask about your air…", "Ask EDITH"),
  tryAsking: pair("Try asking", "Suggested"),
  diwaliTag: "Diwali",
  elders: "elders",
  myDog: "my dog",
  todayWord: "today",
  tomorrowWord: "tomorrow",
  greeting: {
    hero: (name: string, category: string | null) => `Hey${name ? ` ${name}` : ""}, ${category ? `the air is ${category.toLowerCase()} right now` : "I can't reach the air data right now"}. What do you want to know?`,
    plain: (name: string, category: string | null) => `Hi${name ? ` ${name}` : ""}. ${category ? `The air is ${category.toLowerCase()} right now` : "I can't reach the air data right now"}. What would you like to know?`,
  },
  chips: {
    walk: "When should I go for a walk today?",
    elder: (who: string) => `Is it safe for ${who} to go out?`,
    pet: (who: string) => `Can I take ${who} out now?`,
    footprint: "Why is my footprint high this month?",
    change: "What's one easy change I can make?",
    windows: "Is it okay to open the windows?",
    tonight: "When will the air be worst tonight?",
  },
  sources: { electricity: "Electricity", cooking: "Cooking gas", travel: "Travel", food: "Food", deliveries: "Deliveries", oneOffs: "Flights and one-offs" },
  homeEnergy: "Home energy",
  answers: {
    noAir: "I can't reach the air data right now, so I don't want to guess. Please try again in a bit.",
    noWindow: "I can't find a clear window in the forecast right now. Please try again soon.",
    noFootprint: "You haven't logged a check-in this month yet, so there's nothing to go on. Do today's check-in and ask me again.",
    noChange: "I don't have a change that fits you right now.",
    footprint: (first: string, second: string) => `${first} is your biggest share this month. ${second.charAt(0).toUpperCase()}${second.slice(1)} comes next.`,
    change: (mission: string) => `${mission} It's the biggest easy win I can see for you.`,
    walk: (when: string, day: string, category: string, bad: boolean) =>
      `Go ${when} ${day}. It's the cleanest window, and still ${category}, so ${bad ? "keep it short" : "keep the pace easy"}.`,
    elderOk: (who: string, category: string) => `The air is ${category} right now, so a walk is reasonable for ${who}. Keep it gentle.`,
    elderAfter: (who: string, hour: string, category: string) => `Not before ${hour}. The air is ${category}, which is risky for ${who}. After that, a short walk is fine, and an N95 helps if it's comfortable.`,
    elderStay: (who: string, category: string) => `Keep ${who} inside today if you can. The air is ${category}, and no window today looks clean. If going out is a must, an N95 helps.`,
    petNow: (pet: string) => `Yes, now is a good time for ${pet === "my dog" ? "your dog" : pet}. Keep it easy.`,
    petLater: (pet: string, when: string, day: string) => `Not right now. Give ${pet === "my dog" ? "your dog" : pet} a short walk ${when} ${day}, and skip the long run.`,
    petShort: (pet: string) => `Keep it very short for ${pet === "my dog" ? "your dog" : pet}. I can't see a clean window right now.`,
    windowsNow: (when: string) => `Open them now, while it's your cleanest window (${when}). Close them again afterwards.`,
    windowsLater: (when: string, day: string) => `Keep them shut for now. Open them ${when} ${day} to air the house, then close them.`,
    windowsShut: "Keep them shut as much as you can. I can't see a clean window coming up.",
    tonight: (worst: string | null) => `${worst ? `The forecast's worst stretch in the next 24 hours is ${worst}. ` : ""}Festival nights are usually worst after 8 PM, so get everyone inside before then and keep the windows shut.`,
  },
  forecastDay: (tomorrow: boolean) => `${tomorrow ? "Tomorrow" : "Today"}, 9 AM–8 PM`,
  forecastBest: {
    hero: (when: string) => `Go Time ${when}`,
    plain: (when: string) => `Best ${when}`,
  },
  footprintHead: pair("Your footprint · this month (kg CO₂)", "Your footprint this month, kg CO₂"),
  tipSave: (kg: string, inr: number) =>
    `Saves ${kg} kg CO₂${inr >= 1 ? ` and ₹${Math.round(inr)}` : inr <= -1 ? `, costs about ₹${Math.round(-inr)} more` : ""}`,
  tipAccept: pair("Accept as today's mission", "Make it today's tip"),
  tipDone: pair("Mission accepted!", "Added to today"),
  tipFailed: "Couldn't save that. Check your connection and try again.",
  healthNote: "EDITH isn't a doctor. For breathing trouble or chest pain, get medical help.",
  typedFallback: "I can't answer that one right now, but the suggested questions always work, using your live numbers.",
};
