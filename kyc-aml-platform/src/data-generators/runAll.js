/**
 * Data Generation Runner
 * Generates and saves all synthetic datasets to /data directory.
 */

const fs = require("fs");
const path = require("path");
const { generateKYCDataset, generateKYCEdgeCases } = require("./kycDataGenerator");
const { generateAMLDataset, generateAMLScenarios } = require("./amlDataGenerator");

const OUTPUT_DIR = path.join(__dirname, "../../data");

if (!fs.existsSync(OUTPUT_DIR)) {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
}

function saveJSON(filename, data) {
  const filePath = path.join(OUTPUT_DIR, filename);
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
  console.log(`✅ Generated: ${filePath}`);
}

console.log("\n🚀 Generating synthetic data for KYC/AML testing...\n");

// KYC Datasets
saveJSON("kyc-customers-standard.json", generateKYCDataset(50));
saveJSON("kyc-edge-cases.json", generateKYCEdgeCases());

// AML Datasets
saveJSON("aml-transactions-standard.json", generateAMLDataset(100));
saveJSON("aml-scenarios.json", generateAMLScenarios());

console.log("\n✨ All synthetic data generated successfully!\n");
