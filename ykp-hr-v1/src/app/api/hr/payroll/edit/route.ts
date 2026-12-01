/**
 * Edit payroll components after generation.
 *
 * Money that has been locked (LOCKED) or paid (PAID) is immutable; the owner
 * must unlock first. Only compensation components can change here — the
 * engine-derived numbers (attendance deduction, overtime) stay as generated.
 * Gross and net are recomputed and every edit is audited with before/after.
 */
import { findRow, readTab, updateRow, TABS } from '@/db/sheets';
import { getSession } from '@/lib/session';
import { logAudit } from '@/lib/audit';
import { badRequest, conflict, forbidden, handler, notFound, ok, unauthorized } from '@/lib/http';
import { nowTimestampWib } from '@/lib/format';
import { z } from 'zod';

const MONEY_FIELDS = [
  'basic_salary',
  'bonus_total',
  'incentive_total',
  'allowance_total',
  'penalty_total',
  'cash_advance_deduction',
  'other_deduction',
] as const;

const schema = z.object({
  payroll_id: z.string().min(1),
  reason: z.string().trim().max(200).optional(),
}).catchall(z.union([z.number(), z.string()]));

const EDIT_ROLES = new Set(['owner', 'super_admin', 'finance_admin']);

const num = (value: string | undefined) => Number(value ?? 0) || 0;

export const POST = handler(async (req) => {
  const session = await getSession();
  if (!session) return unauthorized();
  if (!EDIT_ROLES.has(session.role)) return forbidden('Hanya owner/finance admin yang dapat mengubah payroll');

  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) return badRequest(parsed.error.message);

  const updates: Record<string, string> = {};
  for (const field of MONEY_FIELDS) {
    const raw = (parsed.data as Record<string, unknown>)[field];
    if (raw === undefined) continue;
    const value = Number(raw);
    if (!Number.isFinite(value) || value < 0) return badRequest(`${field} harus angka >= 0`);
    updates[field] = String(Math.round(value));
  }
  if (Object.keys(updates).length === 0) return badRequest('Tidak ada komponen yang diubah');

  const found = await findRow(TABS.payroll, 'payroll_id', parsed.data.payroll_id);
  if (!found) return notFound('Payroll tidak ditemukan');
  const row = found.row;
  if (row.locked_status === 'LOCKED') {
    return conflict('Payroll terkunci. Unlock dengan alasan terlebih dahulu sebelum mengubah.');
  }
  if (row.payment_status === 'PAID') {
    return conflict('Payroll sudah dibayar dan tidak dapat diubah.');
  }

  const merged = { ...row, ...updates };
  const gross =
    num(merged.basic_salary) +
    num(merged.overtime_pay) +
    num(merged.bonus_total) +
    num(merged.incentive_total) +
    num(merged.allowance_total);
  const net =
    gross -
    num(merged.attendance_deduction) -
    num(merged.penalty_total) -
    num(merged.cash_advance_deduction) -
    num(merged.bpjs_deduction) -
    num(merged.tax_deduction) -
    num(merged.other_deduction);

  const next = {
    ...merged,
    gross_salary: String(gross),
    net_salary: String(Math.max(0, net)),
    updated_at: nowTimestampWib(),
  };
  await updateRow(TABS.payroll, found.rowNumber, next);
  await logAudit({
    actorUserId: session.userId,
    actorRole: session.role,
    action: 'update',
    entity: 'payroll',
    entityId: parsed.data.payroll_id,
    beforeValue: JSON.stringify({ gross: row.gross_salary, net: row.net_salary, ...Object.fromEntries(MONEY_FIELDS.map((f) => [f, row[f]])) }),
    afterValue: JSON.stringify({ gross: next.gross_salary, net: next.net_salary, reason: parsed.data.reason ?? '' }),
  });
  return ok(next);
});

export const GET = handler(async () => unauthorized('Gunakan POST untuk mengubah payroll'));
