import React from 'react';
import { Icon } from './Icon.jsx';
import { formatMoney, formatDistance, formatWorkDate } from '../services/api.js';
import ReputationBadge from './ReputationBadge.jsx';

export function JobCard({ job, favorite, toggleFav, setSelected, isApplied }) {
  const distanceNum = Number(job.distance || 0);
  const hasApplied = Boolean(isApplied || job.hasApplied || job.isApplied);

  return (
    <article
      className="jobCard"
      style={{
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        borderRadius: 14,
        padding: '16px',
        background: '#ffffff',
        border: '1px solid var(--line, #e2ebe8)',
        boxShadow: '0 2px 8px rgba(0,0,0,0.03)',
        transition: 'all 0.2s ease',
        minHeight: 250,
        position: 'relative'
      }}
    >
      <div>
        {/* Top: Logo / Avatar công ty + Nút yêu thích */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, flex: 1 }}>
            {job.businessPhoto ? (
              <img
                src={job.businessPhoto}
                alt={job.company}
                className="companyLogo"
                style={{ width: 40, height: 40, borderRadius: 10, objectFit: 'cover', flexShrink: 0 }}
              />
            ) : (
              <span
                className="companyLogo"
                style={{ width: 40, height: 40, borderRadius: 10, fontSize: 16, fontWeight: 800, flexShrink: 0 }}
              >
                {(job.company || 'N').charAt(0)}
              </span>
            )}
            <div style={{ minWidth: 0, flex: 1 }}>
              <p
                style={{
                  margin: 0,
                  fontSize: 12.5,
                  fontWeight: 600,
                  color: '#475569',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 4
                }}
                title={job.company}
              >
                <span>{job.company}</span>
                {job.verified && (
                  <span className="verified" title="Đã xác thực CCCD & doanh nghiệp">
                    <Icon name="check" size={10} />
                  </span>
                )}
              </p>
            </div>
          </div>

          <button
            className={favorite ? 'heart active' : 'heart'}
            onClick={() => toggleFav(job.id)}
            title="Lưu tin yêu thích"
            style={{ flexShrink: 0 }}
          >
            <Icon name="heart" size={17} />
          </button>
        </div>

        {/* Tiêu đề công việc */}
        <h3
          style={{
            fontSize: 14.5,
            fontWeight: 700,
            color: '#0f172a',
            margin: '0 0 8px',
            lineHeight: 1.35,
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
            minHeight: 38
          }}
          title={job.title}
        >
          {job.title}
        </h3>

        {/* Tags meta: Cần gấp, Loại việc, Uy tín, Khoảng cách */}
        <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', marginBottom: 10 }}>
          {job.urgent && <span className="tag urgent">⚡ Cần gấp</span>}
          <span className="tag">{job.type}</span>
          {job.employerReputationScore !== null && job.employerReputationScore !== undefined && (
            <ReputationBadge score={job.employerReputationScore} level={job.employerReputationLevel} size="sm" />
          )}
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

        {/* Các thông tin chính: Địa điểm, Ngày làm, Ca làm */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 6,
            fontSize: 12,
            color: '#64748b',
            marginBottom: 12
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis'
            }}
            title={job.location}
          >
            <Icon name="map" size={14} style={{ color: '#0f766e', flexShrink: 0 }} />
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{job.location}</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#0f766e', fontWeight: 600 }}>
            <Icon name="calendar" size={14} style={{ flexShrink: 0 }} />
            <span>{formatWorkDate(job.shiftStartAt, job.shift)}</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <Icon name="clock" size={14} style={{ color: '#64748b', flexShrink: 0 }} />
            <span>{job.shift}</span>
          </div>

          {hasApplied && (
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                color: '#15803d',
                fontSize: 12,
                fontWeight: 700,
                background: '#f0fdf4',
                padding: '3px 8px',
                borderRadius: 6,
                border: '1px solid #bbf7d0',
                width: 'fit-content',
                marginTop: 2
              }}
            >
              <span
                style={{
                  width: 14,
                  height: 14,
                  borderRadius: '50%',
                  background: '#22c55e',
                  color: '#ffffff',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 9,
                  flexShrink: 0
                }}
              >
                <Icon name="check" size={9} style={{ strokeWidth: 3 }} />
              </span>
              <span>Đã ứng tuyển</span>
            </div>
          )}
        </div>
      </div>

      {/* Bottom: Tiền lương & Nút Xem việc */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderTop: '1px solid #f1f5f9',
          paddingTop: 12,
          marginTop: 'auto'
        }}
      >
        <div>
          <b style={{ fontSize: 15, color: 'var(--brand, #0f766e)', fontWeight: 800 }}>
            {formatMoney(job.pay)}
          </b>
          <span style={{ fontSize: 11, color: '#64748b', marginLeft: 4 }}>/ ca</span>
        </div>
        <button
          onClick={() => setSelected(job)}
          className="primaryBtn"
          style={{
            padding: '7px 14px',
            fontSize: 12,
            fontWeight: 700,
            borderRadius: 8
          }}
        >
          Xem chi tiết
        </button>
      </div>
    </article>
  );
}

export function JobRow({ job, favorite, toggleFav, setSelected, isApplied }) {
  const distanceNum = Number(job.distance || 0);
  const hasApplied = Boolean(isApplied || job.hasApplied || job.isApplied);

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
          {job.employerReputationScore !== null && job.employerReputationScore !== undefined && (
            <ReputationBadge score={job.employerReputationScore} level={job.employerReputationLevel} size="sm" />
          )}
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
        <p className="company" style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <span>{job.company}</span>
          {job.verified && <span className="verified"><Icon name="check" size={11} /></span>}
          {job.employerReputationLevel === 'yeu' && (
            <span style={{ fontSize: 11, color: '#b45309', background: '#fef3c7', padding: '1px 6px', borderRadius: 4, fontWeight: 600 }}>
              ⚠️ NTD mức Yếu
            </span>
          )}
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
          <span style={{ color: '#0f766e', fontWeight: 600 }}>
            <Icon name="calendar" size={15} />
            <b>{formatWorkDate(job.shiftStartAt, job.shift)}</b>
          </span>
          <span><Icon name="clock" size={15} />{job.shift}</span>
          {hasApplied && (
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                color: '#15803d',
                fontSize: 12,
                fontWeight: 700,
                background: '#f0fdf4',
                padding: '2px 8px',
                borderRadius: 6,
                border: '1px solid #bbf7d0'
              }}
            >
              <span
                style={{
                  width: 13,
                  height: 13,
                  borderRadius: '50%',
                  background: '#22c55e',
                  color: '#ffffff',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}
              >
                <Icon name="check" size={8} style={{ strokeWidth: 3 }} />
              </span>
              <span>Đã ứng tuyển</span>
            </span>
          )}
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
