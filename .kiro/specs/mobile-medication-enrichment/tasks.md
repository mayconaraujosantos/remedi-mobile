# Implementation Plan: Mobile Medication Enrichment

## Overview

Extend the Expo React Native mobile app to support medication enrichment fields: structured dose inputs (amount + unit), dosage form selection, image upload via presigned URLs, color palette, and instruction entry. Implementation follows the existing project patterns — service modules, custom hooks, and inline sub-components within MedicationForm.

## Tasks

- [x] 1. Update TypeScript types and install dependencies
  - [x] 1.1 Update `src/types/api.ts` with enrichment types
    - Export `DosageForm` type union with all 8 values
    - Export `PresignedUrlResponse` interface with `url`, `objectKey`, `expiresIn`
    - Replace `dosage: string` on `Medication` interface with `doseAmount`, `doseUnit`, `dosageForm`, `imageUrl`, `color`, `instructions` (all nullable)
    - Keep optional `dosage?: string` for backward compatibility with legacy API responses
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 7.2_

  - [x] 1.2 Install `expo-image-picker` dependency
    - Run `npx expo install expo-image-picker`
    - _Requirements: 4.1_

  - [x] 1.3 Update `MedicationFormValues` interface in `src/components/MedicationForm.tsx`
    - Replace `dosage: string` with `doseAmount: string`, `doseUnit: string`, `dosageForm: DosageForm | null`, `imageUrl: string | null`, `color: string | null`, `instructions: string | null`
    - Update `parseInitialValues` to map from new Medication fields
    - _Requirements: 1.5, 7.3_

  - [x] 1.4 Update `NotificationPayload` in `src/services/notification.service.ts`
    - Replace `dosage?: string` with `doseAmount?: number`, `doseUnit?: string`, `dosageForm?: string`
    - _Requirements: 1.6_

  - [x] 1.5 Fix all TypeScript compilation errors from removed `dosage` property
    - Update `handleSubmit`, `buildSummary`, and any other references to `dosage` across the codebase
    - Ensure project compiles without errors
    - _Requirements: 1.7_

- [x] 2. Create upload service and image upload hook
  - [x] 2.1 Create `src/api/upload.service.ts`
    - Implement `getPresignedUrl(contentType)` using `apiClient.post('/uploads/presign', { contentType, folder: 'medications' })`
    - Implement `uploadFile(presignedUrl, fileUri, contentType)` using raw fetch/axios PUT (no auth interceptor)
    - Implement `buildObjectUrl(objectKey)` combining storage base URL with object key
    - Use `EXPO_PUBLIC_STORAGE_URL` env variable for base URL
    - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5, 8.6_

  - [x] 2.2 Create `src/hooks/useImageUpload.ts`
    - Implement permission request flow with error alert on denial
    - Launch `ImagePicker.launchImageLibraryAsync` with image media type
    - Validate MIME type (jpeg, png, webp only) and file size (max 5 MB)
    - Call upload service: presign → PUT → build URL
    - Expose `{ imageUrl, uploading, pickImage, removeImage }` interface
    - _Requirements: 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 4.8, 4.9, 4.10, 4.11_

- [x] 3. Create pure utility functions
  - [x] 3.1 Create `src/components/medication-form-utils.ts`
    - Implement `buildInstructions(selectedOptions, customText)` — concatenate with "; " separator, return null if empty
    - Implement `isValidDoseAmount(value)` — return true if empty or valid positive number
    - Implement `parseDoseAmount(value)` — parse to number or null
    - Implement `isFileSizeValid(fileSize, maxSize)` — compare against 5 MB limit
    - Implement `buildObjectUrl(baseUrl, objectKey)` — concatenate with "/"
    - _Requirements: 2.3, 2.5, 6.5, 6.6_

  - [ ]* 3.2 Write property test: Dose amount validation (Property 1)
    - **Property 1: Dose amount validation**
    - Generate random strings and verify `parseDoseAmount` returns positive number iff valid positive numeric; `isValidDoseAmount` returns false iff non-empty and not valid positive
    - **Validates: Requirements 2.3, 2.5**

  - [ ]* 3.3 Write property test: File size validation (Property 3)
    - **Property 3: File size validation**
    - Generate random non-negative integers, verify `isFileSizeValid` returns true iff ≤ 5,242,880
    - **Validates: Requirements 4.11**

  - [ ]* 3.4 Write property test: Instruction builder correctness (Property 4)
    - **Property 4: Instruction builder correctness**
    - Generate random non-empty subsets of predefined options + random strings, verify output contains all selections separated by "; ". Generate empty selections + whitespace, verify null
    - **Validates: Requirements 6.5, 6.6**

  - [ ]* 3.5 Write property test: Object URL construction (Property 6)
    - **Property 6: Object URL construction**
    - Generate random base URLs and object keys, verify `buildObjectUrl` produces `baseUrl + "/" + objectKey`
    - **Validates: Requirements 8.4**

