import { useId, useMemo, useRef, useState } from 'react'
import '../App.css'

function getInitials(name) {
  const parts = String(name).trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

function isOutsideDialog(event, dialog) {
  const rect = dialog.getBoundingClientRect()
  return (
    event.clientX < rect.left ||
    event.clientX > rect.right ||
    event.clientY < rect.top ||
    event.clientY > rect.bottom
  )
}

function AppBox({
  students,
  isLoading,
  isSubmitting,
  deletingId,
  error,
  statusMessage,
  onDismissStatus,
  onRefresh,
  onAddStudent,
  onDeleteStudent,
}) {
  const nameId = useId()
  const hintId = useId()
  const errorId = useId()
  const searchId = useId()
  const sortId = useId()
  const dialogTitleId = useId()

  const nameInputRef = useRef(null)
  const dialogRef = useRef(null)
  const cardRefs = useRef(new Map())
  const pressedOutsideRef = useRef(false)

  const [nameValue, setNameValue] = useState('')
  const [fieldError, setFieldError] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [sortBy, setSortBy] = useState('newest')
  const [pendingDelete, setPendingDelete] = useState(null)
  const [closingId, setClosingId] = useState(null)

  const visibleStudents = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    const filtered = query
      ? students.filter(
          (student) =>
            student.name.toLowerCase().includes(query) ||
            String(student.id).includes(query),
        )
      : [...students]

    filtered.sort((a, b) => {
      if (sortBy === 'newest') return b.id - a.id
      if (sortBy === 'oldest') return a.id - b.id
      if (sortBy === 'name-asc') return a.name.localeCompare(b.name)
      return b.name.localeCompare(a.name)
    })

    return filtered
  }, [students, searchQuery, sortBy])

  function validateName(value) {
    const trimmed = value.trim()
    if (!trimmed) {
      return 'Enter at least 1 character for the student name.'
    }
    return ''
  }

  function handleNameChange(event) {
    const nextValue = event.target.value
    setNameValue(nextValue)
    event.target.setCustomValidity('')
    if (fieldError && !validateName(nextValue)) {
      setFieldError('')
    }
  }

  function handleNameBlur(event) {
    if (event.target.value.length > 0) {
      const msg = validateName(event.target.value)
      setFieldError(msg)
      event.target.setCustomValidity(msg)
    }
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (isSubmitting) return

    const msg = validateName(nameValue)
    if (msg) {
      setFieldError(msg)
      if (nameInputRef.current) {
        nameInputRef.current.setCustomValidity(msg)
        nameInputRef.current.focus()
      }
      return
    }

    try {
      await onAddStudent(nameValue)
      setNameValue('')
      setFieldError('')
      if (nameInputRef.current) {
        nameInputRef.current.setCustomValidity('')
        nameInputRef.current.focus()
      }
    } catch (requestError) {
      console.error(requestError)
    }
  }

  function openDeleteDialog(student) {
    setPendingDelete(student)
    if (dialogRef.current && !dialogRef.current.open) {
      dialogRef.current.showModal()
    }
  }

  async function runExitAndDelete(student) {
    setClosingId(student.id)
    const cardEl = cardRefs.current.get(student.id)
    if (cardEl && typeof cardEl.getAnimations === 'function') {
      await new Promise((resolve) => requestAnimationFrame(resolve))
      const animations = cardEl.getAnimations()
      if (animations.length > 0) {
        await Promise.race([
          Promise.allSettled(animations.map((anim) => anim.finished)),
          new Promise((resolve) => setTimeout(resolve, 400)),
        ])
      }
    }
    await onDeleteStudent(student)
    setClosingId(null)
  }

  function handleDialogClose() {
    const dialog = dialogRef.current
    if (!dialog) return
    const action = dialog.returnValue
    dialog.returnValue = ''

    const target = pendingDelete
    setPendingDelete(null)

    if (action === 'delete' && target) {
      runExitAndDelete(target)
    }
  }

  function handleDialogPointerDown(event) {
    if (!dialogRef.current || 'closedBy' in HTMLDialogElement.prototype) return
    pressedOutsideRef.current = isOutsideDialog(event, dialogRef.current)
  }

  function handleDialogPointerUp(event) {
    if (!dialogRef.current || 'closedBy' in HTMLDialogElement.prototype) return
    if (pressedOutsideRef.current && isOutsideDialog(event, dialogRef.current)) {
      dialogRef.current.close()
    }
    pressedOutsideRef.current = false
  }

  const describedBy = fieldError ? `${hintId} ${errorId}` : hintId

  return (
    <main className="appBox">
      <header className="appHeader">
        <div className="appTitleGroup">
          <h1>Student Management</h1>
          <p className="appSubtitle">Add, search, sort, and manage enrolled students.</p>
        </div>
        <div className="headerActions">
          <span className="countBadge" aria-live="polite">
            {students.length} {students.length === 1 ? 'student' : 'students'}
          </span>
          <button
            type="button"
            className={`iconBtn ${isLoading ? 'isSpinning' : ''}`}
            onClick={onRefresh}
            disabled={isLoading}
            aria-label="Refresh student list"
          >
            <span className="spinIcon" aria-hidden="true">↻</span>
            <span>{isLoading ? 'Syncing…' : 'Refresh'}</span>
          </button>
        </div>
      </header>

      <form className="studentForm" onSubmit={handleSubmit} noValidate>
        <label className="fieldLabel" htmlFor={nameId}>
          Student name <span className="requiredMark" aria-hidden="true">*</span>
        </label>
        <div className="formRow">
          <input
            ref={nameInputRef}
            id={nameId}
            name="name"
            type="text"
            className="textInput"
            placeholder="e.g. Alice Martin"
            value={nameValue}
            onChange={handleNameChange}
            onBlur={handleNameBlur}
            required
            minLength={1}
            autoComplete="name"
            enterKeyHint="done"
            aria-invalid={fieldError ? 'true' : undefined}
            aria-describedby={describedBy}
          />
          <button className="addBtn" type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Adding…' : 'Add Student'}
          </button>
        </div>
        <span id={hintId} className="fieldHint">
          Required. Saved directly to the SQLite database.
        </span>
        {fieldError && (
          <p id={errorId} className="fieldError" role="alert">
            <span aria-hidden="true">⚠</span>
            <span>{fieldError}</span>
          </p>
        )}
      </form>

      {error && (
        <div className="banner bannerError" role="alert">
          <div className="bannerContent">
            <span aria-hidden="true">⚠</span>
            <span>{error}</span>
          </div>
          <button type="button" className="bannerActionBtn" onClick={onRefresh}>
            Retry
          </button>
        </div>
      )}

      {statusMessage && !error && (
        <div className="banner bannerStatus" role="status" aria-live="polite">
          <div className="bannerContent">
            <span aria-hidden="true">✓</span>
            <span>{statusMessage}</span>
          </div>
          <button
            type="button"
            className="bannerActionBtn"
            onClick={onDismissStatus}
            aria-label="Dismiss notification"
          >
            Dismiss
          </button>
        </div>
      )}

      <search>
        <form className="toolbar" onSubmit={(e) => e.preventDefault()}>
          <div className="searchGroup">
            <label className="toolbarLabel" htmlFor={searchId}>
              Search students
            </label>
            <div className="searchInputWrap">
              <input
                id={searchId}
                type="search"
                className="searchInput"
                placeholder="Filter by name or ID…"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
              />
              {searchQuery && (
                <button
                  type="button"
                  className="clearSearchBtn"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                >
                  ✕
                </button>
              )}
            </div>
          </div>

          <div className="sortGroup">
            <label className="toolbarLabel" htmlFor={sortId}>
              Sort by
            </label>
            <select
              id={sortId}
              className="sortSelect"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
            >
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="name-asc">Name (A–Z)</option>
              <option value="name-desc">Name (Z–A)</option>
            </select>
          </div>
        </form>
      </search>

      <section className="studentSection" aria-label="Students list">
        <div className="sectionHeader">
          <h2>Enrolled Students</h2>
          {searchQuery.trim() && (
            <span className="filterNote">
              Showing {visibleStudents.length} of {students.length}
            </span>
          )}
        </div>

        {isLoading && students.length === 0 ? (
          <div className="emptyState">
            <p>Loading students…</p>
          </div>
        ) : visibleStudents.length === 0 ? (
          <div className="emptyState">
            {students.length === 0 ? (
              <p>No students yet. Add your first student above.</p>
            ) : (
              <>
                <p>No students match “{searchQuery.trim()}”.</p>
                <button
                  type="button"
                  className="bannerActionBtn"
                  onClick={() => setSearchQuery('')}
                >
                  Clear filter
                </button>
              </>
            )}
          </div>
        ) : (
          <ul className="studentList">
            {visibleStudents.map((student) => {
              const isBusy = deletingId === student.id || closingId === student.id
              return (
                <li
                  key={student.id}
                  ref={(node) => {
                    if (node) cardRefs.current.set(student.id, node)
                    else cardRefs.current.delete(student.id)
                  }}
                  className="studentCard"
                  data-closing={closingId === student.id ? 'true' : undefined}
                >
                  <div className="studentInfo">
                    <span className="avatar" aria-hidden="true">
                      {getInitials(student.name)}
                    </span>
                    <div className="studentMeta">
                      <span className="studentName">{student.name}</span>
                      <span className="studentId">ID #{student.id}</span>
                    </div>
                  </div>
                  <button
                    className="deleteBtn"
                    type="button"
                    disabled={isBusy}
                    onClick={() => openDeleteDialog(student)}
                    aria-label={`Delete ${student.name}`}
                  >
                    {isBusy ? 'Removing…' : 'Delete'}
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      <dialog
        ref={dialogRef}
        className="confirmDialog"
        aria-labelledby={dialogTitleId}
        {...({ closedby: 'any' })}
        onClose={handleDialogClose}
        onPointerDown={handleDialogPointerDown}
        onPointerUp={handleDialogPointerUp}
      >
        <h1 id={dialogTitleId}>
          Remove {pendingDelete ? `“${pendingDelete.name}”` : 'student'}?
        </h1>
        <p className="confirmBody">
          This permanently deletes the student record (ID #{pendingDelete?.id}) from the database.
        </p>
        <form method="dialog" className="dialogActions">
          <button type="submit" value="cancel" className="cancelBtn" autoFocus>
            Cancel
          </button>
          <button type="submit" value="delete" className="confirmDeleteBtn">
            Delete
          </button>
        </form>
      </dialog>
    </main>
  )
}

export default AppBox
