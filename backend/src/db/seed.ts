import bcrypt from 'bcryptjs';
import { query, withTransaction } from './index.js';

interface SeedBuilding {
  name: string;
  code: string;
  description: string;
  floors: Array<{
    name: string;
    floor_number: number;
    rooms: Array<{ room_number: string; room_name: string }>;
  }>;
}

const PRESIDENT_UNIVERSITY_CAMPUS: SeedBuilding[] = [
  {
    name: 'Building A — Main Campus & Rectorate',
    code: 'PU-A',
    description:
      'Main academic building housing Rectorate offices, Faculty of Business, Law & Humanities lecture halls, Student Affairs, and Charles Himawan Auditorium (Floor 5).',
    floors: [
      {
        name: 'Floor 1',
        floor_number: 1,
        rooms: [
          { room_number: 'A101', room_name: 'Main Lobby & Admissions Reception' },
          { room_number: 'A102', room_name: 'Student Affairs & Academic Services Bureau' },
          { room_number: 'A103', room_name: 'Campus Clinic & First Aid Post' },
          { room_number: 'A104', room_name: 'PresUniv Store & Ground Floor Lounge' },
        ],
      },
      {
        name: 'Floor 2',
        floor_number: 2,
        rooms: [
          { room_number: 'A201', room_name: 'Lecture Classroom A201 (60 seats · Smart AV)' },
          { room_number: 'A202', room_name: 'Lecture Classroom A202 (60 seats · Smart AV)' },
          { room_number: 'A204', room_name: 'Business & Management Seminar Room' },
          { room_number: 'A206', room_name: 'International Relations Discussion Hall' },
          { room_number: 'A208', room_name: 'Lecture Classroom A208 (45 seats)' },
        ],
      },
      {
        name: 'Floor 3',
        floor_number: 3,
        rooms: [
          { room_number: 'A301', room_name: 'Faculty of Business & Humanities Offices' },
          { room_number: 'A303', room_name: 'Accounting, Tax & Capital Market Lab' },
          { room_number: 'A305', room_name: 'Communication & Broadcast Media Studio' },
          { room_number: 'A308', room_name: 'Lecture Classroom A308 (50 seats)' },
        ],
      },
      {
        name: 'Floor 4',
        floor_number: 4,
        rooms: [
          { room_number: 'A401', room_name: 'Rectorate & Executive Boardroom' },
          { room_number: 'A402', room_name: 'Academic Senate Conference Room' },
          { room_number: 'A405', room_name: 'Moot Court & Law Lecture Theater' },
        ],
      },
      {
        name: 'Floor 5',
        floor_number: 5,
        rooms: [
          { room_number: 'A501', room_name: 'Charles Himawan Auditorium (Main Hall)' },
          { room_number: 'A502', room_name: 'Auditorium AV & Lighting Control Booth' },
          { room_number: 'A503', room_name: 'VIP & Guest Speaker Preparation Lounge' },
        ],
      },
    ],
  },
  {
    name: 'Building B — Engineering & Computing',
    code: 'ENG',
    description:
      'School of Computer Science, Engineering, and Design housing FabLab Jababeka, Robotics, Software Engineering labs, multimedia studios, and smart classrooms.',
    floors: [
      {
        name: 'Floor 1',
        floor_number: 1,
        rooms: [
          { room_number: '101', room_name: 'Main Engineering Lecture Theater (B101)' },
          { room_number: '102', room_name: 'FabLab Jababeka & 3D Prototyping Studio' },
          { room_number: 'B104', room_name: 'Electrical & Industrial Automation Lab' },
          { room_number: 'B106', room_name: 'Mechanical & Fluid Mechanics Workshop' },
          { room_number: 'COR-1', room_name: 'Ground Floor East Exhibition Corridor' },
        ],
      },
      {
        name: 'Floor 2',
        floor_number: 2,
        rooms: [
          { room_number: '201', room_name: 'Embedded Systems & Robotics Lab (B201)' },
          { room_number: 'B202', room_name: 'Computing Lab 1 — Software Engineering' },
          { room_number: 'B203', room_name: 'Computing Lab 2 — AI & Data Science' },
          { room_number: '204', room_name: 'Networking & Cybersecurity Lab (B204)' },
          { room_number: 'B206', room_name: 'Lecture Classroom B206 (50 seats · Dual Projector)' },
        ],
      },
      {
        name: 'Floor 3',
        floor_number: 3,
        rooms: [
          { room_number: 'B301', room_name: 'Visual Communication Design (VCD) Studio' },
          { room_number: 'B303', room_name: 'Architecture & Interior Design Studio' },
          { room_number: 'B305', room_name: 'Lecture Classroom B305 (45 seats)' },
          { room_number: 'B307', room_name: 'Lecture Classroom B307 (45 seats)' },
        ],
      },
    ],
  },
  {
    name: 'Adam Kurniawan Library',
    code: 'LIB',
    description:
      'Central academic library featuring physical & digital collections, Bank Indonesia (BI) Corner, silent reading wings, collaborative study pods, and research lounges.',
    floors: [
      {
        name: 'Floor 1',
        floor_number: 1,
        rooms: [
          { room_number: 'L101', room_name: 'Circulation Desk & Main Reading Hall' },
          { room_number: 'L102', room_name: 'Bank Indonesia (BI) Corner & Financial Literacy Hub' },
          { room_number: 'L104', room_name: 'Quiet Study Hall & Thesis Archive' },
        ],
      },
      {
        name: 'Floor 2',
        floor_number: 2,
        rooms: [
          { room_number: 'L201', room_name: 'Silent Individual Study Wing' },
          { room_number: 'L202', room_name: 'Collaborative Discussion Pod A (8 pax)' },
          { room_number: 'L203', room_name: 'Collaborative Discussion Pod B (12 pax)' },
        ],
      },
      {
        name: 'Floor 3',
        floor_number: 3,
        rooms: [
          { room_number: 'L302', room_name: 'Postgraduate Research & Seminar Suite' },
        ],
      },
    ],
  },
  {
    name: 'Science & Innovation Wing',
    code: 'SCI',
    description:
      'Dedicated laboratory wing for environmental engineering, analytical chemistry, materials testing, and interdisciplinary science auditorium.',
    floors: [
      {
        name: 'Floor 1',
        floor_number: 1,
        rooms: [
          { room_number: 'S105', room_name: 'Science & Research Auditorium (S105)' },
          { room_number: 'S110', room_name: 'Analytical Chemistry & Water Quality Lab' },
          { room_number: 'S112', room_name: 'Environmental Engineering & Materials Lab' },
        ],
      },
    ],
  },
  {
    name: 'President University Convention Center',
    code: 'PUCC',
    description:
      'Two-story multi-purpose convention venue at Jababeka Education Park for commencements, international conferences, career expos, and cultural festivals.',
    floors: [
      {
        name: 'Floor 1',
        floor_number: 1,
        rooms: [
          { room_number: 'PUCC-MAIN', room_name: 'Plenary Convention & Graduation Hall' },
          { room_number: 'PUCC-EXPO', room_name: 'Exhibition & Career Expo Concourse' },
          { room_number: 'PUCC-AV', room_name: 'Stage Backroom & AV Broadcast Control' },
        ],
      },
      {
        name: 'Floor 2',
        floor_number: 2,
        rooms: [
          { room_number: 'PUCC-MEZZ', room_name: 'Mezzanine Gallery & Breakout Hall' },
          { room_number: 'PUCC-VIP', room_name: 'VIP Dignitary & Speaker Lounge' },
        ],
      },
    ],
  },
  {
    name: 'PUSH — Student Boarding House (SBH)',
    code: 'SBH',
    description:
      'President University Student Housing (PUSH) primary residential complex featuring 24/7 security, communal study halls, and residential wings.',
    floors: [
      {
        name: 'Floor 1',
        floor_number: 1,
        rooms: [
          { room_number: 'SBH-LOBBY', room_name: 'Residence Front Desk & 24/7 Security Post' },
          { room_number: 'SBH-STUDY', room_name: 'Communal Student Study & Co-working Hall' },
          { room_number: 'SBH-108', room_name: 'Wing A Shared Pantry & Utility Room' },
        ],
      },
      {
        name: 'Floor 2',
        floor_number: 2,
        rooms: [
          { room_number: 'SBH-201', room_name: 'Wing B Residential Corridor & Laundry Hub' },
          { room_number: 'SBH-205', room_name: 'Dormitory Counseling & Mentoring Room' },
        ],
      },
    ],
  },
  {
    name: 'PUSH — New Beverly Hills Dormitory (NBH)',
    code: 'NBH',
    description:
      'International & upper-year residential housing under PUSH with study pods, parcel reception, and student recreation facilities.',
    floors: [
      {
        name: 'Floor 1',
        floor_number: 1,
        rooms: [
          { room_number: 'NBH-LOBBY', room_name: 'NBH Reception & Parcel Locker Center' },
          { room_number: 'NBH-102', room_name: 'Student Social Lounge & Pantry' },
        ],
      },
      {
        name: 'Floor 2',
        floor_number: 2,
        rooms: [
          { room_number: 'NBH-201', room_name: 'Quiet Study Pod & Reading Room' },
        ],
      },
    ],
  },
  {
    name: 'Sports, Student Life & Canteen Hub',
    code: 'SPT',
    description:
      'Campus athletic courts, fitness center, swimming pool deck, student union canteen, and campus prayer facilities (Musholla).',
    floors: [
      {
        name: 'Floor 1',
        floor_number: 1,
        rooms: [
          { room_number: 'SPT-COURT', room_name: 'Indoor Basketball & Badminton Arena' },
          { room_number: 'SPT-GYM', room_name: 'Fitness & Conditioning Center' },
          { room_number: 'SPT-POOL', room_name: 'Campus Swimming Pool & Changing Rooms' },
          { room_number: 'SPT-CANTEEN', room_name: 'Main Student Canteen & Coffee Pavilion' },
          { room_number: 'SPT-MOSQUE', room_name: 'Campus Musholla & Ablution Area' },
        ],
      },
    ],
  },
];

