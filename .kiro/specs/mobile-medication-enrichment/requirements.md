# Requirements Document

## Introduction

Update the Expo React Native TypeScript mobile application to support the backend medication enrichment API. This involves replacing the free-text `dosage` field with structured dose inputs (`doseAmount` + `doseUnit`), adding dosage form selection, image upload via presigned URLs, color palette selection for visual identification, and predefined/custom instruction entry. All enrichment fields are optional to maintain backward compatibility with existing medications.

## Glossary

- **Mobile_App**: The Expo React Native TypeScript application (remedi-mobile repository, Expo SDK 55)
- **MedicationForm**: The React Native component (`src/components/MedicationForm.tsx`) responsible for creating and editing medications
- **Backend_API**: The Fastify backend server exposing medication CRUD and upload endpoints
- **Presigned_URL**: A time-limited URL returned by `POST /uploads/presign` that allows the Mobile_App to upload a file directly to object storage
- **Dosage_Form**: An enumerated value representing the pharmaceutical form of a medication: tablet, capsule, liquid, injection, cream, drops, inhaler, patch
- **Dose_Amount**: A numeric value representing the quantity of medication per dose
- **Dose_Unit**: A text value representing the unit of measurement for the dose (e.g., mg, ml, mcg, UI)
- **Color_Palette**: A predefined set of curated hex colors used for visual medication identification
- **Image_Picker**: The expo-image-picker library used to access camera and gallery for photo selection
- **Medication_Type**: The TypeScript interface in `src/types/api.ts` representing a medication entity
- **Notification_Service**: The service (`src/services/notification.service.ts`) that handles push notification payloads referencing medication data

## Requirements

### Requirement 1: Update TypeScript Types

**User Story:** As a developer, I want the TypeScript types to match the updated backend API schema, so that the mobile app correctly models enrichment fields and maintains type safety.

#### Acceptance Criteria

1. THE Mobile_App SHALL replace the `dosage: string` property on the Medication_Type interface with `doseAmount: number | null`, `doseUnit: string | null`, `dosageForm: DosageForm | null`, `imageUrl: string | null`, `color: string | null`, and `instructions: string | null`, and SHALL export the updated interface from `src/types/api.ts`.
2. THE Mobile_App SHALL define and export a `DosageForm` type union with values: `'tablet' | 'capsule' | 'liquid' | 'injection' | 'cream' | 'drops' | 'inhaler' | 'patch'`.
3. THE Mobile_App SHALL type the `dosageForm` property on Medication_Type using the `DosageForm` type union instead of a plain string.
4. THE Mobile_App SHALL define and export a `PresignedUrlResponse` interface in `src/types/api.ts` with properties: `url: string`, `objectKey: string`, `expiresIn: number` (value in seconds).
5. THE Mobile_App SHALL update the `MedicationFormValues` interface to replace `dosage: string` with `doseAmount: string`, `doseUnit: string`, `dosageForm: DosageForm | null`, `imageUrl: string | null`, `color: string | null`, and `instructions: string | null`.
6. THE Mobile_App SHALL update the `NotificationPayload` interface in Notification_Service to replace `dosage?: string` with `doseAmount?: number`, `doseUnit?: string`, and `dosageForm?: string`.
7. THE Mobile_App SHALL ensure the project compiles without TypeScript errors after all type changes are applied, updating any references to the removed `dosage` property across all consuming files.

### Requirement 2: Structured Dose Input

**User Story:** As a user, I want to enter my medication dose as a numeric amount with a unit selector, so that dosage information is consistent and easy to read.

#### Acceptance Criteria