- [x] 4. Checkpoint - Ensure types, service, hook, and utilities compile
  - Ensure all tests pass, ask the user if questions arise.

- [x] 5. Implement enrichment UI components in MedicationForm
  - [x] 5.1 Implement DoseInput sub-component (structured dose amount + unit)
    - Render numeric input with `keyboardType="decimal-pad"` for dose amount
    - Render text input for dose unit with placeholder "mg, ml, gotas" and maxLength 20
    - Add validation: dose must be positive number; unit requires amount
    - _Requirements: 2.1, 2.2, 2.4, 2.5, 2.6_

  - [x] 5.2 Implement DosageFormSelector sub-component
    - Render 8 dosage form options as horizontally-wrapping touchable chips with Portuguese labels
    - Toggle selection on tap (tap selected → deselect to null)
    - Pre-select existing value when editing
    - Add `accessibilityLabel` for each option with name and selection state
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6_

  - [x] 5.3 Implement ImageUploader sub-component
    - Render touchable image area that calls `useImageUpload.pickImage()`
    - Show loading indicator while `uploading` is true
    - Display thumbnail preview when `imageUrl` is set
    - Render remove button to clear image
    - _Requirements: 4.2, 4.5, 4.6, 4.8_

  - [x] 5.4 Implement ColorPalette sub-component
    - Render 10 circular color swatches (44×44 min touch target) in a wrapping row
    - Toggle selection on tap with checkmark overlay
    - Pre-select existing color when editing; handle unmatched colors gracefully
    - Set `accessibilityLabel` to Portuguese color name for each swatch
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7, 5.8_

  - [x] 5.5 Implement InstructionSelector sub-component
    - Render 5 predefined instruction chips (multi-select toggle)
    - Render free-text input below with maxLength 200
    - Use `buildInstructions()` utility on form submit
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 6.6_

  - [ ]* 5.6 Write property test: Toggle deselection returns null (Property 2)
    - **Property 2: Toggle deselection returns null**
    - Generate random dosage form values and color hex values, simulate select→deselect, verify form state is null
    - **Validates: Requirements 3.3, 5.4**

- [x] 6. Wire form submission and validation
  - [x] 6.1 Update `handleSubmit` in MedicationForm
    - Remove old `dosage` validation
    - Add dose amount validation using `isValidDoseAmount` and `parseDoseAmount`
    - Add dose unit without amount validation
    - Call `buildInstructions()` to produce final instructions string
    - Send `null` for doseUnit when doseAmount is empty
    - Send `null` for dosageForm, color, instructions when not set
    - Convert form values to API payload shape (`CreateMedicationPayload`)
    - _Requirements: 2.3, 2.4, 2.5, 2.6, 3.5, 5.5, 6.5, 6.6_

  - [x] 6.2 Update `buildSummary` function for new fields
    - Replace `dosage` reference with `doseAmount` + `doseUnit` display
    - Include dosage form label if selected
    - _Requirements: 7.1, 7.3_

  - [ ]* 6.3 Write property test: Form submission without enrichment fields (Property 5)
    - **Property 5: Form submission without enrichment fields**
    - Generate random valid names and schedules with all enrichment fields null/empty, verify validation passes
    - **Validates: Requirements 7.4**

- [x] 7. Backward compatibility handling
  - [x] 7.1 Handle legacy medications in list and detail views
    - Ensure medications with null enrichment fields render without errors
    - Handle legacy `dosage` string field gracefully (display if present, don't crash if absent)
    - Update any medication list/detail components that reference `dosage`
    - _Requirements: 7.1, 7.2, 7.3, 7.4_

- [x] 8. Final checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation
- Property tests validate universal correctness properties from the design document
- Unit tests validate specific examples and edge cases
- The design uses inline sub-components (matching existing `TimeSelector` pattern) — all new UI lives in `MedicationForm.tsx`
- The upload service uses raw fetch/axios for the PUT to presigned URL (bypasses auth interceptor)
- All enrichment fields are optional — backward compatibility is maintained throughout

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "1.2"] },
    { "id": 1, "tasks": ["1.3", "1.4", "2.1", "3.1"] },
    { "id": 2, "tasks": ["1.5", "2.2", "3.2", "3.3", "3.4", "3.5"] },
    { "id": 3, "tasks": ["5.1", "5.2", "5.3", "5.4", "5.5"] },
    { "id": 4, "tasks": ["5.6", "6.1", "6.2"] },
    { "id": 5, "tasks": ["6.3", "7.1"] }
  ]
}
```
