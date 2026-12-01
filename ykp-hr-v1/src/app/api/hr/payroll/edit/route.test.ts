import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

const state = vi.hoisted(() => ({
  role: 'finance_admin',
  rows: [] as Record<string, string>[],
  audited: [] as Record<string, unknown>[],
}));

vi.mock('@/lib/session', () => ({ getSession: async () => ({ userId: 'U-1', role: state.role }) }));
vi.mock('@/db/sheets', async (original) => ({
  ...(await original<typeof import('@/db/sheets')>()),
  readTab: async () => state.rows,
  findRow: async (_tab: string, key: string, value: string) => {
    const index = state.rows.findIndex((row) => row[key] === value);
    return index >= 0 ? { row: state.rows[index], rowNumber: index + 2 } : null;
  },
  updateRow: async (_tab: string, rowNumber: number, values: Record<string, string>) => {
    state.rows[rowNumber - 2] = values;
  },
}));
vi.mock('@/lib/audit', () => ({ logAudit: async (entry: Record<string, unknown>) => { state.audited.push(entry); } }));

const { POST } = await import('./route');
const ctx = { params: Promise.resolve({}) };
const post = (body: unknown) => new NextRequest('http://localhost/api/hr/payroll/edit', {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(body),
});

beforeEach(() => {
  state.role = 'finance_admin';
  state.audited = [];
  state.rows = [{
    payroll_id: 'PR-1',
    payroll_period: '2026-11',
    employee_id: 'EMP-1',
    employee_name: 'Budi',
    basic_salary: '5000000',
    overtime_pay: '100000',
    bonus_total: '0',
    incentive_total: '0',
    allowance_total: '0',
    attendance_deduction: '50000',
    penalty_total: '0',
    cash_advance_deduction: '0',
    bpjs_deduction: '0',
    tax_deduction: '0',
    other_deduction: '0',
    gross_salary: '5100000',
    net_salary: '5050000',
    payment_status: 'READY_TO_PAY',
    locked_status: 'UNLOCKED',
  }];
});

describe('payroll edit', () => {
  it('updates a component and recalculates gross and net', async () => {
    const res = await POST(post({ payroll_id: 'PR-1', bonus_total: 250000, penalty_total: 100000, reason: 'Bonus proyek' }), ctx);
    expect(res.status).toBe(200);
    expect(state.rows[0].bonus_total).toBe('250000');
    expect(state.rows[0].gross_salary).toBe('5350000');
    expect(state.rows[0].net_salary).toBe('5200000');
    expect(state.audited[0]).toMatchObject({ action: 'update', entity: 'payroll', entityId: 'PR-1' });
  });

  it('never lets net go below zero', async () => {
    const res = await POST(post({ payroll_id: 'PR-1', penalty_total: 99999999 }), ctx);
    expect(res.status).toBe(200);
    expect(state.rows[0].net_salary).toBe('0');
  });

  it('refuses to edit a locked or paid row', async () => {
    state.rows[0].locked_status = 'LOCKED';
    expect((await POST(post({ payroll_id: 'PR-1', bonus_total: 1 }), ctx)).status).toBe(409);
    state.rows[0].locked_status = 'UNLOCKED';
    state.rows[0].payment_status = 'PAID';
    expect((await POST(post({ payroll_id: 'PR-1', bonus_total: 1 }), ctx)).status).toBe(409);
  });

  it('rejects negative or non numeric amounts', async () => {
    expect((await POST(post({ payroll_id: 'PR-1', bonus_total: -5 }), ctx)).status).toBe(400);
    expect((await POST(post({ payroll_id: 'PR-1', bonus_total: 'abc' }), ctx)).status).toBe(400);
  });

  it('denies roles outside owner/finance', async () => {
    state.role = 'outlet_manager';
    expect((await POST(post({ payroll_id: 'PR-1', bonus_total: 1 }), ctx)).status).toBe(403);
  });
});
