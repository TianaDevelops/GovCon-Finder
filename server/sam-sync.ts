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

// Track last sync time
let lastSyncTime: Date | null = null;
let syncScheduleInterval: NodeJS.Timeout | null = null;

export function getLastSyncTime(): Date | null {
  return lastSyncTime;
}

export async function syncFromSamGov(): Promise<{ synced: number; total: number; error?: string }> {
  const apiKey = process.env.SAM_API_KEY;
  
  if (!apiKey) {
    console.log("SAM_API_KEY not configured - skipping sync");
    return { synced: 0, total: 0, error: "SAM_API_KEY not configured" };
  }

  console.log(`Starting SAM.gov sync at ${new Date().toISOString()}...`);

  try {
    // Get opportunities posted in the last 90 days (broader window for full coverage)
    const today = new Date();
    const ninetyDaysAgo = new Date(today);
    ninetyDaysAgo.setDate(today.getDate() - 90);
    
    const formatDate = (d: Date) => {
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const dd = String(d.getDate()).padStart(2, '0');
      const yyyy = d.getFullYear();
      return `${mm}/${dd}/${yyyy}`;
    };

    let totalSynced = 0;
    let offset = 0;
    const pageSize = 1000; // Max allowed by SAM.gov API
    let totalRecords = 0;
    let hasMore = true;

    // Paginate through all results
    while (hasMore) {
      const params = new URLSearchParams({
        postedFrom: formatDate(ninetyDaysAgo),
        postedTo: formatDate(today),
        limit: String(pageSize),
        offset: String(offset),
        ptype: 'o', // Opportunities only
      });

      const response = await fetch(
        `https://api.sam.gov/opportunities/v2/search?${params.toString()}`,
        {
          headers: {
            'X-Api-Key': apiKey,
            'Accept': 'application/json',
          },
        }
      );

      if (!response.ok) {
        const errorText = await response.text();
        console.error("SAM.gov API error:", response.status, errorText);
        
        // Check for rate limit (429)
        if (response.status === 429) {
          console.log("Rate limit hit - stopping sync for today");
          return { synced: totalSynced, total: totalRecords, error: "Rate limit reached" };
        }
        
        return { synced: totalSynced, total: totalRecords, error: `API error: ${response.status}` };
      }

      const data: SamApiResponse = await response.json();
      totalRecords = data.totalRecords || 0;
      
      const opportunities_data = data.opportunitiesData || [];
      
      if (opportunities_data.length === 0) {
        hasMore = false;
        break;
      }

      // Process this batch
      for (const opp of opportunities_data) {
        await upsertOpportunity(opp);
        totalSynced++;
      }

      console.log(`Synced batch: ${totalSynced}/${totalRecords} opportunities`);
      
      offset += pageSize;
      
      // Stop if we've processed all records or hit API limits
      if (offset >= totalRecords || opportunities_data.length < pageSize) {
        hasMore = false;
      }
      
      // Small delay to be respectful of API
      await new Promise(resolve => setTimeout(resolve, 100));
    }

    lastSyncTime = new Date();
    console.log(`SAM.gov sync complete: ${totalSynced} opportunities synced at ${lastSyncTime.toISOString()}`);
    return { synced: totalSynced, total: totalRecords };

  } catch (error) {
    console.error("SAM.gov sync error:", error);
    return { synced: 0, total: 0, error: String(error) };
  }
}

async function upsertOpportunity(opp: SamOpportunity): Promise<void> {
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
    await db
      .update(opportunities)
      .set(opportunityData)
      .where(eq(opportunities.samId, opp.noticeId));
  } else {
    await db.insert(opportunities).values(opportunityData);
  }
}

// Schedule sync to run twice daily (every 12 hours)
export function startSyncSchedule(): void {
  if (syncScheduleInterval) {
    console.log("Sync schedule already running");
    return;
  }

  const TWELVE_HOURS = 12 * 60 * 60 * 1000;
  
  console.log("Starting SAM.gov sync schedule (every 12 hours)");
  
  // Run initial sync after a short delay (let server fully start)
  setTimeout(() => {
    console.log("Running initial SAM.gov sync...");
    syncFromSamGov().catch(err => console.error("Initial sync failed:", err));
  }, 10000); // 10 second delay
  
  // Schedule recurring syncs every 12 hours
  syncScheduleInterval = setInterval(() => {
    console.log("Running scheduled SAM.gov sync...");
    syncFromSamGov().catch(err => console.error("Scheduled sync failed:", err));
  }, TWELVE_HOURS);
}

export function stopSyncSchedule(): void {
  if (syncScheduleInterval) {
    clearInterval(syncScheduleInterval);
    syncScheduleInterval = null;
    console.log("Stopped SAM.gov sync schedule");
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
