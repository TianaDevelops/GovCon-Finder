import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { api, errorSchemas, onboardingApi } from "@shared/routes";
import { ONBOARDING_STEPS } from "@shared/schema";
import { ONBOARDING_PREREQS, STEP_POINTS, MILESTONES } from "@shared/constants";
import { z } from "zod";
import { registerChatRoutes } from "./replit_integrations/chat";
import { registerImageRoutes } from "./replit_integrations/image";
import { setupAuth, registerAuthRoutes, isAuthenticated } from "./replit_integrations/auth";
import { stripeService } from "./stripeService";
import { db } from "./db";
import { sql } from "drizzle-orm";
import OpenAI from "openai";
import { syncFromSamGov, getLastSyncTime } from "./sam-sync";

// Initialize OpenAI client for the summary feature
const openai = new OpenAI({
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
});

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Setup authentication FIRST (before other routes)
  await setupAuth(app);
  registerAuthRoutes(app);

  // Register integration routes
  registerChatRoutes(app);
  registerImageRoutes(app);

  // --- Admin/Sync Routes ---
  
  app.get("/api/admin/sync-status", async (req, res) => {
    const lastSync = getLastSyncTime();
    const count = await storage.getOpportunitiesCount();
    res.json({
      lastSyncTime: lastSync?.toISOString() || null,
      opportunitiesCount: count,
      nextSyncIn: lastSync 
        ? Math.max(0, 12 * 60 * 60 * 1000 - (Date.now() - lastSync.getTime())) / 1000 / 60 + " minutes"
        : "Starting soon...",
    });
  });

  app.post("/api/admin/sync", isAuthenticated, async (req: any, res) => {
    try {
      console.log("Manual sync triggered by user:", req.user?.claims?.sub);
      const result = await syncFromSamGov();
      res.json(result);
    } catch (error) {
      res.status(500).json({ error: String(error) });
    }
  });

  // --- Opportunities Routes ---

  app.get(api.opportunities.list.path, async (req, res) => {
    try {
      const filters = {
        search: req.query.search as string,
        agency: req.query.agency as string,
        naics: req.query.naics as string,
        setAside: req.query.setAside as string,
        sortBy: req.query.sortBy as 'recent' | 'deadline' | 'agency',
        limit: req.query.limit ? parseInt(req.query.limit as string) : undefined,
      };
      const opportunities = await storage.getOpportunities(filters);
      res.json(opportunities);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch opportunities" });
    }
  });

  // Filter options endpoints
  app.get("/api/filter-options/agencies", async (req, res) => {
    try {
      const agencies = await storage.getDistinctAgencies();
      res.json(agencies);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch agencies" });
    }
  });

  app.get("/api/filter-options/set-asides", async (req, res) => {
    try {
      const setAsides = await storage.getDistinctSetAsides();
      res.json(setAsides);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch set-asides" });
    }
  });

  app.get("/api/filter-options/naics", async (req, res) => {
    try {
      const naics = await storage.getDistinctNaicsCodes();
      res.json(naics);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch NAICS codes" });
    }
  });

  app.get(api.opportunities.get.path, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const opportunity = await storage.getOpportunity(id);
      if (!opportunity) {
        return res.status(404).json({ message: "Opportunity not found" });
      }
      res.json(opportunity);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch opportunity" });
    }
  });

  app.post(api.opportunities.create.path, async (req, res) => {
    try {
      const input = api.opportunities.create.input.parse(req.body);
      const opportunity = await storage.createOpportunity(input);
      res.status(201).json(opportunity);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0].message });
      }
      res.status(500).json({ message: "Failed to create opportunity" });
    }
  });

  // --- Saved Opportunities Routes ---

  app.get(api.saved.list.path, async (req, res) => {
    try {
      const saved = await storage.getSavedOpportunities();
      res.json(saved);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch saved opportunities" });
    }
  });

  app.post(api.saved.create.path, async (req, res) => {
    try {
      const input = api.saved.create.input.parse(req.body);
      const saved = await storage.saveOpportunity(input);
      res.status(201).json(saved);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0].message });
      }
      res.status(500).json({ message: "Failed to save opportunity" });
    }
  });

  app.delete(api.saved.delete.path, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deleteSavedOpportunity(id);
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete saved opportunity" });
    }
  });

  // --- Business Profile Routes ---

  const profileInputSchema = z.object({
    businessName: z.string().nullable().optional(),
    description: z.string().nullable().optional(),
    naicsCodes: z.array(z.string()).nullable().optional(),
    certifications: z.array(z.string()).nullable().optional(),
    services: z.array(z.string()).nullable().optional(),
    capabilities: z.string().nullable().optional(),
    preferredAgencies: z.array(z.string()).nullable().optional(),
    minContractValue: z.number().nullable().optional(),
    maxContractValue: z.number().nullable().optional(),
    stateLocations: z.array(z.string()).nullable().optional(),
  });

  app.get("/api/profile", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) return res.status(401).json({ message: "Not authenticated" });
      
      const profile = await storage.getBusinessProfile(userId);
      res.json(profile || null);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch profile" });
    }
  });

  app.post("/api/profile", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) return res.status(401).json({ message: "Not authenticated" });
      
      const validation = profileInputSchema.safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({ message: "Invalid profile data", errors: validation.error.errors });
      }
      
      const profile = await storage.upsertBusinessProfile(userId, validation.data);
      res.json(profile);
    } catch (error) {
      res.status(500).json({ message: "Failed to save profile" });
    }
  });

  app.get("/api/profile/matches", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) return res.status(401).json({ message: "Not authenticated" });
      
      const limit = req.query.limit ? parseInt(req.query.limit as string) : 50;
      const matches = await storage.getMatchingOpportunities(userId, limit);
      res.json(matches);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch matching opportunities" });
    }
  });

  // --- SAM.gov Sync Route ---
  
  app.post("/api/sync", async (req, res) => {
    try {
      const result = await syncFromSamGov();
      if (result.error) {
        return res.status(400).json({ 
          success: false, 
          message: result.error,
          synced: 0 
        });
      }
      res.json({ 
        success: true, 
        message: `Synced ${result.synced} opportunities from SAM.gov`,
        synced: result.synced,
        total: result.total 
      });
    } catch (error) {
      console.error("Sync error:", error);
      res.status(500).json({ success: false, message: "Sync failed" });
    }
  });

  // --- Check if SAM API is configured ---
  app.get("/api/sync/status", async (req, res) => {
    const configured = !!process.env.SAM_API_KEY;
    res.json({ configured });
  });

  // --- AI Summary Route ---

  app.post(api.ai.summarize.path, async (req, res) => {
    try {
      const { text } = req.body;
      
      const prompt = `
        You are an expert government contract analyst. Summarize the following contract solicitation text.
        
        Text: "${text.substring(0, 15000)}"
        
        Return a JSON object with the following fields:
        1. summary: A clear, concise summary of what this contract is for (max 3 sentences).
        2. keyPoints: An array of 3-5 critical requirements or details (bullet points).
        3. eligibility: Who is eligible to bid (e.g., Small Business, Unrestricted, 8(a)).
        
        Format: JSON only.
      `;

      const completion = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [{ role: "user", content: prompt }],
        response_format: { type: "json_object" },
      });

      const responseContent = completion.choices[0].message.content;
      if (!responseContent) throw new Error("No response from AI");

      const result = JSON.parse(responseContent);
      res.json(result);

    } catch (error) {
      console.error("AI Summary Error:", error);
      res.status(500).json({ message: "Failed to generate summary" });
    }
  });

  // --- Onboarding Routes ---

  // Download prerequisites template as text file
  app.get("/api/onboarding/template", (req, res) => {
    let content = "==================================================\n";
    content += "   GOVSCOUT - CONTRACT READINESS PREP WORKSHEET\n";
    content += "==================================================\n\n";
    content += "Complete this worksheet before starting your SAM.gov registration.\n";
    content += "Having this information ready will make the process much faster!\n\n";
    content += "--------------------------------------------------\n\n";

    ONBOARDING_PREREQS.forEach((prereq, index) => {
      content += `${index + 1}. ${prereq.item}\n`;
      content += `   (${prereq.example})\n`;
      content += `   Your Answer: ________________________________________\n\n`;
    });

    content += "--------------------------------------------------\n";
    content += "TIPS:\n";
    content += "- Keep this document secure - it contains sensitive info\n";
    content += "- Double-check your EIN with IRS records\n";
    content += "- Look up NAICS codes at census.gov/naics\n";
    content += "--------------------------------------------------\n";
    content += "Ready to start? Visit SAM.gov to begin registration!\n";

    res.setHeader("Content-Type", "text/plain");
    res.setHeader("Content-Disposition", "attachment; filename=GovScout-Prep-Worksheet.txt");
    res.send(content);
  });

  app.get(onboardingApi.getSubscription.path, isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }
      const subscription = await storage.getUserSubscription(userId);
      const tier = subscription?.tier || "free";
      res.json({
        tier,
        isPremium: tier === "premium" || tier === "prime",
        isPrime: tier === "prime",
      });
    } catch (error) {
      console.error("Error getting subscription:", error);
      res.status(500).json({ message: "Failed to get subscription" });
    }
  });

  app.get(onboardingApi.getSteps.path, isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }
      
      // Paywall removed for testing - all authenticated users can access
      // TODO: Add monetization later (per-contract limits, search limits, etc.)

      // Get user's completed steps
      const userSteps = await storage.getOnboardingSteps(userId);
      const userStepsMap = new Map(userSteps.map(s => [s.stepKey, s]));

      // Merge with predefined steps (all steps are always returned, user progress is overlaid)
      const steps = ONBOARDING_STEPS.map(step => {
        const userStep = userStepsMap.get(step.key);
        return {
          ...step,
          completed: userStep?.completed ?? false,
          completedAt: userStep?.completedAt?.toISOString() ?? null,
          notes: userStep?.notes ?? null,
        };
      });

      const completedCount = steps.filter(s => s.completed).length;

      // Calculate points
      const totalPoints = steps
        .filter(s => s.completed)
        .reduce((sum, s) => sum + (STEP_POINTS[s.key] || 0), 0);

      // Calculate current milestone
      const currentMilestone = [...MILESTONES]
        .reverse()
        .find(m => totalPoints >= m.points);

      // Calculate next milestone
      const nextMilestone = MILESTONES.find(m => totalPoints < m.points);

      res.json({
        steps,
        completedCount,
        totalCount: steps.length,
        totalPoints,
        currentMilestone: currentMilestone || null,
        nextMilestone: nextMilestone || null,
        allMilestones: MILESTONES,
      });
    } catch (error) {
      console.error("Error getting onboarding steps:", error);
      res.status(500).json({ message: "Failed to get onboarding steps" });
    }
  });

  app.post("/api/onboarding/:stepKey", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }
      
      const { stepKey } = req.params;
      const { completed, notes } = req.body;

      // Paywall removed for testing - all authenticated users can update steps

      await storage.updateOnboardingStep(userId, stepKey, completed, notes);
      res.json({ success: true });
    } catch (error) {
      console.error("Error updating step:", error);
      res.status(500).json({ message: "Failed to update step" });
    }
  });

  // --- Stripe Checkout Routes ---

  // Get available products/prices (public endpoint for pricing page)
  app.get("/api/products", async (req, res) => {
    try {
      const result = await db.execute(sql`
        SELECT 
          p.id as product_id,
          p.name as product_name,
          p.description as product_description,
          pr.id as price_id,
          pr.unit_amount,
          pr.currency,
          pr.recurring
        FROM stripe.products p
        JOIN stripe.prices pr ON pr.product = p.id
        WHERE p.active = true AND pr.active = true
        ORDER BY pr.unit_amount
      `);
      res.json({ products: result.rows || [] });
    } catch (error) {
      // If stripe schema doesn't exist yet, return empty products
      console.log("Products not available yet:", error);
      res.json({ products: [] });
    }
  });

  // Create checkout session
  app.post("/api/checkout", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const userEmail = req.user.claims.email;
      const { priceId } = req.body;

      if (!priceId) {
        return res.status(400).json({ message: "Price ID is required" });
      }

      // Get or create stripe customer
      let subscription = await storage.getUserSubscription(userId);
      let customerId = subscription?.stripeCustomerId;

      if (!customerId) {
        const customer = await stripeService.createCustomer(userEmail || `user-${userId}@govscout.app`, userId);
        await storage.upsertUserSubscription(userId, { stripeCustomerId: customer.id });
        customerId = customer.id;
      }

      // Create checkout session
      const baseUrl = `https://${process.env.REPLIT_DOMAINS?.split(',')[0]}`;
      const session = await stripeService.createCheckoutSession(
        customerId,
        priceId,
        `${baseUrl}/onboarding?success=true`,
        `${baseUrl}/onboarding?canceled=true`
      );

      res.json({ url: session.url });
    } catch (error) {
      console.error("Checkout error:", error);
      res.status(500).json({ message: "Failed to create checkout session" });
    }
  });

  // Handle subscription webhook updates (called from stripe webhook)
  app.post("/api/subscription/update", async (req: any, res) => {
    try {
      const { userId, subscriptionId, status, tier } = req.body;
      
      if (status === 'active') {
        await storage.upsertUserSubscription(userId, {
          tier: tier || 'premium',
          stripeSubscriptionId: subscriptionId,
        });
      } else if (status === 'canceled' || status === 'unpaid') {
        await storage.upsertUserSubscription(userId, {
          tier: 'free',
        });
      }

      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ message: "Failed to update subscription" });
    }
  });

  // --- Awarded Contracts Routes (Post-Award / Prime) ---

  app.get("/api/awarded-contracts", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) return res.status(401).json({ message: "Not authenticated" });
      const contracts = await storage.getAwardedContracts(userId);
      res.json(contracts);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch awarded contracts" });
    }
  });

  app.get("/api/awarded-contracts/:id", isAuthenticated, async (req: any, res) => {
    try {
      const id = parseInt(req.params.id);
      const contract = await storage.getAwardedContract(id);
      if (!contract) return res.status(404).json({ message: "Contract not found" });
      // Ensure user owns it
      if (contract.userId !== req.user?.claims?.sub) return res.status(403).json({ message: "Forbidden" });
      res.json(contract);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch contract" });
    }
  });

  app.post("/api/awarded-contracts", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) return res.status(401).json({ message: "Not authenticated" });
      const contract = await storage.createAwardedContract({ ...req.body, userId });
      res.status(201).json(contract);
    } catch (error) {
      res.status(500).json({ message: "Failed to create contract" });
    }
  });

  app.patch("/api/awarded-contracts/:id", isAuthenticated, async (req: any, res) => {
    try {
      const id = parseInt(req.params.id);
      const existing = await storage.getAwardedContract(id);
      if (!existing) return res.status(404).json({ message: "Contract not found" });
      if (existing.userId !== req.user?.claims?.sub) return res.status(403).json({ message: "Forbidden" });
      const updated = await storage.updateAwardedContract(id, req.body);
      res.json(updated);
    } catch (error) {
      res.status(500).json({ message: "Failed to update contract" });
    }
  });

  app.delete("/api/awarded-contracts/:id", isAuthenticated, async (req: any, res) => {
    try {
      const id = parseInt(req.params.id);
      const existing = await storage.getAwardedContract(id);
      if (!existing) return res.status(404).json({ message: "Contract not found" });
      if (existing.userId !== req.user?.claims?.sub) return res.status(403).json({ message: "Forbidden" });
      await storage.deleteAwardedContract(id);
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete contract" });
    }
  });

  // --- Helper: verify contract ownership ---
  async function verifyContractOwnership(req: any, res: any, contractId: number): Promise<AwardedContract | null> {
    const contract = await storage.getAwardedContract(contractId);
    if (!contract) { res.status(404).json({ message: "Contract not found" }); return null; }
    if (contract.userId !== req.user?.claims?.sub) { res.status(403).json({ message: "Forbidden" }); return null; }
    return contract;
  }

  // --- Deliverables Routes ---
  app.get("/api/awarded-contracts/:id/deliverables", isAuthenticated, async (req: any, res) => {
    try {
      const contractId = parseInt(req.params.id);
      if (!await verifyContractOwnership(req, res, contractId)) return;
      const items = await storage.getDeliverables(contractId);
      res.json(items);
    } catch (error) { res.status(500).json({ message: "Failed to fetch deliverables" }); }
  });
  app.post("/api/awarded-contracts/:id/deliverables", isAuthenticated, async (req: any, res) => {
    try {
      const contractId = parseInt(req.params.id);
      if (!await verifyContractOwnership(req, res, contractId)) return;
      const item = await storage.createDeliverable({ ...req.body, contractId });
      res.status(201).json(item);
    } catch (error) { res.status(500).json({ message: "Failed to create deliverable" }); }
  });
  app.patch("/api/deliverables/:id", isAuthenticated, async (req: any, res) => {
    try {
      const id = parseInt(req.params.id);
      const d = await storage.getDeliverable(id);
      if (!d) return res.status(404).json({ message: "Not found" });
      const contract = await storage.getAwardedContract(d.contractId);
      if (!contract || contract.userId !== req.user?.claims?.sub) return res.status(403).json({ message: "Forbidden" });
      const updated = await storage.updateDeliverable(id, req.body);
      res.json(updated);
    } catch (error) { res.status(500).json({ message: "Failed to update deliverable" }); }
  });
  app.delete("/api/deliverables/:id", isAuthenticated, async (req: any, res) => {
    try {
      const id = parseInt(req.params.id);
      const d = await storage.getDeliverable(id);
      if (!d) return res.status(404).json({ message: "Not found" });
      const contract = await storage.getAwardedContract(d.contractId);
      if (!contract || contract.userId !== req.user?.claims?.sub) return res.status(403).json({ message: "Forbidden" });
      await storage.deleteDeliverable(id);
      res.status(204).send();
    } catch (error) { res.status(500).json({ message: "Failed to delete deliverable" }); }
  });

  // --- Invoices Routes ---
  app.get("/api/awarded-contracts/:id/invoices", isAuthenticated, async (req: any, res) => {
    try {
      const contractId = parseInt(req.params.id);
      if (!await verifyContractOwnership(req, res, contractId)) return;
      const items = await storage.getInvoices(contractId);
      res.json(items);
    } catch (error) { res.status(500).json({ message: "Failed to fetch invoices" }); }
  });
  app.post("/api/awarded-contracts/:id/invoices", isAuthenticated, async (req: any, res) => {
    try {
      const contractId = parseInt(req.params.id);
      if (!await verifyContractOwnership(req, res, contractId)) return;
      const item = await storage.createInvoice({ ...req.body, contractId });
      res.status(201).json(item);
    } catch (error) { res.status(500).json({ message: "Failed to create invoice" }); }
  });
  app.patch("/api/invoices/:id", isAuthenticated, async (req: any, res) => {
    try {
      const id = parseInt(req.params.id);
      const i = await storage.getInvoice(id);
      if (!i) return res.status(404).json({ message: "Not found" });
      const contract = await storage.getAwardedContract(i.contractId);
      if (!contract || contract.userId !== req.user?.claims?.sub) return res.status(403).json({ message: "Forbidden" });
      const updated = await storage.updateInvoice(id, req.body);
      res.json(updated);
    } catch (error) { res.status(500).json({ message: "Failed to update invoice" }); }
  });
  app.delete("/api/invoices/:id", isAuthenticated, async (req: any, res) => {
    try {
      const id = parseInt(req.params.id);
      const i = await storage.getInvoice(id);
      if (!i) return res.status(404).json({ message: "Not found" });
      const contract = await storage.getAwardedContract(i.contractId);
      if (!contract || contract.userId !== req.user?.claims?.sub) return res.status(403).json({ message: "Forbidden" });
      await storage.deleteInvoice(id);
      res.status(204).send();
    } catch (error) { res.status(500).json({ message: "Failed to delete invoice" }); }
  });

  // --- Modifications Routes ---
  app.get("/api/awarded-contracts/:id/modifications", isAuthenticated, async (req: any, res) => {
    try {
      const contractId = parseInt(req.params.id);
      if (!await verifyContractOwnership(req, res, contractId)) return;
      const items = await storage.getModifications(contractId);
      res.json(items);
    } catch (error) { res.status(500).json({ message: "Failed to fetch modifications" }); }
  });
  app.post("/api/awarded-contracts/:id/modifications", isAuthenticated, async (req: any, res) => {
    try {
      const contractId = parseInt(req.params.id);
      if (!await verifyContractOwnership(req, res, contractId)) return;
      const item = await storage.createModification({ ...req.body, contractId });
      res.status(201).json(item);
    } catch (error) { res.status(500).json({ message: "Failed to create modification" }); }
  });
  app.patch("/api/modifications/:id", isAuthenticated, async (req: any, res) => {
    try {
      const id = parseInt(req.params.id);
      const m = await storage.getModification(id);
      if (!m) return res.status(404).json({ message: "Not found" });
      const contract = await storage.getAwardedContract(m.contractId);
      if (!contract || contract.userId !== req.user?.claims?.sub) return res.status(403).json({ message: "Forbidden" });
      const updated = await storage.updateModification(id, req.body);
      res.json(updated);
    } catch (error) { res.status(500).json({ message: "Failed to update modification" }); }
  });
  app.delete("/api/modifications/:id", isAuthenticated, async (req: any, res) => {
    try {
      const id = parseInt(req.params.id);
      const m = await storage.getModification(id);
      if (!m) return res.status(404).json({ message: "Not found" });
      const contract = await storage.getAwardedContract(m.contractId);
      if (!contract || contract.userId !== req.user?.claims?.sub) return res.status(403).json({ message: "Forbidden" });
      await storage.deleteModification(id);
      res.status(204).send();
    } catch (error) { res.status(500).json({ message: "Failed to delete modification" }); }
  });

  // --- Compliance Routes ---
  app.get("/api/awarded-contracts/:id/compliance", isAuthenticated, async (req: any, res) => {
    try {
      const contractId = parseInt(req.params.id);
      if (!await verifyContractOwnership(req, res, contractId)) return;
      const items = await storage.getComplianceItems(contractId);
      res.json(items);
    } catch (error) { res.status(500).json({ message: "Failed to fetch compliance items" }); }
  });
  app.post("/api/awarded-contracts/:id/compliance", isAuthenticated, async (req: any, res) => {
    try {
      const contractId = parseInt(req.params.id);
      if (!await verifyContractOwnership(req, res, contractId)) return;
      const item = await storage.createComplianceItem({ ...req.body, contractId });
      res.status(201).json(item);
    } catch (error) { res.status(500).json({ message: "Failed to create compliance item" }); }
  });
  app.patch("/api/compliance/:id", isAuthenticated, async (req: any, res) => {
    try {
      const id = parseInt(req.params.id);
      const c = await storage.getComplianceItem(id);
      if (!c) return res.status(404).json({ message: "Not found" });
      const contract = await storage.getAwardedContract(c.contractId);
      if (!contract || contract.userId !== req.user?.claims?.sub) return res.status(403).json({ message: "Forbidden" });
      const updated = await storage.updateComplianceItem(id, req.body);
      res.json(updated);
    } catch (error) { res.status(500).json({ message: "Failed to update compliance item" }); }
  });
  app.delete("/api/compliance/:id", isAuthenticated, async (req: any, res) => {
    try {
      const id = parseInt(req.params.id);
      const c = await storage.getComplianceItem(id);
      if (!c) return res.status(404).json({ message: "Not found" });
      const contract = await storage.getAwardedContract(c.contractId);
      if (!contract || contract.userId !== req.user?.claims?.sub) return res.status(403).json({ message: "Forbidden" });
      await storage.deleteComplianceItem(id);
      res.status(204).send();
    } catch (error) { res.status(500).json({ message: "Failed to delete compliance item" }); }
  });

  // --- Team Routes ---
  app.get("/api/awarded-contracts/:id/team", isAuthenticated, async (req: any, res) => {
    try {
      const contractId = parseInt(req.params.id);
      if (!await verifyContractOwnership(req, res, contractId)) return;
      const items = await storage.getTeamMembers(contractId);
      res.json(items);
    } catch (error) { res.status(500).json({ message: "Failed to fetch team members" }); }
  });
  app.post("/api/awarded-contracts/:id/team", isAuthenticated, async (req: any, res) => {
    try {
      const contractId = parseInt(req.params.id);
      if (!await verifyContractOwnership(req, res, contractId)) return;
      const item = await storage.createTeamMember({ ...req.body, contractId });
      res.status(201).json(item);
    } catch (error) { res.status(500).json({ message: "Failed to add team member" }); }
  });
  app.patch("/api/team/:id", isAuthenticated, async (req: any, res) => {
    try {
      const id = parseInt(req.params.id);
      const t = await storage.getTeamMember(id);
      if (!t) return res.status(404).json({ message: "Not found" });
      const contract = await storage.getAwardedContract(t.contractId);
      if (!contract || contract.userId !== req.user?.claims?.sub) return res.status(403).json({ message: "Forbidden" });
      const updated = await storage.updateTeamMember(id, req.body);
      res.json(updated);
    } catch (error) { res.status(500).json({ message: "Failed to update team member" }); }
  });
  app.delete("/api/team/:id", isAuthenticated, async (req: any, res) => {
    try {
      const id = parseInt(req.params.id);
      const t = await storage.getTeamMember(id);
      if (!t) return res.status(404).json({ message: "Not found" });
      const contract = await storage.getAwardedContract(t.contractId);
      if (!contract || contract.userId !== req.user?.claims?.sub) return res.status(403).json({ message: "Forbidden" });
      await storage.deleteTeamMember(id);
      res.status(204).send();
    } catch (error) { res.status(500).json({ message: "Failed to delete team member" }); }
  });

  // --- Budget Routes ---
  app.get("/api/awarded-contracts/:id/budget", isAuthenticated, async (req: any, res) => {
    try {
      const contractId = parseInt(req.params.id);
      if (!await verifyContractOwnership(req, res, contractId)) return;
      const budget = await storage.getContractBudget(contractId);
      if (!budget) return res.status(404).json({ message: "No budget set" });
      res.json(budget);
    } catch (error) { res.status(500).json({ message: "Failed to fetch budget" }); }
  });
  app.post("/api/awarded-contracts/:id/budget", isAuthenticated, async (req: any, res) => {
    try {
      const contractId = parseInt(req.params.id);
      if (!await verifyContractOwnership(req, res, contractId)) return;
      const budget = await storage.upsertContractBudget(contractId, { ...req.body, contractId });
      res.status(201).json(budget);
    } catch (error) { res.status(500).json({ message: "Failed to set budget" }); }
  });
  app.patch("/api/awarded-contracts/:id/budget", isAuthenticated, async (req: any, res) => {
    try {
      const contractId = parseInt(req.params.id);
      if (!await verifyContractOwnership(req, res, contractId)) return;
      const budget = await storage.updateContractBudget(contractId, req.body);
      res.json(budget);
    } catch (error) { res.status(500).json({ message: "Failed to update budget" }); }
  });

  // --- Seed Data ---
  await seedDatabase();

  return httpServer;
}

