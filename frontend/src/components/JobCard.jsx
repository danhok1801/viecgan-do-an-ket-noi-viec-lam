import React from 'react';
import { Icon } from './Icon.jsx';
import { formatMoney, formatDistance } from '../services/api.js';

export function JobCard({ job, favorite, toggleFav, setSelected }) {
  const distanceNum = Number(job.distance || 0);

  return (
    <article className="jobCard">
      <div className="jobTop">
        {job.businessPhoto ? (
          <img
            src={job.businessPhoto}
            alt={job.company}
            className="companyLogo"
            style={{ width: 44, height: 44, borderRadius: 10, objectFit: 'cover' }}
          />
        ) : (
          <span className="companyLogo">{(job.company || 'N').charAt(0)}</span>
        )}
        <button
          className={favorite ? 'heart active' : 'heart'}
          onClick={() => toggleFav(job.id)}
          title="Lưu tin yêu thích"
        >
          <Icon name="heart" size={18} />
        </button>
      </div>

      <div className="jobMeta">
        {job.urgent && <span className="tag urgent">Cần gấp</span>}
        <span className="tag">{job.type}</span>
        {distanceNum > 0 && (
          <span
            className="tag"
            style={{
              background: distanceNum <= 3 ? '#dcfce7' : distanceNum <= 7 ? '#e0f2fe' : '#fef3c7',
              color: distanceNum <= 3 ? '#15803d' : distanceNum <= 7 ? '#0369a1' : '#b45309',
              fontWeight: 700
            }}
          >
            📍 {distanceNum} km
          </span>
        )}
      </div>

      <h3>{job.title}</h3>
      <p className="company">
        {job.company} {job.verified && <span className="verified"><Icon name="check" size={11} /></span>}
      </p>

      <div className="jobInfo">
        <span><Icon name="map" size={15} />{job.location}</span>
        <span><Icon name="clock" size={15} />{job.shift}</span>
      </div>

      <div className="cardBottom">
        <div>
          <b>{formatMoney(job.pay)}</b>
          <span>/ ca</span>
        </div>
        <button onClick={() => setSelected(job)} className="miniBtn">
          Xem việc
        </button>
      </div>
    </article>
  );
}

export function JobRow({ job, favorite, toggleFav, setSelected }) {
  const distanceNum = Number(job.distance || 0);

  return (
    <article className="jobRow">
      {job.businessPhoto ? (
        <img
          src={job.businessPhoto}
          alt={job.company}
          className="companyLogo largeLogo"
          style={{ width: 56, height: 56, borderRadius: 12, objectFit: 'cover', flexShrink: 0 }}
        />
      ) : (
        <div className="companyLogo largeLogo">{(job.company || 'N').charAt(0)}</div>
      )}
      <div className="rowMain">
        <div className="jobMeta">
          {job.urgent && <span className="tag urgent">Cần gấp</span>}
          <span className="tag">{job.type}</span>
          {distanceNum > 0 && (
            <span
              className="tag"
              style={{
                background: distanceNum <= 3 ? '#dcfce7' : distanceNum <= 7 ? '#e0f2fe' : '#fef3c7',
                color: distanceNum <= 3 ? '#15803d' : distanceNum <= 7 ? '#0369a1' : '#b45309',
                fontWeight: 700
              }}
            >
              📍 Cách bạn {distanceNum} km
            </span>
          )}
        </div>
        <h3>{job.title}</h3>
        <p className="company">
          {job.company} {job.verified && <span className="verified"><Icon name="check" size={11} /></span>}
        </p>
        <div className="jobInfo">
          <span>
            <Icon name="map" size={15} />
            <b>{job.location}</b>
            {distanceNum > 0 && (
              <span style={{ color: '#0f766e', marginLeft: 6, fontWeight: 600 }}>
                ({distanceNum} km · ~{Math.max(3, Math.round(distanceNum * 2.5))}p)
              </span>
            )}
          </span>
          <span><Icon name="clock" size={15} />{job.shift}</span>
          <span><Icon name="star" size={14} />{job.rating} ★</span>
        </div>
      </div>
      <div className="rowPay">
        <b>{formatMoney(job.pay)}</b>
        <span>/ ca</span>
        <button className="miniBtn" onClick={() => setSelected(job)}>
          Xem việc
        </button>
      </div>
      <button
        className={favorite ? 'heart active rowHeart' : 'heart rowHeart'}
        onClick={() => toggleFav(job.id)}
      >
        <Icon name="heart" size={18} />
      </button>
    </article>
  );
}
