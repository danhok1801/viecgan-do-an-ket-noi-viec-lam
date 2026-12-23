import { Router } from 'express';
import { authenticate, authorize, optionalAuthenticate } from '../middleware/auth.js';
import * as authCtrl from '../controllers/authController.js';
import * as jobCtrl from '../controllers/jobController.js';
import * as appCtrl from '../controllers/applicationController.js';
import * as userCtrl from '../controllers/userController.js';
import * as reviewCtrl from '../controllers/reviewController.js';
import * as adminCtrl from '../controllers/adminController.js';
import * as masterCtrl from '../controllers/masterDataController.js';
import * as supportCtrl from '../controllers/supportController.js';
import * as geoService from '../services/geoService.js';

const router = Router();

// 1. Health check
router.get('/health', async (req, res) => {
  res.json({ ok: true, service: 'viecgan-api', timestamp: new Date().toISOString() });
});

// 1.1. Geo & Location Services (Tìm kiếm địa chỉ, tọa độ, bản đồ)
router.get('/geo/search', async (req, res) => {
  const { q } = req.query;
  const results = await geoService.searchAddress(q);
  res.json({ results });
});

router.get('/geo/reverse', async (req, res) => {
  const { lat, lng } = req.query;
  const location = await geoService.reverseGeocode(lat, lng);
  res.json({ location });
});

// 2. Master Data (Categories & Locations) - Public & Admin
router.get('/categories', masterCtrl.getCategories);
router.get('/locations', masterCtrl.getLocations);
router.post('/admin/categories', authenticate, authorize('admin'), masterCtrl.addCategory);
router.put('/admin/categories/:id', authenticate, authorize('admin'), masterCtrl.updateCategory);
router.delete('/admin/categories/:id', authenticate, authorize('admin'), masterCtrl.deleteCategory);
router.post('/admin/locations', authenticate, authorize('admin'), masterCtrl.addLocation);
router.put('/admin/locations/:id', authenticate, authorize('admin'), masterCtrl.updateLocation);
router.delete('/admin/locations/:id', authenticate, authorize('admin'), masterCtrl.deleteLocation);

// 3. Auth Routes
router.post('/auth/register', authCtrl.register);
router.post('/auth/login', authCtrl.login);
router.get('/auth/linked-role', authenticate, authCtrl.getLinkedRole);
router.post('/auth/switch-role', authenticate, authCtrl.switchRole);
router.post('/auth/forgot-password', authCtrl.forgotPassword);
router.post('/auth/verify-otp', authCtrl.verifyResetOtp);
router.post('/auth/reset-password', authCtrl.resetPasswordWithToken);

// 4. Jobs Routes
router.get('/jobs', optionalAuthenticate, jobCtrl.getJobs);
router.get('/jobs/:id', optionalAuthenticate, jobCtrl.getJobById);
router.post('/jobs', authenticate, authorize('employer', 'admin'), jobCtrl.createJob);
router.patch('/jobs/:id/status', authenticate, jobCtrl.updateJobStatus);
router.post('/jobs/:id/complete', authenticate, authorize('employer', 'admin'), jobCtrl.completeJob);

// 5. Applications Routes
router.post('/jobs/:id/apply', authenticate, authorize('worker'), appCtrl.applyJob);
router.patch('/applications/:id/status', authenticate, appCtrl.updateApplicationStatus);
router.post('/applications/:id/cancel', authenticate, appCtrl.cancelApplication);
router.post('/applications/:id/no-show', authenticate, authorize('employer', 'admin'), appCtrl.reportNoShow);
router.post('/applications/:id/no-show/response', authenticate, authorize('worker'), appCtrl.respondNoShow);
router.post('/applications/:id/confirm-payment', authenticate, authorize('worker'), appCtrl.confirmPayment);

