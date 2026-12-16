import type { NextFunction, Request, Response } from 'express';
import * as ticketService from '../services/ticket.service.js';
import {
  assignTicketSchema,
  createCommentSchema,
  createTicketSchema,
  updatePrioritySchema,
  updateStatusSchema,
} from '../validators/ticket.validator.js';

export async function createTicketController(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const rawBody = {
      ...req.body,
      quantity: req.body.quantity === '' || req.body.quantity === undefined ? null : req.body.quantity,
      preferred_date:
        req.body.preferred_date === '' || req.body.preferred_date === undefined ? null : req.body.preferred_date,
      purpose: req.body.purpose === '' || req.body.purpose === undefined ? null : req.body.purpose,
    };
    const parsed = createTicketSchema.parse(rawBody);
    const files = Array.isArray(req.files) ? req.files : [];
    const ticket = await ticketService.createTicket(req.user!, parsed, files);
    res.status(201).json({ success: true, data: ticket });
  } catch (err) {
    next(err);
  }
}

export async function listTicketsController(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const tickets = await ticketService.listTickets(req.user!, {
      status: req.query.status as string | undefined,
      priority: req.query.priority as string | undefined,
      ticket_type: req.query.ticket_type as string | undefined,
      category_id: req.query.category_id as string | undefined,
      building_id: req.query.building_id as string | undefined,
      floor_id: req.query.floor_id as string | undefined,
      room_id: req.query.room_id as string | undefined,
      unresolved_only: req.query.unresolved_only as string | undefined,
      search: req.query.search as string | undefined,
    });
    res.json({ success: true, data: tickets });
  } catch (err) {
    next(err);
  }
}

export async function getTicketDetailController(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = await ticketService.getTicketDetail(req.user!, String(req.params.id));
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function getTicketHistoryController(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = await ticketService.getTicketHistory(req.user!, String(req.params.id));
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function updatePriorityController(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const parsed = updatePrioritySchema.parse(req.body);
    const data = await ticketService.updateTicketPriority(req.user!, String(req.params.id), parsed.priority);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function assignTicketController(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const parsed = assignTicketSchema.parse(req.body);
    const data = await ticketService.assignTicketStaff(
      req.user!,
      String(req.params.id),
      parsed.staff_id,
      parsed.notes
    );
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function updateStatusController(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const parsed = updateStatusSchema.parse(req.body);
    const files = Array.isArray(req.files) ? req.files : [];
    const data = await ticketService.updateTicketStatus(req.user!, String(req.params.id), parsed, files);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function addCommentController(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const parsed = createCommentSchema.parse(req.body);
    const data = await ticketService.addTicketComment(req.user!, String(req.params.id), parsed);
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}
