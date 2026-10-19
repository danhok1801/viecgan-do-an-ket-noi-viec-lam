import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { api, toJob } from './services/api';
import { useAuth } from './context/AuthContext';
import { RequireRole, GuestOnly } from './routes/RequireRole';

// Layouts
import PublicLayout from './layouts/PublicLayout';
import WorkerLayout from './layouts/WorkerLayout';
import EmployerLayout from './layouts/EmployerLayout';
import AdminLayout from './layouts/AdminLayout';

// Public pages
import HomePage from './pages/HomePage';
import JobsPage from './pages/JobsPage';
import AboutPage from './pages/AboutPage';

// Auth pages
import LoginPage from './pages/LoginPage';
import AdminLoginPage from './pages/AdminLoginPage';

// Worker pages
import WorkerJobs from './pages/worker/WorkerJobs';
import WorkerApplications from './pages/worker/WorkerApplications';
import WorkerProfile from './pages/worker/WorkerProfile';
import WorkerReports from './pages/worker/WorkerReports';

// Employer pages
import EmployerOverview from './pages/employer/EmployerOverview';
import EmployerJobs from './pages/employer/EmployerJobs';
import EmployerCandidates from './pages/employer/EmployerCandidates';
import EmployerProfile from './pages/employer/EmployerProfile';
import EmployerReports from './pages/employer/EmployerReports';

// Admin pages
import AdminOverview from './pages/admin/AdminOverview';
import AdminVerification from './pages/admin/AdminVerification';
import AdminReports from './pages/admin/AdminReports';
import AdminJobs from './pages/admin/AdminJobs';
import AdminUsers from './pages/admin/AdminUsers';
import AdminApplications from './pages/admin/AdminApplications';
import AdminReviews from './pages/admin/AdminReviews';
import AdminMasterData from './pages/admin/AdminMasterData';
import AdminSupport from './pages/admin/AdminSupport';

// Shared modals
import JobModal from './components/JobModal';
import { EmployerReviewsModal } from './components/Modals';
import SupportChatWidget from './components/SupportChatWidget';

/**
 * JobsWrapper: Cho trang tìm việc công khai /jobs
 */
function JobsWrapper({ setSelectedJob }) {
  const { categories, locations } = useAuth();
  const [jobs, setJobs] = useState([]);
  const [jobsError, setJobsError] = useState('');
  const [query, setQuery] = useState('');
  const [area, setArea] = useState('Tất cả khu vực');
  const [type, setType] = useState('Tất cả loại việc');
  const [minPay, setMinPay] = useState('');
  const [maxDistance, setMaxDistance] = useState(25);
  const [onlyVerified, setOnlyVerified] = useState(false);
  const [sortBy, setSortBy] = useState('nearest');
  const [favorites, setFavorites] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('viecgan_favs') || '[]');
    } catch {
      return [];
    }
  });

  const loadJobs = useCallback(async () => {
    setJobsError('');
    try {
      const params = new URLSearchParams();
      if (query.trim()) params.set('q', query.trim());
      if (area && area !== 'Tất cả khu vực') params.set('location', area);
      if (type && type !== 'Tất cả loại việc') params.set('type', type);
      if (minPay) params.set('minPay', minPay);

      const res = await api('/jobs?' + params.toString());
      setJobs((res.jobs || []).map(toJob));
    } catch (e) {
      setJobs([]);
      setJobsError(e.message || 'Không thể kết nối máy chủ.');
    }
  }, [query, area, type, minPay]);

  useEffect(() => {
    loadJobs();
  }, [loadJobs]);

  const toggleFav = useCallback((id) => {
    setFavorites((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      localStorage.setItem('viecgan_favs', JSON.stringify(next));
      return next;
    });
  }, []);

  const filtered = useMemo(() => {
    return jobs
      .filter((j) => {
        if (onlyVerified && !j.verified) return false;
        if (maxDistance && j.distance > maxDistance) return false;
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'nearest') return (a.distance || 0) - (b.distance || 0);
        if (sortBy === 'pay_desc') return (b.pay || 0) - (a.pay || 0);
        if (sortBy === 'urgent') return (b.urgent ? 1 : 0) - (a.urgent ? 1 : 0);
        return 0;
      });
  }, [jobs, onlyVerified, maxDistance, sortBy]);

  return (
    <JobsPage
      query={query}
      setQuery={setQuery}
      area={area}
      setArea={setArea}
      type={type}
      setType={setType}
      minPay={minPay}
      setMinPay={setMinPay}
      filtered={filtered}
      favorites={favorites}
      toggleFav={toggleFav}
      setSelected={setSelectedJob}
      jobsError={jobsError}
      retry={loadJobs}
      maxDistance={maxDistance}
      setMaxDistance={setMaxDistance}
      onlyVerified={onlyVerified}
      setOnlyVerified={setOnlyVerified}
      sortBy={sortBy}
      setSortBy={setSortBy}
      categories={categories}
      locations={locations}
    />
  );
}

