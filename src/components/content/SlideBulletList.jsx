import { List } from '@mantine/core'
import { useEffect, useRef, useState } from 'react'
import { useCourses } from '../../courses/CoursesContext.jsx'
import InlineText from './InlineText.jsx'

function sameText(left, right) {
  return left.length === right.length && left.every((item, index) => item === right[index])
}

export default function SlideBulletList({
  courseId,
  moduleId,
  contentId,
  text = [],
  onError,
}) {
  const { updateSlide } = useCourses()
  const textKey = JSON.stringify(text ?? [])
  const [bullets, setBullets] = useState(() => (text.length > 0 ? [...text] : ['']))
  const [focusIndex, setFocusIndex] = useState(null)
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
    onError('')
    try {
      await updateSlide(courseId, moduleId, contentId, { text: next })
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Request failed')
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
  )
}
