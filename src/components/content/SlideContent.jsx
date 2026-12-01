import { Paper, Stack, Text } from '@mantine/core'
import { useState } from 'react'
import { useCourses } from '../../courses/CoursesContext.jsx'
import InlineText from './InlineText.jsx'
import SlideBulletList from './SlideBulletList.jsx'
import SlideImage from './SlideImage.jsx'

export default function SlideContent({
  courseId,
  moduleId,
  contentId,
  name,
  template,
  text = [],
  primaryImage = null,
}) {
  const { updateSlide } = useCourses()
  const slideTemplate = template ?? 'opener'
  const [error, setError] = useState('')

  async function commitTitle(next) {
    if (next === '') {
      return false
    }
    if (next === name) {
      return
    }
    setError('')
    try {
      await updateSlide(courseId, moduleId, contentId, { name: next })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Request failed')
      throw err
    }
  }

  const title = <InlineText variant="title" value={name} onCommit={commitTitle} />

  return (
    <Stack gap="xs">
      {slideTemplate === 'bullets' ? (
        <Paper
          withBorder
          p="xl"
          style={{
            aspectRatio: '16 / 9',
            width: 'min(100%, 60rem)',
            display: 'flex',
            flexDirection: 'row',
            alignItems: 'stretch',
            gap: '1.5rem',
          }}
        >
          <Stack gap="xs" style={{ flex: '1 1 0', minWidth: 0 }}>
            {title}
            <SlideBulletList
              courseId={courseId}
              moduleId={moduleId}
              contentId={contentId}
              text={text}
              onError={setError}
            />
          </Stack>
          <SlideImage
            courseId={courseId}
            moduleId={moduleId}
            contentId={contentId}
            primaryImage={primaryImage}
            onError={setError}
          />
        </Paper>
      ) : (
        <Paper
          withBorder
          p="xl"
          style={{
            aspectRatio: '16 / 9',
            width: 'min(100%, 60rem)',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            alignItems: 'center',
          }}
        >
          {title}
        </Paper>
      )}
      {error ? <Text c="red">{error}</Text> : null}
    </Stack>
  )
}
