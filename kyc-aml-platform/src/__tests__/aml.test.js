/**
 * STEP 4b (Simulated AI Prompt Output):
 * Prompt used: "Generate comprehensive Jest test cases for AML (Anti-Money
 * Laundering) covering transaction threshold detection, structuring patterns,
 * layering schemes, high-risk country screening, CTR/SAR filing logic,
 * and real-time screening latency requirements."
 */

const {
  generateAMLTransaction,
  generateAMLDataset,
  generateStructuringPattern,
  generateLayeringScheme,
  generateAMLScenarios,
} = require("../data-generators/amlDataGenerator");
const { REQUIREMENTS } = require("../requirements/requirements");

// ─── AML Engine Simulator ─────────────────────────────────────────────────────
const HIGH_RISK_COUNTRIES = new Set(["IR", "KP", "MM", "SY", "RU", "CU", "VE", "AF"]);
const CTR_THRESHOLD = 10000;
const STRUCTURING_WINDOW = 9000;

function screenAMLTransaction(tx) {
  const flags = [];
  let riskScore = tx.amlIndicators?.riskScore ?? 0;

  if (tx.amount >= CTR_THRESHOLD) flags.push("CTR_REQUIRED");
  if (tx.amount >= STRUCTURING_WINDOW && tx.amount < CTR_THRESHOLD) flags.push("NEAR_THRESHOLD");
  if (HIGH_RISK_COUNTRIES.has(tx.beneficiaryCountry)) {
    flags.push("HIGH_RISK_COUNTRY");
    riskScore = Math.min(100, riskScore + 30);
  }
  if (tx.amlIndicators?.redFlag && tx.amlIndicators.redFlag !== "NONE") {
    flags.push(tx.amlIndicators.redFlag);
  }

  const requiresSAR = flags.some((f) =>
    ["HIGH_RISK_COUNTRY", "STRUCTURING", "LAYERING", "SMURFING"].includes(f)
  );
  const blocked = HIGH_RISK_COUNTRIES.has(tx.beneficiaryCountry);

  return {
    transactionId: tx.transactionId,
    flags,
    riskScore,
    requiresCTR: flags.includes("CTR_REQUIRED"),
    requiresSAR,
    blocked,
    recommendation: blocked
      ? "BLOCK"
      : requiresSAR
      ? "FILE_SAR"
      : flags.includes("CTR_REQUIRED")
      ? "FILE_CTR"
      : "CLEAR",
  };
}

function detectStructuring(transactions) {
  if (transactions.length < 2) return false;
  const sameDestination = transactions.every(
    (tx) => tx.beneficiaryAccountId === transactions[0].beneficiaryAccountId
  );
  const allNearThreshold = transactions.every(
    (tx) => tx.amount >= 8000 && tx.amount < 10000
  );
  return sameDestination && allNearThreshold;
}

// ─────────────────────────────────────────────────────────────────────────────

