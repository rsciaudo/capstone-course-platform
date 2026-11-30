import { List, Paper, Text, Title } from '@mantine/core'

const sampleBullets = [
  'Introduce the topic',
  'Cover the main points',
  'Close with a takeaway',
]

export default function SlideContent({ name, template }) {
  const slideTemplate = template ?? 'opener'

  return (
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
      <Title order={2}>{name}</Title>
      {slideTemplate === 'bullets' ? (
        <List mt="md">
          {sampleBullets.map((bullet) => (
            <List.Item key={bullet}>
              <Text>{bullet}</Text>
            </List.Item>
          ))}
        </List>
      ) : null}
    </Paper>
  )
}
