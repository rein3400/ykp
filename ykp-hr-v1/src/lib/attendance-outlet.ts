import { classifyLocation, type GeoPoint, type LocationVerdict } from './attendance-geo';

export interface OutletRow {
  outlet_id: string;
  brand_id?: string;
  latitude?: string;
  longitude?: string;
  attendance_radius_m?: string;
  status?: string;
}

export interface OutletResolution {
  outletId: string;
  verdict: LocationVerdict;
  /** true when the point matched a different outlet than the employee's primary. */
  crossOutlet: boolean;
}

function geoOf(row: OutletRow) {
  if (!row.latitude || !row.longitude) return null;
  return {
    latitude: Number(row.latitude),
    longitude: Number(row.longitude),
    attendanceRadiusM: Number(row.attendance_radius_m || 0),
  };
}

/**
 * Resolve which outlet an attendance point belongs to.
 *
 * The employee's primary outlet wins. If the point is outside its radius we
 * fall back to any active outlet of the same brand, so staff who cover more
 * than one outlet can clock in where they actually work. A point that matches
 * nothing keeps the primary verdict (and is therefore rejected by the caller).
 */
export function resolveOutletForGeo(
  primaryOutletId: string,
  point: GeoPoint | null,
  outlets: OutletRow[]
): OutletResolution {
  const usable = outlets.filter((row) => (row.status ?? 'active').toLowerCase() !== 'inactive');
  const primary = usable.find((row) => row.outlet_id === primaryOutletId);
  const grade = (row: OutletRow) => classifyLocation(point, geoOf(row));

  const primaryVerdict = primary ? grade(primary) : classifyLocation(point, null);
  if (primaryVerdict.classification === 'INSIDE_RADIUS') {
    return { outletId: primaryOutletId, verdict: primaryVerdict, crossOutlet: false };
  }

  const brand = primary?.brand_id || '';
  const fallback = usable
    .filter((row) => row.outlet_id !== primaryOutletId && (!brand || row.brand_id === brand))
    .map((row) => ({ row, verdict: grade(row) }))
    .filter((entry) => entry.verdict.classification === 'INSIDE_RADIUS')
    .sort((a, b) => a.verdict.distanceMeters - b.verdict.distanceMeters);

  if (fallback.length > 0) {
    return { outletId: fallback[0].row.outlet_id, verdict: fallback[0].verdict, crossOutlet: true };
  }

  return { outletId: primaryOutletId, verdict: primaryVerdict, crossOutlet: false };
}