async function ensurePresidentUniversityData(): Promise<void> {
  await withTransaction(async (tx) => {
    const hash = (pw: string) => bcrypt.hashSync(pw, 10);

    // 1. Ensure President University demo accounts exist (idempotent)
    const puUsers: Array<{ fullName: string; email: string; pw: string; role: string }> = [
      { fullName: 'Dr. Nadia Kusuma', email: 'facilities.admin@president.ac.id', pw: 'Admin123!', role: 'admin' },
      { fullName: 'Budi Santoso', email: 'budi.santoso@president.ac.id', pw: 'Staff123!', role: 'maintenance_staff' },
      { fullName: 'Rafi Pratama', email: 'rafi.pratama@student.president.ac.id', pw: 'Student123!', role: 'student' },
      { fullName: 'Prof. Maya Hartono', email: 'maya.hartono@president.ac.id', pw: 'Lecturer123!', role: 'lecturer' },
    ];

    for (const u of puUsers) {
      await tx.query(
        `INSERT INTO users (full_name, email, password_hash, role, account_status, email_verified_at)
         VALUES ($1, $2, $3, $4, 'active', NOW())
         ON CONFLICT (email) DO NOTHING`,
        [u.fullName, u.email, hash(u.pw), u.role]
      );
    }

    // 2. Remove unused duplicate PU-B / PU-LIB rows from earlier seed if no tickets reference them
    for (const dupCode of ['PU-B', 'PU-LIB']) {
      const dupRes = await tx.query<{ id: string }>(`SELECT id FROM buildings WHERE code = $1`, [dupCode]);
      const dupId = dupRes.rows[0]?.id;
      if (dupId) {
        const ticketCheck = await tx.query<{ cnt: string }>(
          `SELECT COUNT(t.id)::text AS cnt
           FROM tickets t
           JOIN rooms rm ON rm.id = t.room_id
           JOIN floors f ON f.id = rm.floor_id
           WHERE f.building_id = $1`,
          [dupId]
        );
        if (Number(ticketCheck.rows[0]?.cnt || 0) === 0) {
          await tx.query(
            `DELETE FROM rooms WHERE floor_id IN (SELECT id FROM floors WHERE building_id = $1)`,
            [dupId]
          );
          await tx.query(`DELETE FROM floors WHERE building_id = $1`, [dupId]);
          await tx.query(`DELETE FROM buildings WHERE id = $1`, [dupId]);
        }
      }
    }

    // 3. Harmonize legacy generic names on existing codes safely (only when target name does not already exist)
    const legacyRenames: Array<{ code: string; oldName: string; newName: string; desc: string }> = [
      {
        code: 'ENG',
        oldName: 'Engineering Hall',
        newName: 'Building B — Engineering & Computing',
        desc: PRESIDENT_UNIVERSITY_CAMPUS[1].description,
      },
      {
        code: 'LIB',
        oldName: 'Central Library',
        newName: 'Adam Kurniawan Library',
        desc: PRESIDENT_UNIVERSITY_CAMPUS[2].description,
      },
      {
        code: 'SCI',
        oldName: 'Science & Innovation Center',
        newName: 'Science & Innovation Wing',
        desc: PRESIDENT_UNIVERSITY_CAMPUS[3].description,
      },
      {
        code: 'SBH',
        oldName: 'Student Boarding House (SBH)',
        newName: 'PUSH — Student Boarding House (SBH)',
        desc: PRESIDENT_UNIVERSITY_CAMPUS[5].description,
      },
    ];

    for (const r of legacyRenames) {
      await tx.query(
        `UPDATE buildings
         SET name = $1, description = $2
         WHERE code = $3
           AND name = $4
           AND NOT EXISTS (
             SELECT 1 FROM buildings b2 WHERE LOWER(b2.name) = LOWER($1)
           )`,
        [r.newName, r.desc, r.code, r.oldName]
      );
    }

    // 4. Upsert all President University buildings, floors, and rooms safely
    for (const b of PRESIDENT_UNIVERSITY_CAMPUS) {
      let existingB = await tx.query<{ id: string }>(
        `SELECT id FROM buildings WHERE LOWER(name) = LOWER($1) OR code = $2 ORDER BY created_at ASC LIMIT 1`,
        [b.name, b.code]
      );
      let buildingId = existingB.rows[0]?.id;
      if (!buildingId) {
        const bRes = await tx.query<{ id: string }>(
          `INSERT INTO buildings (name, code, description, is_active)
           VALUES ($1, $2, $3, TRUE)
           ON CONFLICT DO NOTHING
           RETURNING id`,
          [b.name, b.code, b.description]
        );
        buildingId = bRes.rows[0]?.id;
        if (!buildingId) {
          existingB = await tx.query<{ id: string }>(
            `SELECT id FROM buildings WHERE LOWER(name) = LOWER($1) OR code = $2 LIMIT 1`,
            [b.name, b.code]
          );
          buildingId = existingB.rows[0]?.id;
        }
      }
      if (!buildingId) continue;

      for (const f of b.floors) {
        let existingF = await tx.query<{ id: string }>(
          `SELECT id FROM floors WHERE building_id = $1 AND floor_number = $2 LIMIT 1`,
          [buildingId, f.floor_number]
        );
        let floorId = existingF.rows[0]?.id;
        if (!floorId) {
          const fRes = await tx.query<{ id: string }>(
            `INSERT INTO floors (building_id, name, floor_number, is_active)
             VALUES ($1, $2, $3, TRUE)
             ON CONFLICT (building_id, floor_number) DO NOTHING
             RETURNING id`,
            [buildingId, f.name, f.floor_number]
          );
          floorId = fRes.rows[0]?.id;
          if (!floorId) {
            existingF = await tx.query<{ id: string }>(
              `SELECT id FROM floors WHERE building_id = $1 AND floor_number = $2 LIMIT 1`,
              [buildingId, f.floor_number]
            );
            floorId = existingF.rows[0]?.id;
          }
        }
        if (!floorId) continue;

        for (const r of f.rooms) {
          await tx.query(
            `INSERT INTO rooms (floor_id, room_number, room_name, is_active)
             VALUES ($1, $2, $3, TRUE)
             ON CONFLICT (floor_id, room_number) DO NOTHING`,
            [floorId, r.room_number, r.room_name]
          );
        }
      }
    }
  });
}