// 6. User / Profile / Dashboard Routes
router.get('/me', authenticate, userCtrl.getMe);
router.put('/me/profile', authenticate, userCtrl.updateProfile);
router.put('/me/password', authenticate, userCtrl.changePassword);
router.get('/me/applications', authenticate, authorize('worker'), userCtrl.getMyApplications);
router.get('/employer/jobs', authenticate, authorize('employer', 'admin'), userCtrl.getEmployerJobs);
router.get('/employer/applications', authenticate, authorize('employer', 'admin'), userCtrl.getEmployerApplications);
router.get('/me/notifications', authenticate, userCtrl.getNotifications);
router.patch('/notifications/:id/read', authenticate, userCtrl.markNotificationRead);
router.post('/verification/request', authenticate, authorize('worker'), userCtrl.requestVerification);

// 6.1. Reputation Routes (Điểm uy tín ViệcGần)
router.get('/me/reputation', authenticate, userCtrl.getMyReputation);
router.get('/users/:id/reputation', userCtrl.getUserReputation);
router.post('/reputation/appeals', authenticate, userCtrl.createAppeal);

// 7. Reviews Routes
router.post('/reviews', authenticate, reviewCtrl.createReview);
router.get('/employers/:id/reviews', reviewCtrl.getEmployerReviews);
router.get('/jobs/:jobId/reviews', reviewCtrl.getJobReviews);
router.get('/users/:id/reviews', reviewCtrl.getUserReviews);

// 8. Reports & Admin Routes
router.post('/reports', authenticate, adminCtrl.createReport);
router.get('/reports/my', authenticate, adminCtrl.getMyReports);
router.get('/admin/reports', authenticate, authorize('admin'), adminCtrl.getAllReports);
router.get('/admin/overview', authenticate, authorize('admin'), adminCtrl.getAdminOverview);
router.get('/admin/users/:id/details', authenticate, authorize('admin'), adminCtrl.getUserDetails);
router.patch('/admin/users/:id/verification', authenticate, authorize('admin'), adminCtrl.verifyUser);
router.patch('/admin/users/:id/lock', authenticate, authorize('admin'), adminCtrl.toggleUserLock);
router.put('/admin/users/:id/password', authenticate, authorize('admin'), adminCtrl.updateUserPassword);
router.patch('/admin/jobs/:id/moderation', authenticate, authorize('admin'), adminCtrl.moderateJob);
router.patch('/admin/reports/:id', authenticate, authorize('admin'), adminCtrl.updateReportStatus);

// 8.1. Admin Reputation Management (Quy tắc & Kháng nghị)
router.get('/admin/reputation/rules', authenticate, authorize('admin'), adminCtrl.getReputationRules);
router.put('/admin/reputation/rules/:code/:tier', authenticate, authorize('admin'), adminCtrl.updateReputationRule);
router.get('/admin/reputation/appeals', authenticate, authorize('admin'), adminCtrl.getReputationAppeals);
router.patch('/admin/reputation/appeals/:id', authenticate, authorize('admin'), adminCtrl.resolveReputationAppeal);

// 9. Support & Chat Routes (NLĐ & NTD trò chuyện với Admin)
router.get('/support/messages', authenticate, supportCtrl.getMyMessages);
router.post('/support/messages', authenticate, supportCtrl.sendMessageToAdmin);
router.get('/support/unread', authenticate, supportCtrl.getUnreadCount);
router.post('/support/guest-message', supportCtrl.sendGuestMessageToAdmin);
router.post('/support/guest-history', supportCtrl.getGuestMessageHistory);

// 10. Admin Support Routes (Admin quản lý và phản hồi tất cả các cuộc trò chuyện)
router.get('/admin/support/conversations', authenticate, authorize('admin'), supportCtrl.getAdminConversations);
router.get('/admin/support/conversations/:userId', authenticate, authorize('admin'), supportCtrl.getAdminUserMessages);
router.post('/admin/support/conversations/:userId/reply', authenticate, authorize('admin'), supportCtrl.adminReplyToUser);

export default router;
