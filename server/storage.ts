import {
  opportunities,
  savedOpportunities,
  type InsertOpportunity,
  type InsertSavedOpportunity,
  type Opportunity,
  type SavedOpportunity,
} from "@shared/schema";
import { db } from "./db";
import { eq, ilike, or, and, desc } from "drizzle-orm";

export interface IStorage {
  // Opportunities
  getOpportunities(filters?: { search?: string; agency?: string; naics?: string }): Promise<Opportunity[]>;
  getOpportunity(id: number): Promise<Opportunity | undefined>;
  createOpportunity(opportunity: InsertOpportunity): Promise<Opportunity>;

  // Saved Opportunities
  getSavedOpportunities(): Promise<(SavedOpportunity & { opportunity: Opportunity })[]>;
  saveOpportunity(saved: InsertSavedOpportunity): Promise<SavedOpportunity>;
  deleteSavedOpportunity(id: number): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  async getOpportunities(filters?: { search?: string; agency?: string; naics?: string }): Promise<Opportunity[]> {
    let conditions = [];

    if (filters?.search) {
      const searchLower = `%${filters.search.toLowerCase()}%`;
      conditions.push(or(
        ilike(opportunities.title, searchLower),
        ilike(opportunities.description, searchLower),
        ilike(opportunities.agency, searchLower)
      ));
    }

    if (filters?.agency) {
      conditions.push(ilike(opportunities.agency, `%${filters.agency}%`));
    }

    if (filters?.naics) {
      conditions.push(eq(opportunities.naicsCode, filters.naics));
    }

    return await db
      .select()
      .from(opportunities)
      .where(and(...conditions))
      .orderBy(desc(opportunities.postedDate));
  }

  async getOpportunity(id: number): Promise<Opportunity | undefined> {
    const [opp] = await db.select().from(opportunities).where(eq(opportunities.id, id));
    return opp;
  }

  async createOpportunity(insertOpportunity: InsertOpportunity): Promise<Opportunity> {
    const [opp] = await db.insert(opportunities).values(insertOpportunity).returning();
    return opp;
  }

  async getSavedOpportunities(): Promise<(SavedOpportunity & { opportunity: Opportunity })[]> {
    // Drizzle relation query
    const results = await db.query.savedOpportunities.findMany({
      with: {
        opportunity: true,
      },
      orderBy: desc(savedOpportunities.createdAt),
    });
    
    // Ensure type safety manually if needed, but db.query usually handles it well. 
    // However, the return type above expects a joined object.
    // Let's verify if Drizzle returns it exactly as expected.
    // It returns { ...saved, opportunity: { ...opp } }
    return results as (SavedOpportunity & { opportunity: Opportunity })[];
  }

  async saveOpportunity(saved: InsertSavedOpportunity): Promise<SavedOpportunity> {
    const [s] = await db.insert(savedOpportunities).values(saved).returning();
    return s;
  }

  async deleteSavedOpportunity(id: number): Promise<void> {
    await db.delete(savedOpportunities).where(eq(savedOpportunities.id, id));
  }
}

export const storage = new DatabaseStorage();
