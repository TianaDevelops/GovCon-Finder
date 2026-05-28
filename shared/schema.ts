import { pgTable, text, serial, integer, boolean, timestamp, jsonb, varchar } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { relations, sql } from "drizzle-orm";
// Import chat models to export them from here
import { conversations, messages } from "./models/chat";
export { conversations, messages };
// Import auth models
export * from "./models/auth";

// === TABLE DEFINITIONS ===

// Opportunities (Contracts)
export const opportunities = pgTable("opportunities", {
  id: serial("id").primaryKey(),
  samId: text("sam_id").unique(), // SAM.gov notice ID for deduplication
  title: text("title").notNull(),
  description: text("description").notNull(),
  agency: text("agency").notNull(),
  postedDate: timestamp("posted_date").notNull(),
  responseDeadline: timestamp("response_deadline"),
  solicitationNumber: text("solicitation_number"),
  naicsCode: text("naics_code"),
  setAside: text("set_aside"), // e.g., "Total Small Business"
  link: text("link"), // Link to SAM.gov or original source
  active: boolean("active").default(true),
  tags: text("tags").array(), // For easier searching
  lastSyncedAt: timestamp("last_synced_at"), // When this record was last synced
});

// Saved Opportunities (User favorites)
export const savedOpportunities = pgTable("saved_opportunities", {
  id: serial("id").primaryKey(),
  opportunityId: integer("opportunity_id").references(() => opportunities.id),
  notes: text("notes"),
  status: text("status").default("saved"), // saved, applied, ignored
  createdAt: timestamp("created_at").defaultNow(),
});

// === RELATIONS ===
export const savedOpportunitiesRelations = relations(savedOpportunities, ({ one }) => ({
  opportunity: one(opportunities, {
    fields: [savedOpportunities.opportunityId],
    references: [opportunities.id],
  }),
}));

// === BASE SCHEMAS ===
export const insertOpportunitySchema = createInsertSchema(opportunities).omit({ id: true });
export const insertSavedOpportunitySchema = createInsertSchema(savedOpportunities).omit({ id: true, createdAt: true });

// === EXPLICIT API CONTRACT TYPES ===

export type Opportunity = typeof opportunities.$inferSelect;
export type InsertOpportunity = z.infer<typeof insertOpportunitySchema>;

export type SavedOpportunity = typeof savedOpportunities.$inferSelect;
export type InsertSavedOpportunity = z.infer<typeof insertSavedOpportunitySchema>;

export type CreateOpportunityRequest = InsertOpportunity;
export type SaveOpportunityRequest = InsertSavedOpportunity;

// For search/list
export type OpportunityResponse = Opportunity;
export type SavedOpportunityResponse = SavedOpportunity & { opportunity: Opportunity };

// AI Summary Request
export type SummarizeRequest = {
  text: string;
};

export type SummaryResponse = {
  summary: string;
  keyPoints: string[];
  eligibility: string;
};

// Search params
export interface OpportunityQueryParams {
  search?: string;
  agency?: string;
  naics?: string;
  setAside?: string;
  sortBy?: 'recent' | 'deadline' | 'agency';
  limit?: number;
}

// === BUSINESS PROFILE (Smart Matching) ===

export const businessProfiles = pgTable("business_profiles", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull().unique(),
  businessName: text("business_name"),
  description: text("description"),
  naicsCodes: text("naics_codes").array(), // List of NAICS codes
  certifications: text("certifications").array(), // e.g., ["8(a)", "SDVOSB", "HUBZone"]
  services: text("services").array(), // Keywords for service offerings
  capabilities: text("capabilities"), // Free-form capability description
  preferredAgencies: text("preferred_agencies").array(), // Preferred agencies to track
  minContractValue: integer("min_contract_value"), // Minimum contract value interest
  maxContractValue: integer("max_contract_value"), // Maximum contract value interest
  stateLocations: text("state_locations").array(), // States where they operate
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertBusinessProfileSchema = createInsertSchema(businessProfiles).omit({ id: true, createdAt: true, updatedAt: true });

export type BusinessProfile = typeof businessProfiles.$inferSelect;
export type InsertBusinessProfile = z.infer<typeof insertBusinessProfileSchema>;

// === ONBOARDING CHECKLIST (Premium Feature) ===

export const onboardingSteps = pgTable("onboarding_steps", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull(),
  stepKey: text("step_key").notNull(), // e.g., "sam_registration", "uei_number"
  completed: boolean("completed").default(false),
  completedAt: timestamp("completed_at"),
  notes: text("notes"),
});

