/**
 * The 74 GICS industries (level 3), by sector, as revised in March 2023
 * (11 sectors, 25 industry groups, 74 industries). GICS is MSCI's and S&P's;
 * fine for the prototype, but shipping it would need a license.
 */
export const GICS_SECTORS: Record<string, string[]> = {
  Energy: ["Energy Equipment & Services", "Oil, Gas & Consumable Fuels"],
  Materials: ["Chemicals", "Construction Materials", "Containers & Packaging", "Metals & Mining", "Paper & Forest Products"],
  Industrials: [
    "Aerospace & Defense",
    "Building Products",
    "Construction & Engineering",
    "Electrical Equipment",
    "Industrial Conglomerates",
    "Machinery",
    "Trading Companies & Distributors",
    "Commercial Services & Supplies",
    "Professional Services",
    "Air Freight & Logistics",
    "Passenger Airlines",
    "Marine Transportation",
    "Ground Transportation",
    "Transportation Infrastructure",
  ],
  "Consumer Discretionary": [
    "Automobile Components",
    "Automobiles",
    "Household Durables",
    "Leisure Products",
    "Textiles, Apparel & Luxury Goods",
    "Hotels, Restaurants & Leisure",
    "Diversified Consumer Services",
    "Distributors",
    "Broadline Retail",
    "Specialty Retail",
  ],
  "Consumer Staples": [
    "Consumer Staples Distribution & Retail",
    "Beverages",
    "Food Products",
    "Tobacco",
    "Household Products",
    "Personal Care Products",
  ],
  "Health Care": [
    "Health Care Equipment & Supplies",
    "Health Care Providers & Services",
    "Health Care Technology",
    "Biotechnology",
    "Pharmaceuticals",
    "Life Sciences Tools & Services",
  ],
  Financials: [
    "Banks",
    "Financial Services",
    "Consumer Finance",
    "Capital Markets",
    "Mortgage Real Estate Investment Trusts (REITs)",
    "Insurance",
  ],
  "Information Technology": [
    "IT Services",
    "Software",
    "Communications Equipment",
    "Technology Hardware, Storage & Peripherals",
    "Electronic Equipment, Instruments & Components",
    "Semiconductors & Semiconductor Equipment",
  ],
  "Communication Services": [
    "Diversified Telecommunication Services",
    "Wireless Telecommunication Services",
    "Media",
    "Entertainment",
    "Interactive Media & Services",
  ],
  Utilities: [
    "Electric Utilities",
    "Gas Utilities",
    "Multi-Utilities",
    "Water Utilities",
    "Independent Power and Renewable Electricity Producers",
  ],
  "Real Estate": [
    "Diversified REITs",
    "Industrial REITs",
    "Hotel & Resort REITs",
    "Office REITs",
    "Health Care REITs",
    "Residential REITs",
    "Retail REITs",
    "Specialized REITs",
    "Real Estate Management & Development",
  ],
};

/** Every industry, A to Z: the Dropdown has no search or groups, so alphabetical is how you find one. */
export const GICS_INDUSTRIES: string[] = Object.values(GICS_SECTORS)
  .flat()
  .sort((a, b) => a.localeCompare(b));

/** The media and publishing industries: where media regulators (FCC, Ofcom) come in. */
export const MEDIA_INDUSTRIES = ["Media", "Entertainment", "Interactive Media & Services"];
