import { Tone } from '../models/api.model';
import { AlertSeverity, AlertStatus, ResourceCategory, SensorType } from '../models/campus.model';
import { IconName } from '../constants/icons';

export function severityTone(severity: AlertSeverity): Tone {
  switch (severity) {
    case 'CRITICAL':
      return 'danger';
    case 'WARNING':
      return 'warning';
    default:
      return 'info';
  }
}

export function alertStatusTone(status: AlertStatus): Tone {
  switch (status) {
    case 'OPEN':
      return 'danger';
    case 'ACKNOWLEDGED':
      return 'warning';
    default:
      return 'success';
  }
}

export function sensorTypeIcon(type: SensorType): IconName {
  switch (type) {
    case 'TEMPERATURE':
      return 'thermometer';
    case 'HUMIDITY':
      return 'droplets';
    default:
      return 'users';
  }
}

export function sensorTypeTone(type: SensorType): Tone {
  switch (type) {
    case 'TEMPERATURE':
      return 'warning';
    case 'HUMIDITY':
      return 'info';
    default:
      return 'brand';
  }
}

export function categoryTone(category: ResourceCategory): Tone {
  switch (category) {
    case 'BOOK':
      return 'brand';
    case 'EQUIPMENT':
      return 'warning';
    case 'DIGITAL':
      return 'info';
    default:
      return 'neutral';
  }
}

export function categoryIcon(category: ResourceCategory): IconName {
  switch (category) {
    case 'BOOK':
      return 'book-open';
    case 'EQUIPMENT':
      return 'cpu';
    case 'DIGITAL':
      return 'link';
    default:
      return 'inbox';
  }
}
