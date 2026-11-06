import { useState } from 'react'

const editions = {
  pride: '9780141439518',
  lighthouse: '9780156907392',
  frankenstein: '9780141439471',
  rooms: '9780156787338',
  little: '9780147514011',
  garden: '9780141321066',
}

export default function BookCover({ book }) {
  const [failed, setFailed] = useState(false)
  return <div className="cover-stage">
    <div className="cover-object">
      {failed ? <div className="cover-fallback" style={{ backgroundColor: book.color }}>
        <span className="cover-number">BOOKS CLUB · READING ROOM</span>
        <span className="cover-ornament" aria-hidden="true">❧</span>
        <span className="cover-title">{book.title}</span>
        <span className="cover-author">{book.author}</span>
        <span className="cover-note">Cover unavailable</span>
      </div> : <img className="edition-cover" src={`https://covers.openlibrary.org/b/isbn/${editions[book.id]}-L.jpg?default=false`} alt={`Front cover of ${book.title} by ${book.author}`} loading="lazy" decoding="async" onError={() => setFailed(true)} />}
    </div>
  </div>
}
