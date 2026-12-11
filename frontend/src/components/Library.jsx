import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowUpRight, BookMarked, Check, FileText, Plus, Sparkles, Trash2, Upload } from 'lucide-react'
import { ACTIVE, api } from '../api'
import { go } from '../hooks'
import { Button, cx, IconButton, Progress, StatusPill, useToast } from './ui'

const ACCEPT = '.pdf,.epub,.txt,.md,.markdown'
const PAGE_LIMITS = [
  [0, 'Whole book'],
  [5, 'First 5 pages'],
  [10, 'First 10 pages'],
  [25, 'First 25 pages'],
  [50, 'First 50 pages'],
]

const SWATCH = {
  auto: 'conic-gradient(from 200deg, #e5a55b, #7fb8a8, #b07cc6, #e27a66, #e5a55b)',
  watercolor: 'radial-gradient(circle at 30% 30%, #b9d7e8, #8fb4c9 40%, #e8d9c2 75%)',
  ink: 'linear-gradient(135deg, #e9dcc0 0%, #8a6a44 55%, #2b2117 100%)',
  oil: 'radial-gradient(circle at 70% 30%, #e7b45c, #7a3d1f 55%, #1f130c)',
  gouache: 'linear-gradient(160deg, #f2c46d 0 40%, #5c9a8a 40% 70%, #2f5560 70%)',
  anime: 'linear-gradient(160deg, #7ec8ff 0 45%, #ffb3c7 45% 70%, #4a6cd4 70%)',
  noir: 'linear-gradient(135deg, #f2f2f2 0 30%, #111 30% 65%, #6b6b6b 65%)',
  cinematic: 'linear-gradient(180deg, #0f2a3a, #d58b4b 60%, #2a1a12)',
  woodcut: 'repeating-linear-gradient(45deg, #2a1d14 0 3px, #e9dcc3 3px 7px)',
  pixel: 'conic-gradient(#5aa1e3 0 25%, #f4d35e 0 50%, #3d8a5a 0 75%, #d1495b 0)',
}

export function StylePicker({ styles, value, onChange }) {
  return (
    <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Art style">
      {styles.map((style) => (
        <button
          key={style.id}
          type="button"
          role="radio"
          aria-checked={value === style.id}
          title={style.blurb}
          onClick={() => onChange(style.id)}
          className={cx('style-option', value === style.id && 'is-selected')}
        >
          <span className="style-swatch" style={{ background: SWATCH[style.id] || SWATCH.auto }} />
          {style.name}
        </button>
      ))}
    </div>
  )
}

