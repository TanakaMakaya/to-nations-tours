/** Fallbacks used only when Site Settings has no value yet. Safe to import anywhere. */
export const CONTACT_DEFAULTS = {
  email: "info@tonationstours.com",
  phone: "+27 65 166 5033",
  address: "60 Meppen Rd\nGermiston, 1401\nGauteng, South Africa",
};

export function digitsOnly(value: string, keepPlus = false): string {
  return value.replace(keepPlus ? /[^\d+]/g : /\D/g, "");
}
