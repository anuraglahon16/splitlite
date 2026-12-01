import { useState } from 'react';
import { useApi } from '../api/useApi.js';
import { formatMoney } from './format.js';

const toCents = (v) => Math.round(parseFloat(v) * 100);
const MAX_CENTS = 100000000; // $1,000,000.00, matches the API contract

export default function AddExpenseForm({ groupId, members, onAdded }) {
  const api = useApi();
  const self = members.find((m) => m.is_self) || members[0];
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [paidBy, setPaidBy] = useState(self ? String(self.id) : '');
  const [splitType, setSplitType] = useState('equal');
  const [exact, setExact] = useState({}); // { [memberId]: "25.00" }
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const amountCents = toCents(amount);
  const assignedCents = members.reduce((sum, m) => sum + (toCents(exact[m.id]) || 0), 0);
  const leftCents = (amountCents > 0 ? amountCents : 0) - assignedCents;

  async function handleSubmit(e) {
    e.preventDefault();
    const desc = description.trim();
    if (busy) return;
    const problem = !desc
      ? 'Description is required'
      : !(amountCents > 0)
        ? 'Amount must be greater than zero'
        : amountCents > MAX_CENTS
          ? 'Amount must be $1,000,000.00 or less'
          : !paidBy
            ? 'Choose who paid'
            : '';
    if (problem) {
      setError(problem);
      return;
    }

    const body = { description: desc, amount_cents: amountCents, paid_by_member_id: Number(paidBy) };
    if (splitType === 'exact') {
      if (members.some((m) => toCents(exact[m.id]) < 0)) {
        setError("Split amounts can't be negative");
        return;
      }
      if (leftCents !== 0) {
        setError('Split amounts must add up to the total');
        return;
      }
      body.split_type = 'exact';
      body.shares = members.map((m) => ({ member_id: m.id, share_cents: toCents(exact[m.id]) || 0 }));
    }

    setBusy(true);
    setError('');
    try {
      const data = await api.addExpense(groupId, body);
      onAdded(data);
      setDescription('');
      setAmount('');
      setExact({});
      setSplitType('equal');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="expense-form" onSubmit={handleSubmit} noValidate>
      <div className="field grow">
        <label htmlFor="expense-description">Description</label>
        <input
          id="expense-description"
          name="description"
          maxLength={100}
          placeholder="e.g. Beach dinner"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </div>
      <div className="field">
        <label htmlFor="expense-amount">Amount</label>
        <input
          id="expense-amount"
          name="amount"
          type="number"
          inputMode="decimal"
          min="0.01"
          step="0.01"
          placeholder="0.00"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
        />
      </div>
      <div className="field">
        <label htmlFor="expense-paid-by">Paid by</label>
        <select
          id="expense-paid-by"
          name="paid_by_member_id"
          value={paidBy}
          onChange={(e) => setPaidBy(e.target.value)}
        >
          {members.map((m) => (
            <option key={m.id} value={String(m.id)}>
              {m.name}
            </option>
          ))}
        </select>
      </div>
      <div className="field">
        <label htmlFor="expense-split">Split</label>
        <select
          id="expense-split"
          name="split_type"
          value={splitType}
          onChange={(e) => {
            setSplitType(e.target.value);
            setError('');
          }}
        >
          <option value="equal">Equally</option>
          <option value="exact">By exact amounts</option>
        </select>
      </div>
      <button type="submit" className="btn btn-primary" data-testid="add-expense-button" disabled={busy}>
        {busy ? 'Adding…' : 'Add expense'}
      </button>

      {splitType === 'exact' && (
        <div className="split-box full" data-testid="exact-split">
          {members.map((m) => (
            <div className="split-row" key={m.id}>
              <label htmlFor={`expense-share-${m.id}`}>{m.name}</label>
              <input
                id={`expense-share-${m.id}`}
                type="number"
                inputMode="decimal"
                min="0"
                step="0.01"
                placeholder="0.00"
                value={exact[m.id] || ''}
                onChange={(e) => setExact({ ...exact, [m.id]: e.target.value })}
              />
            </div>
          ))}
          <p className={`split-left ${leftCents === 0 ? 'pos' : 'neg'}`} data-testid="split-left">
            {leftCents === 0
              ? 'Adds up to the total'
              : leftCents > 0
                ? `${formatMoney(leftCents)} left to assign`
                : `${formatMoney(leftCents)} over the total`}
          </p>
        </div>
      )}

      {error && <p className="form-error full" role="alert">{error}</p>}
    </form>
  );
}
