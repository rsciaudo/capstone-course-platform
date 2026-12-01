import { List, Paper, Stack, Text } from '@mantine/core'
import { useEffect, useRef, useState } from 'react'
import { useCourses } from '../../courses/CoursesContext.jsx'
import InlineText from './InlineText.jsx'

function sameText(left, right) {
  return left.length === right.length && left.every((item, index) => item === right[index])
}

export default function SlideContent({
  courseId,
  moduleId,
  contentId,
  name,
  template,
  text = [],
}) {
  const { updateSlide } = useCourses()
  const slideTemplate = template ?? 'opener'
  const textKey = JSON.stringify(text ?? [])
  const [bullets, setBullets] = useState(() => (text.length > 0 ? [...text] : ['']))
  const [focusIndex, setFocusIndex] = useState(null)
  const [error, setError] = useState('')
  const listRef = useRef(null)
  const bulletsRef = useRef(bullets)
  bulletsRef.current = bullets

  function replaceBullets(next) {
    bulletsRef.current = next
    setBullets(next)
  }

  useEffect(() => {
    if (listRef.current?.contains(document.activeElement)) {
      return
    }
    const incoming = JSON.parse(textKey)
    setBullets(incoming.length > 0 ? incoming : [''])
  }, [textKey])

  async function saveText(next) {
    setError('')
    try {
      await updateSlide(courseId, moduleId, contentId, { text: next })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Request failed')
      throw err
    }
  }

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

  function commitBullet(index, next) {
    const current = bulletsRef.current
    const nextBullets = next == ''
    ? current.filter((_, bulletIndex) => bulletIndex !== index)
    : current.map((bullet, bulletIndex) =>
      (bulletIndex === index ? next : bullet)
    )

    if (nextBullets.length === 0) {
      replaceBullets([''])
      if ((text ?? []).length === 0) {
        return
      }
      return saveText([''])
    }
    if (sameText(nextBullets, text ?? [])) {
      replaceBullets(nextBullets)
      return
    }
    replaceBullets(nextBullets)
    return saveText(nextBullets)
  }

  function enterBullet(index, next) {
    const nextBullets = bulletsRef.current.map((bullet, bulletIndex) =>
      bulletIndex === index ? next : bullet,
    )
    nextBullets.splice(index + 1, 0, '')
    replaceBullets(nextBullets)
    setFocusIndex(index + 1)
    return saveText(nextBullets)
  }

  return (
    <Stack gap="xs">
      <Paper
        withBorder
        p="xl"
        style={{
          aspectRatio: '16 / 9',
          width: 'min(100%, 60rem)',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: slideTemplate === 'opener' ? 'center' : 'flex-start',
          alignItems: slideTemplate === 'opener' ? 'center' : 'flex-start',
        }}
      >
        <InlineText variant="title" value={name} onCommit={commitTitle} />
        {slideTemplate === 'bullets' ? (
          <List mt="md" ref={listRef}>
            {bullets.map((bullet, index) => (
              <List.Item key={index}>
                <InlineText
                  value={bullet}
                  autoFocus={focusIndex === index}
                  onCommit={(next) => commitBullet(index, next)}
                  onEnter={(next) => enterBullet(index, next)}
                  onFocus={() => {
                    if (focusIndex === index) {
                      setFocusIndex(null)
                    }
                  }}
                />
              </List.Item>
            ))}
          </List>
        ) : null}
      </Paper>
      {error ? <Text c="red">{error}</Text> : null}
    </Stack>
  )
} 
