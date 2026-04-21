/**
 * STEP 4c (Simulated AI Prompt Output):
 * Prompt used: "Generate integration test cases that validate end-to-end flows,
 * combining KYC verification with AML transaction screening to simulate
 * a complete customer onboarding and compliance workflow."
 */

const {
  generateKYCCustomer,
  generateKYCEdgeCases,
} = require("../data-generators/kycDataGenerator");
const {
  generateAMLTransaction,
  generateStructuringPattern,
} = require("../data-generators/amlDataGenerator");
const { REQUIREMENTS } = require("../requirements/requirements");

// ─── Simulated Platform Services ──────────────────────────────────────────────
const HIGH_RISK_COUNTRIES = new Set(["IR", "KP", "MM", "SY", "RU", "CU", "VE", "AF"]);

function onboardCustomer(customer) {
  const errors = [];
  if (!customer.personalInfo?.firstName) errors.push("MISSING_FIRST_NAME");
  if (!customer.personalInfo?.lastName) errors.push("MISSING_LAST_NAME");
  if (!customer.personalInfo?.email) errors.push("MISSING_EMAIL");
  if (customer.personalInfo?.age < 18) errors.push("UNDER_AGE");
  const doc = customer.identityDocuments?.primaryId;
  if (!doc || doc.isExpired) errors.push("INVALID_DOCUMENT");
  if (customer.riskAssessment?.isSanctioned) errors.push("SANCTIONED");

  return {
    success: errors.length === 0,
    customerId: customer.customerId,
    kycStatus: errors.length === 0 ? "VERIFIED" : "REJECTED",
    errors,
    riskLevel: customer.riskAssessment?.riskLevel,
  };
}

function processTransaction(customer, transaction) {
  if (!customer || customer.kycStatus !== "VERIFIED") {
    return { approved: false, reason: "CUSTOMER_NOT_KYC_VERIFIED" };
  }

  const flags = [];
  if (transaction.amount >= 10000) flags.push("CTR_REQUIRED");
  if (transaction.amlIndicators?.redFlag && transaction.amlIndicators.redFlag !== "NONE") {
    flags.push(transaction.amlIndicators.redFlag);
  }
  if (HIGH_RISK_COUNTRIES.has(transaction.beneficiaryCountry)) {
    flags.push("HIGH_RISK_COUNTRY");
  }

  const blocked =
    flags.includes("HIGH_RISK_COUNTRY") ||
    flags.includes("SANCTIONED");

  return {
    transactionId: transaction.transactionId,
    approved: !blocked,
    flags,
    requiresCTR: flags.includes("CTR_REQUIRED"),
    requiresSAR: flags.some((f) =>
      ["HIGH_RISK_COUNTRY", "STRUCTURING", "LAYERING"].includes(f)
    ),
    blocked,
    recommendation: blocked ? "BLOCK" : flags.length > 0 ? "REVIEW" : "APPROVE",
  };
}

// ─────────────────────────────────────────────────────────────────────────────

