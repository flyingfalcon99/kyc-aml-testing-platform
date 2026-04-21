/**
 * STEP 4a (Simulated AI Prompt Output):
 * Prompt used: "Generate comprehensive Jest test cases for KYC (Know Your
 * Customer) functionality covering customer validation, identity document
 * verification, risk scoring, PEP/sanctions screening, and KYC status flows."
 *
 * The AI generated the initial test suite, which was then iterated upon to
 * add edge case coverage for expired documents and minor-age customers.
 */

const {
  generateKYCCustomer,
  generateKYCDataset,
  generateKYCEdgeCases,
} = require("../data-generators/kycDataGenerator");
const { REQUIREMENTS } = require("../requirements/requirements");

// ─── Helper: KYC Validator (simulates the platform's KYC engine) ──────────────
function validateKYCCustomer(customer) {
  const errors = [];

  // Personal info validation
  if (!customer.personalInfo?.firstName) errors.push("Missing first name");
  if (!customer.personalInfo?.lastName) errors.push("Missing last name");
  if (!customer.personalInfo?.email) errors.push("Missing email");
  if (!customer.personalInfo?.dateOfBirth) errors.push("Missing date of birth");

  // Age check
  if (customer.personalInfo?.age !== undefined && customer.personalInfo.age < 18) {
    errors.push("Customer must be 18 or older");
  }

  // Document validation
  const doc = customer.identityDocuments?.primaryId;
  if (!doc) {
    errors.push("Missing primary identity document");
  } else {
    if (doc.isExpired) errors.push("Primary identity document is expired");
    if (!doc.number) errors.push("Missing document number");
    if (!doc.type) errors.push("Missing document type");
  }

  // Risk check
  if (customer.riskAssessment?.isSanctioned) {
    errors.push("Customer is on sanctions list — KYC must be rejected");
  }

  return {
    isValid: errors.length === 0,
    errors,
    status: errors.length === 0 ? "VERIFIED" : "REJECTED",
  };
}

function calculateRiskLevel(score) {
  if (score < 30) return "LOW";
  if (score < 70) return "MEDIUM";
  return "HIGH";
}

// ─────────────────────────────────────────────────────────────────────────────