1. WHEN the MedicationForm is displayed, THE Mobile_App SHALL render a numeric input field for Dose_Amount with `keyboardType="decimal-pad"`.
2. WHEN the MedicationForm is displayed, THE Mobile_App SHALL render a text input field for Dose_Unit with a placeholder suggesting common units (e.g., "mg, ml, gotas") and a maximum input length of 20 characters.
3. WHEN the user submits the form with a Dose_Amount value, THE Mobile_App SHALL convert the string input to a number before sending to the Backend_API.
4. WHEN the user submits the form without entering a Dose_Amount, THE Mobile_App SHALL send `null` for both `doseAmount` and `doseUnit` fields, regardless of whether Dose_Unit has a value.
5. WHEN the user enters a Dose_Amount that is not a valid number greater than zero (e.g., zero, negative, or non-numeric text), THE Mobile_App SHALL display a validation error indicating the dose must be a positive number and prevent form submission.
6. IF the user enters a Dose_Unit without entering a Dose_Amount, THEN THE Mobile_App SHALL display a validation error indicating that a dose amount is required when a unit is specified and prevent form submission.

### Requirement 3: Dosage Form Selector

**User Story:** As a user, I want to select the pharmaceutical form of my medication from a visual list, so that I can categorize it accurately.

#### Acceptance Criteria

1. WHEN the MedicationForm is displayed, THE Mobile_App SHALL render a selector component listing all eight Dosage_Form options (tablet, capsule, liquid, injection, cream, drops, inhaler, patch) with localized Portuguese labels.
2. WHEN the user taps a Dosage_Form option, THE Mobile_App SHALL visually distinguish the selected option from unselected options by changing its border or background style, and store the corresponding enum value in the form state.
3. WHEN the user taps an already-selected Dosage_Form option, THE Mobile_App SHALL deselect it, remove the visual distinction, and set the form value to null.
4. WHEN the MedicationForm is opened for editing a medication that has an existing dosageForm value, THE Mobile_App SHALL pre-select the corresponding Dosage_Form option.
5. WHEN the user submits the form without selecting a Dosage_Form, THE Mobile_App SHALL send `null` for the `dosageForm` field.
6. THE Mobile_App SHALL provide an accessible label for each Dosage_Form option so that screen readers can identify the option name and its selection state.

### Requirement 4: Medication Image Upload

**User Story:** As a user, I want to take a photo or pick an image of my medication, so that I can visually identify it when taking doses.

#### Acceptance Criteria

1. THE Mobile_App SHALL include `expo-image-picker` as a dependency for camera and gallery access.
2. WHEN the user taps the image upload area in MedicationForm, THE Mobile_App SHALL present options to take a photo with the camera or select from the gallery using Image_Picker.
3. WHEN the user selects an image, THE Mobile_App SHALL request a Presigned_URL from `POST /uploads/presign` with the content type derived from the selected file's MIME type (one of `image/jpeg`, `image/png`, or `image/webp`).
4. WHEN a Presigned_URL is received, THE Mobile_App SHALL upload the image file directly to the presigned URL using an HTTP PUT request, restricting the file size to a maximum of 5 MB.
5. WHEN the image upload completes successfully, THE Mobile_App SHALL store the resulting object URL in the `imageUrl` form field and display a thumbnail preview.
6. WHILE an image upload is in progress, THE Mobile_App SHALL display a loading indicator in the image upload area.
7. IF the image upload fails, THEN THE Mobile_App SHALL display an error message to the user and allow retry without losing other form data.
8. IF the user has already uploaded an image, WHEN the user taps a remove button, THE Mobile_App SHALL clear the `imageUrl` field and remove the thumbnail preview.
9. THE Mobile_App SHALL restrict image selection to JPEG, PNG, and WebP formats via Image_Picker media type configuration.
10. IF the user denies camera or gallery permission, THEN THE Mobile_App SHALL display an error message indicating that permission is required and SHALL NOT proceed with image selection.
11. IF the selected image exceeds 5 MB, THEN THE Mobile_App SHALL display an error message indicating the size limit and SHALL NOT initiate the upload.

### Requirement 5: Color Palette Component

**User Story:** As a user, I want to pick a color for my medication, so that I can quickly distinguish it in lists and reminders.

#### Acceptance Criteria

