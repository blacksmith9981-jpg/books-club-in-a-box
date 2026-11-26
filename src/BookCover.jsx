import { useState } from 'react'
import { colorFor } from './ui'

/** Real edition artwork from the API's cover_url; a typographic cover only if the image is missing or fails. */
export default function BookCover({ book }) {
  const [failed, setFailed] = useState(false)
  if (!book) return <div className="cover-stage"><div className="cover-object" /></div>
  const showImage = book.cover_url && !failed
  return <div className="cover-stage">
    <div className="cover-object">
      {showImage ? <img className="edition-cover" src={book.cover_url} alt={`Front cover of ${book.title} by ${book.author}`} loading="lazy" decoding="async" onError={() => setFailed(true)} />
        : <div className="cover-fallback" style={{ backgroundColor: colorFor(book.title) }}>
          <span className="cover-number">BOOKS CLUB · READING ROOM</span>
          <span className="cover-ornament" aria-hidden="true">❧</span>
          <span className="cover-title">{book.title}</span>
          <span className="cover-author">{book.author}</span>
          <span className="cover-note">Cover unavailable</span>
        </div>}
    </div>
  </div>
}
