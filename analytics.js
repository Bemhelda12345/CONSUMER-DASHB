import { database, auth } from "./firebase-config.js";
import { ref, onValue, get } from "https://www.gstatic.com/firebasejs/10.7.0/firebase-database.js";

// Get daily usage data from calendar's daily_usage database
export async function getDailyUsageData(days = 7, phoneNumber = null) {
  const user = auth.currentUser;
  if (!user) {
    console.error('No user found - not authenticated');
    return [];
  }

  try {
    // Get user's phone number for data lookup
    const profileRef = ref(database, `users/${user.uid}/profile`);
    const profileSnapshot = await get(profileRef);
    const userPhoneNumber = profileSnapshot.exists() ? profileSnapshot.val().phone : null;
    
    // Use provided phone number, or fall back to user's phone number, or user UID
    const userIdentifier = phoneNumber || userPhoneNumber || user.uid;
    
    // Fetch from daily_usage path (where calendar data is stored)
    const fetchPath = `daily_usage/${userIdentifier}`;
    const dailyUsageRef = ref(database, fetchPath);
    const snapshot = await get(dailyUsageRef);
    
    console.log('Fetching from daily_usage path:', fetchPath);
    console.log('Data exists:', snapshot.exists());
    
    if (!snapshot.exists()) {
      console.warn('No daily usage data found');
      return [];
    }

    const data = snapshot.val();
    console.log('Raw daily usage keys:', Object.keys(data).slice(0, 10));
    const usageArray = [];
    
    // Convert daily usage data to array format
    for (const date in data) {
      usageArray.push({
        date: date,
        usage: parseFloat(data[date].usage || 0),
        timestamp: data[date].timestamp
      });
    }

    // Sort by date
    usageArray.sort((a, b) => new Date(a.date) - new Date(b.date));
    
    console.log('Daily usage array length:', usageArray.length);
    const result = usageArray.slice(-days);
    console.log(`Returning last ${days} days, got ${result.length} days`);
    return result;
  } catch (error) {
    console.error("Error fetching daily usage:", error);
    console.error("Error stack:", error.stack);
    return [];
  }
}

// Calculate weekly consumption
export async function getWeeklyConsumption(phoneNumber = null) {
  const dailyData = await getDailyUsageData(30, phoneNumber);
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth();
  
  // Initialize all 4 weeks of current month with 0
  const weeklyData = [
    { week: 1, usage: 0, label: 'Week 1' },
    { week: 2, usage: 0, label: 'Week 2' },
    { week: 3, usage: 0, label: 'Week 3' },
    { week: 4, usage: 0, label: 'Week 4' }
  ];

  // Add actual usage data
  dailyData.forEach(item => {
    const date = new Date(item.date);
    // Only count data from current month
    if (date.getFullYear() === currentYear && date.getMonth() === currentMonth) {
      const dayOfMonth = date.getDate();
      const weekNumber = Math.ceil(dayOfMonth / 7);
      if (weekNumber >= 1 && weekNumber <= 4) {
        weeklyData[weekNumber - 1].usage += item.usage;
      }
    }
  });

  // Round usage values
  weeklyData.forEach(week => {
    week.usage = parseFloat(week.usage.toFixed(2));
  });

  return weeklyData;
}

// Calculate monthly consumption
export async function getMonthlyConsumption(phoneNumber = null) {
  const dailyData = await getDailyUsageData(365, phoneNumber);
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth();
  
  // Initialize months from August (month 7) to current month with 0
  const monthlyData = [];
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  
  // If current month is before August, start from August of previous year
  let startYear = currentMonth >= 7 ? currentYear : currentYear - 1;
  let startMonth = 7; // August
  
  // Create all months from August to current month
  let year = startYear;
  let month = startMonth;
  
  while (year < currentYear || (year === currentYear && month <= currentMonth)) {
    const monthKey = `${year}-${String(month + 1).padStart(2, '0')}`;
    monthlyData.push({
      month: monthKey,
      monthName: monthNames[month],
      year: year,
      usage: 0
    });
    
    month++;
    if (month > 11) {
      month = 0;
      year++;
    }
  }

  // Add actual usage data
  dailyData.forEach(item => {
    const date = new Date(item.date);
    const itemYear = date.getFullYear();
    const itemMonth = date.getMonth();
    const monthKey = `${itemYear}-${String(itemMonth + 1).padStart(2, '0')}`;
    
    const monthEntry = monthlyData.find(m => m.month === monthKey);
    if (monthEntry) {
      monthEntry.usage += item.usage;
    }
  });

  // Round usage values
  monthlyData.forEach(month => {
    month.usage = parseFloat(month.usage.toFixed(2));
  });

  return monthlyData;
}

// Find peak usage hours/days
export async function getPeakUsageAnalysis(phoneNumber = null) {
  const dailyData = await getDailyUsageData(30, phoneNumber);
  
  if (dailyData.length === 0) {
    return {
      peakDay: null,
      peakUsage: 0,
      averageDaily: 0,
      lowestDay: null,
      lowestUsage: 0
    };
  }

  const sorted = [...dailyData].sort((a, b) => b.usage - a.usage);
  const average = dailyData.reduce((sum, item) => sum + item.usage, 0) / dailyData.length;

  return {
    peakDay: sorted[0].date,
    peakUsage: parseFloat(sorted[0].usage.toFixed(2)),
    averageDaily: parseFloat(average.toFixed(2)),
    lowestDay: sorted[sorted.length - 1].date,
    lowestUsage: parseFloat(sorted[sorted.length - 1].usage.toFixed(2))
  };
}

