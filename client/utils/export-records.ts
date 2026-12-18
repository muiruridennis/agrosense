import Papa from "papaparse";

export function exportRecordsToCSV(records: any[], filename = "farm-records.csv") {
  if (!records || records.length === 0) return;

  // Map the raw data into a clean, human-readable tabular format
  const csvData = records.map((r) => ({
    Date: new Date(r.recordDate).toLocaleDateString(),
    Flock: r.flock?.name || r.flock?.displayName || "Unknown",
    House: r.flock?.house?.name || "Unknown",
    Type: r.flock?.type || "Unknown",
    Status: r.status,
    
    // Production Data
    MorningEggs: r.eggCollection?.morningEggs || 0,
    AfternoonEggs: r.eggCollection?.afternoonEggs || 0,
    EveningEggs: r.eggCollection?.eveningEggs || 0,
    TotalEggs: r.eggCollection?.totalEggs || 0,
    BrokenEggs: r.eggCollection?.brokenEggs || 0, // If available in your schema
    DirtyEggs: r.eggCollection?.dirtyEggs || 0,   // If available in your schema
    
    // Growth Data
    AvgWeightKg: r.growthRecord?.averageWeightKg || "",
    SampleSize: r.growthRecord?.sampleSize || "",
    
    // Consumption & Health
    FeedKg: r.feedConsumedKg || 0,
    FeedType: r.feedType || "",
    WaterLitres: r.waterConsumedLitres || 0,
    Mortality: r.mortalityCount || 0,
    Culling: r.cullingCount || 0,
    Sick: r.sickCount || 0,
    HouseTempC: r.houseTemperatureCelsius || "",
    
    // Audit Trail
    LoggedBy: r.createdBy?.fullName || "",
    SubmittedBy: r.submittedBy?.fullName || "",
    ReviewedBy: r.reviewedBy?.fullName || "",
    Notes: r.notes || "",
    HealthNotes: r.healthNotes || "",
  }));

  const csv = Papa.unparse(csvData);
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}