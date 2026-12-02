import styles from './FileContent.module.css'

export default function FileContent({ fileUrl }) {
  return <iframe src={fileUrl} title="file preview" className={styles.preview} />
}
