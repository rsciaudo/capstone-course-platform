import { Group, Stack, Title } from '@mantine/core'
import { useDisclosure } from '@mantine/hooks'
import { useNavigate, useParams } from 'react-router-dom'
import DeleteButton from '../components/buttons/DeleteButton.jsx'
import EditButton from '../components/buttons/EditButton.jsx'
import FileContent from '../components/content/FileContent.jsx'
import QuizContent from '../components/content/QuizContent.jsx'
import SlideContent from '../components/content/SlideContent.jsx'
import EditFileContentModal from '../components/modals/EditFileContentModal.jsx'
import EditQuizContentModal from '../components/modals/EditQuizContentModal.jsx'
import EditSlideContentModal from '../components/modals/EditSlideContentModal.jsx'
import { contentLabel, useCourses } from '../courses/CoursesContext.jsx'

const contentComponents = {
  quiz: QuizContent,
  file: FileContent,
  slide: SlideContent,
}

export default function ContentDetailPage() {
  const { id, moduleId, contentNumber } = useParams()
  const navigate = useNavigate()
  const { courses, deleteContent } = useCourses()
  const [editing, { open, close }] = useDisclosure(false)
  const course = courses.find((item) => item.id === Number(id))
  const module = course?.modules.find((item) => item.id === Number(moduleId))
  const content = module?.content ?? []
  const item = content.find((entry) => String(entry.id) === contentNumber)

  if (!item) {
    return null
  }

  async function removeContent() {
    await deleteContent(id, moduleId, item.id)
    navigate(`/courses/${id}/modules/${moduleId}`)
  }

  const Content = contentComponents[item.type]
  const canManage = item.type === 'file' || item.type === 'quiz' || item.type === 'slide'

  return (
    <Stack>
      <Group justify="space-between" align="center">
        <Title order={1}>{contentLabel(content, item)}</Title>
        {canManage ? (
          <Group>
            <EditButton onClick={open} />
            <DeleteButton name={item.name} onDelete={removeContent} />
          </Group>
        ) : null}
      </Group>
      <Content
        fileUrl={item.fileUrl}
        courseId={id}
        moduleId={moduleId}
        contentId={item.id}
        questions={item.questions}
        name={item.name ?? ''}
        template={item.template}
        text={item.text}
        primaryImage={item.primaryImage}
      />
      {item.type === 'file' ? (
        <EditFileContentModal
          opened={editing}
          onClose={close}
          courseId={id}
          moduleId={moduleId}
          contentId={item.id}
          name={item.name ?? ''}
        />
      ) : null}
      {item.type === 'quiz' ? (
        <EditQuizContentModal
          opened={editing}
          onClose={close}
          courseId={id}
          moduleId={moduleId}
          contentId={item.id}
          name={item.name ?? ''}
        />
      ) : null}
      {item.type === 'slide' ? (
        <EditSlideContentModal
          opened={editing}
          onClose={close}
          courseId={id}
          moduleId={moduleId}
          contentId={item.id}
          name={item.name ?? ''}
          template={item.template}
        />
      ) : null}
    </Stack>
  )
}
