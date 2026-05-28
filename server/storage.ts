import {
  opportunities,
  savedOpportunities,
  onboardingSteps,
  userSubscriptions,
  businessProfiles,
  awardedContracts,
  type InsertOpportunity,
  type InsertSavedOpportunity,
  type Opportunity,
  type SavedOpportunity,
  type OnboardingStep,
  type UserSubscription,
  type BusinessProfile,
  type InsertBusinessProfile,
  type AwardedContract,
  type InsertAwardedContract,
} from "@shared/schema";
import { db } from "./db";
import { eq, ilike, or, and, desc, asc, count, sql } from "drizzle-orm";

export interface OpportunityFilters {
  search?: string;
  agency?: string;
  naics?: string;
  setAside?: string;
  sortBy?: 'recent' | 'deadline' | 'agency';
  limit?: number;
}

export interface IStorage {
  // Opportunities
  getOpportunities(filters?: OpportunityFilters): Promise<Opportunity[]>;
  getOpportunity(id: number): Promise<Opportunity | undefined>;
  createOpportunity(opportunity: InsertOpportunity): Promise<Opportunity>;
  getOpportunitiesCount(): Promise<number>;
  getDistinctAgencies(): Promise<string[]>;
  getDistinctSetAsides(): Promise<string[]>;
  getDistinctNaicsCodes(): Promise<string[]>;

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

  // Business Profiles
  getBusinessProfile(userId: string): Promise<BusinessProfile | undefined>;
  upsertBusinessProfile(userId: string, data: InsertBusinessProfile): Promise<BusinessProfile>;
  getMatchingOpportunities(userId: string, limit?: number): Promise<Opportunity[]>;

  // Awarded Contracts (Post-Award / Prime)
  getAwardedContracts(userId: string): Promise<AwardedContract[]>;
  getAwardedContract(id: number): Promise<AwardedContract | undefined>;
  createAwardedContract(data: InsertAwardedContract): Promise<AwardedContract>;
  updateAwardedContract(id: number, data: Partial<InsertAwardedContract>): Promise<AwardedContract | undefined>;
  deleteAwardedContract(id: number): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  async getOpportunities(filters?: OpportunityFilters): Promise<Opportunity[]> {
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

    if (filters?.setAside) {
      conditions.push(ilike(opportunities.setAside, `%${filters.setAside}%`));
    }

    // Determine sort order
    let orderBy;
    switch (filters?.sortBy) {
      case 'deadline':
        orderBy = asc(opportunities.responseDeadline);
        break;
      case 'agency':
        orderBy = asc(opportunities.agency);
        break;
      case 'recent':
      default:
        orderBy = desc(opportunities.postedDate);
    }

    const limit = filters?.limit || 100;

    return await db
      .select()
      .from(opportunities)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(orderBy)
      .limit(limit);
  }

  async getDistinctAgencies(): Promise<string[]> {
    const results = await db
      .selectDistinct({ agency: opportunities.agency })
      .from(opportunities)
      .where(sql`${opportunities.agency} IS NOT NULL`)
      .orderBy(asc(opportunities.agency))
      .limit(100);
    return results.map(r => r.agency).filter(Boolean) as string[];
  }

  async getDistinctSetAsides(): Promise<string[]> {
    const results = await db
      .selectDistinct({ setAside: opportunities.setAside })
      .from(opportunities)
      .where(sql`${opportunities.setAside} IS NOT NULL`)
      .orderBy(asc(opportunities.setAside));
    return results.map(r => r.setAside).filter(Boolean) as string[];
  }

