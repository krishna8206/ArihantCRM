import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import './ChartWidget.css';

export function BarChartWidget({
  title,
  data = [],
  dataKey = 'count',
  nameKey = 'label',
  color = '#2563eb',
}) {
  return (
    <div className="card chart-card">
      <h3 className="chart-card-title">{title}</h3>
      {data.length === 0 ? (
        <p className="chart-empty">No data available yet.</p>
      ) : (
        <div className="chart-container">
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={data} margin={{ top: 8, right: 12, left: -12, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.25)" />
              <XAxis dataKey={nameKey} tick={{ fontSize: 11, fill: '#475569' }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#475569' }} />
              <Tooltip />
              <Bar dataKey={dataKey} fill={color} radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
