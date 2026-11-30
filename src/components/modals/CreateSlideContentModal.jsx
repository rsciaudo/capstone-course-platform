import { Button, Modal, Select, Stack, Text, TextInput } from '@mantine/core'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useCourses } from '../../courses/CoursesContext.jsx'

const templates = ['opener', 'bullets']

export default function CreateSlideContentModal({ opened, onClose, courseId, moduleId }) {
  return (
    <Modal opened={opened} onClose={onClose} title="add slide">
      {opened ? (
        <CreateSlideContentForm onClose={onClose} courseId={courseId} moduleId={moduleId} />
      ) : null}
    </Modal>
  )
}

function CreateSlideContentForm({ onClose, courseId, moduleId }) {
  const navigate = useNavigate()
  const { createSlide } = useCourses()
  const [name, setName] = useState('')
  const [template, setTemplate] = useState(null)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function submit() {
    setError('')
    setSubmitting(true)
    try {
      const created = await createSlide(courseId, moduleId, {
        name: name.trim(),
        template,
      })
      onClose()
      navigate(`/courses/${courseId}/modules/${moduleId}/content/${created.id}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Request failed')
      setSubmitting(false)
    }
  }

  return (
    <Stack>
      <TextInput
        label="name"
        value={name}
        onChange={(event) => setName(event.currentTarget.value)}
      />
      <Select
        label="template"
        data={templates}
        value={template}
        onChange={setTemplate}
        allowDeselect={false}
      />
      {error ? <Text c="red">{error}</Text> : null}
      <Button
        onClick={submit}
        loading={submitting}
        disabled={name.trim() === '' || template == null}
      >
        add slide
      </Button>
    </Stack>
  )
}