  async getDistinctNaicsCodes(): Promise<string[]> {
    const results = await db
      .selectDistinct({ naicsCode: opportunities.naicsCode })
      .from(opportunities)
      .where(sql`${opportunities.naicsCode} IS NOT NULL`)
      .orderBy(asc(opportunities.naicsCode))
      .limit(200);
    return results.map(r => r.naicsCode).filter(Boolean) as string[];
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

  // Business Profiles
  async getBusinessProfile(userId: string): Promise<BusinessProfile | undefined> {
    const [profile] = await db.select().from(businessProfiles).where(eq(businessProfiles.userId, userId));
    return profile;
  }

  async upsertBusinessProfile(userId: string, data: InsertBusinessProfile): Promise<BusinessProfile> {
    const [existing] = await db.select().from(businessProfiles).where(eq(businessProfiles.userId, userId));

    if (existing) {
      const [updated] = await db
        .update(businessProfiles)
        .set({ ...data, updatedAt: new Date() })
        .where(eq(businessProfiles.userId, userId))
        .returning();
      return updated;
    } else {
      const [created] = await db
        .insert(businessProfiles)
        .values({ ...data, userId })
        .returning();
      return created;
    }
  }

  async getMatchingOpportunities(userId: string, limit: number = 50): Promise<Opportunity[]> {
    const profile = await this.getBusinessProfile(userId);
    if (!profile) return [];

    let conditions = [];

    // Match by NAICS codes
    if (profile.naicsCodes && profile.naicsCodes.length > 0) {
      conditions.push(
        sql`${opportunities.naicsCode} = ANY(${profile.naicsCodes})`
      );
    }

    // Match by certifications (set-aside types)
    if (profile.certifications && profile.certifications.length > 0) {
      const certConditions = profile.certifications.map(cert => {
        if (cert === '8(a)') return ilike(opportunities.setAside, '%8(a)%');
        if (cert === 'SDVOSB') return ilike(opportunities.setAside, '%Service-Disabled Veteran%');
        if (cert === 'HUBZone') return ilike(opportunities.setAside, '%HUBZone%');
        if (cert === 'WOSB') return ilike(opportunities.setAside, '%Women-Owned%');
        if (cert === 'Small Business') return ilike(opportunities.setAside, '%Small Business%');
        return ilike(opportunities.setAside, `%${cert}%`);
      });
      if (certConditions.length > 0) {
        conditions.push(or(...certConditions));
      }
    }

    // Match by preferred agencies
    if (profile.preferredAgencies && profile.preferredAgencies.length > 0) {
      const agencyConditions = profile.preferredAgencies.map(agency => 
        ilike(opportunities.agency, `%${agency}%`)
      );
      if (agencyConditions.length > 0) {
        conditions.push(or(...agencyConditions));
      }
    }

    // Match by service keywords in title/description
    if (profile.services && profile.services.length > 0) {
      const serviceConditions = profile.services.map(service => 
        or(
          ilike(opportunities.title, `%${service}%`),
          ilike(opportunities.description, `%${service}%`)
        )
      );
      if (serviceConditions.length > 0) {
        conditions.push(or(...serviceConditions));
      }
    }

    // If no matching criteria, return empty
    if (conditions.length === 0) return [];

    return await db
      .select()
      .from(opportunities)
      .where(or(...conditions))
      .orderBy(desc(opportunities.postedDate))
      .limit(limit);
  }

  // Awarded Contracts (Post-Award / Prime)
  async getAwardedContracts(userId: string): Promise<AwardedContract[]> {
    return await db
      .select()
      .from(awardedContracts)
      .where(eq(awardedContracts.userId, userId))
      .orderBy(desc(awardedContracts.createdAt));
  }

  async getAwardedContract(id: number): Promise<AwardedContract | undefined> {
    const [contract] = await db
      .select()
      .from(awardedContracts)
      .where(eq(awardedContracts.id, id));
    return contract;
  }

  async createAwardedContract(data: InsertAwardedContract): Promise<AwardedContract> {
    const [contract] = await db
      .insert(awardedContracts)
      .values(data)
      .returning();
    return contract;
  }

  async updateAwardedContract(id: number, data: Partial<InsertAwardedContract>): Promise<AwardedContract | undefined> {
    const [updated] = await db
      .update(awardedContracts)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(awardedContracts.id, id))
      .returning();
    return updated;
  }

  async deleteAwardedContract(id: number): Promise<void> {
    await db.delete(awardedContracts).where(eq(awardedContracts.id, id));
  }
}

export const storage = new DatabaseStorage();
