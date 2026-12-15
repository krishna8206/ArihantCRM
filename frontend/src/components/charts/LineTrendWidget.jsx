import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import './ChartWidget.css';

export function LineTrendWidget({
  title,
  data = [],
  dataKey = 'count',
  nameKey = 'month',
  color = '#1d428a',
}) {
  return (
    <div className="card chart-card">
      <h3 className="chart-card-title">{title}</h3>
      {data.length === 0 ? (
        <p className="chart-empty">No trend data available yet.</p>
      ) : (
        <div className="chart-container">
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={data} margin={{ top: 8, right: 12, left: -12, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.25)" />
              <XAxis dataKey={nameKey} tick={{ fontSize: 11, fill: '#475569' }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#475569' }} />
              <Tooltip />
              <Line
                type="monotone"
                dataKey={dataKey}
                stroke={color}
                strokeWidth={2.5}
                dot={{ r: 4 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
