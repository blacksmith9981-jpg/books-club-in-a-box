export const books = [
  { id: 'pride', title: 'Pride and Prejudice', author: 'Jane Austen', genre: 'Classics', color: '#71343b', description: 'Elizabeth Bennet navigates family expectations, first impressions, and a complicated attachment to Mr Darcy.' },
  { id: 'lighthouse', title: 'To the Lighthouse', author: 'Virginia Woolf', genre: 'Literary fiction', color: '#355b60', description: 'A family’s visits to the Scottish coast become a meditation on time, memory, art, and the distance between people.' },
  { id: 'frankenstein', title: 'Frankenstein', author: 'Mary Shelley', genre: 'Gothic', color: '#454c39', description: 'An ambitious scientist creates life and confronts the consequences of abandoning the being he brought into the world.' },
  { id: 'rooms', title: 'A Room of One’s Own', author: 'Virginia Woolf', genre: 'Essays', color: '#856032', description: 'An extended essay explores the material independence and creative freedom that women need to write.' },
  { id: 'little', title: 'Little Women', author: 'Louisa May Alcott', genre: 'Classics', color: '#96523d', description: 'The four March sisters grow into their ambitions, friendships, and responsibilities in a changing household.' },
  { id: 'garden', title: 'The Secret Garden', author: 'Frances Hodgson Burnett', genre: 'Classics', color: '#3c6250', description: 'A lonely girl discovers a hidden garden, where friendship and patient care begin to transform her world.' },
]

export function filterBooks(query, genre) {
  const term = query.trim().toLocaleLowerCase()
  return books.filter(book => (genre === 'All books' || book.genre === genre) && `${book.title} ${book.author}`.toLocaleLowerCase().includes(term))
}
