
'use server';

import { Sale } from "@/lib/types";
import { GoogleSpreadsheet } from 'google-spreadsheet';
import { JWT } from 'google-auth-library';

/**
 * Returns configuration info for the sync service.
 */
export async function getSyncServiceInfo() {
  return {
    serviceAccountEmail: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL || "credentials-not-set@example.com",
    isConfigured: !!(process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL && process.env.GOOGLE_PRIVATE_KEY),
  };
}

/**
 * Returns the URL of the Google Spreadsheet being used for sync.
 */
export async function getSpreadsheetUrl(customId?: string) {
  const SPREADSHEET_ID = customId || process.env.GOOGLE_SHEETS_ID;
  if (!SPREADSHEET_ID) return null;
  return `https://docs.google.com/spreadsheets/d/${SPREADSHEET_ID}/edit`;
}

/**
 * Server Action to sync a sale record to Google Sheets.
 */
export async function syncSaleToSheets(sale: Sale, customSpreadsheetId?: string) {
  const SPREADSHEET_ID = customSpreadsheetId || process.env.GOOGLE_SHEETS_ID;
  const CLIENT_EMAIL = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
  const PRIVATE_KEY = process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, '\n');

  const spreadsheetUrl = SPREADSHEET_ID ? `https://docs.google.com/spreadsheets/d/${SPREADSHEET_ID}/edit` : null;

  // If credentials are missing, we simulate to provide a better dev experience
  if (!CLIENT_EMAIL || !PRIVATE_KEY) {
    console.warn("[Google Sheets Sync] Missing credentials. Simulating sync...");
    await new Promise((resolve) => setTimeout(resolve, 800));
    return { 
      success: true, 
      isSimulation: true,
      message: "Sync Simulated: Cloud credentials not configured. Please add GOOGLE_SERVICE_ACCOUNT_EMAIL and GOOGLE_PRIVATE_KEY to your environment.",
      syncedAt: new Date().toISOString(),
      spreadsheetUrl
    };
  }

  if (!SPREADSHEET_ID) {
    return { 
      success: false, 
      message: "Sync Failed: No Spreadsheet ID provided. Please set one in Settings.",
      spreadsheetUrl: null 
    };
  }

  try {
    const serviceAccountAuth = new JWT({
      email: CLIENT_EMAIL,
      key: PRIVATE_KEY,
      scopes: ['https://www.googleapis.com/auth/spreadsheets'],
    });

    const doc = new GoogleSpreadsheet(SPREADSHEET_ID, serviceAccountAuth);
    await doc.loadInfo();

    const sheet = doc.sheetsByIndex[0]; // Assuming the first sheet

    // Labels: Incl = Higher, Excl = Lower
    const rawExcl = Number(sale.profitExclGST ?? (sale as any).profitBeforeGST ?? 0);
    const rawIncl = Number(sale.profitInclGST ?? (sale as any).profitAfterGST ?? 0);
    
    const pIncl = Math.max(rawExcl, rawIncl);
    const pExcl = Math.min(rawExcl, rawIncl);

    await sheet.addRow({
      Timestamp: new Date().toISOString(),
      Date: sale.date,
      Customer: sale.customerName,
      Product: sale.productName,
      Quantity: Math.round(sale.quantity),
      'Cost Per Unit': Math.round(sale.costPerUnit),
      'Sale Price Per Unit': Math.round(sale.salePricePerUnit),
      'Profit Incl. GST': pIncl,
      'Profit Excl. GST': pExcl,
    });

    return { 
      success: true, 
      isSimulation: false,
      message: "Data successfully synced to Google Sheets.",
      syncedAt: new Date().toISOString(),
      spreadsheetUrl
    };
  } catch (error: any) {
    console.error("Failed to sync to Google Sheets:", error);
    let errorMsg = "Google Sheets sync failed.";
    if (error.message?.includes('403')) {
      errorMsg = "Access Denied (403): Ensure the spreadsheet is shared with the Service Account email.";
    } else if (error.message?.includes('404')) {
      errorMsg = "Spreadsheet Not Found (404): Check if the ID is correct and the sheet exists.";
    }
    
    return { 
      success: false, 
      message: errorMsg, 
      spreadsheetUrl 
    };
  }
}
