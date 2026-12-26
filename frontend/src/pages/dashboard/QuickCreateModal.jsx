import { Clock, FileText, Package, ShoppingCart, Users } from 'lucide-react';
import { Modal } from '../../components/common/Modal';
import './QuickCreateModal.css';

const QUICK_OPTIONS = [
  {
    key: 'lead',
    title: 'New Lead',
    subtitle: 'Capture a new enquiry or prospect directly',
    icon: Users,
    tone: 'info',
  },
  {
    key: 'order',
    title: 'New Order',
    subtitle: 'Create customer order (optional vendor link)',
    icon: Package,
    tone: 'success',
  },
  {
    key: 'purchase',
    title: 'Purchase / Vendor Order',
    subtitle: 'Create order assigned to a vendor for procurement',
    icon: ShoppingCart,
    tone: 'warning',
  },
  {
    key: 'quotation_wip',
    title: 'Quotation WIP',
    subtitle: 'Log lead directly in Quotation Sent / WIP stage',
    icon: FileText,
    tone: 'info',
  },
  {
    key: 'quotation_pending',
    title: 'Quotation Pending',
    subtitle: 'Capture qualified enquiry awaiting rates',
    icon: Clock,
    tone: 'neutral',
  },
];

export function QuickCreateModal({ isOpen, onClose, onSelect, canOrder = true, canLead = true }) {
  const options = QUICK_OPTIONS.filter((opt) => {
    if (opt.key === 'order' || opt.key === 'purchase') return canOrder;
    return canLead;
  });

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Quick Create" size="md">
      <div className="quick-create-grid">
        {options.map((opt) => {
          const Icon = opt.icon;
          return (
            <button
              key={opt.key}
              type="button"
              className={`quick-create-card tone-${opt.tone}`}
              onClick={() => {
                onClose();
                onSelect(opt.key);
              }}
            >
              <div className="quick-create-icon">
                <Icon size={18} />
              </div>
              <div className="quick-create-text">
                <strong>{opt.title}</strong>
                <span>{opt.subtitle}</span>
              </div>
            </button>
          );
        })}
      </div>
    </Modal>
  );
}
