import { Router } from 'express';
import {
  createBuildingController,
  createFloorController,
  createRoomController,
  getBuildingsController,
  getFloorsController,
  getRoomsController,
  updateBuildingController,
  updateFloorController,
  updateRoomController,
} from '../controllers/location.controller.js';
import { authenticate, authorizeRoles } from '../middleware/auth.js';

export const locationRouter = Router();

locationRouter.use(authenticate);

locationRouter.get('/buildings', getBuildingsController);
locationRouter.get('/buildings/:id/floors', getFloorsController);
locationRouter.get('/floors/:id/rooms', getRoomsController);

locationRouter.post('/buildings', authorizeRoles('admin'), createBuildingController);
locationRouter.patch('/buildings/:id', authorizeRoles('admin'), updateBuildingController);

locationRouter.post('/floors', authorizeRoles('admin'), createFloorController);
locationRouter.patch('/floors/:id', authorizeRoles('admin'), updateFloorController);

locationRouter.post('/rooms', authorizeRoles('admin'), createRoomController);
locationRouter.patch('/rooms/:id', authorizeRoles('admin'), updateRoomController);
