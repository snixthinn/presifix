import { z } from 'zod';

export const createMaintenanceStaffSchema = z.object({
  full_name: z.string().trim().min(2).max(150),
  email: z.string().trim().email().max(255),
  password: z.string().min(8).max(100),
});

export const updateUserStatusSchema = z.object({
  account_status: z.enum(['active', 'suspended', 'deactivated']),
});

export const createCategorySchema = z.object({
  name: z.string().trim().min(2).max(100),
  applicable_type: z.enum(['complaint', 'service_request', 'both']),
  description: z.string().trim().max(500).optional(),
});

export const updateCategorySchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  applicable_type: z.enum(['complaint', 'service_request', 'both']).optional(),
  description: z.string().trim().max(500).optional(),
  is_active: z.boolean().optional(),
});
