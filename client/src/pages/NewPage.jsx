import { useNavigate } from 'react-router-dom';
import { createSubscription } from '../api/subscriptions.js';
import { SubscriptionForm } from '../components/SubscriptionForm.jsx';

export function NewPage() {
  const navigate = useNavigate();

  const handleSubmit = async (values) => {
    const subscription = await createSubscription(values);
    navigate(`/subscriptions/${subscription._id}`);
  };

  return (
    <div className="form-page">
      <h1>Add a subscription</h1>
      <SubscriptionForm
        submitLabel="Add subscription"
        onSubmit={handleSubmit}
        onCancel={() => navigate('/subscriptions')}
      />
    </div>
  );
}
