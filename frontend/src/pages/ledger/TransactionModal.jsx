import { useEffect, useState } from 'react';
import { Modal } from '../../components/common/Modal';
import { GlassSelect } from '../../components/common/GlassSelect';
import { PAYMENT_MODES } from '../../config/constants';
import './TransactionModal.css';

export function TransactionModal({
  isOpen,
  onClose,
  onSubmit,
  account = null,
  orders = [],
}) {
  const [entryType, setEntryType] = useState('debit');
  const [amount, setAmount] = useState('');
  const [transactionDate, setTransactionDate] = useState('');
  const [transactionReference, setTransactionReference] = useState('');
  const [paymentMode, setPaymentMode] = useState('Bank Transfer');
  const [description, setDescription] = useState('');
  const [linkedOrder, setLinkedOrder] = useState('');
  const [remarks, setRemarks] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    setEntryType('debit');
    setAmount('');
    setTransactionDate(new Date().toISOString().split('T')[0]);
    setTransactionReference('');
    setPaymentMode('Bank Transfer');
    setDescription('');
    setLinkedOrder('');
    setRemarks('');
  }, [isOpen]);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!account) return;
    const numericAmount = Number(amount);
    if (!numericAmount || numericAmount <= 0) {
      setError('Amount must be greater than 0.');
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      await onSubmit({
        ledgerAccountId: account._id,
        transactionDate: transactionDate || undefined,
        transactionReference,
        description,
        debitAmount: entryType === 'debit' ? numericAmount : 0,
        creditAmount: entryType === 'credit' ? numericAmount : 0,
        paymentMode,
        remarks,
        linkedOrder: linkedOrder || null,
      });
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to record transaction.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={account ? `Record Transaction — ${account.accountName}` : 'Record Transaction'}
      size="md"
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </button>
          <button
            type="submit"
            form="transaction-form"
            className="btn btn-primary"
            disabled={submitting}
          >
            {submitting ? 'Recording...' : 'Save Transaction'}
          </button>
        </>
      }
    >
      <form id="transaction-form" className="tx-form" onSubmit={handleSubmit}>
        {error && <div className="alert-error">{error}</div>}

        <div className="tx-type-toggle">
          <button
            type="button"
            className={`tx-type-btn ${entryType === 'debit' ? 'tx-type-active' : ''}`}
            onClick={() => setEntryType('debit')}
          >
            Debit Entry
          </button>
          <button
            type="button"
            className={`tx-type-btn ${entryType === 'credit' ? 'tx-type-active' : ''}`}
            onClick={() => setEntryType('credit')}
          >
            Credit / Payment
          </button>
        </div>

        <div className="form-grid">
          <div className="form-field">
            <label className="form-label" htmlFor="tx-amount">Amount (INR) *</label>
            <input
              id="tx-amount"
              name="amount"
              type="number"
              min="0.01"
              step="0.01"
              className="form-input"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="tx-date">Transaction Date</label>
            <input
              id="tx-date"
              name="transactionDate"
              type="date"
              className="form-input"
              value={transactionDate}
              onChange={(e) => setTransactionDate(e.target.value)}
            />
          </div>

          <div className="form-field">
            <label className="form-label">Payment Mode</label>
            <GlassSelect value={paymentMode} onChange={setPaymentMode} options={PAYMENT_MODES} />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="tx-ref">Reference No.</label>
            <input
              id="tx-ref"
              name="transactionReference"
              type="text"
              className="form-input"
              value={transactionReference}
              onChange={(e) => setTransactionReference(e.target.value)}
              placeholder="INV / UTR / Cheque No."
            />
          </div>
        </div>

        <div className="form-field">
          <label className="form-label" htmlFor="tx-desc">Description *</label>
          <input
            id="tx-desc"
            name="description"
            type="text"
            className="form-input"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            required
          />
        </div>

        {orders.length > 0 && (
          <div className="form-field">
            <label className="form-label">Linked Order (Optional)</label>
            <GlassSelect
              value={linkedOrder}
              onChange={setLinkedOrder}
              placeholder="No Linked Order"
              options={[
                { value: '', label: 'No Linked Order' },
                ...orders.map((o) => ({
                  value: o._id,
                  label: `${o.orderNumber} — ${o.customerName}`,
                })),
              ]}
            />
          </div>
        )}

        <div className="form-field">
          <label className="form-label" htmlFor="tx-remarks">Remarks</label>
          <textarea
            id="tx-remarks"
            name="remarks"
            className="form-textarea"
            rows={2}
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
          />
        </div>
      </form>
    </Modal>
  );
}
