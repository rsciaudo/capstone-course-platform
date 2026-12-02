import { Button, Loader, Stack, Text, Title } from '@mantine/core'
import { useDisclosure } from '@mantine/hooks'
import CourseCard from '../components/cards/CourseCard.jsx'
import CreateCourseModal from '../components/modals/CreateCourseModal.jsx'
import { useAuth } from '../auth/AuthContext.jsx'
import { useCourses } from '../courses/CoursesContext.jsx'
import { useGroups } from '../groups/GroupsContext.jsx'
import { useUsers } from '../users/UsersContext.jsx'

function pageTitle(role, groups) {
  if (role === 'student') {
    return 'my courses'
  }
  const namedGroup =
    role === 'educator' ||
    ((role === 'admin' || role === 'super-user') && groups.length === 1)
  if (namedGroup && groups[0]?.name) {
    return `courses for ${groups[0].name}`
  }
  return 'courses'
}

function sectionsFor(role, courses, userId, editableCourseIds) {
  if (role === 'educator') {
    const editable = new Set(editableCourseIds)
    return [
      {
        label: 'my courses',
        courses: courses.filter((course) => editable.has(course.id)),
      },
      {
        label: 'other courses',
        courses: courses.filter((course) => !editable.has(course.id)),
      },
    ]
  }
  if (role === 'admin' || role === 'super-user') {
    return [
      {
        label: 'my courses',
        courses: courses.filter((course) => course.createdBy === userId),
      },
      {
        label: 'other courses',
        courses: courses.filter((course) => course.createdBy !== userId),
      },
    ]
  }
  return []
}

function courseCards(courses) {
  return courses.map((course) => (
    <CourseCard key={course.id} id={course.id} name={course.name} />
  ))
}

function groupedCourses(courses, groups) {
  const known = new Set(groups.map((group) => group.id))
  const sections = groups
    .map((group) => ({
      key: group.id,
      name: group.name,
      courses: courses.filter((course) => course.groupId === group.id),
    }))
    .filter((section) => section.courses.length > 0)
  const rest = courses.filter((course) => !known.has(course.groupId))
  if (rest.length > 0) {
    sections.push({ key: 'rest', name: null, courses: rest })
  }
  return sections
}

function CourseSection({ label, courses, groups, showGroups }) {
  if (courses.length === 0) {
    return null
  }
  return (
    <Stack>
      <Title order={2}>{label}</Title>
      {showGroups
        ? groupedCourses(courses, groups).map((section) => (
            <Stack key={section.key}>
              {section.name ? <Title order={3}>{section.name}</Title> : null}
              {courseCards(section.courses)}
            </Stack>
          ))
        : courseCards(courses)}
    </Stack>
  )
}

export default function CoursesPage() {
  const { user } = useAuth()
  const { courses, loading: coursesLoading, error: coursesError } = useCourses()
  const { groups, loading: groupsLoading, error: groupsError } = useGroups()
  const { users, loading: usersLoading, error: usersError } = useUsers()
  const [opened, { open, close }] = useDisclosure(false)
  const role = user?.role
  const needsUsers = role === 'educator'
  const loading = coursesLoading || groupsLoading || (needsUsers && usersLoading)
  const error = coursesError || groupsError || (needsUsers ? usersError : null)
  const currentRecord = users.find((item) => item.id === user?.id)
  const sections = sectionsFor(
    role,
    courses,
    user?.id,
    currentRecord?.editableCourseIds ?? [],
  )
  const showGroups = (role === 'admin' || role === 'super-user') && groups.length > 1

  return (
    <Stack>
      {loading ? <Loader /> : <Title order={1}>{pageTitle(role, groups)}</Title>}
      <Button onClick={open} w="fit-content">
        create course
      </Button>
      {error ? <Text c="red">{error}</Text> : null}
      {loading ? null : role === 'student' || sections.length === 0 ? (
        courseCards(courses)
      ) : (
        sections.map((section) => (
          <CourseSection
            key={section.label}
            label={section.label}
            courses={section.courses}
            groups={groups}
            showGroups={showGroups}
          />
        ))
      )}
      <CreateCourseModal opened={opened} onClose={close} />
    </Stack>
  )
}