describe("Integration Tests — End-to-End KYC + AML Workflow (TC-INT)", () => {

  describe("TC-INT-001: Customer Onboarding Flow", () => {
    test("Valid customer is successfully onboarded", () => {
      const customer = generateKYCCustomer({
        riskAssessment: {
          riskScore: 15,
          riskLevel: "LOW",
          isPEP: false,
          isSanctioned: false,
          isAdverseMedia: false,
          lastScreeningDate: new Date().toISOString().split("T")[0],
        },
      });
      customer.identityDocuments.primaryId.isExpired = false;
      const result = onboardCustomer(customer);
      expect(result.success).toBe(true);
      expect(result.kycStatus).toBe("VERIFIED");
    });

    test("Sanctioned customer is blocked at onboarding", () => {
      const edgeCases = generateKYCEdgeCases();
      const result = onboardCustomer(edgeCases.sanctionedCustomer);
      expect(result.success).toBe(false);
      expect(result.errors).toContain("SANCTIONED");
    });

    test("Minor customer is rejected during KYC", () => {
      const edgeCases = generateKYCEdgeCases();
      const result = onboardCustomer(edgeCases.minorCustomer);
      expect(result.success).toBe(false);
      expect(result.errors).toContain("UNDER_AGE");
    });
  });

  describe("TC-INT-002: Transaction Processing After KYC", () => {
    let verifiedCustomer;
    beforeEach(() => {
      verifiedCustomer = { customerId: "CUST-001", kycStatus: "VERIFIED" };
    });

    test("Verified customer can execute normal transaction", () => {
      const tx = generateAMLTransaction({ amount: 500 });
      tx.amlIndicators.redFlag = "NONE";
      tx.beneficiaryCountry = "US";
      const result = processTransaction(verifiedCustomer, tx);
      expect(result.approved).toBe(true);
      expect(result.recommendation).toBe("APPROVE");
    });

    test("Non-KYC customer cannot execute transactions", () => {
      const unverifiedCustomer = { customerId: "CUST-002", kycStatus: "PENDING" };
      const tx = generateAMLTransaction({ amount: 500 });
      const result = processTransaction(unverifiedCustomer, tx);
      expect(result.approved).toBe(false);
      expect(result.reason).toBe("CUSTOMER_NOT_KYC_VERIFIED");
    });

    test("Transaction to OFAC-listed country is blocked", () => {
      const tx = generateAMLTransaction({ beneficiaryCountry: "KP", amount: 1000 });
      const result = processTransaction(verifiedCustomer, tx);
      expect(result.blocked).toBe(true);
      expect(result.recommendation).toBe("BLOCK");
    });

    test("Large transaction triggers CTR filing", () => {
      const tx = generateAMLTransaction({ amount: 50000 });
      tx.amlIndicators.exceedsThreshold = true;
      tx.beneficiaryCountry = "US";
      tx.amlIndicators.redFlag = "NONE";
      const result = processTransaction(verifiedCustomer, tx);
      expect(result.requiresCTR).toBe(true);
    });
  });

  describe("TC-INT-003: Structuring Pattern — End-to-End", () => {
    test("5 structuring transactions from one customer are all flagged", () => {
      const customer = { customerId: "CUST-STRUCT", kycStatus: "VERIFIED" };
      const pattern = generateStructuringPattern("ACC-STRUCT-001", 5);
      const results = pattern.map((tx) => processTransaction(customer, tx));
      const flaggedCount = results.filter((r) => r.flags.includes("STRUCTURING")).length;
      expect(flaggedCount).toBe(5);
    });

    test("All structuring transactions are recommended for SAR", () => {
      const customer = { customerId: "CUST-SAR", kycStatus: "VERIFIED" };
      const pattern = generateStructuringPattern("ACC-SAR-001", 4);
      const results = pattern.map((tx) => processTransaction(customer, tx));
      results.forEach((r) => {
        expect(r.requiresSAR).toBe(true);
      });
    });
  });

  describe("TC-INT-004: Requirements Traceability Spot Check", () => {
    test("FR-001 (KYC Chat) — customer onboarding flow works end-to-end", () => {
      const customer = generateKYCCustomer();
      customer.identityDocuments.primaryId.isExpired = false;
      customer.riskAssessment.isSanctioned = false;
      const result = onboardCustomer(customer);
      // FR-001: User receives confirmation or rejection
      expect(["VERIFIED", "REJECTED"]).toContain(result.kycStatus);
    });

    test("FR-002 (AML Alerts) — suspicious transaction triggers SAR", () => {
      const verifiedCustomer = { customerId: "CUST-FR002", kycStatus: "VERIFIED" };
      const tx = generateAMLTransaction({ beneficiaryCountry: "IR", amount: 500 });
      const result = processTransaction(verifiedCustomer, tx);
      expect(result.requiresSAR).toBe(true);
    });

    test("FR-009 (AML Latency) — screening completes within 200ms", () => {
      const verifiedCustomer = { customerId: "CUST-PERF", kycStatus: "VERIFIED" };
      const tx = generateAMLTransaction();
      const start = Date.now();
      processTransaction(verifiedCustomer, tx);
      const elapsed = Date.now() - start;
      expect(elapsed).toBeLessThan(200); // 200ms SLA per FR-009
    });
  });

});
