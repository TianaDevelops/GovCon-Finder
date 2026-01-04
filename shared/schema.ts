import { pgTable, text, serial, integer, boolean, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { relations } from "drizzle-orm";
// Import chat models to export them from here
import { conversations, messages } from "./models/chat";
export { conversations, messages };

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
}
