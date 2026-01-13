import {
  opportunities,
  savedOpportunities,
  onboardingSteps,
  userSubscriptions,
  type InsertOpportunity,
  type InsertSavedOpportunity,
  type Opportunity,
  type SavedOpportunity,
  type OnboardingStep,
  type UserSubscription,
} from "@shared/schema";
import { db } from "./db";
import { eq, ilike, or, and, desc, count } from "drizzle-orm";

export interface IStorage {
  // Opportunities
  getOpportunities(filters?: { search?: string; agency?: string; naics?: string }): Promise<Opportunity[]>;
  getOpportunity(id: number): Promise<Opportunity | undefined>;
  createOpportunity(opportunity: InsertOpportunity): Promise<Opportunity>;
  getOpportunitiesCount(): Promise<number>;

  // Saved Opportunities
  getSavedOpportunities(): Promise<(SavedOpportunity & { opportunity: Opportunity })[]>;
  saveOpportunity(saved: InsertSavedOpportunity): Promise<SavedOpportunity>;
  deleteSavedOpportunity(id: number): Promise<void>;

  // Onboarding Steps
  getOnboardingSteps(userId: string): Promise<OnboardingStep[]>;
  updateOnboardingStep(userId: string, stepKey: string, completed: boolean, notes?: string): Promise<OnboardingStep>;

  // User Subscriptions
  getUserSubscription(userId: string): Promise<UserSubscription | undefined>;
  upsertUserSubscription(userId: string, data: Partial<UserSubscription>): Promise<UserSubscription>;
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

  async getOpportunitiesCount(): Promise<number> {
    const [result] = await db.select({ count: count() }).from(opportunities);
    return result?.count || 0;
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

  // Onboarding Steps
  async getOnboardingSteps(userId: string): Promise<OnboardingStep[]> {
    return await db.select().from(onboardingSteps).where(eq(onboardingSteps.userId, userId));
  }

  async updateOnboardingStep(userId: string, stepKey: string, completed: boolean, notes?: string): Promise<OnboardingStep> {
    // Check if step exists
    const [existing] = await db
      .select()
      .from(onboardingSteps)
      .where(and(eq(onboardingSteps.userId, userId), eq(onboardingSteps.stepKey, stepKey)));

    if (existing) {
      const [updated] = await db
        .update(onboardingSteps)
        .set({
          completed,
          completedAt: completed ? new Date() : null,
          notes: notes ?? existing.notes,
        })
        .where(eq(onboardingSteps.id, existing.id))
        .returning();
      return updated;
    } else {
      const [created] = await db
        .insert(onboardingSteps)
        .values({
          userId,
          stepKey,
          completed,
          completedAt: completed ? new Date() : null,
          notes,
        })
        .returning();
      return created;
    }
  }

  // User Subscriptions
  async getUserSubscription(userId: string): Promise<UserSubscription | undefined> {
    const [sub] = await db.select().from(userSubscriptions).where(eq(userSubscriptions.userId, userId));
    return sub;
  }

  async upsertUserSubscription(userId: string, data: Partial<UserSubscription>): Promise<UserSubscription> {
    const [existing] = await db.select().from(userSubscriptions).where(eq(userSubscriptions.userId, userId));

    if (existing) {
      const [updated] = await db
        .update(userSubscriptions)
        .set(data)
        .where(eq(userSubscriptions.userId, userId))
        .returning();
      return updated;
    } else {
      const [created] = await db
        .insert(userSubscriptions)
        .values({ userId, ...data })
        .returning();
      return created;
    }
  }
}

export const storage = new DatabaseStorage();
