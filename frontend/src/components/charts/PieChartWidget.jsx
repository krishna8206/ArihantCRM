import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
} from 'recharts';
import './ChartWidget.css';

const COLORS = ['#1d428a', '#2563eb', '#0ea5e9', '#16a34a', '#d97706', '#dc2626', '#6366f1'];

export function PieChartWidget({
  title,
  data = [],
  dataKey = 'count',
  nameKey = 'label',
}) {
  return (
    <div className="card chart-card">
      <h3 className="chart-card-title">{title}</h3>
      {data.length === 0 ? (
        <p className="chart-empty">No data available yet.</p>
      ) : (
        <div className="chart-container">
          <ResponsiveContainer width="100%" height={250}>
            <PieChart>
              <Pie
                data={data}
                dataKey={dataKey}
                nameKey={nameKey}
                cx="50%"
                cy="50%"
                innerRadius={52}
                outerRadius={82}
                paddingAngle={3}
              >
                {data.map((_, idx) => (
                  <Cell key={idx} fill={COLORS[idx % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: '12px' }} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