async function seedDatabase() {
  const existing = await storage.getOpportunities();
  if (existing.length === 0) {
    // Use recent dates (relative to "today" Jan 4, 2026)
    const today = new Date();
    const daysAgo = (n: number) => {
      const d = new Date(today);
      d.setDate(d.getDate() - n);
      return d;
    };
    const daysFromNow = (n: number) => {
      const d = new Date(today);
      d.setDate(d.getDate() + n);
      return d;
    };

    const opportunities = [
      {
        title: "Enterprise IT Support Services (EITSS)",
        agency: "Department of State",
        description: "The Department of State requires comprehensive enterprise IT support services including help desk, infrastructure management, and cloud migration support for 50+ locations worldwide. This is a critical infrastructure project to modernize diplomatic communications.",
        postedDate: daysAgo(5),
        responseDeadline: daysFromNow(30),
        solicitationNumber: "19AQMM26R0001",
        naicsCode: "541513",
        setAside: "Unrestricted",
        active: true,
        tags: ["IT Support", "Cloud", "Global"],
      },
      {
        title: "AI-Powered Data Analytics Platform",
        agency: "Department of Defense (DoD)",
        description: "Development and deployment of an AI/ML platform to analyze logistics data in real-time. The solution must integrate with existing legacy systems and provide predictive maintenance capabilities for vehicle fleets. Requires Top Secret clearance for key personnel.",
        postedDate: daysAgo(3),
        responseDeadline: daysFromNow(45),
        solicitationNumber: "W911QY-26-R-0012",
        naicsCode: "541512",
        setAside: "Small Business",
        active: true,
        tags: ["AI/ML", "Logistics", "DoD"],
      },
      {
        title: "Cybersecurity Compliance & Auditing Services",
        agency: "Department of Homeland Security (DHS)",
        description: "Services to conduct annual FISMA audits and penetration testing for agency web applications. Contractor will provide detailed vulnerability reports and remediation recommendations. Must be FedRAMP certified.",
        postedDate: daysAgo(7),
        responseDeadline: daysFromNow(21),
        solicitationNumber: "70FA4026Q00005",
        naicsCode: "541519",
        setAside: "8(a) Sole Source",
        active: true,
        tags: ["Cybersecurity", "Audit", "FISMA"],
      },
      {
        title: "Modern Web Application Development",
        agency: "General Services Administration (GSA)",
        description: "Agile development services to rebuild the agency's public-facing portal using modern JavaScript frameworks (React/Node.js). The project focuses on improving accessibility (Section 508) and mobile responsiveness.",
        postedDate: daysAgo(2),
        responseDeadline: daysFromNow(60),
        solicitationNumber: "47QTCK26Q0002",
        naicsCode: "541511",
        setAside: "Women-Owned Small Business",
        active: true,
        tags: ["Web Dev", "Agile", "Modernization"],
      },
      {
        title: "Digital Training Content Creation",
        agency: "Department of Education",
        description: "Creation of interactive digital training modules for federal grant recipients. Includes video production, graphic design, and LMS integration services.",
        postedDate: daysAgo(1),
        responseDeadline: daysFromNow(14),
        solicitationNumber: "91990026R0008",
        naicsCode: "611420",
        setAside: "Service-Disabled Veteran-Owned",
        active: true,
        tags: ["Training", "Education", "Digital Media"],
      }
    ];

    for (const opp of opportunities) {
      await storage.createOpportunity(opp);
    }
    console.log("Seeded database with sample opportunities");
  }
}
