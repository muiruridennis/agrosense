/**
 * Every category a notification can belong to.
 *
 * This is the SINGLE SOURCE OF TRUTH. Every NotificationService.send()
 * call MUST use a value from this enum. Every notification preference
 * UI MUST offer exactly these values. Nothing outside this enum is a
 * real notification.
 */
export enum NotificationCategory {
  // Health
  HEALTH_ALERT = 'HEALTH_ALERT',
  HEALTH_INCIDENT_OPENED = 'HEALTH_INCIDENT_OPENED',
  HEALTH_TASK_ASSIGNED = 'HEALTH_TASK_ASSIGNED',

  // Vaccination
  VACCINATION_DUE = 'VACCINATION_DUE',
  VACCINATION_MISSED = 'VACCINATION_MISSED',

  // Account/security
  PASSWORD_CHANGED = 'PASSWORD_CHANGED',
}