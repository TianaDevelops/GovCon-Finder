import {
  opportunities,
  savedOpportunities,
  onboardingSteps,
  userSubscriptions,
  businessProfiles,
  awardedContracts,
  contractDeliverables,
  contractInvoices,
  contractModifications,
  contractCompliance,
  contractTeam,
  contractBudgets,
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
  type ContractDeliverable,
  type InsertContractDeliverable,
  type ContractInvoice,
  type InsertContractInvoice,
  type ContractModification,
  type InsertContractModification,
  type ContractCompliance,
  type InsertContractCompliance,
  type ContractTeam,
  type InsertContractTeam,
  type ContractBudget,
  type InsertContractBudget,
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

  // --- Deliverables (CDRLs) ---
  async getDeliverables(contractId: number): Promise<ContractDeliverable[]> {
    return await db.select().from(contractDeliverables).where(eq(contractDeliverables.contractId, contractId)).orderBy(contractDeliverables.dueDate);
  }

  async getDeliverable(id: number): Promise<ContractDeliverable | undefined> {
    const [d] = await db.select().from(contractDeliverables).where(eq(contractDeliverables.id, id));
    return d;
  }

  async createDeliverable(data: InsertContractDeliverable): Promise<ContractDeliverable> {
    const [d] = await db.insert(contractDeliverables).values(data).returning();
    return d;
  }

  async updateDeliverable(id: number, data: Partial<InsertContractDeliverable>): Promise<ContractDeliverable | undefined> {
    const [d] = await db.update(contractDeliverables).set(data).where(eq(contractDeliverables.id, id)).returning();
    return d;
  }

  async deleteDeliverable(id: number): Promise<void> {
    await db.delete(contractDeliverables).where(eq(contractDeliverables.id, id));
  }

  // --- Invoices ---
  async getInvoices(contractId: number): Promise<ContractInvoice[]> {
    return await db.select().from(contractInvoices).where(eq(contractInvoices.contractId, contractId)).orderBy(desc(contractInvoices.submittedDate));
  }

  async getInvoice(id: number): Promise<ContractInvoice | undefined> {
    const [i] = await db.select().from(contractInvoices).where(eq(contractInvoices.id, id));
    return i;
  }

  async createInvoice(data: InsertContractInvoice): Promise<ContractInvoice> {
    const [i] = await db.insert(contractInvoices).values(data).returning();
    return i;
  }

  async updateInvoice(id: number, data: Partial<InsertContractInvoice>): Promise<ContractInvoice | undefined> {
    const [i] = await db.update(contractInvoices).set(data).where(eq(contractInvoices.id, id)).returning();
    return i;
  }

  async deleteInvoice(id: number): Promise<void> {
    await db.delete(contractInvoices).where(eq(contractInvoices.id, id));
  }

  // --- Modifications ---
  async getModifications(contractId: number): Promise<ContractModification[]> {
    return await db.select().from(contractModifications).where(eq(contractModifications.contractId, contractId)).orderBy(desc(contractModifications.createdAt));
  }

  async getModification(id: number): Promise<ContractModification | undefined> {
    const [m] = await db.select().from(contractModifications).where(eq(contractModifications.id, id));
    return m;
  }

  async createModification(data: InsertContractModification): Promise<ContractModification> {
    const [m] = await db.insert(contractModifications).values(data).returning();
    return m;
  }

  async updateModification(id: number, data: Partial<InsertContractModification>): Promise<ContractModification | undefined> {
    const [m] = await db.update(contractModifications).set(data).where(eq(contractModifications.id, id)).returning();
    return m;
  }

  async deleteModification(id: number): Promise<void> {
    await db.delete(contractModifications).where(eq(contractModifications.id, id));
  }

  // --- Compliance ---
  async getComplianceItems(contractId: number): Promise<ContractCompliance[]> {
    return await db.select().from(contractCompliance).where(eq(contractCompliance.contractId, contractId)).orderBy(contractCompliance.dueDate);
  }

  async getComplianceItem(id: number): Promise<ContractCompliance | undefined> {
    const [c] = await db.select().from(contractCompliance).where(eq(contractCompliance.id, id));
    return c;
  }

  async createComplianceItem(data: InsertContractCompliance): Promise<ContractCompliance> {
    const [c] = await db.insert(contractCompliance).values(data).returning();
    return c;
  }

  async updateComplianceItem(id: number, data: Partial<InsertContractCompliance>): Promise<ContractCompliance | undefined> {
    const [c] = await db.update(contractCompliance).set(data).where(eq(contractCompliance.id, id)).returning();
    return c;
  }

  async deleteComplianceItem(id: number): Promise<void> {
    await db.delete(contractCompliance).where(eq(contractCompliance.id, id));
  }

  // --- Team ---
  async getTeamMembers(contractId: number): Promise<ContractTeam[]> {
    return await db.select().from(contractTeam).where(eq(contractTeam.contractId, contractId)).orderBy(contractTeam.role);
  }

  async getTeamMember(id: number): Promise<ContractTeam | undefined> {
    const [t] = await db.select().from(contractTeam).where(eq(contractTeam.id, id));
    return t;
  }

  async createTeamMember(data: InsertContractTeam): Promise<ContractTeam> {
    const [t] = await db.insert(contractTeam).values(data).returning();
    return t;
  }

  async updateTeamMember(id: number, data: Partial<InsertContractTeam>): Promise<ContractTeam | undefined> {
    const [t] = await db.update(contractTeam).set(data).where(eq(contractTeam.id, id)).returning();
    return t;
  }

  async deleteTeamMember(id: number): Promise<void> {
    await db.delete(contractTeam).where(eq(contractTeam.id, id));
  }

  // --- Budget ---
  async getContractBudget(contractId: number): Promise<ContractBudget | undefined> {
    const [b] = await db.select().from(contractBudgets).where(eq(contractBudgets.contractId, contractId));
    return b;
  }

  async upsertContractBudget(contractId: number, data: InsertContractBudget): Promise<ContractBudget> {
    const [existing] = await db.select().from(contractBudgets).where(eq(contractBudgets.contractId, contractId));
    if (existing) {
      const [updated] = await db.update(contractBudgets).set({ ...data, updatedAt: new Date() }).where(eq(contractBudgets.id, existing.id)).returning();
      return updated;
    } else {
      const [created] = await db.insert(contractBudgets).values(data).returning();
      return created;
    }
  }

  async updateContractBudget(contractId: number, data: Partial<InsertContractBudget>): Promise<ContractBudget | undefined> {
    const [existing] = await db.select().from(contractBudgets).where(eq(contractBudgets.contractId, contractId));
    if (!existing) return undefined;
    const [updated] = await db.update(contractBudgets).set({ ...data, updatedAt: new Date() }).where(eq(contractBudgets.id, existing.id)).returning();
    return updated;
  }
}

export const storage = new DatabaseStorage();
