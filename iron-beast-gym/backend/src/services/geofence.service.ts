import { env } from '../config/env';
import { haversineDistanceMeters } from '../utils/haversine';
import { sheetsService } from './sheets.service';

export interface GeofenceResult {
  verified: boolean;
  distance_m: number;
  accuracy_m: number;
  reason?: string;
}

export async function verifyGeofence(lat: number, lng: number, accuracyM: number): Promise<GeofenceResult> {
  const settings = await sheetsService.getRows('Settings');
  const getSetting = (key: string, fallback: number) => {
    const row = settings.find((s) => s.key === key);
    return row && row.value ? parseFloat(row.value) : fallback;
  };

  const gymLat = getSetting('gym_lat', env.GYM_LAT);
  const gymLng = getSetting('gym_lng', env.GYM_LNG);
  const maxRadius = getSetting('geofence_radius_m', env.GEOFENCE_RADIUS_METERS);
  const maxAccuracy = getSetting('gps_accuracy_threshold_m', env.GPS_MAX_ACCURACY_METERS);

  const distance = haversineDistanceMeters(lat, lng, gymLat, gymLng);

  if (accuracyM > maxAccuracy) {
    return {
      verified: false,
      distance_m: distance,
      accuracy_m: accuracyM,
      reason: `GPS accuracy insufficient (${Math.round(accuracyM)}m > ${maxAccuracy}m limit). Please move near an open area and retry.`,
    };
  }

  if (distance > maxRadius) {
    return {
      verified: false,
      distance_m: distance,
      accuracy_m: accuracyM,
      reason: `Outside gym location (${Math.round(distance)}m away; must be within ${maxRadius}m).`,
    };
  }

  return {
    verified: true,
    distance_m: distance,
    accuracy_m: accuracyM,
  };
}
