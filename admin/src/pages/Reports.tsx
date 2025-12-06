import { useQuery, useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import api from '../api';

type ReportType = 'most-saved' | 'most-gifted' | 'most-liked' | 'best-selling' | 'trending-materials' | 'trending-categories' | 'declining-interest';

export default function Reports() {
  const [activeReport, setActiveReport] = useState<ReportType>('most-saved');

  const { data: reportData, isLoading } = useQuery({
    queryKey: ['report', activeReport],
    queryFn: async () => {
      const response = await api.get(`/reports/${activeReport}`);
      return response.data;
    }
  });

  const calculateBadgesMutation = useMutation({
    mutationFn: () => api.post('/admin/badges/calculate'),
    onSuccess: (data) => {
      alert(`Badges calculated!\nMost Liked: ${data.data.mostLikedCount}\nMost Saved: ${data.data.mostSavedCount}\nMost Gifted: ${data.data.mostGiftedCount}`);
    }
  });

  const reports: { key: ReportType; label: string }[] = [
    { key: 'most-saved', label: 'Most Saved' },
    { key: 'most-gifted', label: 'Most Gifted' },
    { key: 'most-liked', label: 'Most Liked' },
    { key: 'best-selling', label: 'Best Selling' },
    { key: 'trending-materials', label: 'Trending Materials' },
    { key: 'trending-categories', label: 'Trending Categories' },
    { key: 'declining-interest', label: 'Declining Interest' }
  ];

  const renderAbayaTable = (data: any[]) => (
    <table className="data-table">
      <thead>
        <tr>
          <th>Image</th>
          <th>Name</th>
          <th>Category</th>
          <th>Saves</th>
          <th>Likes</th>
          <th>Gifts</th>
          <th>Sales</th>
        </tr>
      </thead>
      <tbody>
        {data.map((abaya: any) => (
          <tr key={abaya.id}>
            <td>
              {abaya.images?.[0] ? (
                <img src={abaya.images[0].url} alt="" />
              ) : (
                <div style={{ width: 50, height: 70, background: '#eee' }} />
              )}
            </td>
            <td>{abaya.name}</td>
            <td>{abaya.category}</td>
            <td>{abaya.saves}</td>
            <td>{abaya.swipeCountRight}</td>
            <td>{abaya.gifts}</td>
            <td>{abaya.purchases}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );

  const renderMaterialsTable = (data: any[]) => (
    <table className="data-table">
      <thead>
        <tr>
          <th>Material</th>
          <th>Products</th>
          <th>Total Saves</th>
          <th>Total Likes</th>
          <th>Total Sales</th>
        </tr>
      </thead>
      <tbody>
        {data.map((item: any, idx: number) => (
          <tr key={idx}>
            <td>{item.material}</td>
            <td>{item.count}</td>
            <td>{item.totalSaves}</td>
            <td>{item.totalSwipes}</td>
            <td>{item.totalPurchases}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );

  const renderCategoriesTable = (data: any[]) => (
    <table className="data-table">
      <thead>
        <tr>
          <th>Category</th>
          <th>Products</th>
          <th>Total Saves</th>
          <th>Total Reveals</th>
          <th>Total Likes</th>
          <th>Total Sales</th>
        </tr>
      </thead>
      <tbody>
        {data.map((item: any, idx: number) => (
          <tr key={idx}>
            <td>{item.category}</td>
            <td>{item.count}</td>
            <td>{item.totalSaves}</td>
            <td>{item.totalReveals}</td>
            <td>{item.totalSwipes}</td>
            <td>{item.totalPurchases}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );

  const renderDecliningTable = (data: any[]) => (
    <table className="data-table">
      <thead>
        <tr>
          <th>Image</th>
          <th>Name</th>
          <th>Recent (7d)</th>
          <th>Previous (30d)</th>
          <th>Decline %</th>
        </tr>
      </thead>
      <tbody>
        {data.map((item: any, idx: number) => (
          <tr key={idx}>
            <td>
              {item.abaya?.images?.[0] ? (
                <img src={item.abaya.images[0].url} alt="" />
              ) : (
                <div style={{ width: 50, height: 70, background: '#eee' }} />
              )}
            </td>
            <td>{item.abaya?.name}</td>
            <td>{item.recentCount}</td>
            <td>{item.olderCount}</td>
            <td style={{ color: '#dc3545' }}>{item.decline.toFixed(1)}%</td>
          </tr>
        ))}
      </tbody>
    </table>
  );

  return (
    <div>
      <div className="page-header">
        <h2>Reports & Analytics</h2>
        <button
          className="btn btn-primary"
          onClick={() => calculateBadgesMutation.mutate()}
          disabled={calculateBadgesMutation.isPending}
        >
          {calculateBadgesMutation.isPending ? 'Calculating...' : 'Recalculate Badges'}
        </button>
      </div>

      <div className="filters">
        {reports.map((report) => (
          <button
            key={report.key}
            className={`btn ${activeReport === report.key ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setActiveReport(report.key)}
          >
            {report.label}
          </button>
        ))}
      </div>

      <div className="card">
        {isLoading ? (
          <div className="loading">Loading...</div>
        ) : reportData && reportData.length > 0 ? (
          <>
            {(activeReport === 'trending-materials') && renderMaterialsTable(reportData)}
            {(activeReport === 'trending-categories') && renderCategoriesTable(reportData)}
            {(activeReport === 'declining-interest') && renderDecliningTable(reportData)}
            {['most-saved', 'most-gifted', 'most-liked', 'best-selling'].includes(activeReport) && 
              renderAbayaTable(reportData)}
          </>
        ) : (
          <div className="empty-state">
            <p>No data available for this report</p>
          </div>
        )}
      </div>
    </div>
  );
}
