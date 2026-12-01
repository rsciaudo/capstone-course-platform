import { Box, Text } from '@mantine/core'
import { useRef, useState } from 'react'
import { useCourses } from '../../courses/CoursesContext.jsx'

const imageTypes = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'])

function isSlideImage(file) {
  return imageTypes.has(file.type)
}

export default function SlideImage({
  courseId,
  moduleId,
  contentId,
  primaryImage = null,
  onError,
}) {
  const { uploadSlideImage } = useCourses()
  const fileRef = useRef(null)
  const [uploading, setUploading] = useState(false)

  function openImagePicker() {
    if (uploading) {
      return
    }
    fileRef.current?.click()
  }

  async function uploadImage(event) {
    const file = event.currentTarget.files?.[0] ?? null
    event.currentTarget.value = ''
    if (!file || uploading) {
      return
    }
    if (!isSlideImage(file)) {
      onError('Choose a jpeg, png, gif, or webp image')
      return
    }
    onError('')
    setUploading(true)
    try {
      await uploadSlideImage(courseId, moduleId, contentId, file)
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Request failed')
    } finally {
      setUploading(false)
    }
  }

  return (
    <Box style={{ flex: '1 1 0', minWidth: 0, display: 'flex' }}>
      <button
        type="button"
        onClick={openImagePicker}
        disabled={uploading}
        aria-label={primaryImage ? 'replace image' : 'add image'}
        style={{
          position: 'relative',
          flex: 1,
          width: '100%',
          minHeight: 0,
          padding: 0,
          border: primaryImage ? 'none' : '1px dashed var(--mantine-color-default-border)',
          borderRadius: 'var(--mantine-radius-default)',
          background: 'transparent',
          color: 'inherit',
          cursor: uploading ? 'wait' : 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {primaryImage ? (
          <img
            src={`/api/slides/${contentId}/image?v=${encodeURIComponent(primaryImage)}`}
            alt=""
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              objectFit: 'contain',
            }}
          />
        ) : (
          <Text>add image</Text>
        )}
      </button>
      <input
        ref={fileRef}
        type="file"
        accept="image/jpeg,image/png,image/gif,image/webp"
        hidden
        onChange={uploadImage}
      />
    </Box>
  )
}
