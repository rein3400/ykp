/**
 * Generate payroll for a YYYY-MM period.
 * Reads: employees, attendance, adjustments, lateness_rules
 * Writes: hr_payroll with auto-approve state APPROVED + READY_TO_PAY + LOCKED
 * (client 2026-10 feedback: Generate Payroll langsung mengunci data dan
 * terkirim ke Finance tanpa tombol approve tambahan; owner unlock tersedia).
 */
import { readTab, appendRows, findRow, updateRow, TABS } from '@/db/sheets';
import { getSession } from '@/lib/session';
import { logAudit } from '@/lib/audit';
import { handler, badRequest, unauthorized, forbidden, ok, conflict } from '@/lib/http';
import { can, Role } from '@/lib/rbac';
import { nowTimestampWib } from '@/lib/format';
import { computePayroll, type PayrollInput, periodDays, attendanceDeduction, overtimePay, hourlyRate } from '@/features/hr/lib/payroll';
import { summarizePayrollAdjustments } from '@/features/hr/lib/payroll-adjustments';
import { z } from 'zod';

const schema = z.object({ period: z.string().regex(/^\d{4}-\d{2}$/) });

const SALARY_TYPES = ['MONTHLY', 'DAILY', 'SHIFT_BASED', 'HOURLY'] as const;
type SalaryType = PayrollInput['salary_type'];
function toSalaryType(v: string): SalaryType {
  const up = (v || '').toUpperCase();
  return (SALARY_TYPES as readonly string[]).includes(up) ? (up as SalaryType) : 'MONTHLY';
}

interface Employee {
  employee_id: string;
  full_name: string;
  basic_salary: string;
  salary_type: string;
  join_date: string;
  brand_id: string;
  outlet_id: string;
  active_status: string;
}
interface Attendance {
  attendance_id: string;
  employee_id: string;
  date: string;
  attendance_status: string;
  late_minutes: string;
  overtime_minutes: string;
  actual_check_in: string;
  actual_check_out: string;
}
interface Leave {
  employee_id: string;
  start_date: string;
  end_date: string;
  approval_status: string;
  leave_type: string;
}
interface Adjustment {
  employee_id: string;
  adjustment_type: string;
  amount: string;
  approval_status: string;
  payroll_period: string;
}
interface LatenessRule {
  brand_id: string;
  outlet_id: string;
  amount_per_minute: string;
  flat_amount: string;
  max_penalty: string;
  calculation_method: string;
  active_status: string;
}

/** Most specific active rule wins: outlet > brand > global. */
function ruleFor(rules: LatenessRule[], brandId: string, outletId: string): LatenessRule | undefined {
  const active = rules.filter((r) => r.active_status === 'active');
  return (
    active.find((r) => r.outlet_id && r.outlet_id === outletId) ||
    active.find((r) => !r.outlet_id && r.brand_id && r.brand_id === brandId) ||
    active.find((r) => !r.outlet_id && !r.brand_id) ||
    active[0]
  );
}

