import { Box, Text } from '@mantine/core'
import { useRef, useState } from 'react'
import { useCourses } from '../../courses/CoursesContext.jsx'
import styles from './SlideImage.module.css'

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
    <Box className={styles.frame}>
      <button
        type="button"
        onClick={openImagePicker}
        disabled={uploading}
        aria-label={primaryImage ? 'replace image' : 'add image'}
        className={`${styles.picker}${primaryImage ? '' : ` ${styles.pickerEmpty}`}${uploading ? ` ${styles.pickerBusy}` : ''}`}
      >
        {primaryImage ? (
          <img
            src={`/api/slides/${contentId}/image?v=${encodeURIComponent(primaryImage)}`}
            alt=""
            className={styles.image}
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
