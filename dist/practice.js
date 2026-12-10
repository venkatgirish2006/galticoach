const GaltiPractice = [
  { id: "open-brackets", title: "Opening brackets", equation: "3(x + 4) = 21", topic: "Distribution" },
  { id: "two-operations", title: "Two operations", equation: "2x + 5 = 17", topic: "Inverse operations" },
  { id: "negative-factor", title: "A negative multiplier", equation: "-2(x - 3) = 14", topic: "Negative numbers" },
  { id: "both-sides", title: "Variables on both sides", equation: "4x - 7 = 2x + 5", topic: "Collecting terms" },
  { id: "fraction-bar", title: "Under a fraction bar", equation: "(x + 5) / 3 = 4", topic: "Fractions" },
  { id: "decimal", title: "Decimal coefficients", equation: "0.5x + 1.2 = 3.7", topic: "Decimals" },
  { id: "two-brackets", title: "Two sets of brackets", equation: "2(x + 3) = 3(x - 2)", topic: "Distribution" },
  { id: "reversed", title: "Unknown on the right", equation: "9 = 4 - 2x", topic: "Negative fractions" },
  { id: "like-terms", title: "Combining like terms", equation: "3x + 2 - x = 2", topic: "Collecting terms" },
  { id: "two-fractions", title: "Two denominators", equation: "x/2 + x/3 = 10", topic: "Fractions" }
];

if (typeof window !== "undefined") window.GaltiPractice = GaltiPractice;
if (typeof module !== "undefined" && module.exports) module.exports = GaltiPractice;
