# Design Document

## Overview

This document describes the mobile-side architecture and implementation design for the medication enrichment feature in the Expo React Native app (SDK 55). The feature extends the existing `MedicationForm` component with structured dose inputs (amount + unit), dosage form selection, image upload via presigned URLs, color palette selection, and predefined/custom instruction entry. All enrichment fields are optional to maintain backward compatibility.

The backend API is already complete — this design focuses on the mobile client: updated TypeScript types, new UI components, a dedicated upload service, and form validation logic.

## Architecture

The feature follows the project's established patterns: service modules in `src/api/`, custom hooks with React Query in `src/hooks/`, and component composition in `src/components/`.

```mermaid
graph TD
    subgraph "MedicationForm (updated)"
        DI[DoseInput - amount + unit]
        DFS[DosageFormSelector]
        IU[ImageUploader]
        CP[ColorPalette]
        IS[InstructionSelector]
    end

    subgraph "Services"
        US[upload.service.ts]
        MS[medication.service.ts]
    end

    subgraph "Hooks"
        UH[useImageUpload]
    end

    IU --> UH
    UH --> US
    US -->|POST /uploads/presign| BE[Backend API]
    US -->|PUT presigned URL| S3[MinIO Storage]
    MS -->|POST/PUT /medications| BE

    subgraph "Types"
        AT[api.ts - Medication, DosageForm, PresignedUrlResponse]
    end
```

### Key Design Decisions

1. **Inline sub-components**: DoseInput, DosageFormSelector, ColorPalette, InstructionSelector, and ImageUploader are defined as internal components within `MedicationForm.tsx` (matching the existing `TimeSelector` pattern) rather than separate files, keeping the form self-contained.

2. **useImageUpload hook**: Encapsulates the upload flow (permission → pick → presign → PUT → URL) as a custom hook, keeping the component declarative and the async logic testable.

3. **Upload service without apiClient interceptor for PUT**: The presigned URL PUT request must bypass the Authorization header (the URL itself is the credential). We use a raw `axios.put` call for this.

4. **Instruction concatenation as a pure function**: The logic to combine selected predefined options + custom text into a single string is extracted as a testable pure function (`buildInstructions`).

5. **Form validation as pure functions**: Validation rules (dose amount, file size) are extracted as pure functions for property-based testing.

## Components and Interfaces

### 1. Updated TypeScript Types (`src/types/api.ts`)

```typescript
// New type union
export type DosageForm = 'tablet' | 'capsule' | 'liquid' | 'injection' | 'cream' | 'drops' | 'inhaler' | 'patch'

// New interface for presign response
export interface PresignedUrlResponse {
  url: string
  objectKey: string
  expiresIn: number // seconds
}

// Updated Medication interface
export interface Medication {
  id: string
  name: string
  description?: string
  doseAmount: number | null
  doseUnit: string | null
  dosageForm: DosageForm | null
  imageUrl: string | null
  color: string | null
  instructions: string | null
  categoryId?: string
  schedule: Schedule
  active: boolean
  // Legacy field — may still arrive from older API responses
  dosage?: string
}
```

### 2. Updated MedicationFormValues

```typescript
export interface MedicationFormValues {
  name: string
  doseAmount: string       // string in form, converted to number on submit
  doseUnit: string
  dosageForm: DosageForm | null
  imageUrl: string | null
  color: string | null
  instructions: string | null
  description: string
  categoryId: string
  schedule: Schedule
}
```

### 3. Upload Service (`src/api/upload.service.ts`)

```typescript
import axios from 'axios'
import { apiClient } from './client'
import type { PresignedUrlResponse } from '@/types/api'

const STORAGE_BASE_URL = process.env.EXPO_PUBLIC_STORAGE_URL ?? 'http://localhost:9000/remedi'

export const uploadService = {
  /**
   * Request a presigned upload URL from the backend.
   */
  getPresignedUrl: async (contentType: string): Promise<PresignedUrlResponse> => {
    const response = await apiClient.post<PresignedUrlResponse>('/uploads/presign', {
      contentType,
      folder: 'medications',
    })
    return response.data
  },

  /**
   * Upload file binary directly to the presigned URL (no auth header).
   */
  uploadFile: async (presignedUrl: string, fileUri: string, contentType: string): Promise<void> => {
    const response = await fetch(fileUri)
    const blob = await response.blob()

    await axios.put(presignedUrl, blob, {
      headers: { 'Content-Type': contentType },
    })
  },

  /**
   * Construct the public object URL from the objectKey.
   */
  buildObjectUrl: (objectKey: string): string => {
    return `${STORAGE_BASE_URL}/${objectKey}`
  },
}
```

