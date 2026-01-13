import { z } from 'zod';
import { insertOpportunitySchema, insertSavedOpportunitySchema, opportunities, savedOpportunities } from './schema';

// ============================================
// SHARED ERROR SCHEMAS
// ============================================
export const errorSchemas = {
  validation: z.object({
    message: z.string(),
    field: z.string().optional(),
  }),
  notFound: z.object({
    message: z.string(),
  }),
  internal: z.object({
    message: z.string(),
  }),
};

// ============================================
// API CONTRACT
// ============================================
export const api = {
  opportunities: {
    list: {
      method: 'GET' as const,
      path: '/api/opportunities',
      input: z.object({
        search: z.string().optional(),
        agency: z.string().optional(),
        naics: z.string().optional()
      }).optional(),
      responses: {
        200: z.array(z.custom<typeof opportunities.$inferSelect>()),
      },
    },
    get: {
      method: 'GET' as const,
      path: '/api/opportunities/:id',
      responses: {
        200: z.custom<typeof opportunities.$inferSelect>(),
        404: errorSchemas.notFound,
      },
    },
    // Admin/Seed route (optional, but good for seeding)
    create: {
      method: 'POST' as const,
      path: '/api/opportunities',
      input: insertOpportunitySchema,
      responses: {
        201: z.custom<typeof opportunities.$inferSelect>(),
        400: errorSchemas.validation,
      },
    }
  },
  saved: {
    list: {
      method: 'GET' as const,
      path: '/api/saved',
      responses: {
        200: z.array(z.custom<typeof savedOpportunities.$inferSelect & { opportunity: typeof opportunities.$inferSelect }>()),
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/saved',
      input: insertSavedOpportunitySchema,
      responses: {
        201: z.custom<typeof savedOpportunities.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    delete: {
      method: 'DELETE' as const,
      path: '/api/saved/:id',
      responses: {
        204: z.void(),
        404: errorSchemas.notFound,
      },
    }
  },
  ai: {
    summarize: {
      method: 'POST' as const,
      path: '/api/ai/summarize',
      input: z.object({ text: z.string() }),
      responses: {
        200: z.object({
          summary: z.string(),
          keyPoints: z.array(z.string()),
          eligibility: z.string()
        }),
        500: errorSchemas.internal
      }
    }
  }
};

// ============================================
// HELPER
// ============================================
export function buildUrl(path: string, params?: Record<string, string | number>): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}

// ============================================
// ONBOARDING API (Premium Feature)
// ============================================
const milestoneSchema = z.object({
  points: z.number(),
  title: z.string(),
  description: z.string(),
});

export const onboardingApi = {
  getSteps: {
    method: 'GET' as const,
    path: '/api/onboarding',
    responses: {
      200: z.object({
        steps: z.array(z.object({
          key: z.string(),
          title: z.string(),
          description: z.string(),
          link: z.string().optional(),
          order: z.number(),
          completed: z.boolean(),
          completedAt: z.string().nullable().optional(),
          notes: z.string().nullable().optional(),
        })),
        completedCount: z.number(),
        totalCount: z.number(),
        totalPoints: z.number(),
        currentMilestone: milestoneSchema.nullable(),
        nextMilestone: milestoneSchema.nullable(),
        allMilestones: z.array(milestoneSchema),
      }),
      401: errorSchemas.notFound,
      403: z.object({ message: z.string() }), // Not premium
    },
  },
  updateStep: {
    method: 'POST' as const,
    path: '/api/onboarding/:stepKey',
    input: z.object({
      completed: z.boolean(),
      notes: z.string().optional(),
    }),
    responses: {
      200: z.object({ success: z.boolean() }),
      401: errorSchemas.notFound,
      403: z.object({ message: z.string() }),
    },
  },
  getSubscription: {
    method: 'GET' as const,
    path: '/api/subscription',
    responses: {
      200: z.object({
        tier: z.string(),
        isPremium: z.boolean(),
      }),
      401: errorSchemas.notFound,
    },
  },
};

// ============================================
// TYPE HELPERS
// ============================================
export type OpportunityInput = z.infer<typeof api.opportunities.create.input>;
export type SaveOpportunityInput = z.infer<typeof api.saved.create.input>;
export type SummarizeInput = z.infer<typeof api.ai.summarize.input>;
export type SummaryResponse = z.infer<typeof api.ai.summarize.responses[200]>;