/**
 * HomeWrapper: Cho trang chủ công khai /
 */
function HomeWrapper({ setSelectedJob }) {
  const [jobs, setJobs] = useState([]);
  const [jobsError, setJobsError] = useState('');
  const [query, setQuery] = useState('');
  const [favorites, setFavorites] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('viecgan_favs') || '[]');
    } catch {
      return [];
    }
  });

  const loadJobs = useCallback(async () => {
    try {
      const res = await api('/jobs');
      setJobs((res.jobs || []).map(toJob));
    } catch (e) {
      setJobsError(e.message || 'Không thể kết nối máy chủ.');
    }
  }, []);

  useEffect(() => {
    loadJobs();
  }, [loadJobs]);

  const toggleFav = useCallback((id) => {
    setFavorites((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      localStorage.setItem('viecgan_favs', JSON.stringify(next));
      return next;
    });
  }, []);

  return (
    <HomePage
      query={query}
      setQuery={setQuery}
      filtered={jobs.filter((j) => !query || j.title?.toLowerCase().includes(query.toLowerCase()))}
      favorites={favorites}
      toggleFav={toggleFav}
      setSelected={setSelectedJob}
      jobsError={jobsError}
      retry={loadJobs}
    />
  );
}

export default function App() {
  const [selectedJob, setSelectedJob] = useState(null);
  const [selectedEmployerForReviews, setSelectedEmployerForReviews] = useState(null);
  const { user, notify } = useAuth();
  const navigate = useNavigate();

  const [applied, setApplied] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('viecgan_applied') || '[]');
    } catch {
      return [];
    }
  });

  const [favorites, setFavorites] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('viecgan_favs') || '[]');
    } catch {
      return [];
    }
  });

  const toggleFav = useCallback((id) => {
    setFavorites((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      localStorage.setItem('viecgan_favs', JSON.stringify(next));
      return next;
    });
  }, []);

  const [myApplications, setMyApplications] = useState([]);

  useEffect(() => {
    if (user && user.role === 'worker') {
      api('/me/applications')
        .then((d) => setMyApplications(d.applications || []))
        .catch(() => {});
    } else {
      setMyApplications([]);
    }
  }, [user]);

  const activeJob = useMemo(() => {
    return myApplications.find((a) => a.status === 'accepted');
  }, [myApplications]);

  // Xử lý nộp đơn khi khách bấm xem trên trang public
  const handleApply = async () => {
    if (!user) {
      navigate('/login');
      return;
    }
    if (user.role !== 'worker') {
      notify('Tài khoản nhà tuyển dụng hoặc quản trị viên không thể nộp đơn ứng tuyển.');
      return;
    }
    if (!selectedJob) return;

    if (activeJob) {
      notify(`Bạn đang có ca làm "${activeJob.title}" chưa hoàn thành. Theo quy định, bạn cần hoàn thành ca làm hiện tại và được Nhà tuyển dụng bấm xác nhận hoàn thành trước khi nhận việc khác.`);
      return;
    }

    try {
      // Fix endpoint đúng: POST /jobs/:id/apply
      await api(`/jobs/${selectedJob.id}/apply`, { method: 'POST' });
      setApplied((prev) => {
        const next = [...new Set([...prev, selectedJob.id])];
        localStorage.setItem('viecgan_applied', JSON.stringify(next));
        return next;
      });
      notify(`Đã nộp đơn ứng tuyển thành công cho việc "${selectedJob.title}".`);
      setSelectedJob(null);
      if (user && user.role === 'worker') {
        api('/me/applications').then((d) => setMyApplications(d.applications || [])).catch(() => {});
      }
    } catch (e) {
      notify(e.message || 'Nộp đơn thất bại.');
    }
  };

  return (
    <>
      <Routes>
        {/* ── 1. KHÁCH / CÔNG KHAI ──────────────────────────── */}
        <Route
          path="/"
          element={
            <PublicLayout>
              <HomeWrapper setSelectedJob={setSelectedJob} />
            </PublicLayout>
          }
        />
        <Route
          path="/jobs"
          element={
            <PublicLayout>
              <JobsWrapper setSelectedJob={setSelectedJob} />
            </PublicLayout>
          }
        />
        <Route
          path="/about"
          element={
            <PublicLayout>
              <AboutPage />
            </PublicLayout>
          }
        />

        {/* ── 2. XÁC THỰC (GUEST ONLY) ───────────────────────── */}
        <Route
          path="/login"
          element={
            <GuestOnly>
              <PublicLayout>
                <LoginPage />
              </PublicLayout>
            </GuestOnly>
          }
        />
        <Route
          path="/admin/login"
          element={
            <GuestOnly>
              <AdminLoginPage />
            </GuestOnly>
          }
        />

        {/* ── 3. KHÔNG GIAN NGƯỜI LAO ĐỘNG (/worker/*) ────────── */}
        <Route
          path="/worker"
          element={
            <RequireRole role="worker">
              <WorkerLayout>
                <WorkerJobs />
              </WorkerLayout>
            </RequireRole>
          }
        />
        <Route
          path="/worker/applications"
          element={
            <RequireRole role="worker">
              <WorkerLayout>
                <WorkerApplications />
              </WorkerLayout>
            </RequireRole>
          }
        />
        <Route
          path="/worker/profile"
          element={
            <RequireRole role="worker">
              <WorkerLayout>
                <WorkerProfile />
              </WorkerLayout>
            </RequireRole>
          }
        />
        <Route
          path="/worker/reports"
          element={
            <RequireRole role="worker">
              <WorkerLayout>
                <WorkerReports />
              </WorkerLayout>
            </RequireRole>
          }
        />

        {/* ── 4. KHÔNG GIAN NHÀ TUYỂN DỤNG (/employer/*) ──────── */}
        <Route
          path="/employer"
          element={
            <RequireRole role="employer">
              <EmployerLayout>
                <EmployerOverview />
              </EmployerLayout>
            </RequireRole>
          }
        />
        <Route
          path="/employer/jobs"
          element={
            <RequireRole role="employer">
              <EmployerLayout>
                <EmployerJobs />
              </EmployerLayout>
            </RequireRole>
          }
        />
        <Route
          path="/employer/candidates"
          element={
            <RequireRole role="employer">
              <EmployerLayout>
                <EmployerCandidates />
              </EmployerLayout>
            </RequireRole>
          }
        />
        <Route
          path="/employer/profile"
          element={
            <RequireRole role="employer">
              <EmployerLayout>
                <EmployerProfile />
              </EmployerLayout>
            </RequireRole>
          }
        />
        <Route
          path="/employer/reports"
          element={
            <RequireRole role="employer">
              <EmployerLayout>
                <EmployerReports />
              </EmployerLayout>
            </RequireRole>
          }
        />

        {/* ── 5. KHÔNG GIAN QUẢN TRỊ VIÊN (/admin/*) ──────────── */}
        <Route
          path="/admin"
          element={
            <RequireRole role="admin">
              <AdminLayout>
                <AdminOverview />
              </AdminLayout>
            </RequireRole>
          }
        />
        <Route
          path="/admin/verification"
          element={
            <RequireRole role="admin">
              <AdminLayout>
                <AdminVerification />
              </AdminLayout>
            </RequireRole>
          }
        />
        <Route
          path="/admin/reports"
          element={
            <RequireRole role="admin">
              <AdminLayout>
                <AdminReports />
              </AdminLayout>
            </RequireRole>
          }
        />
        <Route
          path="/admin/jobs"
          element={
            <RequireRole role="admin">
              <AdminLayout>
                <AdminJobs />
              </AdminLayout>
            </RequireRole>
          }
        />
        <Route
          path="/admin/users"
          element={
            <RequireRole role="admin">
              <AdminLayout>
                <AdminUsers />
              </AdminLayout>
            </RequireRole>
          }
        />
        <Route
          path="/admin/applications"
          element={
            <RequireRole role="admin">
              <AdminLayout>
                <AdminApplications />
              </AdminLayout>
            </RequireRole>
          }
        />
        <Route
          path="/admin/reviews"
          element={
            <RequireRole role="admin">
              <AdminLayout>
                <AdminReviews />
              </AdminLayout>
            </RequireRole>
          }
        />
        <Route
          path="/admin/master-data"
          element={
            <RequireRole role="admin">
              <AdminLayout>
                <AdminMasterData />
              </AdminLayout>
            </RequireRole>
          }
        />
        <Route
          path="/admin/support"
          element={
            <RequireRole role="admin">
              <AdminLayout>
                <AdminSupport />
              </AdminLayout>
            </RequireRole>
          }
        />

        {/* Catch-all redirect */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      {/* Modal chi tiết việc dùng chung khi xem trên trang public */}
      {selectedJob && (
        <JobModal
          job={selectedJob}
          favorite={favorites.includes(selectedJob.id)}
          toggleFav={toggleFav}
          close={() => setSelectedJob(null)}
          apply={handleApply}
          applied={applied.includes(selectedJob.id)}
          onViewEmployerReviews={(j) => setSelectedEmployerForReviews(j)}
          hasActiveJob={Boolean(activeJob)}
          activeJobTitle={activeJob?.title}
        />
      )}

      {selectedEmployerForReviews && (
        <EmployerReviewsModal
          employerId={selectedEmployerForReviews.employer_id}
          companyName={selectedEmployerForReviews.company}
          rating={selectedEmployerForReviews.rating}
          close={() => setSelectedEmployerForReviews(null)}
        />
      )}

      {/* Biểu tượng nổi hỗ trợ khách hàng & Chat 24/7 với Ban Quản Trị */}
      <SupportChatWidget />
    </>
  );
}
