# Background notes: AQI, pollutants and carbon

Source material for the report and pitch deck. The landing page and README carry a short version of this;
the report should use most of it.

## 1. What is AQI?

AQI (Air Quality Index) turns a complicated mix of pollutants into one score, so you don't need to be a
scientist to read it. EDITH uses India's official scale from CPCB (Central Pollution Control Board):

| AQI | Category |
|---|---|
| 0–50 | Good |
| 51–100 | Satisfactory |
| 101–200 | Moderate |
| 201–300 | Poor |
| 301–400 | Very Poor |
| 401–500 | Severe |

**How the score is worked out**

1. Average each pollutant over time.
2. Convert each average into its own score, called a sub-index.
3. The final AQI is the **highest** sub-index, not the average. You're only as safe as your worst pollutant.

**Why EDITH's number can differ from other apps:** many apps use the US AQI, which has a different scale. The
same air can get a different number and label.

## 2. What is in the air?

| Pollutant | What it is |
|---|---|
| PM2.5 | Particles small enough to go deep into the lungs, about 30 times thinner than a hair |
| PM10 | Coarser dust |
| NO₂ | A gas that inflames the airways |
| O₃ (ozone) | Forms at ground level in sunlight |
| CO | Reduces the oxygen your blood carries |
| SO₂ | Irritates the lungs |

**PM2.5 is the main villain** because it's so small that your nose and throat can't filter it out. In Delhi it's
often the pollutant that sets the AQI.

**Why Delhi gets so bad in winter:** cold, still winter air traps pollution near the ground. Add crop burning in
nearby states and Diwali crackers, and it gets worse still. (EDITH's model data shows this clearly: see
`ml/figures/04_diwali_stubble.png`.)

**Why it matters:** the AQLI report from the University of Chicago estimates that pollution takes about 8 years
off a Delhi resident's life. Breathing Delhi's air all day is roughly equivalent to smoking 4+ cigarettes
(worked out from Berkeley Earth's 22 µg/m³ PM2.5 per cigarette and AQLI's data). And air changes hour by hour, so
*when* you go out can matter as much as *whether* you go out.

## 3. What is a carbon footprint?

The amount of CO₂ (a greenhouse gas) released because of how you live: our share of the CO₂ in the air.
Every calculation in EDITH follows one formula:

> What you did × emission factor = kg of CO₂

**Why reduce it?** CO₂ stays in the atmosphere for a very long time and traps heat. The more we add, the warmer
the planet gets, which is what drives global warming and the rise in Earth's temperature.

## 4. AQI and carbon are different problems

This is the most important idea in the project.

| Air quality (AQI) | Carbon footprint |
|---|---|
| What is the air doing to me? | What am I doing to the air? |

* **CO₂ is not part of the AQI.** It isn't toxic at outdoor levels; AQI measures pollutants that harm the lungs.
* **They're linked because they often share a source.** Burning petrol, coal or LPG usually produces both local
  pollution and CO₂.
* So when you cut your footprint, say by taking the Metro instead of a bike, you also cut the pollution that lands
  in your own city's air.
* Apps usually handle one side or the other. EDITH puts both in one place.
