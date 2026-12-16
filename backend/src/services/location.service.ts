import { query, withTransaction } from '../db/index.js';
import { ConflictError, NotFoundError } from '../utils/errors.js';
import { recordAuditLog } from './audit.service.js';

export async function listBuildings(includeInactive = false) {
  const res = await query(
    `SELECT id, name, code, description, is_active, created_at
     FROM buildings
     ${includeInactive ? '' : 'WHERE is_active = TRUE'}
     ORDER BY name ASC`
  );
  return res.rows;
}

export async function listFloorsByBuilding(buildingId: string, includeInactive = false) {
  const b = await query('SELECT id FROM buildings WHERE id = $1', [buildingId]);
  if (b.rows.length === 0) throw new NotFoundError('Building not found');

  const res = await query(
    `SELECT id, building_id, name, floor_number, is_active
     FROM floors
     WHERE building_id = $1 ${includeInactive ? '' : 'AND is_active = TRUE'}
     ORDER BY floor_number ASC`,
    [buildingId]
  );
  return res.rows;
}

export async function listRoomsByFloor(floorId: string, includeInactive = false) {
  const f = await query('SELECT id FROM floors WHERE id = $1', [floorId]);
  if (f.rows.length === 0) throw new NotFoundError('Floor not found');

  const res = await query(
    `SELECT id, floor_id, room_number, room_name, is_active
     FROM rooms
     WHERE floor_id = $1 ${includeInactive ? '' : 'AND is_active = TRUE'}
     ORDER BY room_number ASC`,
    [floorId]
  );
  return res.rows;
}

export async function createBuilding(
  adminId: string,
  input: { name: string; code?: string; description?: string }
) {
  const existing = await query('SELECT id FROM buildings WHERE LOWER(name) = LOWER($1)', [input.name]);
  if (existing.rows.length > 0) throw new ConflictError('A building with this name already exists');

  return withTransaction(async (tx) => {
    const res = await tx.query<{ id: string }>(
      `INSERT INTO buildings (name, code, description, is_active)
       VALUES ($1, $2, $3, TRUE)
       RETURNING id, name, code, description, is_active, created_at`,
      [input.name, input.code || null, input.description || null]
    );
    await recordAuditLog(
      {
        userId: adminId,
        action: 'BUILDING_CREATED',
        entityType: 'building',
        entityId: res.rows[0].id,
        details: { name: input.name },
      },
      tx
    );
    return res.rows[0];
  });
}

export async function updateBuilding(
  adminId: string,
  buildingId: string,
  input: { name?: string; code?: string; description?: string; is_active?: boolean }
) {
  const existing = await query('SELECT id FROM buildings WHERE id = $1', [buildingId]);
  if (existing.rows.length === 0) throw new NotFoundError('Building not found');

  return withTransaction(async (tx) => {
    const res = await tx.query(
      `UPDATE buildings
       SET name = COALESCE($1, name),
           code = COALESCE($2, code),
           description = COALESCE($3, description),
           is_active = COALESCE($4, is_active)
       WHERE id = $5
       RETURNING id, name, code, description, is_active, created_at`,
      [input.name ?? null, input.code ?? null, input.description ?? null, input.is_active ?? null, buildingId]
    );
    await recordAuditLog(
      {
        userId: adminId,
        action: 'BUILDING_UPDATED',
        entityType: 'building',
        entityId: buildingId,
        details: input,
      },
      tx
    );
    return res.rows[0];
  });
}

export async function createFloor(
  adminId: string,
  input: { building_id: string; name: string; floor_number: number }
) {
  const b = await query('SELECT id FROM buildings WHERE id = $1', [input.building_id]);
  if (b.rows.length === 0) throw new NotFoundError('Building not found');

  const dup = await query('SELECT id FROM floors WHERE building_id = $1 AND floor_number = $2', [
    input.building_id,
    input.floor_number,
  ]);
  if (dup.rows.length > 0) throw new ConflictError('Floor number already exists in this building');

  return withTransaction(async (tx) => {
    const res = await tx.query<{ id: string }>(
      `INSERT INTO floors (building_id, name, floor_number, is_active)
       VALUES ($1, $2, $3, TRUE)
       RETURNING id, building_id, name, floor_number, is_active`,
      [input.building_id, input.name, input.floor_number]
    );
    await recordAuditLog(
      {
        userId: adminId,
        action: 'FLOOR_CREATED',
        entityType: 'floor',
        entityId: res.rows[0].id,
        details: input,
      },
      tx
    );
    return res.rows[0];
  });
}

export async function updateFloor(
  adminId: string,
  floorId: string,
  input: { name?: string; floor_number?: number; is_active?: boolean }
) {
  const existing = await query('SELECT id FROM floors WHERE id = $1', [floorId]);
  if (existing.rows.length === 0) throw new NotFoundError('Floor not found');

  return withTransaction(async (tx) => {
    const res = await tx.query(
      `UPDATE floors
       SET name = COALESCE($1, name),
           floor_number = COALESCE($2, floor_number),
           is_active = COALESCE($3, is_active)
       WHERE id = $4
       RETURNING id, building_id, name, floor_number, is_active`,
      [input.name ?? null, input.floor_number ?? null, input.is_active ?? null, floorId]
    );
    await recordAuditLog(
      {
        userId: adminId,
        action: 'FLOOR_UPDATED',
        entityType: 'floor',
        entityId: floorId,
        details: input,
      },
      tx
    );
    return res.rows[0];
  });
}

export async function createRoom(
  adminId: string,
  input: { floor_id: string; room_number: string; room_name?: string }
) {
  const f = await query('SELECT id FROM floors WHERE id = $1', [input.floor_id]);
  if (f.rows.length === 0) throw new NotFoundError('Floor not found');

  const dup = await query('SELECT id FROM rooms WHERE floor_id = $1 AND room_number = $2', [
    input.floor_id,
    input.room_number,
  ]);
  if (dup.rows.length > 0) throw new ConflictError('Room number already exists on this floor');

  return withTransaction(async (tx) => {
    const res = await tx.query<{ id: string }>(
      `INSERT INTO rooms (floor_id, room_number, room_name, is_active)
       VALUES ($1, $2, $3, TRUE)
       RETURNING id, floor_id, room_number, room_name, is_active`,
      [input.floor_id, input.room_number, input.room_name || null]
    );
    await recordAuditLog(
      {
        userId: adminId,
        action: 'ROOM_CREATED',
        entityType: 'room',
        entityId: res.rows[0].id,
        details: input,
      },
      tx
    );
    return res.rows[0];
  });
}

export async function updateRoom(
  adminId: string,
  roomId: string,
  input: { room_number?: string; room_name?: string; is_active?: boolean }
) {
  const existing = await query('SELECT id FROM rooms WHERE id = $1', [roomId]);
  if (existing.rows.length === 0) throw new NotFoundError('Room not found');

  return withTransaction(async (tx) => {
    const res = await tx.query(
      `UPDATE rooms
       SET room_number = COALESCE($1, room_number),
           room_name = COALESCE($2, room_name),
           is_active = COALESCE($3, is_active)
       WHERE id = $4
       RETURNING id, floor_id, room_number, room_name, is_active`,
      [input.room_number ?? null, input.room_name ?? null, input.is_active ?? null, roomId]
    );
    await recordAuditLog(
      {
        userId: adminId,
        action: 'ROOM_UPDATED',
        entityType: 'room',
        entityId: roomId,
        details: input,
      },
      tx
    );
    return res.rows[0];
  });
}
