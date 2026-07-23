'use client';

import { HistorySeriesItem } from '@/lib/types';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';

interface BuildingUpChartProps {
  series: HistorySeriesItem[];
}

export default function BuildingUpChart({ series }: BuildingUpChartProps) {
  if (!series || series.length === 0) {
    return (
      <div className="bg-white rounded-lg border border-muted/30 p-8 text-center text-muted">
        <p className="font-mono">No historical cluster building data available yet.</p>
      </div>
    );
  }

  // Transform raw history series into chart data grouped by formatted time
  const formattedDataMap: Record<string, any> = {};

  series.forEach((item) => {
    const timeLabel = new Date(item.timestamp).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });

    if (!formattedDataMap[timeLabel]) {
      formattedDataMap[timeLabel] = { time: timeLabel };
    }
    formattedDataMap[timeLabel][item.symptom_concept_name] = item.cumulative_count;
  });

  const chartData = Object.values(formattedDataMap);

  // Extract unique concept names to assign distinct colors
  const conceptNames = Array.from(new Set(series.map((s) => s.symptom_concept_name)));

  // Color palette assignment (Primary, Building, Alert)
  const colors = ['#D7263D', '#DB9A2C', '#16324F', '#2F7A5C', '#5B6472'];

  return (
    <div className="bg-white rounded-lg border border-muted/30 p-6 shadow-sm space-y-4">
      <div className="flex items-center justify-between border-b border-muted/20 pb-3">
        <div>
          <h3 className="text-xl font-bold text-ink">Cluster Accumulation Over Time</h3>
          <p className="text-sm text-muted">
            Symptom concept case counts building up towards outbreak detection threshold (≥ 3 cases, ≥ 2 clinics)
          </p>
        </div>
        <div className="px-3 py-1 bg-building/10 text-building border border-building/30 rounded font-mono text-xs font-bold">
          LIVE TELEMETRY
        </div>
      </div>

      <div className="h-72 w-full pt-2">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#5B6472" opacity={0.15} />
            <XAxis
              dataKey="time"
              stroke="#12181F"
              tick={{ fontSize: 13, fontFamily: 'IBM Plex Mono' }}
            />
            <YAxis
              stroke="#12181F"
              allowDecimals={false}
              tick={{ fontSize: 13, fontFamily: 'IBM Plex Mono' }}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: '#12181F',
                color: '#FFFFFF',
                borderRadius: '8px',
                fontFamily: 'IBM Plex Sans',
                fontSize: '14px',
              }}
            />
            <Legend wrapperStyle={{ paddingTop: '10px', fontSize: '14px', fontWeight: '500' }} />

            {conceptNames.map((name, index) => (
              <Line
                key={name}
                type="monotone"
                dataKey={name}
                stroke={colors[index % colors.length]}
                strokeWidth={3.5}
                dot={{ r: 5, strokeWidth: 2 }}
                activeDot={{ r: 8 }}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
