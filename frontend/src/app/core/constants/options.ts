import {
  AlertConditionType,
  AlertSeverity,
  AlertStatus,
  ResourceCategory,
  SensorType,
} from '../models/campus.model';

export interface SelectOption<T extends string> {
  value: T;
  label: string;
}

export const SENSOR_TYPE_OPTIONS: SelectOption<SensorType>[] = [
  { value: 'TEMPERATURE', label: 'Temperature' },
  { value: 'HUMIDITY', label: 'Humidity' },
  { value: 'OCCUPANCY', label: 'Occupancy' },
];

export const ALERT_SEVERITY_OPTIONS: SelectOption<AlertSeverity>[] = [
  { value: 'INFO', label: 'Info' },
  { value: 'WARNING', label: 'Warning' },
  { value: 'CRITICAL', label: 'Critical' },
];

export const ALERT_STATUS_OPTIONS: SelectOption<AlertStatus>[] = [
  { value: 'OPEN', label: 'Open' },
  { value: 'ACKNOWLEDGED', label: 'Acknowledged' },
  { value: 'RESOLVED', label: 'Resolved' },
];

export const RESOURCE_CATEGORY_OPTIONS: SelectOption<ResourceCategory>[] = [
  { value: 'BOOK', label: 'Book' },
  { value: 'EQUIPMENT', label: 'Equipment' },
  { value: 'DIGITAL', label: 'Digital resource' },
  { value: 'OTHER', label: 'Other' },
];

export const CONDITION_TYPE_OPTIONS: SelectOption<AlertConditionType>[] = [
  { value: 'THRESHOLD', label: 'Configurable threshold' },
  { value: 'ROOM_CAPACITY', label: 'Room capacity' },
];

export const SENSOR_UNIT_DEFAULTS: Record<SensorType, string> = {
  TEMPERATURE: '°C',
  HUMIDITY: '%',
  OCCUPANCY: 'people',
};
