import { db } from "./db";
import { opportunities } from "@shared/schema";
import { eq } from "drizzle-orm";

interface SamOpportunity {
  noticeId: string;
  title: string;
  description?: string;
  fullParentPathName?: string;
  department?: string;
  postedDate: string;
  responseDeadLine?: string;
  solicitationNumber?: string;
  naicsCode?: string;
  typeOfSetAside?: string;
  typeOfSetAsideDescription?: string;
  uiLink?: string;
}

interface SamApiResponse {
  totalRecords: number;
  opportunitiesData: SamOpportunity[];
}

export async function syncFromSamGov(): Promise<{ synced: number; total: number; error?: string }> {
  const apiKey = process.env.SAM_API_KEY;
  
  if (!apiKey) {
    return { synced: 0, total: 0, error: "SAM_API_KEY not configured" };
  }

  try {
    // Get opportunities posted in the last 30 days
    const today = new Date();
    const thirtyDaysAgo = new Date(today);
    thirtyDaysAgo.setDate(today.getDate() - 30);
    
    const formatDate = (d: Date) => {
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const dd = String(d.getDate()).padStart(2, '0');
      const yyyy = d.getFullYear();
      return `${mm}/${dd}/${yyyy}`;
    };

    const params = new URLSearchParams({
      api_key: apiKey,
      postedFrom: formatDate(thirtyDaysAgo),
      postedTo: formatDate(today),
      limit: '100',
      ptype: 'o', // Opportunities
    });

    const response = await fetch(
      `https://api.sam.gov/opportunities/v2/search?${params.toString()}`,
      {
        headers: {
          'Accept': 'application/json',
        },
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      console.error("SAM.gov API error:", response.status, errorText);
      return { synced: 0, total: 0, error: `API error: ${response.status}` };
    }

    const data: SamApiResponse = await response.json();
    let synced = 0;

    for (const opp of data.opportunitiesData || []) {
      // Check if already exists
      const existing = await db
        .select()
        .from(opportunities)
        .where(eq(opportunities.samId, opp.noticeId))
        .limit(1);

      const opportunityData = {
        samId: opp.noticeId,
        title: opp.title || "Untitled Opportunity",
        description: opp.description || opp.fullParentPathName || "No description provided",
        agency: opp.department || opp.fullParentPathName?.split(".")[0] || "Federal Agency",
        postedDate: new Date(opp.postedDate),
        responseDeadline: opp.responseDeadLine ? new Date(opp.responseDeadLine) : null,
        solicitationNumber: opp.solicitationNumber || null,
        naicsCode: opp.naicsCode || null,
        setAside: opp.typeOfSetAsideDescription || opp.typeOfSetAside || null,
        link: opp.uiLink || `https://sam.gov/opp/${opp.noticeId}/view`,
        active: true,
        tags: extractTags(opp),
        lastSyncedAt: new Date(),
      };

      if (existing.length > 0) {
        // Update existing
        await db
          .update(opportunities)
          .set(opportunityData)
          .where(eq(opportunities.samId, opp.noticeId));
      } else {
        // Insert new
        await db.insert(opportunities).values(opportunityData);
      }
      synced++;
    }

    console.log(`Synced ${synced} opportunities from SAM.gov`);
    return { synced, total: data.totalRecords || synced };

  } catch (error) {
    console.error("SAM.gov sync error:", error);
    return { synced: 0, total: 0, error: String(error) };
  }
}

function extractTags(opp: SamOpportunity): string[] {
  const tags: string[] = [];
  
  if (opp.naicsCode) {
    // Map common NAICS codes to readable tags
    const naicsMap: Record<string, string> = {
      "541511": "Software Dev",
      "541512": "IT Services",
      "541513": "IT Management",
      "541519": "IT Other",
      "541330": "Engineering",
      "541611": "Consulting",
      "541690": "Scientific R&D",
      "561210": "Security Services",
    };
    tags.push(naicsMap[opp.naicsCode] || `NAICS ${opp.naicsCode}`);
  }
  
  if (opp.typeOfSetAside) {
    tags.push(opp.typeOfSetAside);
  }
  
  return tags;
}