1. WHEN the MedicationForm is displayed, THE Mobile_App SHALL render a Color_Palette component showing a predefined set of color swatches arranged in a horizontally-wrapping row.
2. THE Color_Palette SHALL contain between 8 and 12 curated colors with sufficient contrast diversity to be visually distinguishable from one another.
3. WHEN the user taps a color swatch, THE Mobile_App SHALL visually indicate the selection by applying a visible border or checkmark overlay and store the hex value in the form state.
4. WHEN the user taps an already-selected color swatch, THE Mobile_App SHALL deselect it and set the form value to null.
5. WHEN the user submits the form without selecting a color, THE Mobile_App SHALL send `null` for the `color` field.
6. THE Color_Palette component SHALL render each swatch as a circular touchable element with a minimum touch target of 44×44 points, the background color set to the hex value, and an `accessibilityLabel` containing the color name in Portuguese (e.g., "Vermelho", "Azul").
7. WHEN the MedicationForm is opened for editing a medication that has an existing `color` value, THE Mobile_App SHALL pre-select the matching color swatch in the Color_Palette.
8. IF the existing `color` value does not match any swatch in the palette, THEN THE Mobile_App SHALL display no swatch as selected and preserve the existing value until the user makes a new selection or explicitly deselects.

### Requirement 6: Medication Instructions

**User Story:** As a user, I want to select predefined instructions and add custom notes, so that I remember how to take my medication correctly.

#### Acceptance Criteria

1. WHEN the MedicationForm is displayed, THE Mobile_App SHALL render a list of predefined instruction options: "Tomar com água", "Tomar em jejum", "Tomar após refeição", "Não mastigar", "Manter refrigerado".
2. WHEN the user taps a predefined instruction option, THE Mobile_App SHALL toggle its selection state (selected/unselected) with a visually distinct style differentiating selected from unselected options (e.g., highlighted background or checkmark icon).
3. THE Mobile_App SHALL allow multiple predefined instruction options to be selected simultaneously.
4. THE Mobile_App SHALL render a free-text input field for custom instructions below the predefined options, accepting a maximum of 200 characters.
5. WHEN the user submits the form, THE Mobile_App SHALL concatenate all selected predefined options in their display order, followed by the trimmed custom text (separated by "; "), into a single `instructions` string.
6. IF no predefined options are selected and the custom text is empty or contains only whitespace, THEN THE Mobile_App SHALL send `null` for the `instructions` field.

### Requirement 7: Backward Compatibility

**User Story:** As a user with existing medications, I want the app to display my medications without errors after the update, so that no information is lost or inaccessible.

#### Acceptance Criteria

1. WHEN the Mobile_App receives a medication from the Backend_API that has null values for all enrichment fields, THE Mobile_App SHALL render the medication detail and list views without errors.
2. WHEN the Mobile_App receives a medication from the Backend_API that still contains a legacy `dosage` string field, THE Mobile_App SHALL handle the field gracefully without crashing.
3. WHEN the MedicationForm is opened for editing a medication with null enrichment fields, THE Mobile_App SHALL display empty/default states for all enrichment inputs.
4. THE Mobile_App SHALL not require any enrichment field to be filled for successful form submission.

### Requirement 8: Upload API Service

**User Story:** As a developer, I want a dedicated upload service module, so that presigned URL generation and file upload logic is encapsulated and reusable.

#### Acceptance Criteria

1. THE Mobile_App SHALL define an upload service module in `src/api/upload.service.ts` that uses the existing `apiClient` for authenticated Backend_API requests.
2. WHEN called with a content type, THE upload service SHALL send a POST request to `/uploads/presign` with the content type and a `folder` parameter set to `"medications"`, and SHALL return the `PresignedUrlResponse` containing `url`, `objectKey`, and `expiresIn`.
3. WHEN called with a presigned URL and file data, THE upload service SHALL perform an HTTP PUT request directly to the presigned URL (without the apiClient authorization interceptor) with the file binary and the matching `Content-Type` header.
4. WHEN the PUT upload completes successfully, THE upload service SHALL construct and return the object URL by combining the storage base URL with the `objectKey` received from the presign response.
5. IF the presign request fails, THEN THE upload service SHALL throw an error with a user-facing message indicating the presigned URL could not be generated.
6. IF the PUT upload request fails, THEN THE upload service SHALL throw an error with a user-facing message indicating the file upload could not be completed.
