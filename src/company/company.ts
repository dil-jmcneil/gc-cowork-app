export type CompanyId = "coursera" | "vox";

export type Company = {
  id: CompanyId;
  /** Short name used in prose. */
  name: string;
  possessive: string;
  legalName: string;
  isPublic: boolean;
  ticker?: string;
  hq: string;
  sector: string;
  products: string[];
  /** The domain the story's people use (the demo cast's email). */
  domain: string;
  /** Onboarding's guess at the email domain, for the GC to confirm. None when there's nothing to go on. */
  domainGuess?: string;
  logo: string;
  /** How the company falls under the EU AI Act's transparency rules. */
  ai: { role: "provider" | "deployer"; article: string; use: string };
};

export const COMPANIES: Record<CompanyId, Company> = {
  coursera: {
    id: "coursera",
    name: "Coursera",
    possessive: "Coursera's",
    legalName: "Coursera, Inc.",
    isPublic: true,
    ticker: "NYSE: COUR",
    hq: "2440 W El Camino Real, Mountain View, CA",
    sector: "Education technology",
    products: ["Coursera Plus", "Coursera for Business", "Online degrees"],
    domain: "coursera.org",
    domainGuess: "coursera.org",
    logo: "/company-coursera.svg",
    ai: {
      role: "provider",
      article: "Article 50(2)",
      use: "Coursera uses AI to translate and dub courses and to power its AI learning assistant.",
    },
  },
  vox: {
    id: "vox",
    name: "Vox Media",
    possessive: "Vox Media's",
    legalName: "Vox Media, LLC",
    isPublic: false,
    hq: "New York, NY",
    sector: "Digital media and publishing",
    products: ["The Verge", "Vox", "New York Magazine", "Eater"],
    domain: "voxmedia.com",
    logo: "/company-vox.svg",
    ai: {
      role: "deployer",
      article: "Article 50(4)",
      use: "Vox Media publishes AI-assisted text to inform the public.",
    },
  },
};

export const COMPANY_STORAGE_KEY = "gc-cowork-company";

/** The saved company, or Coursera when nothing valid is stored. */
export function readCompanyId(storage?: Pick<Storage, "getItem">): CompanyId {
  try {
    // Reading window.localStorage can itself throw when storage is blocked.
    const store = storage ?? (typeof window === "undefined" ? undefined : window.localStorage);
    const saved = store?.getItem(COMPANY_STORAGE_KEY);
    if (saved && Object.prototype.hasOwnProperty.call(COMPANIES, saved)) return saved as CompanyId;
  } catch {
    /* privacy mode or blocked storage */
  }
  return "coursera";
}

/** The active company, fixed at module load. Switching reloads the page. */
export const COMPANY: Company = COMPANIES[readCompanyId()];

/** Save the company, then reload at `path` so every story string picks it up. */
export function switchCompany(id: CompanyId, path?: string): void {
  try {
    window.localStorage.setItem(COMPANY_STORAGE_KEY, id);
  } catch {
    /* ignore quota or privacy errors */
  }
  window.location.assign(path ?? "/");
}

export function companyEmail(local: string): string {
  return `${local}@${COMPANY.domain}`;
}
