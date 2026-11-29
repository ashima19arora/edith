// Appliance assumptions for the bill plan's cuts (lib/bill.ts). Draws and hours already used by the
// footprint (AC_KW, GEYSER_KWH, HEATER_KW, AC_HOURS_BAND) stay in lib/factors.ts, so both agree.

export const APPLIANCE_CUTS = {
  // Ministry of Power / BEE: "every one degree increase in the temperature setting of AC results in
  // saving of 6% of electricity consumed" (PIB press release; date not checked). https://pib.gov.in/PressReleasePage.aspx?PRID=1598508
  acSavingPerDegree: 0.06,
  // Placeholder: the setting most homes use. EDITH doesn't ask, so the cut is described from this.
  acUsualSetting: 22,
  acSuggestedSetting: 26,
  // Placeholder: one hour less of AC a day.
  acHoursLess: 1,
  // Placeholder: one hour less of the room heater a day.
  heaterHoursLess: 1,
  // Placeholder: minutes behind GEYSER_KWH "long" (1.5 kWh) and "short" (0.5 kWh) in lib/factors.ts.
  geyserLongMinutes: 30,
  geyserShortMinutes: 15,
};

// Air purifiers aren't offered as a cut: in Delhi's smog EDITH never suggests running one less.
