// All the wording on the public landing page.

export const LANDING = {
  appHref: "/app",
  githubHref: "https://github.com/ashima19arora/edith",
  name: "EDITH",
  fullName: "Environmental Defence & Impact Tracking Hero",
  tryIt: "Try it now",
  github: "View on GitHub",
  nav: [
    ["#problem", "Problem"],
    ["#tracks", "What it tracks"],
    ["#features", "Features"],
    ["#numbers", "How it works"],
    ["#tech", "Tech stack"],
    ["#next", "Next up"],
  ],
  hero: {
    sticker: "AQI + carbon, one app",
    title: ["You can’t fight what ", "you can’t see."],
    sub: "The air’s damage to you, or yours to the air.",
    intro: ["Say hi to ", "EDITH", ", your very own friendly neighbourhood air defender."],
    tags: ["Live air quality", "Your carbon footprint", "Built for Indian homes and rupees"],
    free: "Free to try. No account needed.",
  },
  stats: [
    { tone: "red", prefix: "~", count: 8, unit: "Years", text: "taken off a Delhi resident’s life by air pollution.", source: "AQLI 2025, UNIVERSITY OF CHICAGO" },
    { tone: "blue", prefix: "", count: 4, unit: "+ Cigarettes", text: "a day. That’s roughly the health risk of breathing Delhi’s air all year.", source: "WORKED OUT FROM BERKELEY EARTH + AQLI 2025" },
    { tone: "yellow", prefix: "", count: 0, unit: "Next steps", text: "Delhi checks the AQI every day. The number never says what to do next.", source: "THE GAP EDITH FILLS" },
  ],
  problem: {
    sticker: "The problem",
    title: ["The danger hides in the air ", "of every city we live in."],
    lead: ["Apps tell you how bad the air is. ", "None tell you what to do about it."],
    points: [
      ["An AQI is a score, not a plan.", "“340” doesn’t tell you whether Dadi’s morning walk is safe, or when the air clears enough to step out."],
      ["Carbon calculators weren’t made for India.", "Foreign units, foreign averages, and advice like “install rooftop solar” when you live in a rented flat."],
      ["A total changes nothing.", "Knowing you emit 2 tonnes a year doesn’t tell you which one habit to change first, or what you’d save."],
      ["Air apps and carbon apps never meet.", "One shows what you breathe, the other what you emit, and nothing connects the two."],
    ],
  },
  tracks: {
    sticker: "What EDITH tracks",
    title: ["The air damages you. ", "Your lifestyle damages the air."],
    lead: "EDITH tracks both, and shows you the first change worth making.",
    taken: {
      title: "Damage taken",
      items: [
        "Live AQI on India’s own CPCB scale",
        "Today’s damage to your lungs, as cigarettes’ worth of smoke and five Lung Health hearts",
        "A safe window for your walk, so it does your lungs good instead of harm",
        "EDITH’s own forecast in eight cities, trained on CPCB stations: 52% more accurate",
        "Tips timed to your commute, workout and family from the hourly forecast",
        "Alerts for parents, children and pets, wherever you travel",
      ],
    },
    dealt: {
      title: "Damage dealt",
      items: [
        "Your carbon footprint, from a 30-second daily check-in",
        "Your electricity bill decoded, checked against the DERC tariff, and planned around the subsidy limits",
        "The biggest part of your footprint, named: your commute, your AC or your food",
        "Cuts that fit your life, in kg CO₂ and rupees",
        "Where your electricity goes, appliance by appliance",
        "One shared footprint for the whole household",
      ],
    },
  },
  // A short primer under "What EDITH tracks": the two ideas, and how they connect.
  explain: [
    {
      title: "AQI: what the air does to you",
      text: "One score for a mix of pollutants, on India’s CPCB scale: 0–50 Good up to 401–500 Severe. It’s set by the worst pollutant, not the average, and in Delhi that’s usually PM2.5, particles fine enough to slip past your nose and throat. Many apps use the US scale, so the same air can get a different number.",
    },
    {
      title: "Carbon footprint: what you do to the air",
      text: "The CO₂ your day adds, from one formula: what you did × its emission factor = kg of CO₂. CO₂ stays in the air for centuries and traps heat, so every kg adds to the warming.",
    },
    {
      title: "Different problems, the same fires",
      text: "CO₂ isn’t part of the AQI: it isn’t toxic outdoors. But burning petrol, coal and LPG makes both. Take the Metro instead of a bike and you cut your footprint and your own city’s smog together.",
    },
  ],
  features: {
    sticker: "Features",
    title: ["One sentence ", "before any chart."],
    lead: "Most air apps open with a wall of numbers, graphs and tables. EDITH opens by telling you what to do today, in one line, and keeps the detail a tap away for when you want it.",
    styles: {
      title: ["Comic book or calm: ", "you choose."],
      text: "Fight smog as a superhero in a comic-book city, or keep it clean and minimal. Switch any time.",
      hero: "Hero mode",
      plain: "Plain mode",
    },
    grid: [
      ["feature-air", "Air Today", "Know when to step out", "A safe window for your walk, the worst hours marked, and tips timed to your own commute and routine. In eight cities the forecast is EDITH’s own, 52% more accurate than the standard one. Travelling? It shows the air where you are."],
      ["feature-checkin", "Daily Check-in", "A 30-second check-in", "Your usual day comes filled in. Change what was different, tap once, done."],
      ["feature-footprint", "Footprint", "Your biggest source", "Your commute, your AC or your food, named, with the first change worth making. Snap your bill to see every charge explained and checked."],
      ["feature-ranks", "Ranks", "Daily streaks", "Streaks, levels and badges, measured only against your own start."],
      ["feature-family", "Family", "Your whole family", "Alerts for Dadi, the kids and the dog, and one shared footprint for the home."],
      ["feature-assistant", "EDITH assistant", "Ask EDITH", "“When should I walk?” or “Is it safe for Dadi?”, answered from today’s data."],
    ],
    india: {
      title: ["Built for India, ", "not adapted for it."],
      text: "CPCB’s AQI scale, India’s own grid emission factor, Delhi Metro fares, LPG cylinders, autos and two-wheelers, dal and paneer. EDITH never suggests something that doesn’t fit your life, so every tip is one you could actually follow tomorrow.",
      chips: ["CPCB AQI", "Delhi Metro fares", "LPG cylinders", "Autos and two-wheelers", "Dal and paneer", "Diwali mode"],
    },
  },
  numbers: {
    sticker: "How the numbers work",
    title: ["How the ", "numbers work"],
    equation: ["What you did", "Its emission factor", "Your footprint"],
    cards: [
      { tone: "red", label: "Electricity", big: "0.727", line: "kg CO₂ per unit", source: "CEA Baseline Database" },
      { tone: "blue", label: "Air quality", big: "CPCB", line: "India’s own AQI bands, on Open-Meteo data", source: "CPCB" },
      { tone: "yellow", label: "Cigarettes", big: "22", line: "µg/m³ of PM2.5 for a day ≈ 1 cigarette", source: "Berkeley Earth" },
      { tone: "green", label: "Food", big: "0.6", line: "kg CO₂ a day vegetarian, 1 kg non-veg", source: "Pathak et al. 2010" },
    ],
    note: "Estimates to help you plan, not measurements or medical advice.",
    techTitle: "Tech stack",
    tech: [
      ["nextdotjs", "#FFFFFF", "Next.js", "One codebase for phone and laptop, installable as an app"],
      ["typescript", "#3178C6", "TypeScript", "Typed end to end"],
      ["tailwindcss", "#06B6D4", "Tailwind CSS", "Both Hero and Plain styles"],
      ["supabase", "#3FCF8E", "Supabase", "Google sign-in and Family"],
      ["googlegemini", "#8E75B2", "Google Gemini", "Reads the bill, words the tips; every figure comes from EDITH’s own maths"],
      ["openmeteo", "#46E6F5", "Open-Meteo", "Live air quality and forecasts"],
      ["vercel", "#FFFFFF", "Vercel", "Hosting"],
      ["vitest", "#6E9F18", "Vitest", "Automated tests for the calculations"],
    ],
  },
  next: {
    sticker: "Next up",
    title: ["From estimates ", "to real readings."],
    lead: "What we’re building next: real sensors in the home, fewer taps every day, and EDITH on your home screen.",
    cards: [
      { tone: "yellow", kind: "Hardware", title: "Indoor air sensor", text: "A home-built ESP32 with a PM2.5 sensor shows the real air inside your home, and how much your purifier actually helps, without depending on any purifier brand's app.", pill: "About ₹2,000–3,000 to build" },
      { tone: "blue", kind: "Hardware", title: "Smart plugs for the AC", text: "Plugs with energy monitoring give real kWh for the biggest appliance at home, replacing the AC-hours estimate.", pill: "Real kWh, no guessing" },
      { tone: "red", kind: "In the app", title: "Voice check-in", text: "Say “veg all day, Metro both ways, one Swiggy order” and EDITH fills in the steps.", pill: "Check-in, hands-free" },
      { tone: "green", kind: "In the app", title: "Daily reminder", text: "A phone notification when your air turns bad or your check-in is due, through the installable app.", pill: "Never miss Go Time" },
      { tone: "orange", kind: "Native app", title: "Home-screen widget", text: "Today’s AQI and Go Time without opening the app. This needs a native app.", pill: "AQI at a glance" },
    ],
  },
  closing: {
    quote: "With great air comes great responsibility.",
    line: "Dodge the smog, and shrink your share of it.",
    note: "Choose “Try without an account” and you’re in. On a phone, tap Install below to add EDITH to your home screen.",
  },
  footer: {
    githubLabel: "github.com/ashima19arora/edith",
    privacy: "Privacy Policy",
    terms: "Terms of Use",
    made: ["Made with", "for India"],
  },
};