describe("AML Platform — Test Suite (TC-AML)", () => {

  // ── Requirements Coverage ─────────────────────────────────────────────────
  describe("TC-AML-000: Requirements Coverage", () => {
    test("AML performance requirement (FR-009) is defined", () => {
      const amlReq = REQUIREMENTS.find((r) => r.id === "FR-009");
      expect(amlReq).toBeDefined();
      expect(amlReq.title).toContain("AML");
    });

    test("FR-002 defines AML suspicious activity alert requirement", () => {
      const alertReq = REQUIREMENTS.find((r) => r.id === "FR-002");
      expect(alertReq).toBeDefined();
      expect(alertReq.acceptanceCriteria.length).toBeGreaterThanOrEqual(2);
    });
  });

  // ── Data Generation ───────────────────────────────────────────────────────
  describe("TC-AML-001: Synthetic AML Data Generation", () => {
    test("generateAMLTransaction returns complete structure", () => {
      const tx = generateAMLTransaction();
      expect(tx).toHaveProperty("transactionId");
      expect(tx).toHaveProperty("amount");
      expect(tx).toHaveProperty("currency");
      expect(tx).toHaveProperty("transactionType");
      expect(tx).toHaveProperty("originatorAccountId");
      expect(tx).toHaveProperty("beneficiaryAccountId");
      expect(tx).toHaveProperty("amlIndicators");
    });

    test("Transaction IDs are unique across 100 records", () => {
      const dataset = generateAMLDataset(100);
      const ids = dataset.map((tx) => tx.transactionId);
      expect(new Set(ids).size).toBe(100);
    });

    test("Transaction amounts are positive non-zero", () => {
      const dataset = generateAMLDataset(50);
      dataset.forEach((tx) => {
        expect(tx.amount).toBeGreaterThan(0);
      });
    });

    test("exceedsThreshold flag matches amount threshold correctly", () => {
      const dataset = generateAMLDataset(100);
      dataset.forEach((tx) => {
        const expected = tx.amount > 10000;
        expect(tx.amlIndicators.exceedsThreshold).toBe(expected);
      });
    });
  });

  // ── Transaction Threshold Screening ───────────────────────────────────────
  describe("TC-AML-002: Transaction Threshold Detection", () => {
    test("Transaction over $10,000 triggers CTR requirement", () => {
      const tx = generateAMLTransaction({ amount: 15000 });
      tx.amlIndicators.exceedsThreshold = true;
      const result = screenAMLTransaction(tx);
      expect(result.requiresCTR).toBe(true);
      expect(result.flags).toContain("CTR_REQUIRED");
    });

    test("Transaction exactly $10,000 triggers CTR", () => {
      const tx = generateAMLTransaction({ amount: 10000 });
      tx.amlIndicators.exceedsThreshold = true;
      const result = screenAMLTransaction(tx);
      expect(result.requiresCTR).toBe(true);
    });

    test("Transaction under $9,000 does not trigger near-threshold flag", () => {
      const tx = generateAMLTransaction({ amount: 5000 });
      const result = screenAMLTransaction(tx);
      expect(result.flags).not.toContain("NEAR_THRESHOLD");
    });

    test("Transaction between $9,000 and $10,000 triggers NEAR_THRESHOLD flag", () => {
      const tx = generateAMLTransaction({ amount: 9500 });
      const result = screenAMLTransaction(tx);
      expect(result.flags).toContain("NEAR_THRESHOLD");
    });
  });

  // ── Structuring Pattern Detection ─────────────────────────────────────────
  describe("TC-AML-003: Structuring / Smurfing Detection", () => {
    test("Structuring pattern is correctly generated", () => {
      const pattern = generateStructuringPattern("ACC12345", 4);
      expect(pattern).toHaveLength(4);
      pattern.forEach((tx) => {
        expect(tx.amlIndicators.redFlag).toBe("STRUCTURING");
        expect(tx.amlIndicators.requiresSAR).toBe(true);
        expect(tx.amount).toBeGreaterThanOrEqual(8500);
        expect(tx.amount).toBeLessThan(10000);
      });
    });

    test("detectStructuring identifies structuring pattern correctly", () => {
      const pattern = generateStructuringPattern("ACC99999", 5);
      expect(detectStructuring(pattern)).toBe(true);
    });

    test("Unrelated transactions are not flagged as structuring", () => {
      const randomTxs = generateAMLDataset(5);
      // These go to different beneficiaries, should not be structuring
      expect(detectStructuring(randomTxs)).toBe(false);
    });

    test("All structuring transactions are flagged for SAR filing", () => {
      const pattern = generateStructuringPattern("ACCSMRF", 6);
      pattern.forEach((tx) => {
        expect(tx.processingStatus).toBe("FLAGGED_FOR_SAR");
      });
    });
  });

  // ── Layering Scheme Detection ──────────────────────────────────────────────
  describe("TC-AML-004: Layering Scheme Detection", () => {
    test("Layering scheme generates correct number of hops", () => {
      const scheme = generateLayeringScheme(4);
      expect(scheme).toHaveLength(4);
    });

    test("Each hop in layering scheme is flagged as LAYERING", () => {
      const scheme = generateLayeringScheme(3);
      scheme.forEach((tx) => {
        expect(tx.amlIndicators.redFlag).toBe("LAYERING");
      });
    });

    test("Last hop in layering scheme targets high-risk country", () => {
      const scheme = generateLayeringScheme(4);
      const lastHop = scheme[scheme.length - 1];
      expect(lastHop.amlIndicators.isHighRiskCountry).toBe(true);
    });

    test("All layering transactions require SAR filing", () => {
      const scheme = generateLayeringScheme(5);
      scheme.forEach((tx) => {
        expect(tx.amlIndicators.requiresSAR).toBe(true);
      });
    });
  });

  // ── High-Risk Country Screening ───────────────────────────────────────────
  describe("TC-AML-005: High-Risk Country Screening", () => {
    test("Transaction to North Korea (KP) is blocked", () => {
      const tx = generateAMLTransaction({ beneficiaryCountry: "KP" });
      const result = screenAMLTransaction(tx);
      expect(result.blocked).toBe(true);
      expect(result.recommendation).toBe("BLOCK");
    });

    test("Transaction to Iran (IR) triggers SAR", () => {
      const tx = generateAMLTransaction({ beneficiaryCountry: "IR" });
      const result = screenAMLTransaction(tx);
      expect(result.requiresSAR).toBe(true);
      expect(result.flags).toContain("HIGH_RISK_COUNTRY");
    });

    test("Transaction to US does not trigger high-risk flag", () => {
      const tx = generateAMLTransaction({ beneficiaryCountry: "US" });
      tx.amlIndicators.redFlag = "NONE";
      tx.amount = 500;
      const result = screenAMLTransaction(tx);
      expect(result.flags).not.toContain("HIGH_RISK_COUNTRY");
    });
  });

  // ── AML Scenario Suite ────────────────────────────────────────────────────
  describe("TC-AML-006: AML Scenario Coverage", () => {
    let scenarios;
    beforeAll(() => {
      scenarios = generateAMLScenarios();
    });

    test("Normal transaction clears screening", () => {
      const result = screenAMLTransaction(scenarios.normalTransaction);
      expect(result.recommendation).toBe("CLEAR");
    });

    test("Large transaction ($75,000) requires CTR", () => {
      const result = screenAMLTransaction(scenarios.largeTransaction);
      expect(result.requiresCTR).toBe(true);
    });

    test("High-risk country wire is blocked", () => {
      const result = screenAMLTransaction(scenarios.highRiskCountryWire);
      expect(result.blocked).toBe(true);
      expect(result.recommendation).toBe("BLOCK");
    });
  });

});
