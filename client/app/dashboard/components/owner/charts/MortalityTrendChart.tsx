import React from 'react';
import {
  LineChart,
  Line,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { TrendingDown, TrendingUp, AlertTriangle } from 'lucide-react';

// Hardcoded data - replace with API later
const mortalityData = [
  { date: 'Week 1', mortality: 12, mortalityRate: 0.6, target: 0.5, flock: 2000 },
  { date: 'Week 2', mortality: 8, mortalityRate: 0.4, target: 0.5, flock: 1988 },
  { date: 'Week 3', mortality: 15, mortalityRate: 0.76, target: 0.5, flock: 1980 },
  { date: 'Week 4', mortality: 6, mortalityRate: 0.31, target: 0.5, flock: 1965 },
  { date: 'Week 5', mortality: 22, mortalityRate: 1.13, target: 0.5, flock: 1959 },
  { date: 'Week 6', mortality: 10, mortalityRate: 0.52, target: 0.5, flock: 1937 },
  { date: 'Week 7', mortality: 7, mortalityRate: 0.36, target: 0.5, flock: 1927 },
  { date: 'Week 8', mortality: 18, mortalityRate: 0.94, target: 0.5, flock: 1920 },
  { date: 'Week 9', mortality: 5, mortalityRate: 0.26, target: 0.5, flock: 1902 },
  { date: 'Week 10', mortality: 9, mortalityRate: 0.47, target: 0.5, flock: 1897 },
];

// Custom tooltip for better UX
const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    return (
      <div className="bg-white dark:bg-gray-800 p-3 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700">
        <p className="font-semibold text-sm mb-2">{label}</p>
        <div className="space-y-1 text-xs">
          <p className="text-red-500">
            Deaths: <span className="font-medium">{data.mortality}</span>
          </p>
          <p className="text-orange-500">
            Rate: <span className="font-medium">{data.mortalityRate}%</span>
          </p>
          <p className="text-blue-500">
            Target: <span className="font-medium">{data.target}%</span>
          </p>
          <p className="text-gray-500">
            Flock: <span className="font-medium">{data.flock.toLocaleString()}</span>
          </p>
        </div>
      </div>
    );
  }
  return null;
};

export default function MortalityTrendChart() {
  // Calculate stats
  const totalDeaths = mortalityData.reduce((sum, d) => sum + d.mortality, 0);
  const avgRate = (
    mortalityData.reduce((sum, d) => sum + d.mortalityRate, 0) /
    mortalityData.length
  ).toFixed(2);
  const lastWeekRate = mortalityData[mortalityData.length - 1].mortalityRate;
  const prevWeekRate = mortalityData[mortalityData.length - 2].mortalityRate;
  const trend = lastWeekRate > prevWeekRate ? 'up' : 'down';
  const isAboveTarget = parseFloat(avgRate) > 0.5;

  return (
    <Card className="w-full">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <div>
          <CardTitle className="text-lg font-semibold">
            Mortality Trend
          </CardTitle>
          <p className="text-xs text-muted-foreground mt-1">
            Last 10 weeks performance
          </p>
        </div>
        <Badge
          variant={isAboveTarget ? 'destructive' : 'default'}
          className="flex items-center gap-1"
        >
          {isAboveTarget ? (
            <AlertTriangle className="h-3 w-3" />
          ) : trend === 'up' ? (
            <TrendingUp className="h-3 w-3" />
          ) : (
            <TrendingDown className="h-3 w-3" />
          )}
          {avgRate}% avg
        </Badge>
      </CardHeader>

      <CardContent>
        {/* Stats Row */}
        <div className="grid grid-cols-3 gap-4 mb-4">
          <div className="text-center">
            <p className="text-xs text-muted-foreground">Total Deaths</p>
            <p className="text-xl font-bold text-red-500">{totalDeaths}</p>
          </div>
          <div className="text-center">
            <p className="text-xs text-muted-foreground">Avg Rate</p>
            <p className="text-xl font-bold">{avgRate}%</p>
          </div>
          <div className="text-center">
            <p className="text-xs text-muted-foreground">Current Flock</p>
            <p className="text-xl font-bold text-green-600">
              {mortalityData[mortalityData.length - 1].flock.toLocaleString()}
            </p>
          </div>
        </div>

        {/* Chart */}
        <div className="h-[280px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={mortalityData}
              margin={{ top: 10, right: 10, left: -10, bottom: 0 }}
            >
              <defs>
                <linearGradient id="mortalityGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
                </linearGradient>
              </defs>

              <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
              <XAxis
                dataKey="date"
                tick={{ fontSize: 11 }}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                yAxisId="left"
                tick={{ fontSize: 11 }}
                tickLine={false}
                axisLine={false}
                label={{
                  value: 'Deaths',
                  angle: -90,
                  position: 'insideLeft',
                  style: { fontSize: 11 },
                }}
              />
              <YAxis
                yAxisId="right"
                orientation="right"
                tick={{ fontSize: 11 }}
                tickLine={false}
                axisLine={false}
                unit="%"
              />
              <Tooltip content={<CustomTooltip />} />
              <Legend
                wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }}
                iconType="line"
              />

              {/* Target line */}
              <ReferenceLine
                yAxisId="right"
                y={0.5}
                stroke="#3b82f6"
                strokeDasharray="5 5"
                label={{
                  value: 'Target 0.5%',
                  position: 'insideTopRight',
                  fontSize: 10,
                  fill: '#3b82f6',
                }}
              />

              {/* Mortality rate area */}
              <Area
                yAxisId="right"
                type="monotone"
                dataKey="mortalityRate"
                stroke="#f97316"
                strokeWidth={2}
                fill="url(#mortalityGradient)"
                name="Mortality Rate (%)"
                dot={{ r: 3 }}
                activeDot={{ r: 5 }}
              />

              {/* Deaths line */}
              <Line
                yAxisId="left"
                type="monotone"
                dataKey="mortality"
                stroke="#ef4444"
                strokeWidth={2}
                name="Deaths"
                dot={{ r: 3 }}
                activeDot={{ r: 5 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Footer Info */}
        <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground border-t pt-3">
          <span>⚠️ Week 5 peak: 1.13%</span>
          <span>Last updated: Today</span>
        </div>
      </CardContent>
    </Card>
  );
}