import type { NextFunction, Request, Response } from 'express';
import * as locationService from '../services/location.service.js';
import {
  createBuildingSchema,
  createFloorSchema,
  createRoomSchema,
  updateBuildingSchema,
  updateFloorSchema,
  updateRoomSchema,
} from '../validators/location.validator.js';

export async function getBuildingsController(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const includeInactive = req.user?.role === 'admin' && req.query.include_inactive === 'true';
    const data = await locationService.listBuildings(includeInactive);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function getFloorsController(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const includeInactive = req.user?.role === 'admin' && req.query.include_inactive === 'true';
    const data = await locationService.listFloorsByBuilding(String(req.params.id), includeInactive);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function getRoomsController(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const includeInactive = req.user?.role === 'admin' && req.query.include_inactive === 'true';
    const data = await locationService.listRoomsByFloor(String(req.params.id), includeInactive);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function createBuildingController(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const parsed = createBuildingSchema.parse(req.body);
    const data = await locationService.createBuilding(req.user!.id, parsed);
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function updateBuildingController(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const parsed = updateBuildingSchema.parse(req.body);
    const data = await locationService.updateBuilding(req.user!.id, String(req.params.id), parsed);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function createFloorController(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const parsed = createFloorSchema.parse(req.body);
    const data = await locationService.createFloor(req.user!.id, parsed);
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function updateFloorController(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const parsed = updateFloorSchema.parse(req.body);
    const data = await locationService.updateFloor(req.user!.id, String(req.params.id), parsed);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function createRoomController(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const parsed = createRoomSchema.parse(req.body);
    const data = await locationService.createRoom(req.user!.id, parsed);
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function updateRoomController(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const parsed = updateRoomSchema.parse(req.body);
    const data = await locationService.updateRoom(req.user!.id, String(req.params.id), parsed);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}
