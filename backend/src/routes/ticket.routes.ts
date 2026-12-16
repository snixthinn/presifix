import { Router } from 'express';
import {
  addCommentController,
  assignTicketController,
  createTicketController,
  getTicketDetailController,
  getTicketHistoryController,
  listTicketsController,
  updatePriorityController,
  updateStatusController,
} from '../controllers/ticket.controller.js';
import { authenticate, authorizeRoles } from '../middleware/auth.js';
import { uploadAttachments } from '../middleware/upload.js';

export const ticketRouter = Router();

ticketRouter.use(authenticate);

ticketRouter.post(
  '/',
  authorizeRoles('student', 'lecturer', 'admin'),
  uploadAttachments.array('attachments', 5),
  createTicketController
);
ticketRouter.get('/', listTicketsController);
ticketRouter.get('/:id', getTicketDetailController);
ticketRouter.get('/:id/history', getTicketHistoryController);

ticketRouter.patch('/:id/priority', authorizeRoles('admin'), updatePriorityController);
ticketRouter.post('/:id/assignments', authorizeRoles('admin'), assignTicketController);
ticketRouter.patch(
  '/:id/status',
  uploadAttachments.array('proof_files', 5),
  updateStatusController
);
ticketRouter.post('/:id/comments', addCommentController);
