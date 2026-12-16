import { Router } from 'express';
import {
  createCategoryController,
  createMaintenanceStaffController,
  getAdminDashboardController,
  listAuditLogsController,
  listCategoriesController,
  listNotificationsController,
  listUsersController,
  markAllNotificationsReadController,
  markNotificationReadController,
  updateCategoryController,
  updateUserStatusController,
} from '../controllers/admin.controller.js';
import { authenticate, authorizeRoles } from '../middleware/auth.js';

export const adminRouter = Router();
adminRouter.use(authenticate, authorizeRoles('admin'));

adminRouter.get('/dashboard', getAdminDashboardController);
adminRouter.get('/users', listUsersController);
adminRouter.post('/users/maintenance-staff', createMaintenanceStaffController);
adminRouter.patch('/users/:id/status', updateUserStatusController);
adminRouter.get('/audit-logs', listAuditLogsController);

export const categoryRouter = Router();
categoryRouter.use(authenticate);
categoryRouter.get('/', listCategoriesController);
categoryRouter.post('/', authorizeRoles('admin'), createCategoryController);
categoryRouter.patch('/:id', authorizeRoles('admin'), updateCategoryController);

export const notificationRouter = Router();
notificationRouter.use(authenticate);
notificationRouter.get('/', listNotificationsController);
notificationRouter.patch('/read-all', markAllNotificationsReadController);
notificationRouter.patch('/:id/read', markNotificationReadController);
