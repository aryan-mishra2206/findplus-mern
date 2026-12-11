import { useState } from 'react';
import { appointmentApi } from '../api/index.js';
import { useToast } from '../context/ToastContext.jsx';
import Alert from './Alert.jsx';
import Field from './Field.jsx';
import Modal from './Modal.jsx';
import StarRating from './StarRating.jsx';

/** Patient rates a completed visit (1-5 stars + optional comment). */
export default function ReviewModal({ appointment, onClose, onSaved }) {
  const toast = useToast();
  const [rating, setRating] = useState(0);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!rating) return setError('Please choose a star rating.');
    setBusy(true);
    setError('');
    try {
      await appointmentApi.review(appointment.id, { rating, feedback });
      toast.success('Thank you for your feedback!');
      onSaved();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={Boolean(appointment)} title={`Rate ${appointment?.doctor?.name}`} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Alert>{error}</Alert>
        <div>
          <span className="label">How was your visit?</span>
          <StarRating value={rating} onChange={setRating} />
        </div>
        <Field as="textarea" name="feedback" label="Comments (optional)" maxLength={400} value={feedback} onChange={(e) => setFeedback(e.target.value)} hint={`${feedback.length}/400`} />
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-outline" onClick={onClose}>Cancel</button>
          <button className="btn-primary" disabled={busy}>{busy ? 'Saving...' : 'Submit rating'}</button>
        </div>
      </form>
    </Modal>
  );
}
