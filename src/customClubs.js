import { books } from './books'
export function customClubs() {
  try {
    const data = JSON.parse(localStorage.getItem('books-club-custom'))
    return Array.isArray(data) ? data.filter(club => club && typeof club.id === 'string' && typeof club.name === 'string' && typeof club.description === 'string' && books.some(book => book.id === club.book)) : []
  } catch { return [] }
}
