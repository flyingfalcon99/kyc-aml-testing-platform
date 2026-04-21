/**
 * STEP 1 (Simulated AI Prompt Output):
 * Prompt used: "Generate a comprehensive list of requirements for a KYC and AML
 * banking platform covering chatbot functionality, NLP, integrations,
 * scalability, and performance expectations."
 *
 * The AI returned structured requirements below, which we programmatically
 * represent as a JavaScript module for use across the test suite.
 */

const REQUIREMENTS = [
  // ─── FUNCTIONAL REQUIREMENTS ───────────────────────────────────────────────
  {
    id: "FR-001",
    category: "Chatbot Functionality",
    title: "Customer Identity Verification Chat",
    description:
      "The chatbot shall guide users through KYC identity verification, collecting full name, DOB, address, ID documents, and selfie.",
    priority: "High",
    acceptanceCriteria: [
      "Chatbot initiates KYC flow on /verify endpoint",
      "All mandatory fields are validated before submission",
      "User receives confirmation or rejection within 5 seconds",
    ],
  },
  {
    id: "FR-002",
    category: "Chatbot Functionality",
    title: "AML Suspicious Activity Alerts",
    description:
      "Chatbot shall flag and report transactions that breach AML thresholds (>$10,000 or structuring patterns).",
    priority: "High",
    acceptanceCriteria: [
      "Transactions above $10,000 trigger an automatic SAR (Suspicious Activity Report)",
      "Structuring patterns (multiple transactions just below threshold) are detected",
      "Alerts are routed to the compliance officer dashboard within 30 seconds",
    ],
  },
  {
    id: "FR-003",
    category: "NLP Capabilities",
    title: "Natural Language Document Parsing",
    description:
      "The system shall use NLP to parse uploaded identity documents (passports, utility bills) and extract structured data.",
    priority: "High",
    acceptanceCriteria: [
      "System extracts name, DOB, address from at least 5 document types",
      "Extraction accuracy >= 95%",
      "Processing time per document <= 3 seconds",
    ],
  },
  {
    id: "FR-004",
    category: "NLP Capabilities",
    title: "Conversational Intent Recognition",
    description:
      "The chatbot NLP engine shall correctly classify user intents with at least 90% accuracy across supported banking intents.",
    priority: "Medium",
    acceptanceCriteria: [
      "Intent model trained on >= 1,000 labeled banking utterances",
      "Fallback to human agent when confidence < 70%",
      "Supported intents: balance_inquiry, transfer_funds, kyc_verification, aml_report",
    ],
  },
  {
    id: "FR-005",
    category: "Integration",
    title: "Core Banking System Integration",
    description:
      "The platform shall integrate with the existing core banking system via REST API for account lookup and transaction history.",
    priority: "High",
    acceptanceCriteria: [
      "REST API responds within 2 seconds for account lookups",
      "OAuth 2.0 authentication is enforced",
      "Error handling covers 4xx and 5xx scenarios with graceful fallback",
    ],
  },
  {
    id: "FR-006",
    category: "Integration",
    title: "Regulatory Reporting System Integration",
    description:
      "Automated submission of SARs and CTRs (Currency Transaction Reports) to FinCEN via secure SFTP.",
    priority: "High",
    acceptanceCriteria: [
      "Reports submitted within 30 days of triggering event",
      "File format complies with FinCEN XML schema",
      "Failed submissions trigger retry mechanism (3 attempts) and alert",
    ],
  },
  {
    id: "FR-007",
    category: "Scalability",
    title: "Horizontal Scaling Under Load",
    description:
      "The platform shall support horizontal auto-scaling to handle concurrent user spikes.",
    priority: "Medium",
    acceptanceCriteria: [
      "System scales from 2 to 20 instances within 60 seconds under load",
      "Load balancer distributes traffic with < 1% error deviation",
      "Peak capacity: 10,000 concurrent KYC verifications",
    ],
  },
  {
    id: "FR-008",
    category: "Performance",
    title: "KYC End-to-End Processing SLA",
    description:
      "Complete KYC verification process (document upload to decision) shall complete within 60 seconds under normal load.",
    priority: "High",
    acceptanceCriteria: [
      "p95 latency <= 60 seconds",
      "p99 latency <= 120 seconds",
      "System throughput >= 500 verifications/minute",
    ],
  },
  {
    id: "FR-009",
    category: "Performance",
    title: "AML Transaction Screening Latency",
    description:
      "Real-time AML screening shall complete within 200ms per transaction to avoid payment delays.",
    priority: "High",
    acceptanceCriteria: [
      "p95 screening latency <= 200ms",
      "Zero false-negative rate for transactions > $50,000",
      "Daily batch AML re-screening completes within 4-hour window",
    ],
  },
  {
    id: "FR-010",
    category: "Security",
    title: "Data Encryption and Audit Trail",
    description:
      "All PII and financial data shall be encrypted at rest (AES-256) and in transit (TLS 1.3). All actions shall produce immutable audit logs.",
    priority: "High",
    acceptanceCriteria: [
      "All database fields containing PII are encrypted",
      "Audit logs are write-once and tamper-evident",
      "Compliance with GDPR, CCPA, and BSA requirements",
    ],
  },

  // ─── NON-FUNCTIONAL REQUIREMENTS ───────────────────────────────────────────
  {
    id: "NFR-001",
    category: "Availability",
    title: "System Uptime SLA",
    description: "Platform shall maintain 99.9% uptime (≤ 8.7 hours downtime/year).",
    priority: "High",
    acceptanceCriteria: [
      "Multi-region active-active deployment",
      "Automated failover within 30 seconds",
      "Maintenance windows published 72 hours in advance",
    ],
  },
  {
    id: "NFR-002",
    category: "Compliance",
    title: "Regulatory Compliance",
    description:
      "Platform must comply with BSA, AML regulations, GDPR, and FFIEC guidelines.",
    priority: "High",
    acceptanceCriteria: [
      "Annual third-party compliance audit",
      "All data retention policies enforced (7 years for financial records)",
      "Right-to-erasure workflow for GDPR requests",
    ],
  },
];

module.exports = { REQUIREMENTS };
