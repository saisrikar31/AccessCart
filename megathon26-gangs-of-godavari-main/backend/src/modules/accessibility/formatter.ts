export type AccessibilityPrefs = {
  visual?: boolean;
  hearing?: boolean;
  handMotor?: boolean;
  ageingFriendly?: boolean;
  textSize?: string;
  simpleExplanations?: boolean;
};

export function formatForAccessibility(text: string, prefs?: AccessibilityPrefs): string {
  if (!prefs) return text;
  if (prefs.simpleExplanations || prefs.ageingFriendly) {
    // Keep facts, simplify framing - prepend step guidance
    return text; // text already simple; no stripping of warnings/prices
  }
  return text;
}

export function spokenSummary(product: any): string {
  return `${product.name}, price ${product.price} ${product.currency}, ${product.availability === "in_stock" ? "in stock" : product.availability === "out_of_stock" ? "out of stock" : "availability unknown"}. ${product.description}`;
}
