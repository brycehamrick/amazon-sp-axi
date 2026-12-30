// Official Amazon Selling Partner API marketplaces and regional endpoints.
// Source: https://developer-docs.amazon.com/sp-api/docs/marketplace-ids
//         https://developer-docs.amazon.com/sp-api/docs/sp-api-endpoints

export type SpRegion = "na" | "eu" | "fe";

export interface SpMarketplace {
  id: string;
  countryCode: string;
  name: string;
  domain: string;
  region: SpRegion;
  currency: string;
}

export const SP_REGION_ENDPOINTS: Readonly<Record<SpRegion, { production: string; sandbox: string; awsRegion: string }>> = {
  na: {
    production: "https://sellingpartnerapi-na.amazon.com",
    sandbox: "https://sandbox.sellingpartnerapi-na.amazon.com",
    awsRegion: "us-east-1",
  },
  eu: {
    production: "https://sellingpartnerapi-eu.amazon.com",
    sandbox: "https://sandbox.sellingpartnerapi-eu.amazon.com",
    awsRegion: "eu-west-1",
  },
  fe: {
    production: "https://sellingpartnerapi-fe.amazon.com",
    sandbox: "https://sandbox.sellingpartnerapi-fe.amazon.com",
    awsRegion: "us-west-2",
  },
};

export const SP_MARKETPLACES: readonly SpMarketplace[] = [
  // North America (na)
  { id: "ATVPDKIKX0DER", countryCode: "US", name: "United States", domain: "www.amazon.com", region: "na", currency: "USD" },
  { id: "A2EUQ1WTGCTBG2", countryCode: "CA", name: "Canada", domain: "www.amazon.ca", region: "na", currency: "CAD" },
  { id: "A1AM78C64UM0Y8", countryCode: "MX", name: "Mexico", domain: "www.amazon.com.mx", region: "na", currency: "MXN" },
  { id: "A2Q3Y263D00KWC", countryCode: "BR", name: "Brazil", domain: "www.amazon.com.br", region: "na", currency: "BRL" },
  // Europe (eu)
  { id: "A28R8C7NBKEWEA", countryCode: "IE", name: "Ireland", domain: "www.amazon.ie", region: "eu", currency: "EUR" },
  { id: "A1RKKUPIHCS9HS", countryCode: "ES", name: "Spain", domain: "www.amazon.es", region: "eu", currency: "EUR" },
  { id: "A1F83G8C2ARO7P", countryCode: "GB", name: "United Kingdom", domain: "www.amazon.co.uk", region: "eu", currency: "GBP" },
  { id: "A13V1IB3VIYZZH", countryCode: "FR", name: "France", domain: "www.amazon.fr", region: "eu", currency: "EUR" },
  { id: "AMEN7PMS3EDWL", countryCode: "BE", name: "Belgium", domain: "www.amazon.com.be", region: "eu", currency: "EUR" },
  { id: "A1805IZSGTT6HS", countryCode: "NL", name: "Netherlands", domain: "www.amazon.nl", region: "eu", currency: "EUR" },
  { id: "A1PA6795UKMFR9", countryCode: "DE", name: "Germany", domain: "www.amazon.de", region: "eu", currency: "EUR" },
  { id: "APJ6JRA9NG5V4", countryCode: "IT", name: "Italy", domain: "www.amazon.it", region: "eu", currency: "EUR" },
  { id: "A2NODRKZP88ZB9", countryCode: "SE", name: "Sweden", domain: "www.amazon.se", region: "eu", currency: "SEK" },
  { id: "AE08WJ6YKNBMC", countryCode: "ZA", name: "South Africa", domain: "www.amazon.co.za", region: "eu", currency: "ZAR" },
  { id: "A1C3SOZRARQ6R3", countryCode: "PL", name: "Poland", domain: "www.amazon.pl", region: "eu", currency: "PLN" },
  { id: "ARBP9OOSHTCHU", countryCode: "EG", name: "Egypt", domain: "www.amazon.eg", region: "eu", currency: "EGP" },
  { id: "A33AVAJ2PDY3EV", countryCode: "TR", name: "Turkey", domain: "www.amazon.com.tr", region: "eu", currency: "TRY" },
  { id: "A17E79C6D8DWNP", countryCode: "SA", name: "Saudi Arabia", domain: "www.amazon.sa", region: "eu", currency: "SAR" },
  { id: "A2VIGQ35RCS4UG", countryCode: "AE", name: "United Arab Emirates", domain: "www.amazon.ae", region: "eu", currency: "AED" },
  { id: "A21TJRUUN4KGV", countryCode: "IN", name: "India", domain: "www.amazon.in", region: "eu", currency: "INR" },
  // Far East (fe)
  { id: "A19VAU5U5O7RUS", countryCode: "SG", name: "Singapore", domain: "www.amazon.sg", region: "fe", currency: "SGD" },
  { id: "A39IBJ37TRP1C6", countryCode: "AU", name: "Australia", domain: "www.amazon.com.au", region: "fe", currency: "AUD" },
  { id: "A1VC38T7YXB528", countryCode: "JP", name: "Japan", domain: "www.amazon.co.jp", region: "fe", currency: "JPY" },
];

export const DEFAULT_MARKETPLACE_ID = "ATVPDKIKX0DER";

export function findMarketplace(idOrQuery: string): SpMarketplace | undefined {
  const q = idOrQuery.trim().toLowerCase();
  return SP_MARKETPLACES.find(
    (m) =>
      m.id.toLowerCase() === q ||
      m.countryCode.toLowerCase() === q ||
      m.domain.toLowerCase() === q ||
      m.name.toLowerCase() === q,
  );
}

export function resolveRegionForMarketplace(marketplaceId?: string): SpRegion {
  if (!marketplaceId) return "na";
  return findMarketplace(marketplaceId)?.region ?? "na";
}

export function endpointFor(region: SpRegion, env: "production" | "sandbox"): string {
  return SP_REGION_ENDPOINTS[region][env];
}
