/**
 * Pure utility functions for MedicationForm validation and data transformation.
 * These are extracted for testability and reuse.
 */

/**
 * Build the instructions string from selected predefined options and custom text.
 * Returns null if nothing meaningful is provided.
 */
export function buildInstructions(
  selectedOptions: string[],
  customText: string
): string | null {
  const trimmed = customText.trim()
  const parts = [...selectedOptions]
  if (trimmed) parts.push(trimmed)
  return parts.length > 0 ? parts.join('; ') : null
}

/**
 * Validate dose amount string. Returns true if valid (positive number) or empty.
 * Returns false for invalid non-empty values.
 */
export function isValidDoseAmount(value: string): boolean {
  if (!value.trim()) return true // empty is valid (optional field)
  const num = parseFloat(value)
  return !isNaN(num) && num > 0
}

/**
 * Parse dose amount string to number or null.
 * Returns a positive number if the string represents a valid positive numeric value,
 * otherwise returns null.
 */
export function parseDoseAmount(value: string): number | null {
  if (!value.trim()) return null
  const num = parseFloat(value)
  return isNaN(num) || num <= 0 ? null : num
}

/**
 * Validate file size against maximum allowed (default 5 MB).
 */
export function isFileSizeValid(
  fileSize: number,
  maxSize: number = 5 * 1024 * 1024
): boolean {
  return fileSize <= maxSize
}

/**
 * Construct object URL from base URL and object key.
 */
export function buildObjectUrl(baseUrl: string, objectKey: string): string {
  return `${baseUrl}/${objectKey}`
}