### 4. useImageUpload Hook (`src/hooks/useImageUpload.ts`)

```typescript
import { useState } from 'react'
import * as ImagePicker from 'expo-image-picker'
import { Alert } from 'react-native'
import { uploadService } from '@/api/upload.service'

const MAX_FILE_SIZE = 5 * 1024 * 1024 // 5 MB

interface UseImageUploadReturn {
  imageUrl: string | null
  uploading: boolean
  pickImage: () => Promise<void>
  removeImage: () => void
}

export function useImageUpload(initialUrl: string | null = null): UseImageUploadReturn {
  const [imageUrl, setImageUrl] = useState<string | null>(initialUrl)
  const [uploading, setUploading] = useState(false)

  async function pickImage() {
    // Request permission
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync()
    if (status !== 'granted') {
      Alert.alert('Permissão necessária', 'É necessário permitir acesso à galeria.')
      return
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.8,
    })

    if (result.canceled || !result.assets?.length) return

    const asset = result.assets[0]
    const mimeType = asset.mimeType ?? 'image/jpeg'

    // Validate MIME type
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(mimeType)) {
      Alert.alert('Formato inválido', 'Selecione uma imagem JPEG, PNG ou WebP.')
      return
    }

    // Validate file size
    if (asset.fileSize && asset.fileSize > MAX_FILE_SIZE) {
      Alert.alert('Imagem muito grande', 'O tamanho máximo é 5 MB.')
      return
    }

    setUploading(true)
    try {
      const presign = await uploadService.getPresignedUrl(mimeType)
      await uploadService.uploadFile(presign.url, asset.uri, mimeType)
      const url = uploadService.buildObjectUrl(presign.objectKey)
      setImageUrl(url)
    } catch {
      Alert.alert('Erro no upload', 'Não foi possível enviar a imagem. Tente novamente.')
    } finally {
      setUploading(false)
    }
  }

  function removeImage() {
    setImageUrl(null)
  }

  return { imageUrl, uploading, pickImage, removeImage }
}
```

### 5. DosageFormSelector (internal component)

```typescript
const DOSAGE_FORMS: Array<{ value: DosageForm; label: string }> = [
  { value: 'tablet', label: 'Comprimido' },
  { value: 'capsule', label: 'Cápsula' },
  { value: 'liquid', label: 'Líquido' },
  { value: 'injection', label: 'Injeção' },
  { value: 'cream', label: 'Creme' },
  { value: 'drops', label: 'Gotas' },
  { value: 'inhaler', label: 'Inalador' },
  { value: 'patch', label: 'Adesivo' },
]
```

Renders a horizontally-wrapping row of touchable chips. Tapping toggles selection (tap selected → deselect to null).

### 6. ColorPalette (internal component)

```typescript
const MEDICATION_COLORS: Array<{ hex: string; name: string }> = [
  { hex: '#EF4444', name: 'Vermelho' },
  { hex: '#F97316', name: 'Laranja' },
  { hex: '#EAB308', name: 'Amarelo' },
  { hex: '#22C55E', name: 'Verde' },
  { hex: '#14B8A6', name: 'Turquesa' },
  { hex: '#3B82F6', name: 'Azul' },
  { hex: '#6366F1', name: 'Índigo' },
  { hex: '#A855F7', name: 'Roxo' },
  { hex: '#EC4899', name: 'Rosa' },
  { hex: '#78716C', name: 'Cinza' },
]
```

Renders circular swatches (44×44 min touch target) with `accessibilityLabel` set to the Portuguese color name. Selection indicated by a white checkmark overlay and elevated border.

### 7. InstructionSelector (internal component)

