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
  { value: 'TEMPERATURE', label: 'Température' },
  { value: 'HUMIDITY', label: 'Humidité' },
  { value: 'OCCUPANCY', label: 'Occupation' },
];

export const ALERT_SEVERITY_OPTIONS: SelectOption<AlertSeverity>[] = [
  { value: 'INFO', label: 'Info' },
  { value: 'WARNING', label: 'Avertissement' },
  { value: 'CRITICAL', label: 'Critique' },
];

export const ALERT_STATUS_OPTIONS: SelectOption<AlertStatus>[] = [
  { value: 'OPEN', label: 'Ouverte' },
  { value: 'ACKNOWLEDGED', label: 'Acquittée' },
  { value: 'RESOLVED', label: 'Résolue' },
];

export const RESOURCE_CATEGORY_OPTIONS: SelectOption<ResourceCategory>[] = [
  { value: 'BOOK', label: 'Livre' },
  { value: 'EQUIPMENT', label: 'Équipement' },
  { value: 'DIGITAL', label: 'Ressource numérique' },
  { value: 'OTHER', label: 'Autre' },
];

export const CONDITION_TYPE_OPTIONS: SelectOption<AlertConditionType>[] = [
  { value: 'THRESHOLD', label: 'Seuil configurable' },
  { value: 'ROOM_CAPACITY', label: 'Capacité de la salle' },
];

export const SENSOR_UNIT_DEFAULTS: Record<SensorType, string> = {
  TEMPERATURE: '°C',
  HUMIDITY: '%',
  OCCUPANCY: 'people',
};
