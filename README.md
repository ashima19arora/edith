<p align="center">
  <img src="public/brand/edith-wordmark.png" alt="EDITH" width="420">
</p>

<h3 align="center">Your friendly neighbourhood air defender</h3>

<p align="center">
  <b>Environmental Defence &amp; Impact Tracking Hero</b><br>
  Live air quality and a personal carbon footprint in one app, built around Indian homes, routines and rupees.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/focus-clean%20air%20%26%20climate-brightgreen" alt="Focus: clean air and climate">
  <img src="https://img.shields.io/badge/air%20scale-CPCB%20India-orange" alt="Air scale: CPCB India">
  <img src="https://img.shields.io/badge/license-MIT-lightgrey" alt="License: MIT">
</p>

<p align="center">
  <a href="https://edith-navy.vercel.app"><b>Try it live</b></a>
  &nbsp;&nbsp;&nbsp;
  <a href="https://edith-navy.vercel.app/app/sample"><b>See it with sample data</b></a>
</p>

## The problem

*Every city has a danger in its air. Apps tell you how bad it is. None tell you what to do about it.*

Air pollution takes about **8 years** off a Delhi resident's life ([AQLI 2025, University of Chicago](https://aqli.epic.uchicago.edu/)).

Delhi checks the AQI every day. The number never says what to do next.

- **An AQI is a score, not a plan.** "340" doesn't tell you whether Dadi's morning walk is safe, or when the air clears enough to step out.
- **Carbon calculators weren't made for India.** Foreign units, foreign averages, and advice like "install rooftop solar" when you live in a rented flat.
- **A total changes nothing.** Knowing you emit 2 tonnes a year doesn't tell you which one habit to change first, or what you'd save.
- **Air apps and carbon apps never meet.** One shows what you breathe, the other what you emit, and nothing connects the two.

## What EDITH tracks

The air damages your health. Your lifestyle damages the air.<br>
EDITH tracks both and shows you the first change worth making.

| Damage taken | Damage dealt |
| --- | --- |
| Live AQI on India's own CPCB scale | Your carbon footprint, from a 30-second daily check-in |
| Today's damage to your lungs, as cigarettes' worth of smoke and five Lung Health hearts | Your electricity bill decoded, checked against the DERC tariff, and planned around the subsidy limits |
| A safe window for your walk, so it does your lungs good instead of harm | The biggest part of your footprint, named: your commute, your AC or your food |
| Tips timed to your commute, workout and family, from the hourly forecast | Cuts that fit your life, in kg CO2 and rupees |
| Alerts for parents, children and pets, and the air wherever you travel | Where your electricity goes, appliance by appliance, and one shared footprint for the household |

### AQI and carbon, in brief

**AQI: what the air does to you.** The Air Quality Index turns a mix of pollutants into one score. EDITH uses India's official scale from CPCB (Central Pollution Control Board):

| AQI | 0–50 | 51–100 | 101–200 | 201–300 | 301–400 | 401–500 |
| --- | --- | --- | --- | --- | --- | --- |
| **Category** | Good | Satisfactory | Moderate | Poor | Very Poor | Severe |

Each pollutant is averaged over time and turned into its own sub-index; the AQI is the **highest** sub-index, not the average, because you're only as safe as your worst pollutant. In Delhi that is usually **PM2.5**, particles fine enough to slip past your nose and throat. Many apps use the US AQI, a different scale, so the same air can get a different number.

**Carbon footprint: what you do to the air.** The CO₂ released because of how you live, from one formula: *what you did × its emission factor = kg of CO₂*. CO₂ stays in the atmosphere for centuries and traps heat, so every kg adds to the warming.

**Different problems, the same fires.** CO₂ is not part of the AQI: it isn't toxic at outdoor levels. But they often share a source: burning petrol, coal or LPG makes both local pollution and CO₂. Take the Metro instead of a bike and you cut your footprint *and* the smog in your own city. Most apps handle one side; EDITH puts both in one place.

## Features

