import { describe, expect, it } from 'vitest';
import { resolveOutletForGeo } from './attendance-outlet';

const OUTLETS = [
  { outlet_id: 'OL-012', brand_id: 'BR-002', latitude: '-7.818657961766116', longitude: '110.36594534974564', attendance_radius_m: '100', status: 'active' },
  { outlet_id: 'OL-014', brand_id: 'BR-002', latitude: '-7.778413113354156', longitude: '110.39028107033222', attendance_radius_m: '100', status: 'active' },
  { outlet_id: 'OL-011', brand_id: 'BR-001', latitude: '-7.778394825288692', longitude: '110.39021458261627', attendance_radius_m: '100', status: 'active' },
];

const at = (outletId: string) => {
  const row = OUTLETS.find((o) => o.outlet_id === outletId)!;
  return { latitude: Number(row.latitude), longitude: Number(row.longitude) };
};

describe('resolveOutletForGeo', () => {
  it('keeps the primary outlet when the point is inside its radius', () => {
    const result = resolveOutletForGeo('OL-012', at('OL-012'), OUTLETS);
    expect(result.outletId).toBe('OL-012');
    expect(result.crossOutlet).toBe(false);
  });

  it('falls back to another outlet of the same brand', () => {
    const result = resolveOutletForGeo('OL-012', at('OL-014'), OUTLETS);
    expect(result.outletId).toBe('OL-014');
    expect(result.crossOutlet).toBe(true);
    expect(result.verdict.classification).toBe('INSIDE_RADIUS');
  });

  it('does not fall back to a point outside every outlet', () => {
    // Colombo outlets (OL-011/OL-014) share coordinates, so a cross-brand case
    // is exercised with a point that is far from all of them.
    const result = resolveOutletForGeo('OL-012', { latitude: -7.95, longitude: 110.45 }, OUTLETS);
    expect(result.outletId).toBe('OL-012');
    expect(result.crossOutlet).toBe(false);
    expect(result.verdict.classification).toBe('OUTSIDE_RADIUS');
  });

  it('ignores inactive outlets', () => {
    const withInactive = OUTLETS.map((o) => (o.outlet_id === 'OL-014' ? { ...o, status: 'inactive' } : o));
    const result = resolveOutletForGeo('OL-012', at('OL-014'), withInactive);
    expect(result.outletId).toBe('OL-012');
    expect(result.crossOutlet).toBe(false);
  });

  it('returns the primary outlet when no coordinates are given', () => {
    const result = resolveOutletForGeo('OL-012', null, OUTLETS);
    expect(result.outletId).toBe('OL-012');
    expect(result.verdict.classification).toBe('NO_COORDS');
  });
});
