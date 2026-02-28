import { useState } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';

export default function MetricVsTimeChart({ data, metric, onDownload }) {
  const [enlarged, setEnlarged] = useState(false);

  if (!data?.length) return null;

  const content = (
    <div className="metric-vs-time-chart">
      <ResponsiveContainer width="100%" height={300}>
        <LineChart data={data} margin={{ top: 8, right: 16, left: 0, bottom: 24 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.07)" />
          <XAxis
            dataKey="date"
            tick={{ fill: 'rgba(255,255,255,0.6)', fontSize: 11 }}
            axisLine={{ stroke: 'rgba(255,255,255,0.12)' }}
          />
          <YAxis
            tick={{ fill: 'rgba(255,255,255,0.6)', fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            width={55}
          />
          <Tooltip
            contentStyle={{ background: 'rgba(15,15,35,0.95)', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 8 }}
            labelStyle={{ color: '#fff' }}
          />
          <Line type="monotone" dataKey="value" stroke="#ffd700" strokeWidth={2} dot={{ r: 3 }} name={metric} />
        </LineChart>
      </ResponsiveContainer>
      <div className="metric-chart-actions">
        <button type="button" onClick={() => setEnlarged(true)}>Enlarge</button>
        {onDownload && (
          <button type="button" onClick={() => onDownload(data, metric)}>Download</button>
        )}
      </div>
    </div>
  );

  if (enlarged) {
    return (
      <div className="metric-chart-overlay" onClick={() => setEnlarged(false)} role="button" tabIndex={0} onKeyDown={(e) => e.key === 'Escape' && setEnlarged(false)}>
        <div className="metric-chart-modal" onClick={(e) => e.stopPropagation()}>
          <h4>{metric} vs time</h4>
          <ResponsiveContainer width={560} height={400}>
            <LineChart data={data} margin={{ top: 8, right: 16, left: 0, bottom: 24 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.07)" />
              <XAxis dataKey="date" tick={{ fill: 'rgba(255,255,255,0.6)', fontSize: 11 }} axisLine={{ stroke: 'rgba(255,255,255,0.12)' }} />
              <YAxis tick={{ fill: 'rgba(255,255,255,0.6)', fontSize: 11 }} axisLine={false} tickLine={false} width={55} />
              <Tooltip contentStyle={{ background: 'rgba(15,15,35,0.95)', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 8 }} />
              <Line type="monotone" dataKey="value" stroke="#ffd700" strokeWidth={2} dot={{ r: 3 }} name={metric} />
            </LineChart>
          </ResponsiveContainer>
          <div className="metric-chart-actions">
            {onDownload && <button type="button" onClick={() => onDownload(data, metric)}>Download</button>}
            <button type="button" className="metric-chart-close" onClick={() => setEnlarged(false)}>Close</button>
          </div>
        </div>
      </div>
    );
  }

  return content;
}
