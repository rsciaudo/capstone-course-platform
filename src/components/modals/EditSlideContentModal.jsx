import { Button, Modal, Select, Stack, Text, TextInput } from '@mantine/core'
import { useState } from 'react'
import { useCourses } from '../../courses/CoursesContext.jsx'

const templates = ['opener', 'bullets']

export default function EditSlideContentModal({
  opened,
  onClose,
  courseId,
  moduleId,
  contentId,
  name,
  template,
}) {
  return (
    <Modal opened={opened} onClose={onClose} title="edit slide">
      {opened ? (
        <EditSlideContentForm
          onClose={onClose}
          courseId={courseId}
          moduleId={moduleId}
          contentId={contentId}
          name={name}
          template={template}
        />
      ) : null}
    </Modal>
  )
}

function EditSlideContentForm({ onClose, courseId, moduleId, contentId, name, template }) {
  const { updateSlide } = useCourses()
  const [nextName, setNextName] = useState(name)
  const [nextTemplate, setNextTemplate] = useState(template ?? 'opener')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function submit() {
    setError('')
    setSubmitting(true)
    try {
      await updateSlide(courseId, moduleId, contentId, {
        name: nextName.trim(),
        template: nextTemplate,
      })
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Request failed')
      setSubmitting(false)
    }
  }

  return (
    <Stack>
      <TextInput
        label="name"
        value={nextName}
        onChange={(event) => setNextName(event.currentTarget.value)}
      />
      <Select
        label="template"
        data={templates}
        value={nextTemplate}
        onChange={setNextTemplate}
        allowDeselect={false}
      />
      {error ? <Text c="red">{error}</Text> : null}
      <Button
        onClick={submit}
        loading={submitting}
        disabled={nextName.trim() === '' || nextTemplate == null}
      >
        save
      </Button>
    </Stack>
  )
}
