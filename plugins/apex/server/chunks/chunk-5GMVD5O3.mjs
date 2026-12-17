// tools/scripts/_lib/artifact-headings.mjs
var ARTIFACT_HEADINGS = {
  "01-assessment-brief.md": [
    "## Scope and Authorization",
    "## Business Context",
    "## Evidence and Reporting Settings",
    "## Deliverables and Acceptance"
  ],
  "03-cost-management-report.md": [
    "## Scope and Evidence",
    "## Cost Summary",
    "## Trends and Forecast",
    "## Cost Drivers and Allocation",
    "## Optimization Opportunities",
    "## Coverage and Limitations"
  ],
  "04-assessment-action-register.md": [
    "## Executive Summary",
    "## Action Register",
    "## Financial Summary",
    "## Basis of Estimate",
    "## Coverage and Limitations"
  ],
  // Core artifacts (standard strictness)
  "01-requirements.md": [
    "## \u{1F3AF} Project Overview",
    "## \u{1F680} Functional Requirements",
    "## \u26A1 Non-Functional Requirements (NFRs)",
    "## \u{1F512} Compliance & Security Requirements",
    "## \u{1F4B0} Budget",
    "## \u{1F527} Operational Requirements",
    "## \u{1F30D} Regional Preferences",
    "## \u{1F4CA} Complexity Classification",
    "## \u{1F4CB} Summary for Architecture Assessment"
  ],
  "02-architecture-assessment.md": [
    "## \u2705 Requirements Validation",
    "## \u{1F48E} Executive Summary",
    "## \u{1F3DB}\uFE0F WAF Pillar Assessment",
    "## \u{1F4E6} Resource SKU Recommendations",
    "## \u{1F3AF} Architecture Decision Summary",
    "## \u{1F680} Implementation Handoff",
    "## \u{1F512} Approval Gate"
  ],
  "04-implementation-plan.md": [
    "## \u{1F4CB} Overview",
    "## \u{1F4E6} Resource Inventory",
    "## \u{1F6E1}\uFE0F Governance Compliance Matrix",
    "## \u{1F5C2}\uFE0F Module Structure",
    "## \u{1F528} Implementation Tasks",
    "## \u{1F4E4} Code-Generation Contract",
    "## \u{1F680} Deployment Phases",
    "## \u{1F517} Dependency Graph",
    "## \u{1F504} Runtime Flow Diagram",
    "## \u{1F3F7}\uFE0F Naming Conventions",
    "## \u{1F510} Security Configuration",
    "## \u23F1\uFE0F Estimated Implementation Time",
    "## \u{1F512} Approval Gate"
  ],
  "04-governance-constraints.md": [
    "## \u{1F50D} Discovery Source",
    "## \u{1F4CB} Azure Policy Compliance",
    "## \u{1F504} Plan Adaptations Based on Policies",
    "## \u{1F6AB} Deployment Blockers",
    "## \u{1F3F7}\uFE0F Required Tags",
    "## \u{1F510} Security Policies",
    "## \u{1F4B0} Cost Policies",
    "## \u{1F310} Network Policies"
  ],
  "04-preflight-check.md": [
    "## \u{1F3AF} Purpose",
    "## \u2705 AVM Schema Validation Results",
    "## \u{1F50E} Parameter Type Analysis",
    "## \u{1F30D} Region Limitations Identified",
    "## \u26A0\uFE0F Pitfalls Checklist",
    "## \u{1F680} Ready for Implementation"
  ],
  "06-deployment-summary.md": [
    "## \u2705 Preflight Validation",
    "## \u{1F4CB} Deployment Details",
    "## \u{1F3D7}\uFE0F Deployed Resources",
    "## \u{1F4E4} Outputs (Expected)",
    "## \u{1F680} To Actually Deploy",
    "## \u{1F4DD} Post-Deployment Tasks"
  ],
  // Wave 2 artifacts (relaxed strictness)
  "05-implementation-reference.md": [
    "## \u{1F4C1} IaC Templates Location",
    "## \u{1F5C2}\uFE0F File Structure",
    "## \u2705 Validation Status",
    "## \u{1F3D7}\uFE0F Resources Created",
    "## \u{1F680} Deployment Instructions",
    "## \u{1F4DD} Key Implementation Notes"
  ],
  "07-design-document.md": [
    "## \u{1F4DD} 1. Introduction",
    "## \u{1F3DB}\uFE0F 2. Azure Architecture Overview",
    "## \u{1F310} 3. Networking",
    "## \u{1F4BE} 4. Storage",
    "## \u{1F4BB} 5. Compute",
    "## \u{1F464} 6. Identity & Access",
    "## \u{1F510} 7. Security & Compliance",
    "## \u{1F504} 8. Backup & Disaster Recovery",
    "## \u{1F4CA} 9. Management & Monitoring",
    "## \u{1F4CE} 10. Appendix"
  ],
  "07-operations-runbook.md": [
    "## \u26A1 Quick Reference",
    "## \u{1F4CB} 1. Daily Operations",
    "## \u{1F6A8} 2. Incident Response",
    "## \u{1F527} 3. Common Procedures",
    "## \u{1F550} 4. Maintenance Windows",
    "## \u{1F4DE} 5. Contacts & Escalation",
    "## \u{1F4DD} 6. Change Log"
  ],
  "07-resource-inventory.md": ["## \u{1F4CA} Summary", "## \u{1F4E6} Resource Listing"],
  "07-backup-dr-plan.md": [
    "## \u{1F4CB} Executive Summary",
    "## \u{1F3AF} 1. Recovery Objectives",
    "## \u{1F4BE} 2. Backup Strategy",
    "## \u{1F30D} 3. Disaster Recovery Procedures",
    "## \u{1F9EA} 4. Testing Schedule",
    "## \u{1F4E2} 5. Communication Plan",
    "## \u{1F465} 6. Roles and Responsibilities",
    "## \u{1F517} 7. Dependencies",
    "## \u{1F4D6} 8. Recovery Runbooks",
    "## \u{1F4CE} 9. Appendix"
  ],
  "07-compliance-matrix.md": [
    "## \u{1F4CB} Executive Summary",
    "## \u{1F5FA}\uFE0F 1. Control Mapping",
    "## \u{1F50D} 2. Gap Analysis",
    "## \u{1F4C1} 3. Evidence Collection",
    "## \u{1F4DD} 4. Audit Trail",
    "## \u{1F527} 5. Remediation Tracker",
    "## \u{1F4CE} 6. Appendix"
  ],
  "07-documentation-index.md": [
    "## \u{1F4E6} 1. Document Package Contents",
    "## \u{1F4DA} 2. Source Artifacts",
    "## \u{1F4CB} 3. Project Summary",
    "## \u{1F517} 4. Related Resources",
    "## \u26A1 5. Quick Links"
  ],
  // Cost-estimate artifacts (shared structure for design + as-built)
  "03-des-cost-estimate.md": [
    "## \u{1F4B5} Cost At-a-Glance",
    "## \u2705 Decision Summary",
    "## \u{1F501} Requirements \u2192 Cost Mapping",
    "## \u{1F4CA} Top 5 Cost Drivers",
    "## \u{1F3DB}\uFE0F Architecture Overview",
    "## \u{1F9FE} What We Are Not Paying For (Yet)",
    "## \u26A0\uFE0F Cost Risk Indicators",
    "## \u{1F3AF} Quick Decision Matrix",
    "## \u{1F4B0} Savings Opportunities",
    "## \u{1F9FE} Detailed Cost Breakdown"
  ],
  "07-ab-cost-estimate.md": [
    "## \u{1F4B5} Cost At-a-Glance",
    "## \u2705 Decision Summary",
    "## \u{1F501} Requirements \u2192 Cost Mapping",
    "## \u{1F4CA} Top 5 Cost Drivers",
    "## \u{1F3DB}\uFE0F Architecture Overview",
    "## \u{1F9FE} What We Are Not Paying For (Yet)",
    "## \u26A0\uFE0F Cost Risk Indicators",
    "## \u{1F3AF} Quick Decision Matrix",
    "## \u{1F4B0} Savings Opportunities",
    "## \u{1F9FE} Detailed Cost Breakdown"
  ],
  // Project README (content headings only — template has meta-headings)
  "README.md": [
    "## \u{1F4CB} Project Summary",
    "## \u2705 Workflow Progress",
    "## \u{1F3DB}\uFE0F Architecture",
    "## \u{1F4C4} Generated Artifacts",
    "## \u{1F517} Related Resources"
  ],
  // Post-workflow artifacts (relaxed strictness)
  "09-lessons-learned.md": [
    "## \u{1F4CB} Summary",
    "## \u{1F4CA} Lessons by Severity",
    "## \u{1F50D} Per-Step Findings",
    "## \u{1F4A1} Recommendations",
    "## \u{1F4CE} Appendix: Full Lesson Details"
  ],
  // Workflow gate companion file (relaxed strictness; overwritten at every gate).
  // Required H2s sourced from
  // .github/skills/apex-workflow-engine/references/orchestrator-handoff-guide.md
  // (see "Phase Handoff Document" section). Headings are plain (no emoji)
  // because the guide uses plain headings.
  "00-handoff.md": [
    "## Completed Steps",
    "## Key Decisions",
    "## Open Challenger Findings (must_fix only)",
    "## Context for Next Step",
    "## Skill Context",
    "## Artifacts"
  ]
};

export {
  ARTIFACT_HEADINGS
};
