/**
 * STEP 3 (Simulated AI Prompt Output):
 * Prompt used: "Using JavaScript and @faker-js/faker, generate synthetic data
 * for AML (Anti-Money Laundering) scenarios, including transaction records,
 * structuring patterns, layering schemes, and suspicious entity networks."
 *
 * AI output was iteratively refined through follow-up prompts to add
 * structuring detection logic, smurfing patterns, and red-flag indicators.
 */

const { faker } = require("@faker-js/faker");

const AML_RED_FLAGS = [
  "STRUCTURING",        // Breaking large transactions into smaller ones
  "RAPID_MOVEMENT",     // Funds moved immediately after deposit
  "ROUND_AMOUNTS",      // Consistently round dollar amounts
  "LAYERING",           // Multiple hops through accounts
  "SMURFING",           // Multiple people depositing for same beneficiary
  "SHELL_COMPANY",      // Transactions involve known shell company jurisdictions
  "HIGH_RISK_COUNTRY",  // Counterparty from FATF high-risk jurisdiction
  "CASH_INTENSIVE",     // Unusual cash deposit patterns
  "NONE",
];

const HIGH_RISK_COUNTRIES = ["IR", "KP", "MM", "SY", "RU", "CU", "VE", "AF"];
const HIGH_RISK_JURISDICTIONS = ["Cayman Islands", "British Virgin Islands", "Panama", "Seychelles"];

/**
 * Generates a single AML transaction record.
 * @param {object} overrides - Optional field overrides
 * @returns {object} A synthetic AML transaction
 */
function generateAMLTransaction(overrides = {}) {
  const amount = faker.number.float({ min: 100, max: 250000, fractionDigits: 2 });
  const counterpartyCountry = faker.helpers.weightedArrayElement([
    { weight: 85, value: faker.location.countryCode("alpha-2") },
    { weight: 15, value: faker.helpers.arrayElement(HIGH_RISK_COUNTRIES) },
  ]);
  const redFlag = faker.helpers.arrayElement(AML_RED_FLAGS);

  return {
    transactionId: faker.string.uuid(),
    timestamp: faker.date.recent({ days: 90 }).toISOString(),
    amount,
    currency: faker.helpers.arrayElement(["USD", "EUR", "GBP", "CHF"]),
    transactionType: faker.helpers.arrayElement([
      "WIRE_TRANSFER",
      "ACH",
      "CASH_DEPOSIT",
      "CHECK_DEPOSIT",
      "CRYPTOCURRENCY_EXCHANGE",
      "INTERNATIONAL_WIRE",
    ]),
    // Originator
    originatorAccountId: faker.finance.accountNumber(),
    originatorName: faker.person.fullName(),
    originatorCountry: faker.location.countryCode("alpha-2"),
    originatorBankBIC: faker.finance.bic(),
    // Beneficiary
    beneficiaryAccountId: faker.finance.accountNumber(),
    beneficiaryName: faker.person.fullName(),
    beneficiaryCountry: counterpartyCountry,
    beneficiaryBankBIC: faker.finance.bic(),
    // AML Risk Indicators
    amlIndicators: {
      exceedsThreshold: amount > 10000,
      nearThreshold: amount >= 9000 && amount < 10000,  // Structuring indicator
      redFlag,
      isHighRiskCountry: HIGH_RISK_COUNTRIES.includes(counterpartyCountry),
      requiresCTR: amount >= 10000,   // Currency Transaction Report
      requiresSAR: redFlag !== "NONE" || HIGH_RISK_COUNTRIES.includes(counterpartyCountry),
      riskScore: faker.number.int({ min: 0, max: 100 }),
    },
    processingStatus: faker.helpers.arrayElement([
      "CLEARED",
      "PENDING_REVIEW",
      "BLOCKED",
      "FLAGGED_FOR_SAR",
    ]),
    ...overrides,
  };
}

/**
 * Generates a structuring pattern — multiple transactions just below $10,000.
 * This is a classic AML red flag (Smurfing).
 * @param {string} accountId - Account performing the structuring
 * @param {number} count - Number of structured transactions to generate
 * @returns {Array<object>} Array of structuring transactions
 */