**One sentence before any chart.** Most air apps open with a wall of numbers, graphs and tables. EDITH opens by telling you what to do today, in one line, and keeps the detail a tap away for when you want it.

**Comic book or calm: you choose.** Fight smog as a superhero in a comic-book city, or keep it clean and minimal. Switch any time.

<p align="center">
  <img src="public/landing/readme-styles.jpg" width="100%" alt="Home in Hero mode, Home in Plain mode, and the Pick your style screen">
</p>

<p align="center">
  <img src="public/landing/readme-features.jpg" width="100%" alt="Six features: know when to step out, a 30-second check-in, your biggest source, daily streaks, your whole family, and ask EDITH">
</p>

**Your bill, decoded.** Snap your electricity bill and EDITH reads every charge, explains it in a line, and checks it against the DERC tariff. It then tells you where this month is heading: *"If you keep going like this, you'll use ~240 units, a bill of about ₹185. That's 40 over the 200 free-units limit, which costs ~₹185 more."* One bill updates the footprint for the whole household.

**A forecast trained on Indian stations.** Global air-quality forecasts work on a coarse grid and miss local patterns: Delhi's winter smog, Kolkata's evenings, Diwali night. EDITH corrects Open-Meteo's PM2.5 forecast with a LightGBM model trained on 48 CPCB ground stations in eight cities (Delhi, Mumbai, Kolkata, Chennai, Bengaluru, Hyderabad, Ahmedabad, Lucknow), recent readings and weather. On the six months held back for testing, its error is **54.5% lower** than the standard forecast, and **52% lower on the hours the app actually shows**. Near those cities the Smog Forecast says so; everywhere else EDITH uses the standard forecast. Method, figures and limitations: [`ml/RESULTS.md`](ml/RESULTS.md).

**Tips that know your day.** Instead of "keep windows shut", EDITH combines your commute, workout, family and pets with the hourly forecast: *"Your 9 am metro ride tomorrow hits AQI ~320. Leaving at 7 am cuts your exposure by ~53%."* Every figure comes from EDITH's own maths; Gemini only rewords the sentence, and a reworded line is dropped if any number changes.

**Home stays home when you travel.** Your home drives the commute, footprint and bill. With your permission, the air screens follow where you are, and that spot stays on your device.

**Built for India, not adapted for it.** CPCB's AQI scale, India's own grid emission factor, Delhi Metro fares, LPG cylinders, autos and two-wheelers, dal and paneer. EDITH never suggests something that doesn't fit your life, so every tip is one you could actually follow tomorrow.

## How the numbers work

**Footprint = what you did × its emission factor.** Air quality uses CPCB's method on [Open-Meteo](https://open-meteo.com/en/docs/air-quality-api) data, with the next 24 hours corrected by EDITH's own model near the eight cities it was trained on.

