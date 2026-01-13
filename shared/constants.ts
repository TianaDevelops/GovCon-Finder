// Browser-safe constants that can be imported by both client and server

// Points awarded per onboarding step
export const STEP_POINTS: Record<string, number> = {
  prerequisites: 50,
  sam_account: 100,
  uei_number: 150,
  entity_registration: 200,
  naics_codes: 100,
  capability_statement: 150,
  small_business: 100,
  gsa_schedule: 100,
};

// Milestones for achievements
export const MILESTONES = [
  { points: 50, title: "Getting Started", description: "You've taken the first step!" },
  { points: 250, title: "Making Progress", description: "You're on your way to contracting success!" },
  { points: 500, title: "Halfway There", description: "Keep up the great work!" },
  { points: 750, title: "Almost Ready", description: "You're nearly contract-ready!" },
  { points: 950, title: "Contract Ready", description: "Congratulations! You're ready to bid!" },
];

// Prerequisites checklist for downloadable template
export const ONBOARDING_PREREQS = [
  { item: "Business Legal Name", example: "e.g., Acme Solutions LLC" },
  { item: "Business Address", example: "Street, City, State, ZIP" },
  { item: "EIN (Employer Identification Number)", example: "XX-XXXXXXX format" },
  { item: "Bank Name & Routing Number", example: "For direct deposit setup" },
  { item: "Bank Account Number", example: "Business checking account" },
  { item: "Business Start Date", example: "MM/DD/YYYY" },
  { item: "Average Annual Revenue", example: "Last 3 years if available" },
  { item: "Number of Employees", example: "Full-time equivalent" },
  { item: "Business Structure", example: "LLC, S-Corp, C-Corp, Sole Prop, Partnership" },
  { item: "NAICS Codes", example: "e.g., 541512 - Computer Systems Design" },
  { item: "Primary Point of Contact", example: "Name, Email, Phone" },
  { item: "Company Website (if applicable)", example: "https://yourcompany.com" },
];