function generateStructuringPattern(accountId, count = 5) {
  const beneficiaryAccountId = faker.finance.accountNumber();
  const baseDate = new Date();

  return Array.from({ length: count }, (_, i) => {
    const offsetHours = faker.number.int({ min: 1, max: 8 });
    const txDate = new Date(baseDate);
    txDate.setHours(txDate.getHours() - i * offsetHours);

    return generateAMLTransaction({
      originatorAccountId: accountId,
      beneficiaryAccountId,            // Same beneficiary — structuring indicator
      amount: faker.number.float({ min: 8500, max: 9999, fractionDigits: 2 }),
      timestamp: txDate.toISOString(),
      amlIndicators: {
        exceedsThreshold: false,
        nearThreshold: true,
        redFlag: "STRUCTURING",
        isHighRiskCountry: false,
        requiresCTR: false,
        requiresSAR: true,             // Structuring always warrants SAR
        riskScore: faker.number.int({ min: 70, max: 100 }),
      },
      processingStatus: "FLAGGED_FOR_SAR",
    });
  });
}

/**
 * Generates a layering scheme — funds hop through multiple accounts rapidly.
 * @param {number} hops - Number of intermediate accounts
 * @returns {Array<object>} Chain of transactions forming layering scheme
 */
function generateLayeringScheme(hops = 4) {
  const accounts = Array.from({ length: hops + 1 }, () => faker.finance.accountNumber());
  const baseAmount = faker.number.float({ min: 50000, max: 500000, fractionDigits: 2 });

  return accounts.slice(0, -1).map((account, i) => {
    const txDate = new Date();
    txDate.setMinutes(txDate.getMinutes() - i * 10); // 10 min between hops

    return generateAMLTransaction({
      originatorAccountId: account,
      beneficiaryAccountId: accounts[i + 1],
      amount: baseAmount * (1 - i * 0.02),  // Slightly reduced to hide pattern
      timestamp: txDate.toISOString(),
      amlIndicators: {
        exceedsThreshold: true,
        nearThreshold: false,
        redFlag: "LAYERING",
        isHighRiskCountry: i === hops - 1,  // Last hop is high-risk country
        requiresCTR: true,
        requiresSAR: true,
        riskScore: 90 + i,
      },
      processingStatus: "FLAGGED_FOR_SAR",
    });
  });
}

/**
 * Generates a batch of random AML transactions.
 * @param {number} count
 * @returns {Array<object>}
 */
function generateAMLDataset(count = 20) {
  return Array.from({ length: count }, () => generateAMLTransaction());
}

/**
 * Generates a full suite of AML test scenarios.
 */
function generateAMLScenarios() {
  const smurf1 = faker.finance.accountNumber();
  return {
    normalTransaction: generateAMLTransaction({
      amount: 500,
      amlIndicators: {
        exceedsThreshold: false,
        nearThreshold: false,
        redFlag: "NONE",
        isHighRiskCountry: false,
        requiresCTR: false,
        requiresSAR: false,
        riskScore: 5,
      },
      processingStatus: "CLEARED",
    }),
    largeTransaction: generateAMLTransaction({
      amount: 75000,
      amlIndicators: {
        exceedsThreshold: true,
        nearThreshold: false,
        redFlag: "NONE",
        isHighRiskCountry: false,
        requiresCTR: true,
        requiresSAR: false,
        riskScore: 40,
      },
    }),
    structuringPattern: generateStructuringPattern(smurf1, 4),
    layeringScheme: generateLayeringScheme(5),
    highRiskCountryWire: generateAMLTransaction({
      beneficiaryCountry: "KP",  // North Korea — FATF blacklisted
      transactionType: "INTERNATIONAL_WIRE",
      amlIndicators: {
        exceedsThreshold: false,
        nearThreshold: false,
        redFlag: "HIGH_RISK_COUNTRY",
        isHighRiskCountry: true,
        requiresCTR: false,
        requiresSAR: true,
        riskScore: 98,
      },
      processingStatus: "BLOCKED",
    }),
  };
}

module.exports = {
  generateAMLTransaction,
  generateAMLDataset,
  generateStructuringPattern,
  generateLayeringScheme,
  generateAMLScenarios,
};