export const insertOnboardingStepSchema = createInsertSchema(onboardingSteps).omit({ id: true });

export type OnboardingStep = typeof onboardingSteps.$inferSelect;
export type InsertOnboardingStep = z.infer<typeof insertOnboardingStepSchema>;

// Awarded Contracts (Post-Award management)
export const awardedContracts = pgTable("awarded_contracts", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull(),
  title: text("title").notNull(),
  agency: text("agency").notNull(),
  solicitationNumber: text("solicitation_number"),
  naicsCode: text("naics_code"),
  awardValue: integer("award_value"), // in dollars
  awardDate: timestamp("award_date").defaultNow(),
  startDate: timestamp("start_date"),
  endDate: timestamp("end_date"),
  status: text("status").default("active"), // active, completed, terminated
  notes: text("notes"),
  milestones: text("milestones").array(), // JSON strings of milestone objects
  complianceItems: text("compliance_items").array(), // JSON strings of compliance objects
  documents: text("documents").array(), // file URLs or references
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertAwardedContractSchema = createInsertSchema(awardedContracts).omit({ id: true, createdAt: true, updatedAt: true });
export type AwardedContract = typeof awardedContracts.$inferSelect;
export type InsertAwardedContract = z.infer<typeof insertAwardedContractSchema>;

// User subscription status
export const userSubscriptions = pgTable("user_subscriptions", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull().unique(),
  tier: text("tier").default("free"), // "free", "premium", or "prime"
  stripeCustomerId: text("stripe_customer_id"),
  stripeSubscriptionId: text("stripe_subscription_id"),
  createdAt: timestamp("created_at").defaultNow(),
  expiresAt: timestamp("expires_at"),
});

export type UserSubscription = typeof userSubscriptions.$inferSelect;

// Predefined onboarding steps
export const ONBOARDING_STEPS = [
  {
    key: "prerequisites",
    title: "Gather Required Documents",
    description: "Before you begin, have these ready: Business legal name and address, EIN (Employer Identification Number), Bank account info for direct deposit, Business start date, Average annual revenue, Number of employees, business structure type (LLC, Corp, Sole Prop, etc.), and your NAICS codes (industry classification codes for your services).",
    order: 0,
  },
  {
    key: "sam_account",
    title: "Create SAM.gov Account",
    description: "Register for a free account at SAM.gov - the official government contracting portal.",
    link: "https://sam.gov",
    order: 1,
  },
  {
    key: "uei_number",
    title: "Get Your UEI Number",
    description: "Obtain your Unique Entity Identifier (UEI) - this replaced DUNS numbers in 2022.",
    link: "https://sam.gov/content/entity-registration",
    order: 2,
  },
  {
    key: "entity_registration",
    title: "Complete Entity Registration",
    description: "Register your business entity in SAM.gov. This can take 7-10 business days to process.",
    link: "https://sam.gov/content/entity-registration",
    order: 3,
  },
  {
    key: "naics_codes",
    title: "Select Your NAICS Codes",
    description: "Choose the industry codes that describe your business services. You can select multiple.",
    link: "https://www.census.gov/naics/",
    order: 4,
  },
  {
    key: "capability_statement",
    title: "Create Capability Statement",
    description: "Prepare a 1-2 page document highlighting your company's qualifications, past performance, and differentiators.",
    order: 5,
  },
  {
    key: "small_business",
    title: "Small Business Certification (Optional)",
    description: "If eligible, apply for SBA certifications (8(a), HUBZone, WOSB, SDVOSB) for set-aside contracts.",
    link: "https://www.sba.gov/federal-contracting/contracting-assistance-programs",
    order: 6,
  },
  {
    key: "gsa_schedule",
    title: "Consider GSA Schedule (Optional)",
    description: "Apply for a GSA Schedule contract for streamlined federal purchasing (best for established businesses).",
    link: "https://www.gsa.gov/buy-through-us/purchasing-programs/gsa-multiple-award-schedule",
    order: 7,
  },
] as const;
