import { BarChart3 } from 'lucide-react';

const Dashboard = () => {
  return (
    <div style={styles.container}>
      <div className="card">
        <div style={styles.header}>
          <h2 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <BarChart3 size={24} strokeWidth={2} />
            Analytics Dashboard
          </h2>
          <p style={{ color: 'var(--text-gray)', marginTop: '0.5rem', fontSize: '14px' }}>
            Model performance visualization from training
          </p>
        </div>

        <div style={styles.imageContainer}>
          <img
            src="http://localhost:5000/static/analysis_visualizations.png"
            alt="Model analysis visualization"
            style={styles.image}
            onError={(e) => {
              e.target.style.display = 'none';
              e.target.nextSibling.style.display = 'block';
            }}
          />
          <div style={{ display: 'none', textAlign: 'center', padding: '2rem', color: 'var(--text-gray)' }}>
            ⚠️ Visualization image not found. Make sure the backend is running and the model has been trained.
          </div>
        </div>
      </div>
    </div>
  );
};

const styles = {
  container: {
    maxWidth: '1200px',
    margin: '0 auto',
    padding: '2rem 1rem',
  },
  header: {
    marginBottom: '2rem',
  },
  imageContainer: {
    background: 'var(--bg-lighter)',
    borderRadius: 'var(--radius)',
    padding: '1.5rem',
    display: 'flex',
    justifyContent: 'center',
    border: '1px solid var(--border)',
  },
  image: {
    maxWidth: '100%',
    height: 'auto',
    borderRadius: 'var(--radius)',
  },
};

export default Dashboard;
