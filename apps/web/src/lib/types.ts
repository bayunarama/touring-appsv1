export interface Profile {
  id: string;
  email: string;
  name: string;
  username: string | null;
  avatar_url?: string | null;
  city?: string | null;
  created_at?: string | null;
}

export interface UserSettings {
  alert_distance_m: number;
  alert_delay_s: number;
  notify_sound: boolean;
  notify_vibrate: boolean;
  notify_banner: boolean;
  share_location: boolean;
  save_history: boolean;
  voice_autojoin: boolean;
  noise_suppression: boolean;
}

export interface Bike {
  model: string;
  year?: number | null;
  odometer_km?: number | null;
  is_primary?: boolean;
}

export interface Stats {
  tours: number;
  distance_km: number;
  hours: number;
}

export interface MeResponse {
  profile: Profile;
  settings: UserSettings | Record<string, never>;
  bike: Bike | null;
  stats: Stats;
}

export interface Ride {
  id: string;
  room_id: string | null;
  room_name: string;
  started_at: string;
  ended_at?: string | null;
  duration_s: number;
  distance_m: number;
  moving_s?: number;
  avg_speed_kmh?: number;
  max_speed_kmh?: number;
}

export interface HomeResponse extends MeResponse {
  month: { tours: number; distance_km: number; seconds: number };
  recent: Ride[];
}

export interface Room {
  id: string;
  name: string;
  code: string;
  status: 'waiting' | 'active' | 'ended';
  visibility: string;
  max_members: number;
  created_at?: string;
  started_at?: string | null;
  ended_at?: string | null;
}

export interface RoomPoint {
  id: string;
  seq: number;
  name: string;
  address?: string | null;
  mapbox_id?: string | null;
  lng: number;
  lat: number;
}

export interface RoomMember {
  user_id: string;
  name: string;
  username: string;
  ready_state: string;
}

export interface RoomDetails {
  room: Room;
  points: RoomPoint[];
  members: RoomMember[];
}

export interface RouteSummary {
  id: string;
  name: string;
  region?: string | null;
  distance_m?: number | null;
  elevation_m?: number | null;
  popularity?: number;
  one_way?: boolean;
}

export interface EmergencyContact {
  id: string;
  name: string;
  phone: string;
  relation?: string | null;
}
