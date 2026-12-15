import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, Clock, ArrowRight } from 'lucide-react';
import { Loader } from '../../components/common/Loader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { DataTable } from '../../components/common/DataTable';
import { getPipelineSummary } from '../../services/leadService';
import { formatDate } from '../../utils/formatters';
import './LeadPipelinePage.css';

export function LeadPipelinePage() {
  const navigate = useNavigate();
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      try {
        const data = await getPipelineSummary();
        setSummary(data);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load pipeline summary.');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const stalledColumns = [
    {
      key: 'leadName',
      header: 'Lead',
      render: (row) => (
        <div className="pipeline-lead-cell">
          <strong>{row.leadName}</strong>
          <span>{row.companyName || '-'}</span>
        </div>
      ),
    },
    {
      key: 'category',
      header: 'Category',
      render: (row) => <StatusBadge label={row.category} />,
    },
    {
      key: 'currentStage',
      header: 'Stuck At Stage',
      render: (row) => <StatusBadge label={row.currentStage} variant="badge-hot" />,
    },
    {
      key: 'stageEnteredAt',
      header: 'In Stage Since',
      render: (row) => formatDate(row.stageEnteredAt),
    },
    {
      key: 'action',
      header: 'Action',
      render: (row) => (
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => navigate(`/leads/${row._id}`)}
        >
          Open <ArrowRight size={13} />
        </button>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Lead Stage &amp; Process Pipeline</h1>
          <p className="page-subtitle">
            Identify how many leads are pending at each stage and spot stalled opportunities.
          </p>
        </div>
      </div>

      {error && <div className="alert-error">{error}</div>}

      {loading ? (
        <div className="card">
          <Loader />
        </div>
      ) : (
        <>
          <div className="pipeline-grid">
            {(summary?.stageBreakdown || []).map((item, idx) => (
              <div key={item.stage} className="pipeline-stage-card">
                <div className="pipeline-stage-top">
                  <span className="pipeline-stage-index">Stage {idx + 1}</span>
                  <strong className="pipeline-stage-count">{item.count}</strong>
                </div>
                <h3 className="pipeline-stage-title">{item.stage}</h3>
                <div className="pipeline-stage-meta">
                  <Clock size={13} />
                  <span>Avg pending: {item.avgPendingHours} hrs</span>
                </div>
              </div>
            ))}
          </div>

          <div className="pipeline-stalled-section">
            <div className="pipeline-stalled-header">
              <AlertTriangle size={18} className="pipeline-stalled-icon" />
              <div>
                <h3>Stalled Leads ({summary?.stalledCount || 0})</h3>
                <p>
                  Leads pending in a non-final stage for over{' '}
                  {summary?.stalledThresholdHours || 72} hours.
                </p>
              </div>
            </div>

            <DataTable
              columns={stalledColumns}
              rows={summary?.stalledLeads || []}
              emptyTitle="No stalled leads"
              emptyDescription="All active leads are progressing within threshold."
              onRowClick={(row) => navigate(`/leads/${row._id}`)}
            />
          </div>
        </>
      )}
    </div>
  );
}
