export { APP_ICONS, APP_NAME } from './identity'

export const APP_BASE = import.meta.env.BASE_URL

export function appLaunchUrl(origin: string): string {
  return new URL(APP_BASE, origin).href
}
