import React from 'react';
import './TeamTable.css';

export default function TeamTable({ salespersons, visits }) {
  const getSpStats = (spId) => {
    const spVisits = visits.filter(v => v.salesId === spId);
    const interested = spVisits.filter(v => v.interested).length;
    const rate = spVisits.length > 0 ? Math.round((interested / spVisits.length) * 100) : 0;
    const todayVisits = spVisits.filter(v => new Date(v.timestamp).toDateString() === new Date().toDateString()).length;
    return { total: spVisits.length, interested, rate, todayVisits };
  };

  return (
    <div className="team-table card" style={{ padding: 0 }}>
      <div className="table-header">
        <h3>Sales Team Performance</h3>
        <span className="tag tag-blue">{salespersons.filter(s => s.active).length} Active</span>
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Salesperson</th>
              <th>City / Zone</th>
              <th>Today</th>
              <th>Total Visits</th>
              <th>Interested</th>
              <th>Conv. Rate</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {salespersons.map((sp, i) => {
              const stats = getSpStats(sp.id);
              return (
                <tr key={sp.id} style={{ animationDelay: `${i * 0.05}s` }}>
                  <td>
                    <div className="sp-cell">
                      <div className="sp-avatar">{sp.name.charAt(0)}</div>
                      <div>
                        <div className="sp-name">{sp.name}</div>
                        <div className="sp-id">{sp.id}</div>
                      </div>
                    </div>
                  </td>
                  <td>
                    <div style={{ fontSize: 13 }}>{sp.city}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{sp.zone}</div>
                  </td>
                  <td>
                    <span className="table-num blue">{stats.todayVisits}</span>
                  </td>
                  <td>
                    <span className="table-num">{stats.total}</span>
                  </td>
                  <td>
                    <span className="table-num green">{stats.interested}</span>
                  </td>
                  <td>
                    <div className="rate-bar-wrap">
                      <div className="rate-bar">
                        <div
                          className="rate-fill"
                          style={{
                            width: `${stats.rate}%`,
                            background: stats.rate >= 70 ? 'var(--accent-emerald)' : stats.rate >= 40 ? 'var(--accent-amber)' : 'var(--accent-rose)'
                          }}
                        ></div>
                      </div>
                      <span className="rate-text">{stats.rate}%</span>
                    </div>
                  </td>
                  <td>
                    <span className={`tag ${sp.active ? 'tag-green' : 'tag-red'}`}>
                      {sp.active ? '● Active' : '○ Inactive'}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}