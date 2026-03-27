import { useEffect, useState } from 'react';
import './App.css';

const API_BASE_URL = (process.env.REACT_APP_API_BASE_URL || '').replace(/\/$/, '');
const TOKEN_STORAGE_KEY = 'libratrack-auth';

const initialRegisterForm = {
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  password: '',
};

const initialLoginForm = {
  email: '',
  password: '',
};

const initialBookForm = {
  title: '',
  author: '',
  isbn: '',
  category: '',
};

function getStoredAuth() {
  try {
    const raw = localStorage.getItem(TOKEN_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (error) {
    return null;
  }
}

function App() {
  const [books, setBooks] = useState([]);
  const [myBooks, setMyBooks] = useState([]);
  const [myHolds, setMyHolds] = useState([]);
  const [userSearchResults, setUserSearchResults] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [userSearchQuery, setUserSearchQuery] = useState('');
  const [registerForm, setRegisterForm] = useState(initialRegisterForm);
  const [loginForm, setLoginForm] = useState(initialLoginForm);
  const [bookForm, setBookForm] = useState(initialBookForm);
  const [auth, setAuth] = useState(() => getStoredAuth());
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState('');

  const isAdmin = auth?.user?.role === 'admin';

  useEffect(() => {
    loadBooks();
  }, []);

  useEffect(() => {
    if (auth?.token) {
      localStorage.setItem(TOKEN_STORAGE_KEY, JSON.stringify(auth));
      loadMyLibrary();
    } else {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      setMyBooks([]);
      setMyHolds([]);
      setUserSearchResults([]);
      setSelectedUserId('');
    }
  }, [auth]);

  async function apiFetch(path, options = {}) {
    const headers = {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    };

    if (auth?.token) {
      headers.Authorization = `Bearer ${auth.token}`;
    }

    const response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers,
    });

    const isJson = response.headers.get('content-type')?.includes('application/json');
    const payload = isJson ? await response.json() : await response.text();

    if (!response.ok) {
      const detail = typeof payload === 'object' && payload?.message ? payload.message : 'Request failed';
      throw new Error(detail);
    }

    return payload;
  }

  async function loadBooks(query = '') {
    setIsLoading(true);
    setError('');
    try {
      const path = query ? `/api/books/search?query=${encodeURIComponent(query)}` : '/api/books';
      const data = await apiFetch(path, { headers: {} });
      setBooks(data);
    } catch (fetchError) {
      setError(fetchError.message);
    } finally {
      setIsLoading(false);
    }
  }

  async function loadMyLibrary() {
    try {
      const [borrowed, holds] = await Promise.all([
        apiFetch('/api/books/my-books'),
        apiFetch('/api/books/my-holds'),
      ]);
      setMyBooks(borrowed);
      setMyHolds(holds);
    } catch (fetchError) {
      setError(fetchError.message);
    }
  }

  async function handleSearchSubmit(event) {
    event.preventDefault();
    await loadBooks(searchQuery.trim());
  }

  async function handleRegister(event) {
    event.preventDefault();
    setMessage('');
    setError('');

    try {
      const payload = await apiFetch('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify(registerForm),
      });
      setMessage(payload.message || 'Registration complete. You can log in now.');
      setRegisterForm(initialRegisterForm);
    } catch (fetchError) {
      setError(fetchError.message);
    }
  }

  async function handleLogin(event) {
    event.preventDefault();
    setMessage('');
    setError('');

    try {
      const payload = await apiFetch('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify(loginForm),
      });
      setAuth(payload);
      setMessage(`Welcome back, ${payload.user.firstName}.`);
      setLoginForm(initialLoginForm);
    } catch (fetchError) {
      setError(fetchError.message);
    }
  }

  function handleLogout() {
    setAuth(null);
    setMessage('You have been logged out.');
    setError('');
  }

  async function handleBookAction(path, method = 'PUT', extraBody = {}) {
    setMessage('');
    setError('');

    try {
      const payload = await apiFetch(path, {
        method,
        body: JSON.stringify(extraBody),
      });
      setMessage(payload.message || 'Action completed.');
      await loadBooks(searchQuery.trim());
      if (auth?.token) {
        await loadMyLibrary();
      }
    } catch (fetchError) {
      setError(fetchError.message);
    }
  }

  async function handleDeleteAccount() {
    setMessage('');
    setError('');

    try {
      const payload = await apiFetch('/api/auth/delete-account', {
        method: 'DELETE',
      });
      setAuth(null);
      setMessage(payload.message || 'Account deleted.');
    } catch (fetchError) {
      setError(fetchError.message);
    }
  }

  async function handleUserSearch(event) {
    event.preventDefault();
    setMessage('');
    setError('');

    try {
      const payload = await apiFetch(`/api/auth/admin/search-users?query=${encodeURIComponent(userSearchQuery.trim())}`);
      setUserSearchResults(payload);
    } catch (fetchError) {
      setError(fetchError.message);
    }
  }

  async function handleAddBook(event) {
    event.preventDefault();
    setMessage('');
    setError('');

    try {
      await apiFetch('/api/books/add', {
        method: 'POST',
        body: JSON.stringify(bookForm),
      });
      setBookForm(initialBookForm);
      setMessage('Book added to the catalog.');
      await loadBooks(searchQuery.trim());
    } catch (fetchError) {
      setError(fetchError.message);
    }
  }

  function updateFormValue(setter, field, value) {
    setter(current => ({ ...current, [field]: value }));
  }

  function selectedUserLabel() {
    const selectedUser = userSearchResults.find(user => user._id === selectedUserId);
    return selectedUser ? `${selectedUser.firstName} ${selectedUser.lastName}` : 'No patron selected';
  }

  return (
    <div className="app-shell">
      <header className="hero">
        <div>
          <p className="eyebrow">LibraTrack</p>
          <h1>Run your library from one hosted webpage.</h1>
          <p className="hero-copy">
            Search the catalog, manage holds, track borrowed books, and handle staff workflows
            from the same application.
          </p>
        </div>
        <div className="hero-card">
          <p className="hero-card-label">Status</p>
          <strong>{auth ? `Signed in as ${auth.user.firstName}` : 'Guest mode enabled'}</strong>
          <span>{isAdmin ? 'Administrator access is active.' : 'Browse the catalog or sign in for more actions.'}</span>
        </div>
      </header>

      {(message || error) && (
        <section className={`banner ${error ? 'banner-error' : 'banner-success'}`}>
          {error || message}
        </section>
      )}

      <main className="layout">
        <section className="panel panel-wide">
          <div className="panel-header">
            <div>
              <p className="section-label">Catalog</p>
              <h2>Browse and manage books</h2>
            </div>
            <form className="search-form" onSubmit={handleSearchSubmit}>
              <input
                value={searchQuery}
                onChange={event => setSearchQuery(event.target.value)}
                placeholder="Search by title, author, ISBN, or category"
              />
              <button type="submit">Search</button>
            </form>
          </div>

          {isLoading ? (
            <p className="empty-state">Loading books...</p>
          ) : (
            <div className="book-grid">
              {books.map(book => (
                <article className="book-card" key={book._id}>
                  <div className="book-topline">
                    <span className={`status-pill ${book.isAvailable ? 'status-available' : 'status-unavailable'}`}>
                      {book.isAvailable ? 'Available' : 'Checked Out'}
                    </span>
                    {book.holds?.length > 0 && <span className="queue-pill">{book.holds.length} hold(s)</span>}
                  </div>
                  <h3>{book.title}</h3>
                  <p className="book-meta">by {book.author}</p>
                  <p className="book-meta">ISBN: {book.isbn}</p>
                  <p className="book-meta">Category: {book.category || 'General'}</p>
                  {book.dueDate && <p className="book-meta">Due: {new Date(book.dueDate).toLocaleDateString()}</p>}

                  {auth && (
                    <div className="action-row">
                      <button onClick={() => handleBookAction(`/api/books/borrow/${book._id}`)}>Borrow</button>
                      <button className="secondary" onClick={() => handleBookAction(`/api/books/hold/${book._id}`)}>
                        Hold
                      </button>
                      <button className="secondary" onClick={() => handleBookAction(`/api/books/renew/${book._id}`)}>
                        Renew
                      </button>
                      <button className="secondary" onClick={() => handleBookAction(`/api/books/return/${book._id}`)}>
                        Return
                      </button>
                    </div>
                  )}

                  {isAdmin && selectedUserId && (
                    <div className="action-row">
                      <button onClick={() => handleBookAction(`/api/books/admin/borrow/${book._id}`, 'POST', { targetUserId: selectedUserId })}>
                        Admin Borrow
                      </button>
                      <button className="secondary" onClick={() => handleBookAction(`/api/books/admin/hold/${book._id}`, 'POST', { targetUserId: selectedUserId })}>
                        Admin Hold
                      </button>
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}

          {!isLoading && books.length === 0 && <p className="empty-state">No books matched that search.</p>}
        </section>

        <section className="panel">
          <p className="section-label">Account</p>
          <h2>{auth ? 'Session controls' : 'Create or access an account'}</h2>

          {!auth && (
            <>
              <form className="stack-form" onSubmit={handleRegister}>
                <h3>Register</h3>
                <input value={registerForm.firstName} onChange={event => updateFormValue(setRegisterForm, 'firstName', event.target.value)} placeholder="First name" required />
                <input value={registerForm.lastName} onChange={event => updateFormValue(setRegisterForm, 'lastName', event.target.value)} placeholder="Last name" required />
                <input value={registerForm.email} onChange={event => updateFormValue(setRegisterForm, 'email', event.target.value)} placeholder="Email" type="email" required />
                <input value={registerForm.phone} onChange={event => updateFormValue(setRegisterForm, 'phone', event.target.value)} placeholder="Phone" required />
                <input value={registerForm.password} onChange={event => updateFormValue(setRegisterForm, 'password', event.target.value)} placeholder="Password" type="password" required />
                <button type="submit">Register</button>
              </form>

              <form className="stack-form" onSubmit={handleLogin}>
                <h3>Login</h3>
                <input value={loginForm.email} onChange={event => updateFormValue(setLoginForm, 'email', event.target.value)} placeholder="Email" type="email" required />
                <input value={loginForm.password} onChange={event => updateFormValue(setLoginForm, 'password', event.target.value)} placeholder="Password" type="password" required />
                <button type="submit">Log in</button>
              </form>
            </>
          )}

          {auth && (
            <div className="account-box">
              <p><strong>Name:</strong> {auth.user.firstName}</p>
              <p><strong>Role:</strong> {auth.user.role}</p>
              <div className="action-row">
                <button onClick={handleLogout}>Log out</button>
                <button className="danger" onClick={handleDeleteAccount}>Delete account</button>
              </div>
            </div>
          )}
        </section>

        {auth && (
          <section className="panel">
            <p className="section-label">My Library</p>
            <h2>Borrowed books and holds</h2>

            <div className="mini-section">
              <h3>Borrowed books</h3>
              {myBooks.length === 0 ? (
                <p className="empty-state">No books are currently checked out.</p>
              ) : (
                <ul className="simple-list">
                  {myBooks.map(book => (
                    <li key={book._id}>
                      <span>{book.title}</span>
                      <button className="secondary" onClick={() => handleBookAction(`/api/books/return/${book._id}`)}>Return</button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="mini-section">
              <h3>Hold deadlines</h3>
              {myHolds.length === 0 ? (
                <p className="empty-state">No active holds waiting for pickup.</p>
              ) : (
                <ul className="simple-list">
                  {myHolds.map(hold => (
                    <li key={hold.bookId}>
                      <span>{hold.title}</span>
                      <small>{hold.formattedDeadline}</small>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        )}

        {isAdmin && (
          <>
            <section className="panel">
              <p className="section-label">Staff Tools</p>
              <h2>Find patrons</h2>
              <form className="stack-form" onSubmit={handleUserSearch}>
                <input
                  value={userSearchQuery}
                  onChange={event => setUserSearchQuery(event.target.value)}
                  placeholder="Search by name, email, or phone"
                />
                <button type="submit">Search users</button>
              </form>

              <p className="selected-user">Selected patron: {selectedUserLabel()}</p>

              <ul className="simple-list">
                {userSearchResults.map(user => (
                  <li key={user._id}>
                    <span>{user.firstName} {user.lastName}</span>
                    <button className="secondary" onClick={() => setSelectedUserId(user._id)}>Select</button>
                  </li>
                ))}
              </ul>
            </section>

            <section className="panel">
              <p className="section-label">Catalog Admin</p>
              <h2>Add a new book</h2>
              <form className="stack-form" onSubmit={handleAddBook}>
                <input value={bookForm.title} onChange={event => updateFormValue(setBookForm, 'title', event.target.value)} placeholder="Title" required />
                <input value={bookForm.author} onChange={event => updateFormValue(setBookForm, 'author', event.target.value)} placeholder="Author" required />
                <input value={bookForm.isbn} onChange={event => updateFormValue(setBookForm, 'isbn', event.target.value)} placeholder="ISBN" required />
                <input value={bookForm.category} onChange={event => updateFormValue(setBookForm, 'category', event.target.value)} placeholder="Category" />
                <button type="submit">Add book</button>
              </form>
            </section>
          </>
        )}
      </main>
    </div>
  );
}

export default App;
