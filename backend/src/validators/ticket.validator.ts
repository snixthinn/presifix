import { z } from 'zod';

export const createTicketSchema = z.object({
  ticket_type: z.enum(['complaint', 'service_request']),
  category_id: z.string().uuid('Select a valid category'),
  room_id: z.string().uuid('Select a valid room'),
  title: z.string().trim().min(5, 'Title must be at least 5 characters').max(200),
  description: z.string().trim().min(10, 'Description must be at least 10 characters').max(5000),
  preferred_date: z.string().trim().optional().nullable(),
  quantity: z.coerce.number().int().positive('Quantity must be greater than zero').optional().nullable(),
  purpose: z.string().trim().max(1000).optional().nullable(),
});

export const updatePrioritySchema = z.object({
  priority: z.enum(['low', 'medium', 'high', 'critical']),
});

export const assignTicketSchema = z.object({
  staff_id: z.string().uuid('Select a valid maintenance staff member'),
  notes: z.string().trim().max(1000).optional(),
});

export const updateStatusSchema = z.object({
  status: z.enum([
    'submitted',
    'under_review',
    'assigned',
    'in_progress',
    'resolved',
    'closed',
    'rejected',
    'reopened',
  ]),
  notes: z.string().trim().max(2000).optional(),
  rejection_reason: z.string().trim().max(2000).optional(),
  resolution_notes: z.string().trim().max(5000).optional(),
});

export const createCommentSchema = z.object({
  comment: z.string().trim().min(1, 'Comment cannot be empty').max(3000),
  visibility: z.enum(['public', 'internal']).default('public'),
});
