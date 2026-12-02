export type SensorType = 'TEMPERATURE' | 'HUMIDITY' | 'OCCUPANCY';

export type AlertSeverity = 'INFO' | 'WARNING' | 'CRITICAL';

export type AlertStatus = 'OPEN' | 'ACKNOWLEDGED' | 'RESOLVED';

export type ResourceCategory = 'BOOK' | 'EQUIPMENT' | 'DIGITAL' | 'OTHER';

export type AlertConditionType = 'THRESHOLD' | 'ROOM_CAPACITY';

export interface RoomSummary {
  id: number;
  code: string;
  name: string;
  building: string;
  floor: number;
}

export interface Room {
  id: number;
  code: string;
  name: string;
  building: string;
  floor: number;
  capacity: number;
  is_active: boolean;
  sensor_count: number;
  resource_count: number;
}

export interface RoomPayload {
  code: string;
  name: string;
  building: string;
  floor: number;
  capacity: number;
  is_active: boolean;
}

export interface Sensor {
  id: number;
  device_id: string;
  sensor_type: SensorType;
  sensor_type_display: string;
  room: number;
  room_detail: RoomSummary;
  unit: string;
  is_active: boolean;
  last_seen_at: string | null;
}

export interface SensorPayload {
  device_id: string;
  sensor_type: SensorType;
  room: number;
  unit: string;
  is_active: boolean;
}

export interface SensorSummary {
  id: number;
  device_id: string;
  sensor_type: SensorType;
  sensor_type_display: string;
  room_code: string;
  room_name: string;
  unit: string;
}

export interface Measurement {
  id: number;
  sensor: number;
  sensor_detail: SensorSummary;
  value: string;
  recorded_at: string;
  received_at: string;
  message_id: string;
}

export interface AlertRuleSummary {
  id: number;
  name: string;
  sensor_type: SensorType;
  sensor_type_display: string;
  condition_type: AlertConditionType;
  condition_type_display: string;
  severity: AlertSeverity;
  severity_display: string;
}

export interface AlertRule {
  id: number;
  name: string;
  sensor_type: SensorType;
  sensor_type_display: string;
  condition_type: AlertConditionType;
  condition_type_display: string;
  min_value: string | null;
  max_value: string | null;
  severity: AlertSeverity;
  severity_display: string;
  is_active: boolean;
}

export interface AlertRulePayload {
  name: string;
  sensor_type: SensorType;
  condition_type: AlertConditionType;
  min_value: number | null;
  max_value: number | null;
  severity: AlertSeverity;
  is_active: boolean;
}

export interface Alert {
  id: number;
  sensor: number;
  sensor_detail: SensorSummary;
  rule: number;
  rule_detail: AlertRuleSummary;
  measurement: number | null;
  message: string;
  severity: AlertSeverity;
  severity_display: string;
  status: AlertStatus;
  status_display: string;
  created_at: string;
  acknowledged_at: string | null;
  resolved_at: string | null;
}

export interface ActiveAlertsResponse {
  count: number;
  results: Alert[];
}

export interface EducationalResource {
  id: number;
  title: string;
  description: string;
  category: ResourceCategory;
  category_display: string;
  location: string;
  url: string;
  is_available: boolean;
  room: number | null;
  room_detail: RoomSummary | null;
}

export interface EducationalResourcePayload {
  title: string;
  description: string;
  category: ResourceCategory;
  location: string;
  url: string;
  is_available: boolean;
  room: number | null;
}

export interface Student {
  id: number;
  student_number: string;
  first_name: string;
  last_name: string;
  email: string;
  is_active: boolean;
  full_name: string;
}

export interface StudentPayload {
  student_number: string;
  first_name: string;
  last_name: string;
  email: string;
  is_active: boolean;
}

export interface DashboardStats {
  active_rooms: number;
  total_rooms: number;
  active_sensors: number;
  total_sensors: number;
  total_measurements: number;
  active_alerts: number;
  open_alerts: number;
  acknowledged_alerts: number;
}

export interface SensorOverview {
  id: number;
  device_id: string;
  sensor_type: SensorType;
  sensor_type_display: string;
  unit: string;
  room_code: string;
  room_name: string;
  is_active: boolean;
  last_seen_at: string | null;
  latest_value: string | null;
  latest_recorded_at: string | null;
}

export interface ActivityPoint {
  hour: string;
  count: number;
}

export interface DashboardData {
  stats: DashboardStats;
  recent_alerts: Alert[];
  recent_measurements: Measurement[];
  sensors: SensorOverview[];
  activity: ActivityPoint[];
}

export interface MonitoringConfig {
  grafana_url: string;
}

export interface SimulatorStatus {
  running: boolean;
  pid: number | null;
  interval_seconds: number;
  sensor_count: number;
}