function UploadPanel({ onCreated }) {
  const toast = useToast()
  const [styles, setStyles] = useState([])
  const [style, setStyle] = useState('auto')
  const [limit, setLimit] = useState(0)
  const [file, setFile] = useState(null)
  const [drag, setDrag] = useState(false)
  const [busy, setBusy] = useState('')
  const input = useRef(null)

  useEffect(() => {
    api.styles().then(setStyles).catch((error) => toast(error.message, 'error'))
  }, [toast])

  const pick = (selected) => {
    if (!selected) return
    if (!/\.(pdf|epub|txt|md|markdown)$/i.test(selected.name)) {
      toast('Visual Book reads PDF, EPUB, TXT and Markdown files.', 'error')
      return
    }
    setFile(selected)
  }

  const start = async () => {
    if (!file) return input.current?.click()
    setBusy('upload')
    const form = new FormData()
    form.append('file', file)
    form.append('style_preset', style)
    form.append('max_pages', String(limit))
    try {
      const book = await api.upload(form)
      onCreated(book)
      go(`/book/${book.id}`)
    } catch (error) {
      toast(error.message, 'error')
    } finally {
      setBusy('')
    }
  }

  const sample = async () => {
    setBusy('sample')
    try {
      const book = await api.sample(style)
      onCreated(book)
      go(`/book/${book.id}`)
    } catch (error) {
      toast(error.message, 'error')
    } finally {
      setBusy('')
    }
  }

  return (
    <div className="upload-panel">
      <div className="upload-panel-heading">
        <div><p className="eyebrow">Start with a story</p><h2 className="font-display text-2xl">Bring a book to life</h2></div>
        <div className="upload-icon"><Upload size={19} /></div>
      </div>
      <div
        role="button"
        tabIndex={0}
        onClick={() => input.current?.click()}
        onKeyDown={(event) => (event.key === 'Enter' || event.key === ' ') && input.current?.click()}
        onDragOver={(event) => { event.preventDefault(); setDrag(true) }}
        onDragLeave={() => setDrag(false)}
        onDrop={(event) => { event.preventDefault(); setDrag(false); pick(event.dataTransfer.files?.[0]) }}
        className={cx('drop-zone', drag && 'is-dragging', file && 'has-file')}
      >
        <input ref={input} type="file" accept={ACCEPT} className="hidden" onChange={(event) => { pick(event.target.files?.[0]); event.currentTarget.value = '' }} />
        {file ? (
          <>
            <div className="upload-icon"><FileText size={20} /></div>
            <p className="drop-title truncate">{file.name}</p>
            <p className="drop-caption">{(file.size / 1024 / 1024).toFixed(1)} MB · click to choose another</p>
          </>
        ) : (
          <>
            <div className="upload-icon"><Upload size={20} /></div>
            <p className="drop-title">Drop your book here</p>
            <p className="drop-caption">or <span>browse files</span> to choose a story</p>
            <p className="format-caption">PDF · EPUB · TXT · Markdown</p>
          </>
        )}
      </div>

      <div className="upload-options">
        <div>
          <p className="field-caption">Illustration style</p>
          <StylePicker styles={styles} value={style} onChange={setStyle} />
        </div>
        <label className="block">
          <span className="field-caption">Pages to illustrate</span>
          <select value={limit} onChange={(event) => setLimit(Number(event.target.value))} aria-label="How much of the book" className="upload-select">
            {PAGE_LIMITS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
      </div>
      <Button variant="primary" size="lg" icon={Sparkles} busy={busy === 'upload'} disabled={busy === 'sample'} onClick={start} className="w-full">
        {file ? 'Create visual book' : 'Choose a book'}
      </Button>
      <p className="sample-story">Want to explore first? <button type="button" onClick={sample} disabled={!!busy}>{busy === 'sample' ? 'Opening sample…' : 'Try a sample story'}</button></p>
    </div>
  )
}

function BookCard({ book, onDelete }) {
  const live = ACTIVE.includes(book.status)
  const done = book.counts.done + book.counts.reused
  const illustrated = book.page_count ? Math.round((done / book.page_count) * 100) : 0
  return (
    <article className="book-card group relative overflow-hidden rounded-3xl border border-ink-700/70 bg-ink-900 transition-all duration-200 hover:-translate-y-0.5 hover:border-ink-600 hover:shadow-xl">
      <a href={`#/book/${book.id}`} className="book-cover-link block" aria-label={`Open ${book.title}`}>
        <div className="relative aspect-[4/3] overflow-hidden bg-ink-850">
          {book.cover_url ? (
            <img src={book.cover_url} alt="" className="size-full object-cover transition-transform duration-700 group-hover:scale-[1.04]" />
          ) : (
            <div className={cx('book-cover-placeholder grid size-full place-items-center', live && 'shimmer')}><BookMarked className="size-9 text-ember" strokeWidth={1.3} /></div>
          )}
          <div className="book-cover-shade absolute inset-x-0 bottom-0 h-1/2" />
          <span className="absolute left-3 top-3"><StatusPill status={book.status} /></span>
          <span className="book-format absolute bottom-3 right-3">{book.format}</span>
        </div>
      </a>
      <div className="px-5 pb-4 pt-4">
        <h3 className="line-clamp-1 font-display text-xl leading-snug">{book.title}</h3>
        <p className="mt-1 truncate text-sm text-muted">{[book.author, book.genre].filter(Boolean).join(' · ') || book.filename}</p>
        <div className="mt-4 flex items-center justify-between gap-3 text-xs text-paper-dim">
          <span className="truncate">{live ? book.message || 'Creating illustrations' : `${done} of ${book.page_count} pages illustrated`}</span>
          <span className="shrink-0 text-muted">{book.page_count} pages</span>
        </div>
        <div className="mt-2.5">
          {live ? <Progress value={book.progress} /> : <div className="book-completion-track" aria-label={`${illustrated}% of pages illustrated`}><span style={{ width: `${Math.max(0, Math.min(100, illustrated))}%` }} /></div>}
        </div>
        <a href={`#/book/${book.id}`} className="book-card-action mt-4 inline-flex items-center gap-1.5 text-sm font-semibold">Continue reading <ArrowUpRight size={15} /></a>
      </div>
      <IconButton icon={Trash2} label={`Delete ${book.title}`} onClick={() => onDelete(book)} className="absolute right-3 top-3 bg-ink-950/80 opacity-0 backdrop-blur transition-opacity hover:!text-rose group-hover:opacity-100 focus:opacity-100" />
    </article>
  )
}

function EmptyLibrary({ hasBooks = false, search = '', onSearch }) {
  return (
    <div className="empty-library">
      <div className="empty-book-mark"><BookMarked size={25} strokeWidth={1.5} /></div>
      <h2>{search && hasBooks ? 'No books match your search' : 'Your next favorite story starts here'}</h2>
      <p>{search && hasBooks ? 'Try another title, author, or genre.' : 'Add a book and watch its pages become an illustrated reading experience.'}</p>
      {search && hasBooks ? <button className="button-quiet" onClick={() => onSearch?.('')}>Clear search</button> : <a className="button-primary" href="#/create"><Plus size={17} /> Create Visual Book</a>}
    </div>
  )
}

export default function Library({ view = 'dashboard', search = '', onSearch }) {
  const toast = useToast()
  const [books, setBooks] = useState(null)

  const load = useCallback(() => api.books().then(setBooks).catch((error) => toast(error.message, 'error')), [toast])
  useEffect(() => {
    load()
    const onFocus = () => document.visibilityState === 'visible' && load()
    document.addEventListener('visibilitychange', onFocus)
    window.addEventListener('focus', onFocus)
    return () => {
      document.removeEventListener('visibilitychange', onFocus)
      window.removeEventListener('focus', onFocus)
    }
  }, [load])
  useEffect(() => {
    if (!books?.some((book) => ACTIVE.includes(book.status))) return
    const timer = setInterval(load, 2500)
    return () => clearInterval(timer)
  }, [books, load])

  const remove = async (book) => {
    if (!window.confirm(`Delete “${book.title}” and its illustrations?`)) return
    try {
      await api.deleteBook(book.id)
      toast('Book deleted')
      load()
    } catch (error) {
      toast(error.message, 'error')
    }
  }

  const query = search.trim().toLocaleLowerCase()
  const filteredBooks = (books || []).filter((book) => [book.title, book.author, book.genre, book.filename].filter(Boolean).join(' ').toLocaleLowerCase().includes(query))

  if (view === 'create') {
    return (
      <main className="library-page create-page">
        <div className="page-heading-row">
          <div>
            <p className="eyebrow">A new kind of reading experience</p>
            <h1 className="page-title">Create a visual book</h1>
            <p className="page-description">Bring a story you love. Choose its illustration style, then follow along as each page comes to life.</p>
          </div>
        </div>
        <div className="create-layout">
          <UploadPanel onCreated={() => load()} />
          <aside className="create-aside">
            <p className="eyebrow">From pages to pictures</p>
            <h2 className="font-display text-3xl leading-tight">A familiar story,<br /><em>seen anew.</em></h2>
            <p className="mt-4 text-sm leading-relaxed text-paper-dim">Visual Book reads your source, builds a consistent character guide, and pairs each passage with an illustration in your chosen style.</p>
            <ol className="creation-steps">
              <li><span>01</span><div><strong>Choose your book</strong><small>PDF, EPUB, TXT or Markdown</small></div></li>
              <li><span>02</span><div><strong>Set the direction</strong><small>Select an available art style and page range</small></div></li>
              <li><span>03</span><div><strong>Enter the reading room</strong><small>Follow the story alongside its illustrations</small></div></li>
            </ol>
          </aside>
        </div>
      </main>
    )
  }

  if (view === 'library') {
    return (
      <main className="library-page library-view">
        <div className="page-heading-row library-heading">
          <div><p className="eyebrow">Your collection</p><h1 className="page-title">My library</h1><p className="page-description">Every story you have brought to life, together in one place.</p></div>
          <a className="button-primary" href="#/create"><Plus size={17} /> Create Visual Book</a>
        </div>
        {books === null ? (
          <div className="book-grid">{[0, 1, 2].map((index) => <div key={index} className="shimmer aspect-[4/3] rounded-3xl" />)}</div>
        ) : filteredBooks.length === 0 ? (
          <EmptyLibrary hasBooks={books.length > 0} search={search} onSearch={onSearch} />
        ) : (
          <div className="book-grid">{filteredBooks.map((book) => <BookCard key={book.id} book={book} onDelete={remove} />)}</div>
        )}
      </main>
    )
  }

  const featuredBook = books?.find((book) => book.cover_url)
  return (
    <main className="library-page dashboard-page">
      <section className="dashboard-hero">
        <div className="hero-copy">
          <p className="eyebrow hero-eyebrow"><span /> Transform Books Into Visual Stories</p>
          <h1 className="hero-title">Turn your books<br />into <em>visual stories.</em></h1>
          <p className="hero-description">Give the stories you love a new way to unfold. Visual Book pairs thoughtful narration with expressive illustrations, page by page.</p>
          <div className="hero-actions">
            <a href="#/create" className="button-primary"><Plus size={17} /> Create Visual Book</a>
            <a href="#/library" className="button-quiet">Explore your library <ArrowUpRight size={16} /></a>
          </div>
          <div className="hero-proof"><Check size={15} /><span>Choose your own models, style, and reading pace</span></div>
        </div>
        <div className="hero-artwork">
          {featuredBook ? <img src={featuredBook.cover_url} alt={`Cover art for ${featuredBook.title}`} /> : <div className="hero-artwork-placeholder" aria-hidden="true"><BookMarked size={76} strokeWidth={1} /><span>Every story begins<br />with a page.</span></div>}
          <div className="hero-artwork-caption"><span className="caption-mark" /><div><strong>{featuredBook?.title || 'A world waiting to be imagined'}</strong><small>{featuredBook?.author || 'Your next visual story starts here'}</small></div></div>
          <div className="hero-ornament" aria-hidden="true">VB</div>
        </div>
      </section>

      <section className="collection-section">
        <div className="collection-heading">
          <div><p className="eyebrow">Made for your imagination</p><h2 className="section-title">Your library</h2></div>
          <a href="#/library" className="text-link">View all books <ArrowUpRight size={15} /></a>
        </div>
        {books === null ? (
          <div className="book-grid">{[0, 1, 2].map((index) => <div key={index} className="shimmer aspect-[4/3] rounded-3xl" />)}</div>
        ) : filteredBooks.length === 0 ? (
          <EmptyLibrary hasBooks={books.length > 0} search={search} onSearch={onSearch} />
        ) : (
          <div className="book-grid">{filteredBooks.map((book) => <BookCard key={book.id} book={book} onDelete={remove} />)}</div>
        )}
      </section>
    </main>
  )
}
