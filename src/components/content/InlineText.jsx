import { Text, Title } from '@mantine/core'
import { useEffect, useRef, useState } from 'react'

export default function InlineText({
  value,
  onCommit,
  onEnter,
  onFocus,
  variant = 'bullet',
  autoFocus = false,
}) {
  const [editing, setEditing] = useState(value.trim() === '')
  const [draft, setDraft] = useState(value)
  const inputRef = useRef(null)
  const skipBlur = useRef(false)
  const selectOnFocus = useRef(false)

  useEffect(() => {
    setDraft(value)
    if (value.trim() === '') {
      setEditing(true)
    }
  }, [value])

  useEffect(() => {
    if (!editing) {
      return
    }
    const input = inputRef.current
    if (!input) {
      return
    }
    if (autoFocus || selectOnFocus.current) {
      input.focus()
      if (selectOnFocus.current) {
        input.select()
      }
      selectOnFocus.current = false
    }
  }, [editing, autoFocus])

  function open() {
    selectOnFocus.current = true
    setDraft(value)
    setEditing(true)
  }

  async function finish(nextValue) {
    const trimmed = nextValue.trim()
    if (trimmed === value.trim()) {
      setDraft(value)
      if (trimmed !== '') {
        setEditing(false)
      }
      return
    }
    try {
      const result = await Promise.resolve(onCommit(trimmed))
      if (result === false) {
        setDraft(value)
        if (value.trim() !== '') {
          setEditing(false)
        }
        return
      }
      setDraft(trimmed)
      if (trimmed !== '') {
        setEditing(false)
      }
    } catch {
      setDraft(nextValue)
    }
  }

  function handleBlur() {
    if (skipBlur.current) {
      return
    }
    finish(draft)
  }

  async function handleKeyDown(event) {
    if (event.key !== 'Enter') {
      return
    }
    event.preventDefault()
    const trimmed = draft.trim()
    skipBlur.current = true
    try {
      if (onEnter) {
        await Promise.resolve(onEnter(trimmed))
        setDraft(trimmed)
        if (trimmed !== '') {
          setEditing(false)
        }
      } else {
        await finish(draft)
      }
    } catch {
      setDraft(draft)
    } finally {
      skipBlur.current = false
    }
  }

  if (!editing) {
    const displayStyle = { cursor: 'text', width: 'fit-content', maxWidth: '100%' }
    if (variant === 'title') {
      return (
        <Title order={2} onClick={open} style={displayStyle}>
          {value}
        </Title>
      )
    }
    return (
      <Text component="span" onClick={open} style={displayStyle}>
        {value}
      </Text>
    )
  }

  const field = (
    <input
      ref={inputRef}
      value={draft}
      aria-label={variant === 'title' ? 'title' : 'bullet'}
      onChange={(event) => setDraft(event.currentTarget.value)}
      onFocus={onFocus}
      onBlur={handleBlur}
      onKeyDown={handleKeyDown}
      style={{
        font: 'inherit',
        fontWeight: 'inherit',
        lineHeight: 'inherit',
        color: 'inherit',
        background: 'transparent',
        border: draft.trim() === '' ? '1px solid var(--mantine-color-default-border)' : 'none',
        borderRadius: 4,
        padding: draft.trim() === '' ? '0 4px' : 0,
        margin: 0,
        outline: 'none',
        width: `${Math.max(draft.length, 8)}ch`,
        maxWidth: '100%',
      }}
    />
  )

  if (variant === 'title') {
    return (
      <Title order={2} style={{ width: 'fit-content', maxWidth: '100%' }}>
        {field}
      </Title>
    )
  }

  return (
    <Text component="span" style={{ width: 'fit-content', maxWidth: '100%' }}>
      {field}
    </Text>
  )
}
