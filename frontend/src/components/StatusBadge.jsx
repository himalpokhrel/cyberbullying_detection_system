const StatusBadge = ({ status, label }) => {
  // If status is pending, check the label to show why it's pending
  if (status === 'pending' && label === 'cyberbullying') {
    return (
      <span className="status-badge pending">
        ⚠️ Cyberbullying Detected
      </span>
    );
  }

  // Default status configurations
  const config = {
    approved: {
      emoji: '✅',
      label: 'Safe / Approved',
      className: 'approved',
    },
    pending: {
      emoji: '⏳',
      label: 'Pending Review',
      className: 'pending',
    },
    rejected: {
      emoji: '🚫',
      label: 'Rejected',
      className: 'rejected',
    },
  };

  const { emoji, label: statusLabel, className } = config[status] || config.approved;

  return (
    <span className={`status-badge ${className}`}>
      {emoji} {statusLabel}
    </span>
  );
};

export default StatusBadge;
