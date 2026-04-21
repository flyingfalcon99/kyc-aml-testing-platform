/**
 * STEP 2 (Simulated AI Prompt Output):
 * Prompt used: "Using JavaScript and the @faker-js/faker library, generate
 * synthetic customer data for KYC processes, including personal details,
 * identity documents, addresses, and risk scores."
 *
 * The AI produced the generator function below. It was then reviewed and
 * refined through an iterative prompting cycle to add PEP (Politically
 * Exposed Persons) flags and document expiry edge cases.
 */

const { faker } = require("@faker-js/faker");

/**
 * Generates a single synthetic KYC customer record.
 * @param {object} overrides - Optional field overrides for targeted test scenarios
 * @returns {object} A realistic KYC customer record
 */
function generateKYCCustomer(overrides = {}) {
  const gender = faker.person.sexType();
  const firstName = faker.person.firstName(gender);
  const lastName = faker.person.lastName();
  const dob = faker.date.birthdate({ min: 18, max: 85, mode: "age" });
  const idExpiryDate = faker.date.future({ years: 10 });
  const accountOpenDate = faker.date.past({ years: 5 });
  const riskScore = faker.number.int({ min: 0, max: 100 });

  return {
    customerId: faker.string.uuid(),
    personalInfo: {
      firstName,
      lastName,
      fullName: `${firstName} ${lastName}`,
      gender,
      dateOfBirth: dob.toISOString().split("T")[0],
      age: new Date().getFullYear() - dob.getFullYear(),
      nationality: faker.location.countryCode("alpha-2"),
      email: faker.internet.email({ firstName, lastName }),
      phone: faker.helpers.fromRegExp("+1[0-9]{10}"),
    },
    address: {
      street: faker.location.streetAddress(),
      city: faker.location.city(),
      state: faker.location.state({ abbreviated: true }),
      zipCode: faker.location.zipCode("#####"),
      country: faker.location.country(),
    },
    identityDocuments: {
      primaryId: {
        type: faker.helpers.arrayElement([
          "PASSPORT",
          "DRIVERS_LICENSE",
          "NATIONAL_ID",
          "RESIDENCE_PERMIT",
        ]),
        number: faker.string.alphanumeric(9).toUpperCase(),
        issuingCountry: faker.location.countryCode("alpha-2"),
        issueDate: faker.date.past({ years: 10 }).toISOString().split("T")[0],
        expiryDate: idExpiryDate.toISOString().split("T")[0],
        isExpired: idExpiryDate < new Date(),
      },
      secondaryId: {
        type: faker.helpers.arrayElement(["UTILITY_BILL", "BANK_STATEMENT", "TAX_RETURN"]),
        referenceNumber: faker.string.alphanumeric(12).toUpperCase(),
        issueDate: faker.date.past({ years: 2 }).toISOString().split("T")[0],
      },
    },
    financialProfile: {
      occupation: faker.person.jobTitle(),
      employer: faker.company.name(),
      annualIncome: faker.number.int({ min: 20000, max: 500000 }),
      sourceOfFunds: faker.helpers.arrayElement([
        "EMPLOYMENT",
        "BUSINESS",
        "INVESTMENTS",
        "INHERITANCE",
        "RETIREMENT",
      ]),
      expectedMonthlyTransactions: faker.number.int({ min: 1, max: 200 }),
    },
    riskAssessment: {
      riskScore,
      riskLevel:
        riskScore < 30 ? "LOW" : riskScore < 70 ? "MEDIUM" : "HIGH",
      isPEP: faker.datatype.boolean({ probability: 0.05 }), // 5% PEP rate
      isSanctioned: faker.datatype.boolean({ probability: 0.01 }), // 1% sanctioned
      isAdverseMedia: faker.datatype.boolean({ probability: 0.03 }),
      lastScreeningDate: new Date().toISOString().split("T")[0],
    },
    accountInfo: {
      accountNumber: faker.finance.accountNumber(),
      accountType: faker.helpers.arrayElement([
        "CHECKING",
        "SAVINGS",
        "BUSINESS",
      ]),
      openDate: accountOpenDate.toISOString().split("T")[0],
      kycStatus: faker.helpers.arrayElement([
        "PENDING",
        "VERIFIED",
        "REJECTED",
        "REQUIRES_REVIEW",
      ]),
      kycVerificationDate: faker.date
        .past({ years: 1 })
        .toISOString()
        .split("T")[0],
    },
    ...overrides,
  };
}

/**
 * Generates a batch of KYC customer records.
 * @param {number} count - Number of records to generate
 * @param {object} overrides - Optional overrides applied to all records
 * @returns {Array<object>} Array of KYC customer records
 */
function generateKYCDataset(count = 10, overrides = {}) {
  return Array.from({ length: count }, () => generateKYCCustomer(overrides));
}

/**
 * Generates specific KYC edge-case scenarios for targeted testing.
 */
function generateKYCEdgeCases() {
  return {
    expiredDocument: generateKYCCustomer({
      "identityDocuments.primaryId.isExpired": true,
      "identityDocuments.primaryId.expiryDate": "2020-01-01",
    }),
    minorCustomer: generateKYCCustomer({
      personalInfo: {
        ...generateKYCCustomer().personalInfo,
        dateOfBirth: new Date(
          new Date().setFullYear(new Date().getFullYear() - 17)
        )
          .toISOString()
          .split("T")[0],
        age: 17,
      },
    }),
    highRiskPEP: generateKYCCustomer({
      riskAssessment: {
        riskScore: 95,
        riskLevel: "HIGH",
        isPEP: true,
        isSanctioned: false,
        isAdverseMedia: true,
        lastScreeningDate: new Date().toISOString().split("T")[0],
      },
    }),
    sanctionedCustomer: generateKYCCustomer({
      riskAssessment: {
        riskScore: 100,
        riskLevel: "HIGH",
        isPEP: false,
        isSanctioned: true,
        isAdverseMedia: true,
        lastScreeningDate: new Date().toISOString().split("T")[0],
      },
    }),
    missingFields: {
      customerId: faker.string.uuid(),
      personalInfo: { firstName: "Jane", lastName: null, email: null },
      address: {},
      identityDocuments: {},
      riskAssessment: { riskScore: null },
    },
  };
}

module.exports = { generateKYCCustomer, generateKYCDataset, generateKYCEdgeCases };
