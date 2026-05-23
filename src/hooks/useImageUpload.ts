import { useState } from 'react'
import * as ImagePicker from 'expo-image-picker'
import { Alert } from 'react-native'
import { uploadService } from '@/api/upload.service'

const MAX_FILE_SIZE = 5 * 1024 * 1024 // 5 MB
const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp']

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

    if (!ALLOWED_MIME_TYPES.includes(mimeType)) {
      Alert.alert('Formato inválido', 'Selecione uma imagem JPEG, PNG ou WebP.')
      return
    }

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