export const POST = handler(async (req) => {
  const session = await getSession();
  if (!session) return unauthorized();
  if (!can(session.role as Role, 'generate', 'payroll')) return forbidden();

  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) return badRequest(parsed.error.message);

  const [yy, mm] = parsed.data.period.split('-').map(Number);
  const lastDay = new Date(yy, mm, 0).getDate();
  const periodStart = `${parsed.data.period}-01`;
  const periodEnd = `${parsed.data.period}-${String(lastDay).padStart(2, '0')}`;

  const [employees, attendance, leaves, adjustments, rules] = await Promise.all([
    readTab<Employee>(TABS.employees),
    readTab<Attendance>(TABS.attendance),
    readTab<Leave>(TABS.leaves),
    readTab<Adjustment>(TABS.adjustments),
    readTab<LatenessRule>(TABS.latenessRules)
  ]);

  const totalDays = periodDays(periodStart, periodEnd);
  const rows: Record<string, string>[] = [];
  const now = nowTimestampWib();

  for (const e of employees) {
    if (e.active_status !== 'active' && e.active_status !== '1') continue;
    if (!e.join_date) continue;

    const attInPeriod = attendance.filter(
      (a) => a.employee_id === e.employee_id && a.date >= periodStart && a.date <= periodEnd
    );
    const presentDays = attInPeriod.filter(
      (a) => a.attendance_status === 'PRESENT' || a.attendance_status === 'LATE'
    ).length;
    const lateDays = attInPeriod.filter((a) => a.attendance_status === 'LATE').length;
    const absentDays = attInPeriod.filter((a) => a.attendance_status === 'ABSENT').length;

    const lateMinutes = attInPeriod.reduce((s, a) => s + Number(a.late_minutes || 0), 0);
    const overtimeMinutes = attInPeriod.reduce((s, a) => s + Number(a.overtime_minutes || 0), 0);
    const overtimeHours = Math.round((overtimeMinutes / 60) * 100) / 100;

    const approvedLeaves = leaves.filter(
      (l) => l.employee_id === e.employee_id && l.approval_status === 'APPROVED'
    );
    let paidLeaveDays = 0;
    let unpaidLeaveDays = 0;
    for (const l of approvedLeaves) {
      const s = new Date(Math.max(new Date(l.start_date).getTime(), new Date(periodStart).getTime()));
      const end = new Date(Math.min(new Date(l.end_date).getTime(), new Date(periodEnd).getTime()));
      const days = Math.max(0, Math.round((end.getTime() - s.getTime()) / 86400000) + 1);
      if (['ANNUAL_LEAVE', 'MATERNITY'].includes(l.leave_type)) paidLeaveDays += days;
      else if (['SICK'].includes(l.leave_type)) paidLeaveDays += days;
      else if (['PERMISSION', 'UNPAID_LEAVE'].includes(l.leave_type)) unpaidLeaveDays += days;
      else if (['EMERGENCY'].includes(l.leave_type)) paidLeaveDays += days;
    }

    const empAdj = adjustments.filter(
      (a) => a.employee_id === e.employee_id && a.approval_status === 'APPROVED' && a.payroll_period === parsed.data.period
    );
    const adjustmentTotals = summarizePayrollAdjustments(empAdj);
    const { bonus, incentive, penalty, allowance, cashAdvance, overtime, reimbursement, otherDeduction } = adjustmentTotals;

    const rule = ruleFor(rules, e.brand_id, e.outlet_id);
    const amountPerMinute = Number(rule?.amount_per_minute ?? 0);

    const input: PayrollInput = {
      employee_id: e.employee_id,
      full_name: e.full_name,
      basic_salary: Number(e.basic_salary || 0),
      salary_type: toSalaryType(e.salary_type),
      join_date: e.join_date,
      period_start: periodStart,
      period_end: periodEnd,
      attendance_days: presentDays,
      absent_days: absentDays,
      paid_leave_days: paidLeaveDays,
      unpaid_leave_days: unpaidLeaveDays,
      late_minutes: lateMinutes,
      late_amount_per_minute: amountPerMinute,
      late_calculation_method: (rule?.calculation_method || 'PER_MINUTE').toUpperCase() === 'FLAT' ? 'FLAT' : 'PER_MINUTE',
      late_flat_amount: Number(rule?.flat_amount ?? 0),
      late_days: lateDays,
      late_max_penalty: Number(rule?.max_penalty ?? 0),
      overtime_hours: overtimeHours,
      bonus: bonus + incentive + overtime + reimbursement,
      penalty: penalty,
      allowance: allowance,
      cash_advance: cashAdvance,
      bpjs_deduction: 0,
      tax_deduction: 0,
      other_deduction: otherDeduction
    };
    const result = computePayroll(input);

    const payrollId = `PR-${e.employee_id}-${parsed.data.period}`;
    rows.push({
      payroll_id: payrollId,
      payroll_period: parsed.data.period,
      employee_id: e.employee_id,
      employee_name: e.full_name,
      brand_id: e.brand_id,
      outlet_id: e.outlet_id,
      basic_salary: String(result.basic_salary),
      attendance_days: String(presentDays),
      absent_days: String(absentDays),
      paid_leave_days: String(paidLeaveDays),
      unpaid_leave_days: String(unpaidLeaveDays),
      late_minutes: String(lateMinutes),
      attendance_deduction: String(result.attendance_deduction + result.late_deduction),
      overtime_hours: String(overtimeHours),
      overtime_pay: String(result.overtime_pay),
      bonus_total: String(Math.max(0, result.bonus_total - incentive)),
      incentive_total: String(incentive),
      penalty_total: String(result.penalty_total),
      allowance_total: String(result.allowance_total),
      cash_advance_deduction: String(result.cash_advance_deduction),
      bpjs_deduction: '0',
      tax_deduction: '0',
      other_deduction: String(otherDeduction),
      gross_salary: String(result.gross_salary),
      net_salary: String(result.net_salary),
      calculation_status: 'DRAFT',
      approval_status: 'APPROVED',
      payment_status: 'READY_TO_PAY',
      locked_status: 'LOCKED',
      locked_at: now,
      locked_by: session.userId,
      payment_date: '',
      payment_reference: '',
      payslip_url: '',
      approved_by: session.userId,
      created_at: now,
      updated_at: now
    });
  }

  if (rows.length > 0) {
    const existing = await readTab<Record<string, string>>(TABS.payroll);
    const byId = new Map<string, { rowNumber: number; row: Record<string, string> }>();
    for (const r of existing) {
      if (r.payroll_period === parsed.data.period) {
        const found = await findRow(TABS.payroll, 'payroll_id', r.payroll_id);
        if (found) byId.set(r.payroll_id, found);
      }
    }
    const locked = [...byId.values()].some((v) => v.row.locked_status === 'LOCKED');
    if (locked) {
      return conflict(`Payroll periode ${parsed.data.period} sudah di-lock (APPROVED). Unlock dulu dengan alasan untuk regenerate.`);
    }
    const toAppend: Record<string, string>[] = [];
    for (const r of rows) {
      const ex = byId.get(r.payroll_id);
      if (ex) {
        await updateRow(TABS.payroll, ex.rowNumber, { ...ex.row, ...r });
        byId.delete(r.payroll_id);
      } else {
        toAppend.push(r);
      }
    }
    if (toAppend.length > 0) await appendRows(TABS.payroll, toAppend);
  }

  await logAudit({
    actorUserId: session.userId,
    actorRole: session.role,
    action: 'generate',
    entity: 'payroll',
    entityId: parsed.data.period,
    afterValue: `${rows.length} rows; auto-approve ON: APPROVED+READY_TO_PAY+LOCKED (generator=approver: ${session.userId})`
  });

  return ok({ period: parsed.data.period, count: rows.length });
});
