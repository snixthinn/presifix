import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { closeDb, initDb } from '../src/db/index.js';
import { runMigrations } from '../src/db/migrate.js';
import { seedDatabase } from '../src/db/seed.js';

const app = createApp();

let adminToken = '';
let staff1Token = '';
let staff2Token = '';
let studentToken = '';
let lecturerToken = '';

describe('FacilityFlow REST API & Business Rules', () => {
  beforeAll(async () => {
    await initDb('memory://');
    await runMigrations();
    await seedDatabase();

    const login = async (email: string, password: string) => {
      const res = await request(app).post('/api/auth/login').send({ email, password });
      expect(res.status).toBe(200);
      return res.body.data.token as string;
    };

    adminToken = await login('admin@campus.edu', 'Admin123!');
    staff1Token = await login('budi.tech@campus.edu', 'Staff123!');
    staff2Token = await login('siti.tech@campus.edu', 'Staff123!');
    studentToken = await login('rafi.student@campus.edu', 'Student123!');
    lecturerToken = await login('maya.lecturer@campus.edu', 'Lecturer123!');
  });

  afterAll(async () => {
    await closeDb();
  });

  it('GET /api/health returns connected database status', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('ok');
    expect(res.body.data.database).toBe('connected');
  });

  it('prevents public registration as admin or maintenance_staff (FR-008)', async () => {
    const resAdmin = await request(app).post('/api/auth/register').send({
      full_name: 'Bad Actor',
      email: 'hacker@campus.edu',
      password: 'Password123!',
      role: 'admin',
    });
    expect(resAdmin.status).toBe(403);

    const resStaff = await request(app).post('/api/auth/register').send({
      full_name: 'Fake Tech',
      email: 'faketech@campus.edu',
      password: 'Password123!',
      role: 'maintenance_staff',
    });
    expect(resStaff.status).toBe(403);
  });

  it('enforces campus email and email verification before login (FR-001, FR-003)', async () => {
    const badEmail = await request(app).post('/api/auth/register').send({
      full_name: 'External User',
      email: 'user@gmail.com',
      password: 'Password123!',
      role: 'student',
    });
    expect(badEmail.status).toBe(400);

    const reg = await request(app).post('/api/auth/register').send({
      full_name: 'Alya Putri',
      email: 'alya.putri@campus.edu',
      password: 'Password123!',
      role: 'student',
    });
    expect(reg.status).toBe(201);
    const verificationToken = reg.body.data.verification_token;
    expect(verificationToken).toBeTruthy();

    const blockedLogin = await request(app).post('/api/auth/login').send({
      email: 'alya.putri@campus.edu',
      password: 'Password123!',
    });
    expect(blockedLogin.status).toBe(403);

    const verifyRes = await request(app)
      .post('/api/auth/verify-email')
      .send({ token: verificationToken });
    expect(verifyRes.status).toBe(200);

    const activeLogin = await request(app).post('/api/auth/login').send({
      email: 'alya.putri@campus.edu',
      password: 'Password123!',
    });
    expect(activeLogin.status).toBe(200);
    expect(activeLogin.body.data.user.role).toBe('student');
  });

  it('enforces cascading locations and blocks inactive locations on ticket creation (BR-014)', async () => {
    const bRes = await request(app)
      .get('/api/locations/buildings')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(bRes.status).toBe(200);
    const engBuilding = bRes.body.data.find((b: { code: string }) => b.code === 'ENG');
    expect(engBuilding).toBeTruthy();

    const fRes = await request(app)
      .get(`/api/locations/buildings/${engBuilding.id}/floors`)
      .set('Authorization', `Bearer ${studentToken}`);
    expect(fRes.status).toBe(200);
    const floor1 = fRes.body.data[0];

    const rRes = await request(app)
      .get(`/api/locations/floors/${floor1.id}/rooms`)
      .set('Authorization', `Bearer ${studentToken}`);
    expect(rRes.status).toBe(200);
    const room = rRes.body.data[0];

    // Admin deactivates room
    const deact = await request(app)
      .patch(`/api/locations/rooms/${room.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ is_active: false });
    expect(deact.status).toBe(200);

    const catRes = await request(app)
      .get('/api/categories?ticket_type=complaint')
      .set('Authorization', `Bearer ${studentToken}`);
    const electricalCat = catRes.body.data.find((c: { name: string }) => c.name === 'Electrical');

    const failTicket = await request(app)
      .post('/api/tickets')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        ticket_type: 'complaint',
        category_id: electricalCat.id,
        room_id: room.id,
        title: 'Outlet sparking in room',
        description: 'Wall outlet sparks when plugging in laptop charger.',
      });
    expect(failTicket.status).toBe(400);

    // Re-activate room
    await request(app)
      .patch(`/api/locations/rooms/${room.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ is_active: true });
  });

  it('validates category type compatibility and supports full ticket lifecycle with assignment history (BR-004..BR-013)', async () => {
    const bRes = await request(app)
      .get('/api/locations/buildings')
      .set('Authorization', `Bearer ${studentToken}`);
    const engId = bRes.body.data[0].id;
    const fRes = await request(app)
      .get(`/api/locations/buildings/${engId}/floors`)
      .set('Authorization', `Bearer ${studentToken}`);
    const rRes = await request(app)
      .get(`/api/locations/floors/${fRes.body.data[0].id}/rooms`)
      .set('Authorization', `Bearer ${studentToken}`);
    const roomId = rRes.body.data[0].id;

    const allCats = await request(app)
      .get('/api/categories')
      .set('Authorization', `Bearer ${studentToken}`);
    const roomSetupCat = allCats.body.data.find((c: { name: string }) => c.name === 'Room Setup');
    const electricalCat = allCats.body.data.find((c: { name: string }) => c.name === 'Electrical');

    // Mismatched category type rejected
    const mismatch = await request(app)
      .post('/api/tickets')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        ticket_type: 'complaint',
        category_id: roomSetupCat.id,
        room_id: roomId,
        title: 'Broken switch',
        description: 'Light switch does not toggle.',
      });
    expect(mismatch.status).toBe(400);

    // Create complaint
    const createRes = await request(app)
      .post('/api/tickets')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        ticket_type: 'complaint',
        category_id: electricalCat.id,
        room_id: roomId,
        title: 'Main projector power socket dead',
        description: 'No voltage at ceiling projector outlet before morning class.',
      });
    expect(createRes.status).toBe(201);
    const ticketId = createRes.body.data.id as string;
    expect(createRes.body.data.ticket_number).toMatch(/^FAC-\d{4}-\d{6}$/);

    // BR-013: Lecturer cannot view student's ticket
    const forbiddenView = await request(app)
      .get(`/api/tickets/${ticketId}`)
      .set('Authorization', `Bearer ${lecturerToken}`);
    expect(forbiddenView.status).toBe(403);

    // Maintenance staff cannot change priority or assign themselves (FR-040)
    const staffPriorityFail = await request(app)
      .patch(`/api/tickets/${ticketId}/priority`)
      .set('Authorization', `Bearer ${staff1Token}`)
      .send({ priority: 'critical' });
    expect(staffPriorityFail.status).toBe(403);

    // Admin reviews and sets priority
    const reviewRes = await request(app)
      .patch(`/api/tickets/${ticketId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'under_review', notes: 'Confirmed urgent lecture room issue' });
    expect(reviewRes.status).toBe(200);

    const priorityRes = await request(app)
      .patch(`/api/tickets/${ticketId}/priority`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ priority: 'high' });
    expect(priorityRes.status).toBe(200);
    expect(priorityRes.body.data.priority).toBe('high');

    // Fetch staff IDs
    const usersRes = await request(app)
      .get('/api/admin/users?role=maintenance_staff')
      .set('Authorization', `Bearer ${adminToken}`);
    const budi = usersRes.body.data.find((u: { email: string }) => u.email === 'budi.tech@campus.edu');
    const siti = usersRes.body.data.find((u: { email: string }) => u.email === 'siti.tech@campus.edu');

    // Assign to Budi, then reassign to Siti
    const assign1 = await request(app)
      .post(`/api/tickets/${ticketId}/assignments`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ staff_id: budi.id });
    expect(assign1.status).toBe(201);

    const assign2 = await request(app)
      .post(`/api/tickets/${ticketId}/assignments`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ staff_id: siti.id, notes: 'Reassigned to Siti for electrical specialist coverage' });
    expect(assign2.status).toBe(201);

    // Budi (unassigned) cannot update status
    const budiFail = await request(app)
      .patch(`/api/tickets/${ticketId}/status`)
      .set('Authorization', `Bearer ${staff1Token}`)
      .send({ status: 'in_progress' });
    expect(budiFail.status).toBe(403);

    // Siti starts work
    const startWork = await request(app)
      .patch(`/api/tickets/${ticketId}/status`)
      .set('Authorization', `Bearer ${staff2Token}`)
      .send({ status: 'in_progress', notes: 'Inspecting breaker panel' });
    expect(startWork.status).toBe(200);

    // Internal comment hidden from reporter
    await request(app)
      .post(`/api/tickets/${ticketId}/comments`)
      .set('Authorization', `Bearer ${staff2Token}`)
      .send({ comment: 'Internal note: circuit 4B tripped', visibility: 'internal' });

    const studentDetail = await request(app)
      .get(`/api/tickets/${ticketId}`)
      .set('Authorization', `Bearer ${studentToken}`);
    expect(studentDetail.status).toBe(200);
    expect(studentDetail.body.data.comments).toHaveLength(0);
    expect(studentDetail.body.data.assignments).toHaveLength(2);

    // Resolve without resolution_notes fails (BR-010)
    const resolveFail = await request(app)
      .patch(`/api/tickets/${ticketId}/status`)
      .set('Authorization', `Bearer ${staff2Token}`)
      .send({ status: 'resolved' });
    expect(resolveFail.status).toBe(400);

    // Resolve with notes succeeds
    const resolveOk = await request(app)
      .patch(`/api/tickets/${ticketId}/status`)
      .set('Authorization', `Bearer ${staff2Token}`)
      .send({ status: 'resolved', resolution_notes: 'Reset breaker 4B and replaced loose terminal block.' });
    expect(resolveOk.status).toBe(200);

    // Reporter closes ticket -> closed ticket cannot be modified (BR-012)
    const closeRes = await request(app)
      .patch(`/api/tickets/${ticketId}/status`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ status: 'closed', notes: 'Confirmed power is restored' });
    expect(closeRes.status).toBe(200);

    const closedModifyFail = await request(app)
      .patch(`/api/tickets/${ticketId}/priority`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ priority: 'low' });
    expect(closedModifyFail.status).toBe(400);
  });

  it('requires rejection_reason when rejecting a ticket (BR-009) and serves real analytics (FR-044..048)', async () => {
    const bRes = await request(app)
      .get('/api/locations/buildings')
      .set('Authorization', `Bearer ${lecturerToken}`);
    const fRes = await request(app)
      .get(`/api/locations/buildings/${bRes.body.data[0].id}/floors`)
      .set('Authorization', `Bearer ${lecturerToken}`);
    const rRes = await request(app)
      .get(`/api/locations/floors/${fRes.body.data[0].id}/rooms`)
      .set('Authorization', `Bearer ${lecturerToken}`);
    const catRes = await request(app)
      .get('/api/categories?ticket_type=service_request')
      .set('Authorization', `Bearer ${lecturerToken}`);

    const sr = await request(app)
      .post('/api/tickets')
      .set('Authorization', `Bearer ${lecturerToken}`)
      .send({
        ticket_type: 'service_request',
        category_id: catRes.body.data[0].id,
        room_id: rRes.body.data[0].id,
        title: 'Request extra whiteboard markers and easel',
        description: 'Need temporary easel setup for workshop.',
        preferred_date: '2026-12-20',
        quantity: 2,
        purpose: 'Design review',
      });
    expect(sr.status).toBe(201);
    const srId = sr.body.data.id;

    await request(app)
      .patch(`/api/tickets/${srId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'under_review' });

    const rejectMissingReason = await request(app)
      .patch(`/api/tickets/${srId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'rejected' });
    expect(rejectMissingReason.status).toBe(400);

    const rejectOk = await request(app)
      .patch(`/api/tickets/${srId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'rejected', rejection_reason: 'Duplicate of existing event request.' });
    expect(rejectOk.status).toBe(200);

    const dash = await request(app)
      .get('/api/admin/dashboard')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(dash.status).toBe(200);
    expect(dash.body.data.summary.total_tickets).toBeGreaterThanOrEqual(5);
    expect(Array.isArray(dash.body.data.staff_workload)).toBe(true);
  });

  it('blocks suspended accounts immediately on protected endpoints (FR-009)', async () => {
    const reg = await request(app).post('/api/auth/register').send({
      full_name: 'Temp Student',
      email: 'temp.student@campus.edu',
      password: 'Password123!',
      role: 'student',
    });
    await request(app)
      .post('/api/auth/verify-email')
      .send({ token: reg.body.data.verification_token });

    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'temp.student@campus.edu',
      password: 'Password123!',
    });
    const tempToken = loginRes.body.data.token;
    const tempId = loginRes.body.data.user.id;

    const suspendRes = await request(app)
      .patch(`/api/admin/users/${tempId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ account_status: 'suspended' });
    expect(suspendRes.status).toBe(200);

    const blockedMe = await request(app)
      .get('/api/users/me')
      .set('Authorization', `Bearer ${tempToken}`);
    expect(blockedMe.status).toBe(403);
  });

  it('stores and serves maintenance resolution proof attachments persistently', async () => {
    const bRes = await request(app)
      .get('/api/locations/buildings')
      .set('Authorization', `Bearer ${studentToken}`);
    const fRes = await request(app)
      .get(`/api/locations/buildings/${bRes.body.data[0].id}/floors`)
      .set('Authorization', `Bearer ${studentToken}`);
    const rRes = await request(app)
      .get(`/api/locations/floors/${fRes.body.data[0].id}/rooms`)
      .set('Authorization', `Bearer ${studentToken}`);
    const catRes = await request(app)
      .get('/api/categories?ticket_type=complaint')
      .set('Authorization', `Bearer ${studentToken}`);

    const ticketRes = await request(app)
      .post('/api/tickets')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        ticket_type: 'complaint',
        category_id: catRes.body.data[0].id,
        room_id: rRes.body.data[0].id,
        title: 'Air conditioner dripping water near podium',
        description: 'Water is dripping onto floor cables during lecture.',
      });
    expect(ticketRes.status).toBe(201);
    const ticketId = ticketRes.body.data.id;

    await request(app)
      .patch(`/api/tickets/${ticketId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'under_review' });

    const staffUsers = await request(app)
      .get('/api/admin/users?role=maintenance_staff')
      .set('Authorization', `Bearer ${adminToken}`);
    const techId = staffUsers.body.data.find((u: { email: string }) => u.email === 'budi.tech@campus.edu').id;

    await request(app)
      .post(`/api/tickets/${ticketId}/assignments`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ staff_id: techId });

    const fakePng = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13, 73, 72, 68, 82]);
    const invalidStageProof = await request(app)
      .patch(`/api/tickets/${ticketId}/status`)
      .set('Authorization', `Bearer ${staff1Token}`)
      .field('status', 'in_progress')
      .attach('proof_files', fakePng, { filename: 'early-proof.png', contentType: 'image/png' });
    expect(invalidStageProof.status).toBe(400);

    await request(app)
      .patch(`/api/tickets/${ticketId}/status`)
      .set('Authorization', `Bearer ${staff1Token}`)
      .send({ status: 'in_progress' });

    const resolveRes = await request(app)
      .patch(`/api/tickets/${ticketId}/status`)
      .set('Authorization', `Bearer ${staff1Token}`)
      .field('status', 'resolved')
      .field('resolution_notes', 'Cleared condensate pipe and attached photo proof.')
      .attach('proof_files', fakePng, { filename: 'repair-proof.png', contentType: 'image/png' });
    expect(resolveRes.status).toBe(200);

    const detailRes = await request(app)
      .get(`/api/tickets/${ticketId}`)
      .set('Authorization', `Bearer ${studentToken}`);
    expect(detailRes.status).toBe(200);
    const proofs = detailRes.body.data.attachments.filter(
      (a: { attachment_kind?: string }) => a.attachment_kind === 'resolution_proof'
    );
    expect(proofs).toHaveLength(1);
    expect(proofs[0].file_name).toBe('repair-proof.png');
    expect(proofs[0].file_data).toBeUndefined();

    const assetRes = await request(app).get(proofs[0].file_url);
    expect(assetRes.status).toBe(200);
    expect(assetRes.headers['content-type']).toContain('image/png');
  });
});