export async function seedDatabase(): Promise<void> {
  const existingUsers = await query<{ count: string }>('SELECT COUNT(*)::text AS count FROM users');
  if (Number(existingUsers.rows[0]?.count || 0) > 0) {
    await ensurePresidentUniversityData();
    return;
  }

  await withTransaction(async (tx) => {
    const hash = (pw: string) => bcrypt.hashSync(pw, 10);

    // 1. Users (Admin, Maintenance Staff, Student, Lecturer)
    const adminRes = await tx.query<{ id: string }>(
      `INSERT INTO users (full_name, email, password_hash, role, account_status, email_verified_at)
       VALUES ($1, $2, $3, 'admin', 'active', NOW()) RETURNING id`,
      ['Dr. Nadia Kusuma', 'admin@campus.edu', hash('Admin123!')]
    );
    const adminId = adminRes.rows[0].id;

    const staff1Res = await tx.query<{ id: string }>(
      `INSERT INTO users (full_name, email, password_hash, role, account_status, email_verified_at)
       VALUES ($1, $2, $3, 'maintenance_staff', 'active', NOW()) RETURNING id`,
      ['Budi Santoso', 'budi.tech@campus.edu', hash('Staff123!')]
    );
    const staff1Id = staff1Res.rows[0].id;

    const staff2Res = await tx.query<{ id: string }>(
      `INSERT INTO users (full_name, email, password_hash, role, account_status, email_verified_at)
       VALUES ($1, $2, $3, 'maintenance_staff', 'active', NOW()) RETURNING id`,
      ['Siti Rahmawati', 'siti.tech@campus.edu', hash('Staff123!')]
    );
    const staff2Id = staff2Res.rows[0].id;

    await tx.query(
      `INSERT INTO users (full_name, email, password_hash, role, account_status, email_verified_at)
       VALUES ($1, $2, $3, 'maintenance_staff', 'active', NOW())`,
      ['Hendra Wijaya', 'hendra.tech@campus.edu', hash('Staff123!')]
    );

    const studentRes = await tx.query<{ id: string }>(
      `INSERT INTO users (full_name, email, password_hash, role, account_status, email_verified_at)
       VALUES ($1, $2, $3, 'student', 'active', NOW()) RETURNING id`,
      ['Rafi Pratama', 'rafi.student@campus.edu', hash('Student123!')]
    );
    const studentId = studentRes.rows[0].id;

    const lecturerRes = await tx.query<{ id: string }>(
      `INSERT INTO users (full_name, email, password_hash, role, account_status, email_verified_at)
       VALUES ($1, $2, $3, 'lecturer', 'active', NOW()) RETURNING id`,
      ['Prof. Maya Hartono', 'maya.lecturer@campus.edu', hash('Lecturer123!')]
    );
    const lecturerId = lecturerRes.rows[0].id;

    // 2. President University Buildings, Floors, Rooms
    const roomIds: Record<string, string> = {};
    for (const b of PRESIDENT_UNIVERSITY_CAMPUS) {
      const bRes = await tx.query<{ id: string }>(
        `INSERT INTO buildings (name, code, description, is_active) VALUES ($1, $2, $3, TRUE) RETURNING id`,
        [b.name, b.code, b.description]
      );
      const buildingId = bRes.rows[0].id;

      for (const f of b.floors) {
        const fRes = await tx.query<{ id: string }>(
          `INSERT INTO floors (building_id, name, floor_number, is_active) VALUES ($1, $2, $3, TRUE) RETURNING id`,
          [buildingId, f.name, f.floor_number]
        );
        const floorId = fRes.rows[0].id;

        for (const r of f.rooms) {
          const rRes = await tx.query<{ id: string }>(
            `INSERT INTO rooms (floor_id, room_number, room_name, is_active) VALUES ($1, $2, $3, TRUE) RETURNING id`,
            [floorId, r.room_number, r.room_name]
          );
          roomIds[`${b.code}-${r.room_number}`] = rRes.rows[0].id;
        }
      }
    }

    // 3. Categories
    const categoriesData = [
      { name: 'Electrical', applicable_type: 'complaint', description: 'Lighting, sockets, circuit breakers, and power outlets' },
      { name: 'Plumbing', applicable_type: 'complaint', description: 'Leaks, drainage, sinks, and restroom fixtures' },
      { name: 'Air Conditioning', applicable_type: 'complaint', description: 'HVAC cooling, ventilation, and thermostat faults' },
      { name: 'Furniture', applicable_type: 'both', description: 'Chairs, desks, lecterns, and whiteboard fixtures' },
      { name: 'Classroom Equipment', applicable_type: 'both', description: 'Projectors, audio systems, and smart displays' },
      { name: 'Cleaning', applicable_type: 'both', description: 'Sanitation, spill cleanup, and waste management' },
      { name: 'Room Setup', applicable_type: 'service_request', description: 'Event seating arrangement and temporary partitions' },
      { name: 'Equipment Installation', applicable_type: 'service_request', description: 'New AV, lab bench, or network hardware setup' },
    ];

    const catIds: Record<string, string> = {};
    for (const c of categoriesData) {
      const cRes = await tx.query<{ id: string }>(
        `INSERT INTO categories (name, applicable_type, description, is_active) VALUES ($1, $2, $3, TRUE) RETURNING id`,
        [c.name, c.applicable_type, c.description]
      );
      catIds[c.name] = cRes.rows[0].id;
    }

    const nextTicketNum = async () => {
      const seq = await tx.query<{ seq: string }>(`SELECT nextval('ticket_number_seq')::text AS seq`);
      const year = new Date().getFullYear();
      return `FAC-${year}-${seq.rows[0].seq.padStart(6, '0')}`;
    };

    // 4. Sample realistic President University tickets across lifecycle states
    const t1Num = await nextTicketNum();
    const t1 = await tx.query<{ id: string }>(
      `INSERT INTO tickets (ticket_number, reporter_id, category_id, room_id, ticket_type, title, description, priority, status, created_at)
       VALUES ($1, $2, $3, $4, 'complaint', $5, $6, 'high', 'in_progress', NOW() - INTERVAL '2 days') RETURNING id`,
      [
        t1Num,
        studentId,
        catIds['Air Conditioning'],
        roomIds['ENG-201'],
        'AC unit leaking condensation over lab bench 4',
        'Water is dripping steadily from the ceiling cassette AC unit near the north robotics workbench in B201.',
      ]
    );
    const t1Id = t1.rows[0].id;
    await tx.query(
      `INSERT INTO ticket_assignments (ticket_id, staff_id, assigned_by, assigned_at) VALUES ($1, $2, $3, NOW() - INTERVAL '36 hours')`,
      [t1Id, staff1Id, adminId]
    );
    await tx.query(
      `INSERT INTO ticket_status_history (ticket_id, changed_by, old_status, new_status, notes, changed_at) VALUES
       ($1, $2, NULL, 'submitted', 'Ticket submitted by reporter', NOW() - INTERVAL '2 days'),
       ($1, $3, 'submitted', 'under_review', 'Reviewed and marked high priority due to lab workstation proximity', NOW() - INTERVAL '40 hours'),
       ($1, $3, 'under_review', 'assigned', 'Assigned to Budi Santoso', NOW() - INTERVAL '36 hours'),
       ($1, $4, 'assigned', 'in_progress', 'Drainage pan inspected; clearing blocked condensate line', NOW() - INTERVAL '20 hours')`,
      [t1Id, studentId, adminId, staff1Id]
    );
    await tx.query(
      `INSERT INTO ticket_comments (ticket_id, user_id, comment, visibility, created_at) VALUES
       ($1, $2, 'Placed a tray underneath temporarily so the embedded systems kits stay dry.', 'public', NOW() - INTERVAL '46 hours'),
       ($1, $3, 'Need 3m PVC drain hose from Building B maintenance store.', 'internal', NOW() - INTERVAL '18 hours')`,
      [t1Id, studentId, staff1Id]
    );

    const t2Num = await nextTicketNum();
    const t2 = await tx.query<{ id: string }>(
      `INSERT INTO tickets (ticket_number, reporter_id, category_id, room_id, ticket_type, title, description, priority, status, created_at)
       VALUES ($1, $2, $3, $4, 'service_request', $5, $6, 'medium', 'submitted', NOW() - INTERVAL '5 hours') RETURNING id`,
      [
        t2Num,
        lecturerId,
        catIds['Room Setup'],
        roomIds['SCI-S105'],
        'Arrange 24 extra exam chairs and podium microphone',
        'Preparing for the President University interdisciplinary engineering capstone defense session.',
      ]
    );
    const t2Id = t2.rows[0].id;
    await tx.query(
      `INSERT INTO service_request_details (ticket_id, preferred_date, quantity, purpose)
       VALUES ($1, CURRENT_DATE + 4, 24, 'Undergraduate capstone defense seating and presenter audio')`,
      [t2Id]
    );
    await tx.query(
      `INSERT INTO ticket_status_history (ticket_id, changed_by, old_status, new_status, notes, changed_at)
       VALUES ($1, $2, NULL, 'submitted', 'Service request submitted', NOW() - INTERVAL '5 hours')`,
      [t2Id, lecturerId]
    );

    const t3Num = await nextTicketNum();
    const t3 = await tx.query<{ id: string }>(
      `INSERT INTO tickets (ticket_number, reporter_id, category_id, room_id, ticket_type, title, description, priority, status, resolution_notes, resolved_at, created_at)
       VALUES ($1, $2, $3, $4, 'complaint', $5, $6, 'medium', 'resolved', $7, NOW() - INTERVAL '6 hours', NOW() - INTERVAL '3 days') RETURNING id`,
      [
        t3Num,
        lecturerId,
        catIds['Classroom Equipment'],
        roomIds['ENG-101'],
        'HDMI wall plate port not transmitting to ceiling projector',
        'No signal detected when connecting laptops at the main lecture theater lectern.',
        'Replaced damaged HDMI wall keystone coupler and tested 1080p signal across both lectern cables.',
      ]
    );
    const t3Id = t3.rows[0].id;
    await tx.query(
      `INSERT INTO ticket_assignments (ticket_id, staff_id, assigned_by, assigned_at) VALUES ($1, $2, $3, NOW() - INTERVAL '2 days')`,
      [t3Id, staff2Id, adminId]
    );
    await tx.query(
      `INSERT INTO ticket_status_history (ticket_id, changed_by, old_status, new_status, notes, changed_at) VALUES
       ($1, $2, NULL, 'submitted', 'Ticket submitted', NOW() - INTERVAL '3 days'),
       ($1, $3, 'submitted', 'under_review', 'Verified lecture schedule', NOW() - INTERVAL '60 hours'),
       ($1, $3, 'under_review', 'assigned', 'Assigned to Siti Rahmawati', NOW() - INTERVAL '2 days'),
       ($1, $4, 'assigned', 'in_progress', 'Testing wall port wiring', NOW() - INTERVAL '30 hours'),
       ($1, $4, 'in_progress', 'resolved', 'Replaced damaged HDMI wall keystone coupler and tested 1080p signal across both lectern cables.', NOW() - INTERVAL '6 hours')`,
      [t3Id, lecturerId, adminId, staff2Id]
    );

    const t4Num = await nextTicketNum();
    const t4 = await tx.query<{ id: string }>(
      `INSERT INTO tickets (ticket_number, reporter_id, category_id, room_id, ticket_type, title, description, priority, status, created_at)
       VALUES ($1, $2, $3, $4, 'complaint', $5, $6, 'critical', 'assigned', NOW() - INTERVAL '12 hours') RETURNING id`,
      [
        t4Num,
        studentId,
        catIds['Electrical'],
        roomIds['LIB-L104'],
        'Flickering ceiling ballast and warm power strip in Quiet Study Hall',
        'Two ceiling LED panels flicker continuously and the floor outlet box feels warm under load.',
      ]
    );
    const t4Id = t4.rows[0].id;
    await tx.query(
      `INSERT INTO ticket_assignments (ticket_id, staff_id, assigned_by, assigned_at) VALUES ($1, $2, $3, NOW() - INTERVAL '8 hours')`,
      [t4Id, staff1Id, adminId]
    );
    await tx.query(
      `INSERT INTO ticket_status_history (ticket_id, changed_by, old_status, new_status, notes, changed_at) VALUES
       ($1, $2, NULL, 'submitted', 'Ticket submitted', NOW() - INTERVAL '12 hours'),
       ($1, $3, 'submitted', 'under_review', 'Escalated to critical priority for electrical safety check', NOW() - INTERVAL '10 hours'),
       ($1, $3, 'under_review', 'assigned', 'Assigned to Budi Santoso', NOW() - INTERVAL '8 hours')`,
      [t4Id, studentId, adminId]
    );

    await tx.query(
      `INSERT INTO notifications (user_id, ticket_id, message, is_read) VALUES
       ($1, $2, $3, FALSE),
       ($4, $5, $6, FALSE),
       ($7, $8, $9, FALSE)`,
      [
        studentId,
        t1Id,
        `Ticket ${t1Num} moved to In Progress by Budi Santoso.`,
        staff1Id,
        t4Id,
        `You have been assigned critical ticket ${t4Num} at Adam Kurniawan Library (L104).`,
        lecturerId,
        t3Id,
        `Ticket ${t3Num} has been resolved. Please review resolution notes.`,
      ]
    );

    await tx.query(
      `INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details) VALUES
       ($1, 'TICKET_ASSIGNED', 'ticket', $2, $3::jsonb),
       ($1, 'PRIORITY_UPDATED', 'ticket', $4, $5::jsonb)`,
      [
        adminId,
        t4Id,
        JSON.stringify({ ticket_number: t4Num, staff_name: 'Budi Santoso' }),
        t4Id,
        JSON.stringify({ ticket_number: t4Num, old_priority: 'medium', new_priority: 'critical' }),
      ]
    );
  });

  await ensurePresidentUniversityData();
}