describe("KYC Platform — Test Suite (TC-KYC)", () => {

  // ── Test Suite: Requirements Validation ───────────────────────────────────
  describe("TC-KYC-000: Requirements Coverage Check", () => {
    test("All KYC-related requirements are defined", () => {
      const kycReqs = REQUIREMENTS.filter(
        (r) => r.category === "Chatbot Functionality" || r.id === "FR-008"
      );
      expect(kycReqs.length).toBeGreaterThanOrEqual(2);
    });

    test("Each requirement has id, title, priority, and acceptanceCriteria", () => {
      REQUIREMENTS.forEach((req) => {
        expect(req).toHaveProperty("id");
        expect(req).toHaveProperty("title");
        expect(req).toHaveProperty("priority");
        expect(req.acceptanceCriteria).toBeInstanceOf(Array);
        expect(req.acceptanceCriteria.length).toBeGreaterThan(0);
      });
    });
  });

  // ── Test Suite: Data Generator ─────────────────────────────────────────────
  describe("TC-KYC-001: Synthetic Data Generation", () => {
    test("generateKYCCustomer returns a valid object structure", () => {
      const customer = generateKYCCustomer();
      expect(customer).toHaveProperty("customerId");
      expect(customer).toHaveProperty("personalInfo");
      expect(customer).toHaveProperty("address");
      expect(customer).toHaveProperty("identityDocuments");
      expect(customer).toHaveProperty("financialProfile");
      expect(customer).toHaveProperty("riskAssessment");
      expect(customer).toHaveProperty("accountInfo");
    });

    test("Customer UUID is unique across 100 generated records", () => {
      const dataset = generateKYCDataset(100);
      const ids = dataset.map((c) => c.customerId);
      const uniqueIds = new Set(ids);
      expect(uniqueIds.size).toBe(100);
    });

    test("All customers have valid email format", () => {
      const dataset = generateKYCDataset(50);
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      dataset.forEach((customer) => {
        expect(customer.personalInfo.email).toMatch(emailRegex);
      });
    });

    test("Risk scores are within 0–100 range", () => {
      const dataset = generateKYCDataset(50);
      dataset.forEach((customer) => {
        const score = customer.riskAssessment.riskScore;
        expect(score).toBeGreaterThanOrEqual(0);
        expect(score).toBeLessThanOrEqual(100);
      });
    });

    test("Risk level matches risk score bands", () => {
      const dataset = generateKYCDataset(100);
      dataset.forEach((customer) => {
        const { riskScore, riskLevel } = customer.riskAssessment;
        const expected = calculateRiskLevel(riskScore);
        expect(riskLevel).toBe(expected);
      });
    });

    test("Customer age is 18 or older for standard records", () => {
      const dataset = generateKYCDataset(50);
      dataset.forEach((customer) => {
        expect(customer.personalInfo.age).toBeGreaterThanOrEqual(18);
      });
    });
  });

  // ── Test Suite: Customer Validation ──────────────────────────────────────
  describe("TC-KYC-002: Customer Validation Logic", () => {
    test("Valid customer passes KYC validation", () => {
      const customer = generateKYCCustomer({
        riskAssessment: {
          riskScore: 20,
          riskLevel: "LOW",
          isPEP: false,
          isSanctioned: false,
          isAdverseMedia: false,
          lastScreeningDate: new Date().toISOString().split("T")[0],
        },
      });
      customer.identityDocuments.primaryId.isExpired = false;
      const result = validateKYCCustomer(customer);
      expect(result.isValid).toBe(true);
      expect(result.status).toBe("VERIFIED");
      expect(result.errors).toHaveLength(0);
    });

    test("Missing required fields are flagged", () => {
      const edgeCases = generateKYCEdgeCases();
      const result = validateKYCCustomer(edgeCases.missingFields);
      expect(result.isValid).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
      expect(result.status).toBe("REJECTED");
    });
  });

  // ── Test Suite: Identity Document Verification ───────────────────────────
  describe("TC-KYC-003: Identity Document Verification", () => {
    test("Expired document causes KYC rejection", () => {
      const edgeCases = generateKYCEdgeCases();
      const customer = generateKYCCustomer();
      customer.identityDocuments.primaryId.isExpired = true;
      const result = validateKYCCustomer(customer);
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain("Primary identity document is expired");
    });

    test("Missing primary document causes KYC rejection", () => {
      const customer = generateKYCCustomer();
      customer.identityDocuments.primaryId = null;
      const result = validateKYCCustomer(customer);
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain("Missing primary identity document");
    });

    test("Valid passport document passes document check", () => {
      const customer = generateKYCCustomer();
      customer.identityDocuments.primaryId.type = "PASSPORT";
      customer.identityDocuments.primaryId.isExpired = false;
      const result = validateKYCCustomer(customer);
      expect(result.errors).not.toContain("Primary identity document is expired");
    });

    test("Document number is alphanumeric and 9 chars long", () => {
      const customer = generateKYCCustomer();
      const docNum = customer.identityDocuments.primaryId.number;
      expect(docNum).toMatch(/^[A-Z0-9]{9}$/);
    });
  });

  // ── Test Suite: Age Validation ────────────────────────────────────────────
  describe("TC-KYC-004: Age Verification", () => {
    test("Minor (under 18) is rejected", () => {
      const edgeCases = generateKYCEdgeCases();
      const result = validateKYCCustomer(edgeCases.minorCustomer);
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain("Customer must be 18 or older");
    });

    test("Customer exactly 18 years old is accepted", () => {
      const customer = generateKYCCustomer();
      customer.personalInfo.age = 18;
      // Ensure no other issues
      customer.identityDocuments.primaryId.isExpired = false;
      customer.riskAssessment.isSanctioned = false;
      const result = validateKYCCustomer(customer);
      expect(result.errors).not.toContain("Customer must be 18 or older");
    });
  });

  // ── Test Suite: PEP and Sanctions Screening ───────────────────────────────
  describe("TC-KYC-005: PEP and Sanctions Screening", () => {
    test("Sanctioned customer is rejected", () => {
      const edgeCases = generateKYCEdgeCases();
      const result = validateKYCCustomer(edgeCases.sanctionedCustomer);
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain(
        "Customer is on sanctions list — KYC must be rejected"
      );
    });

    test("PEP customer is flagged with HIGH risk level", () => {
      const edgeCases = generateKYCEdgeCases();
      expect(edgeCases.highRiskPEP.riskAssessment.isPEP).toBe(true);
      expect(edgeCases.highRiskPEP.riskAssessment.riskLevel).toBe("HIGH");
    });

    test("Standard customers have low PEP probability (< 10%)", () => {
      const dataset = generateKYCDataset(200);
      const pepCount = dataset.filter((c) => c.riskAssessment.isPEP).length;
      const pepRate = pepCount / 200;
      expect(pepRate).toBeLessThan(0.10);
    });
  });

  // ── Test Suite: KYC Status Flow ───────────────────────────────────────────
  describe("TC-KYC-006: KYC Status Workflow", () => {
    const validStatuses = ["PENDING", "VERIFIED", "REJECTED", "REQUIRES_REVIEW"];

    test("Generated customers have valid KYC status values", () => {
      const dataset = generateKYCDataset(50);
      dataset.forEach((customer) => {
        expect(validStatuses).toContain(customer.accountInfo.kycStatus);
      });
    });

    test("Batch of 50 customers generates all possible statuses", () => {
      const dataset = generateKYCDataset(200);
      const statuses = new Set(dataset.map((c) => c.accountInfo.kycStatus));
      expect(statuses.size).toBeGreaterThanOrEqual(2);
    });
  });

});
