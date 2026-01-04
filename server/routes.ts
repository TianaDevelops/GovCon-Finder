import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { api, errorSchemas } from "@shared/routes";
import { z } from "zod";
import { registerChatRoutes } from "./replit_integrations/chat";
import { registerImageRoutes } from "./replit_integrations/image";
import OpenAI from "openai";

// Initialize OpenAI client for the summary feature
const openai = new OpenAI({
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
});

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Register integration routes
  registerChatRoutes(app);
  registerImageRoutes(app);

  // --- Opportunities Routes ---

  app.get(api.opportunities.list.path, async (req, res) => {
    try {
      const filters = {
        search: req.query.search as string,
        agency: req.query.agency as string,
        naics: req.query.naics as string,
      };
      const opportunities = await storage.getOpportunities(filters);
      res.json(opportunities);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch opportunities" });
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
        model: "gpt-5.1",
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

  // --- Seed Data ---
  await seedDatabase();

  return httpServer;
}

async function seedDatabase() {
  const existing = await storage.getOpportunities();
  if (existing.length === 0) {
    const opportunities = [
      {
        title: "Enterprise IT Support Services (EITSS)",
        agency: "Department of State",
        description: "The Department of State requires comprehensive enterprise IT support services including help desk, infrastructure management, and cloud migration support for 50+ locations worldwide. This is a critical infrastructure project to modernize diplomatic communications.",
        postedDate: new Date("2024-01-15"),
        responseDeadline: new Date("2024-03-01"),
        solicitationNumber: "19AQMM24R0001",
        naicsCode: "541513",
        setAside: "Unrestricted",
        active: true,
        tags: ["IT Support", "Cloud", "Global"],
      },
      {
        title: "AI-Powered Data Analytics Platform",
        agency: "Department of Defense (DoD)",
        description: "Development and deployment of an AI/ML platform to analyze logistics data in real-time. The solution must integrate with existing legacy systems and provide predictive maintenance capabilities for vehicle fleets. Requires Top Secret clearance for key personnel.",
        postedDate: new Date("2024-02-01"),
        responseDeadline: new Date("2024-03-15"),
        solicitationNumber: "W911QY-24-R-0012",
        naicsCode: "541512",
        setAside: "Small Business",
        active: true,
        tags: ["AI/ML", "Logistics", "DoD"],
      },
      {
        title: "Cybersecurity Compliance & Auditing Services",
        agency: "Department of Homeland Security (DHS)",
        description: "Services to conduct annual FISMA audits and penetration testing for agency web applications. Contractor will provide detailed vulnerability reports and remediation recommendations. Must be FedRAMP certified.",
        postedDate: new Date("2024-02-10"),
        responseDeadline: new Date("2024-03-20"),
        solicitationNumber: "70FA4024Q00005",
        naicsCode: "541519",
        setAside: "8(a) Sole Source",
        active: true,
        tags: ["Cybersecurity", "Audit", "FISMA"],
      },
      {
        title: "Modern Web Application Development",
        agency: "General Services Administration (GSA)",
        description: "Agile development services to rebuild the agency's public-facing portal using modern JavaScript frameworks (React/Node.js). The project focuses on improving accessibility (Section 508) and mobile responsiveness.",
        postedDate: new Date("2024-02-15"),
        responseDeadline: new Date("2024-04-01"),
        solicitationNumber: "47QTCK24Q0002",
        naicsCode: "541511",
        setAside: "Women-Owned Small Business",
        active: true,
        tags: ["Web Dev", "Agile", "Modernization"],
      },
      {
        title: "Digital Training Content Creation",
        agency: "Department of Education",
        description: "Creation of interactive digital training modules for federal grant recipients. Includes video production, graphic design, and LMS integration services.",
        postedDate: new Date("2024-02-20"),
        responseDeadline: new Date("2024-03-25"),
        solicitationNumber: "91990024R0008",
        naicsCode: "611420",
        setAside: "Service-Disabled Veteran-Owned",
        active: true,
        tags: ["Training", "Education", "Digital Media"],
      }
    ];

    for (const opp of opportunities) {
      await storage.createOpportunity(opp);
    }
    console.log("Seeded database with opportunities");
  }
}
