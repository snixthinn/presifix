import { z } from 'zod';

export const createBuildingSchema = z.object({
  name: z.string().trim().min(2).max(100),
  code: z.string().trim().min(1).max(20).optional(),
  description: z.string().trim().max(500).optional(),
});

export const updateBuildingSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  code: z.string().trim().min(1).max(20).optional(),
  description: z.string().trim().max(500).optional(),
  is_active: z.boolean().optional(),
});

export const createFloorSchema = z.object({
  building_id: z.string().uuid('Invalid building ID'),
  name: z.string().trim().min(1).max(50),
  floor_number: z.coerce.number().int().min(-10).max(200),
});

export const updateFloorSchema = z.object({
  name: z.string().trim().min(1).max(50).optional(),
  floor_number: z.coerce.number().int().min(-10).max(200).optional(),
  is_active: z.boolean().optional(),
});

export const createRoomSchema = z.object({
  floor_id: z.string().uuid('Invalid floor ID'),
  room_number: z.string().trim().min(1).max(30),
  room_name: z.string().trim().max(100).optional(),
});

export const updateRoomSchema = z.object({
  room_number: z.string().trim().min(1).max(30).optional(),
  room_name: z.string().trim().max(100).optional(),
  is_active: z.boolean().optional(),
});
