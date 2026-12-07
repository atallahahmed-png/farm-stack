import { useEffect, useRef, useState } from 'react'
import './App.css'
import AppBox from './components/appBox'

const API_URL = 'http://127.0.0.1:8000'

function App() {
  const [students, setStudents] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [deletingId, setDeletingId] = useState(null)
  const [error, setError] = useState(null)
  const [statusMessage, setStatusMessage] = useState('')
  const statusTimerRef = useRef(null)

  function showStatus(message) {
    setStatusMessage(message)
    if (statusTimerRef.current) {
      clearTimeout(statusTimerRef.current)
    }
    statusTimerRef.current = setTimeout(() => {
      setStatusMessage('')
    }, 4000)
  }

  useEffect(() => {
    let ignore = false

    async function loadInitialStudents() {
      try {
        const res = await fetch(`${API_URL}/students`)
        if (!res.ok) throw new Error('Failed to fetch students')
        const data = await res.json()
        if (!ignore) {
          setStudents(data)
          setError(null)
        }
      } catch (err) {
        if (!ignore) {
          setError(err.message || 'Unable to connect to the server')
        }
      } finally {
        if (!ignore) {
          setIsLoading(false)
        }
      }
    }

    loadInitialStudents()
    return () => {
      ignore = true
      if (statusTimerRef.current) {
        clearTimeout(statusTimerRef.current)
      }
    }
  }, [])

  async function refreshStudents() {
    setIsLoading(true)
    try {
      const res = await fetch(`${API_URL}/students`)
      if (!res.ok) throw new Error('Failed to fetch students')
      const data = await res.json()
      setStudents(data)
      setError(null)
      showStatus('Student list refreshed.')
    } catch (err) {
      setError(err.message || 'Unable to connect to the server')
    } finally {
      setIsLoading(false)
    }
  }

  async function handleAddStudent(rawName) {
    const name = rawName.trim()
    if (!name) {
      throw new Error('Please enter a student name.')
    }

    setIsSubmitting(true)
    setError(null)
    try {
      const res = await fetch(`${API_URL}/students`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name }),
      })
      if (!res.ok) throw new Error('Failed to add student')
      const newStudent = await res.json()
      setStudents((prev) => [...prev, newStudent])
      showStatus(`Added "${newStudent.name}" (#${newStudent.id}).`)
      return newStudent
    } catch (err) {
      setError(err.message || 'Failed to add student')
      throw err
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleDeleteStudent(student) {
    setDeletingId(student.id)
    setError(null)
    try {
      const res = await fetch(`${API_URL}/students/${student.id}`, {
        method: 'DELETE',
      })
      if (!res.ok) throw new Error('Failed to delete student')
      setStudents((prev) => prev.filter((s) => s.id !== student.id))
      showStatus(`Removed "${student.name}".`)
    } catch (err) {
      setError(err.message || 'Failed to delete student')
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <AppBox
      students={students}
      isLoading={isLoading}
      isSubmitting={isSubmitting}
      deletingId={deletingId}
      error={error}
      statusMessage={statusMessage}
      onDismissStatus={() => setStatusMessage('')}
      onRefresh={refreshStudents}
      onAddStudent={handleAddStudent}
      onDeleteStudent={handleDeleteStudent}
    />
  )
}

export default App
