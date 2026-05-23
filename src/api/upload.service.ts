import axios from 'axios'
import { apiClient } from './client'
import type { PresignedUrlResponse } from '@/types/api'

const STORAGE_BASE_URL = process.env.EXPO_PUBLIC_STORAGE_URL ?? 'http://localhost:9000/remedi'

export const uploadService = {
  /**
   * Request a presigned upload URL from the backend.
   * Uses apiClient (authenticated) to call the presign endpoint.
   */
  getPresignedUrl: async (contentType: string): Promise<PresignedUrlResponse> => {
    const response = await apiClient.post<PresignedUrlResponse>('/uploads/presign', {
      contentType,
      folder: 'medications',
    })
    return response.data
  },

  /**
   * Upload file binary directly to the presigned URL.
   * Uses raw axios.put (no auth interceptor) — the presigned URL itself is the credential.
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
