import {
  getTopRises,
  getTopDrops,
  getAvgByCategory,
  getStoreBreakdown,
  getPriceTrends,
  getCrossStoreSavings,
} from "../services/analytics.js";

export async function getReports(req, res) {
  try {
    const [topRises, topDrops, avgByCategory, storeBreakdown] = await Promise.all([
      getTopRises(),
      getTopDrops(),
      getAvgByCategory(),
      getStoreBreakdown(),
    ]);

    res.json({ topRises, topDrops, avgByCategory, storeBreakdown });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

export async function getTrends(req, res) {
  try {
    const { days = 30 } = req.query;
    const data = await getPriceTrends(Number(days));
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

export async function getCrossStoreSavingsReport(req, res) {
  try {
    const data = await getCrossStoreSavings();
    res.json({ savings: data.slice(0, 50) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}