| | | |
| --- | --- | --- |
| Electricity | 0.727 kg CO2 per unit | CEA Baseline Database v20.0 |
| AQI | CPCB National AQI bands | [CPCB, via IES](https://ies.gov.in/arthapedia/concept/national-air-quality-index) |
| Cigarettes | 22 µg/m³ PM2.5 for a day ≈ 1 cigarette | Berkeley Earth |
| Food | About 0.6 kg a day vegetarian, 1 kg non-veg | Pathak et al. 2010 |
| Domestic flights | 0.121 kg CO2 per passenger-km | [India GHG Program](https://indiaghgp.org/sites/default/files/AIR%20Transport%20Emission.pdf) |
| Bus and car in Delhi | 29 g per passenger-km, 144 g per car-km | [TERI](https://teriin.org/sites/default/transport/Per_passenger_emission_in_Delhi_Different_Modes.pdf) |
| Parcel delivery | 285 g CO2 per delivery in India | [Stand.earth](https://stand.earth/wp-content/uploads/2022/07/SRG_Last_Mile-FINAL.pdf) |
| Electricity tariff | Slabs, fixed charges, 8% and 7% surcharges | [DERC tariff schedule FY 2021-22](https://www.bsesdelhi.com/documents/55701/92678/Tariff_Schedule_for_FY_2021_22.pdf/e862f0b1-cbfe-2f63-84b1-e478c5021a0e?t=1633426006962), still in force |
| Electricity tax | 5% on energy charges and their surcharges | [BSES Citizen's Charter](https://www.bsesdelhi.com/documents/55701/92585/citizens-charter.pdf) |
| Delhi subsidy | Whole bill up to 200 units, up to ₹800 up to 400, opt-in | [Power Department, GNCTD](https://solar.delhi.gov.in/public/assets/solar/for-more-information.pdf), [BSES](https://www.bsesdelhi.com/web/brpl/faq) |
| AC temperature | About 6% less electricity per °C warmer | [Ministry of Power](https://pib.gov.in/PressReleasePage.aspx?PRID=1598508) |

These are estimates to help you plan, not measurements or medical advice. Some factors, such as the Metro, international flights and big purchases, are my own working estimates. All of them are labelled in [`lib/factors.ts`](lib/factors.ts); the tariff is in [`config/tariff-delhi.ts`](config/tariff-delhi.ts) and the routine assumptions behind tips in [`config/routine.ts`](config/routine.ts).

## Next up

EDITH's next steps focus on two things: replacing estimates with real measurements, and making the daily habit take even less effort.

- **Indoor air sensor.** A home-built ESP32 with a PM2.5 sensor costs about ₹2,000–3,000 and shows real indoor air and how much your purifier helps, without depending on any purifier brand's app.
- **Smart plugs for the AC.** Plugs with energy monitoring give real kWh for the biggest appliance, which replaces the AC-hours estimate.
- **Voice check-in.** Say "veg all day, Metro both ways, one Swiggy order" and EDITH fills in the steps.
- **Daily reminder.** A phone notification when your air turns bad or check-in is due, through the installable app.
- **Home-screen widget.** Today's AQI and Go Time without opening the app. This needs a native app.

## Tech stack

<p align="center">
  <img src="https://img.shields.io/badge/Next.js-000000?style=for-the-badge&logo=nextdotjs&logoColor=white" alt="Next.js">
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript">
  <img src="https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS">
  <img src="https://img.shields.io/badge/Supabase-3FCF8E?style=for-the-badge&logo=supabase&logoColor=white" alt="Supabase">
  <img src="https://img.shields.io/badge/Google_Gemini-8E75B2?style=for-the-badge&logo=googlegemini&logoColor=white" alt="Google Gemini">
  <img src="https://img.shields.io/badge/Open--Meteo-0E7490?style=for-the-badge" alt="Open-Meteo">
  <img src="https://img.shields.io/badge/Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white" alt="Vercel">
  <img src="https://img.shields.io/badge/Vitest-6E9F18?style=for-the-badge&logo=vitest&logoColor=white" alt="Vitest">
  <img src="https://img.shields.io/badge/Python-3776AB?style=for-the-badge&logo=python&logoColor=white" alt="Python">
  <img src="https://img.shields.io/badge/LightGBM-2E7D32?style=for-the-badge" alt="LightGBM">
</p>

## Get started

**Try it now:** [edith-navy.vercel.app](https://edith-navy.vercel.app). Choose **Try without an account** and you're in, with no sign-up. To install it, use **Add to Home Screen** in your phone's browser.

**See six months of history:** open [the sample data link](https://edith-navy.vercel.app/app/sample) to see the heat map, ranks and footprint trend filled in. The history is made up and labelled on every screen, stays only in your browser, and goes away when you press **Exit**.

**Run it yourself** (Node.js 20 or newer):

```bash
git clone https://github.com/ashima19arora/edith.git
cd edith
npm install
npm run dev
```

Then open http://localhost:3000. Guest mode needs no keys. For Google sign-in and Family, copy `.env.example` to `.env.local`, add your Supabase keys, and run the files in [`supabase/migrations`](supabase/migrations) in the Supabase SQL editor, in order.

<br>

<p align="center">
  <i>With great air comes great responsibility.</i><br>
  Built with ❤️ for India
</p>