```typescript
const PREDEFINED_INSTRUCTIONS = [
  'Tomar com água',
  'Tomar em jejum',
  'Tomar após refeição',
  'Não mastigar',
  'Manter refrigerado',
]
```

Renders toggleable chips for predefined options (multi-select) plus a free-text input (max 200 chars). On submit, calls `buildInstructions()` to produce the final string.

### 8. Pure Utility Functions (`src/components/medication-form-utils.ts`)

```typescript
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
 */
export function parseDoseAmount(value: string): number | null {
  if (!value.trim()) return null
  const num = parseFloat(value)
  return isNaN(num) || num <= 0 ? null : num
}

/**
 * Validate file size against maximum allowed.
 */
export function isFileSizeValid(fileSize: number, maxSize: number = 5 * 1024 * 1024): boolean {
  return fileSize <= maxSize
}

/**
 * Construct object URL from base URL and object key.
 */
export function buildObjectUrl(baseUrl: string, objectKey: string): string {
  return `${baseUrl}/${objectKey}`
}
```

### 9. Updated NotificationPayload

```typescript
interface NotificationPayload {
  doseEventId?: string
  medicationName?: string
  doseAmount?: number
  doseUnit?: string
  dosageForm?: string
  scheduledAt?: string
  type?: 'DOSE_REMINDER' | 'SNOOZE' | 'MISSED_DOSE' | 'ADHERENCE_REPORT'
}
```

## Data Models

### MedicationFormValues (form state)

| Field        | Type              | Default   | Notes                              |
|-------------|-------------------|-----------|-------------------------------------|
| name        | string            | ''        | Required                            |
| doseAmount  | string            | ''        | Converted to number on submit       |
| doseUnit    | string            | ''        | Sent as null if doseAmount empty    |
| dosageForm  | DosageForm | null | null      | Optional enum selection             |
| imageUrl    | string | null     | null      | Set after successful upload         |
| color       | string | null     | null      | Hex from palette                    |
| instructions| string | null     | null      | Built from selections + custom text |
| description | string            | ''        | Optional notes                      |
| categoryId  | string            | ''        | Optional category                   |
| schedule    | Schedule          | default() | Required schedule config            |

### API Payload (on submit)

```typescript
interface CreateMedicationPayload {
  name: string
  description?: string
  doseAmount: number | null
  doseUnit: string | null
  dosageForm: DosageForm | null
  imageUrl: string | null
  color: string | null
  instructions: string | null
  categoryId?: string
  schedule: Schedule
}
```

### Presigned URL Flow

```mermaid
sequenceDiagram
    participant User
    participant Form as MedicationForm
    participant Hook as useImageUpload
    participant API as Backend API
    participant S3 as MinIO Storage

    User->>Form: Taps image area
    Form->>Hook: pickImage()
    Hook->>Hook: Request permission
    Hook->>Hook: Launch ImagePicker
    User->>Hook: Selects image
    Hook->>Hook: Validate MIME & size
    Hook->>API: POST /uploads/presign {contentType, folder}
    API-->>Hook: {url, objectKey, expiresIn}
    Hook->>S3: PUT presignedUrl (binary, Content-Type)
    S3-->>Hook: 200 OK
    Hook->>Hook: buildObjectUrl(objectKey)
    Hook-->>Form: setImageUrl(objectUrl)
    Form->>User: Shows thumbnail preview
```

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Dose amount validation

*For any* string input, `parseDoseAmount` should return a positive number if and only if the string represents a valid positive numeric value; otherwise it should return null. Conversely, `isValidDoseAmount` should return false if and only if the string is non-empty and does not represent a valid positive number.

**Validates: Requirements 2.3, 2.5**

### Property 2: Toggle deselection returns null

*For any* selectable option (dosage form or color swatch), selecting it and then tapping it again (deselecting) should result in the form state value being null, identical to the initial unselected state.

**Validates: Requirements 3.3, 5.4**

### Property 3: File size validation

*For any* non-negative file size value, `isFileSizeValid` should return true if and only if the file size is less than or equal to 5 MB (5,242,880 bytes).

**Validates: Requirements 4.11**

### Property 4: Instruction builder correctness