// Calculate consumption trends (increasing, decreasing, stable)
export async function getConsumptionTrend(phoneNumber = null) {
  const dailyData = await getDailyUsageData(30, phoneNumber);
  
  if (dailyData.length < 2) {
    return { trend: "insufficient_data", percentage: 0 };
  }

  const firstWeek = dailyData.slice(0, Math.floor(dailyData.length / 2));
  const secondWeek = dailyData.slice(Math.floor(dailyData.length / 2));

  const firstWeekAvg = firstWeek.reduce((sum, item) => sum + item.usage, 0) / firstWeek.length;
  const secondWeekAvg = secondWeek.reduce((sum, item) => sum + item.usage, 0) / secondWeek.length;

  const percentageChange = ((secondWeekAvg - firstWeekAvg) / firstWeekAvg) * 100;

  let trend = "stable";
  if (percentageChange > 10) trend = "increasing";
  if (percentageChange < -10) trend = "decreasing";

  return {
    trend: trend,
    percentage: parseFloat(percentageChange.toFixed(2)),
    firstWeekAvg: parseFloat(firstWeekAvg.toFixed(2)),
    secondWeekAvg: parseFloat(secondWeekAvg.toFixed(2))
  };
}

// Estimate bill based on usage
export async function estimateBill(currentUsage, pastUsage, ratePerKwh) {
  const consumption = currentUsage - pastUsage;
  return parseFloat((consumption * ratePerKwh).toFixed(2));
}

// Project bill for next 30 days
export async function projectMonthlyBill(ratePerKwh, phoneNumber = null) {
  const dailyData = await getDailyUsageData(30, phoneNumber);
  
  if (dailyData.length === 0) {
    return { projectedBill: 0, projectedUsage: 0, daysAnalyzed: 0 };
  }

  const totalUsage = dailyData.reduce((sum, item) => sum + item.usage, 0);
  const averageDaily = totalUsage / dailyData.length;
  
  // Project for 30 days
  const projectedUsage = parseFloat((averageDaily * 30).toFixed(2));
  const projectedBill = parseFloat((projectedUsage * ratePerKwh).toFixed(2));

  return {
    projectedBill: projectedBill,
    projectedUsage: projectedUsage,
    daysAnalyzed: dailyData.length,
    averageDaily: parseFloat(averageDaily.toFixed(2))
  };
}

// Get energy saving recommendations
export async function getEnergySavingsRecommendations(phoneNumber = null) {
  const peakAnalysis = await getPeakUsageAnalysis(phoneNumber);
  const trendAnalysis = await getConsumptionTrend(phoneNumber);
  const recommendations = [];

  // Recommendation based on peak usage
  if (peakAnalysis.peakUsage > peakAnalysis.averageDaily * 1.5) {
    recommendations.push({
      id: "peak_usage",
      title: "High Peak Usage Detected",
      description: `Your peak day usage (${peakAnalysis.peakUsage} kWh) is 50% higher than average. Try to distribute your energy consumption more evenly throughout the month.`,
      impact: "medium",
      savings: "10-15%"
    });
  }

  // Recommendation based on trend
  if (trendAnalysis.trend === "increasing") {
    recommendations.push({
      id: "increasing_usage",
      title: "Consumption is Increasing",
      description: `Your consumption has increased by ${Math.abs(trendAnalysis.percentage)}% recently. Consider reducing unnecessary usage of high-power appliances.`,
      impact: "high",
      savings: "15-20%"
    });
  }

  // General recommendations
  recommendations.push({
    id: "general_efficiency",
    title: "Improve Energy Efficiency",
    description: "Use LED bulbs, turn off lights when not in use, set AC to 24-26°C, and unplug devices when not needed.",
    impact: "low",
    savings: "5-10%"
  });

  recommendations.push({
    id: "peak_shifting",
    title: "Shift Usage to Off-Peak Hours",
    description: "If available in your area, use high-power appliances (washing machine, water heater) during off-peak hours for lower rates.",
    impact: "medium",
    savings: "8-12%"
  });

  recommendations.push({
    id: "appliance_maintenance",
    title: "Regular Appliance Maintenance",
    description: "Dirty air filters and coils reduce efficiency. Clean or replace AC filters monthly and have appliances serviced regularly.",
    impact: "low",
    savings: "3-8%"
  });

  return recommendations;
}

// Detect anomalies in consumption
export async function detectAnomalies(phoneNumber = null) {
  const dailyData = await getDailyUsageData(30, phoneNumber);
  
  if (dailyData.length < 5) {
    return [];
  }

  const usages = dailyData.map(item => item.usage);
  const average = usages.reduce((sum, val) => sum + val, 0) / usages.length;
  const variance = usages.reduce((sum, val) => sum + Math.pow(val - average, 2), 0) / usages.length;
  const stdDev = Math.sqrt(variance);

  const anomalies = [];

  dailyData.forEach((item, index) => {
    // Flag if usage is more than 2 standard deviations away from mean
    if (Math.abs(item.usage - average) > 2 * stdDev) {
      anomalies.push({
        date: item.date,
        usage: parseFloat(item.usage.toFixed(2)),
        deviation: parseFloat(((item.usage - average) / average * 100).toFixed(2)),
        severity: Math.abs(item.usage - average) > 3 * stdDev ? "high" : "medium",
        timestamp: item.timestamp
      });
    }
  });

  return anomalies;
}