*For any* non-empty subset of predefined instruction options and any custom text string, `buildInstructions` should produce a string that contains every selected option as a substring in display order, separated by "; ". *For any* empty selection set with a custom text that is empty or contains only whitespace, `buildInstructions` should return null.

**Validates: Requirements 6.5, 6.6**

### Property 5: Form submission without enrichment fields

*For any* valid base form data (non-empty name, valid schedule), when all enrichment fields (doseAmount, doseUnit, dosageForm, imageUrl, color, instructions) are empty or null, form validation should pass and submission should succeed.

**Validates: Requirements 7.4**

### Property 6: Object URL construction

*For any* valid base URL string and any non-empty object key string, `buildObjectUrl` should produce a string equal to `baseUrl + "/" + objectKey`.

**Validates: Requirements 8.4**

## Error Handling

| Scenario                                    | User-Facing Message (PT-BR)                          | Behavior                          |
|--------------------------------------------|------------------------------------------------------|-----------------------------------|
| Dose amount invalid (non-positive/NaN)     | "A dose deve ser um número positivo"                 | Prevent submission, highlight field |
| Dose unit without dose amount              | "Informe a quantidade da dose quando a unidade é especificada" | Prevent submission |
| Image permission denied                    | "É necessário permitir acesso à galeria"             | Alert, no picker launch           |
| Image exceeds 5 MB                         | "O tamanho máximo é 5 MB"                            | Alert, discard selection          |
| Invalid image format                       | "Selecione uma imagem JPEG, PNG ou WebP"             | Alert, discard selection          |
| Presign URL request fails                  | "Não foi possível preparar o upload. Tente novamente." | Alert, allow retry              |
| PUT upload fails                           | "Não foi possível enviar a imagem. Tente novamente." | Alert, allow retry, preserve form |
| Network error during form submission       | "Erro de conexão. Verifique sua internet."           | Alert, allow retry                |

All errors are non-destructive — form state is preserved so the user can retry without re-entering data.

## Testing Strategy

### Unit Tests (example-based)

- Render MedicationForm and verify all enrichment UI elements are present
- Verify DosageFormSelector renders 8 options with correct Portuguese labels
- Verify ColorPalette renders 10 swatches with correct accessibility labels
- Verify InstructionSelector renders 5 predefined options + custom input
- Verify ImageUploader shows loading state during upload
- Verify form pre-populates enrichment fields when editing existing medication
- Verify backward compatibility: render medication with null enrichment fields without crash
- Verify backward compatibility: handle legacy `dosage` string field gracefully
- Verify upload service calls correct endpoints with correct parameters
- Verify permission denied flow shows appropriate error

### Property-Based Tests (fast-check, minimum 100 iterations)

Library: **fast-check** (already compatible with the project's vitest setup)

Each property test references its design document property:

- **Feature: mobile-medication-enrichment, Property 1: Dose amount validation** — Generate random strings (numeric, non-numeric, edge cases like "0", "-1", "NaN", whitespace) and verify `parseDoseAmount` and `isValidDoseAmount` behave correctly.
- **Feature: mobile-medication-enrichment, Property 2: Toggle deselection returns null** — Generate random dosage form values and color hex values, simulate select→deselect, verify null result.
- **Feature: mobile-medication-enrichment, Property 3: File size validation** — Generate random non-negative integers, verify `isFileSizeValid` returns true iff ≤ 5MB.
- **Feature: mobile-medication-enrichment, Property 4: Instruction builder correctness** — Generate random non-empty subsets of predefined options + random strings, verify `buildInstructions` output contains all selections. Generate empty selections + whitespace strings, verify null.
- **Feature: mobile-medication-enrichment, Property 5: Form submission without enrichment fields** — Generate random valid names and schedules with all enrichment fields null/empty, verify validation passes.
- **Feature: mobile-medication-enrichment, Property 6: Object URL construction** — Generate random base URLs and object keys, verify `buildObjectUrl` produces correct concatenation.

### Integration Tests

- End-to-end image upload flow with mocked backend (presign → PUT → URL construction)
- Form submission with enrichment fields sends correct payload shape to backend
- React Query cache invalidation after medication create/update with enrichment data
