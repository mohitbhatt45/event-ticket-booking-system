import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from '../auth/AuthContext';
import ProtectedRoute from './ProtectedRoute';

const renderAt = (session: object | null, adminOnly = false) => {
  localStorage.clear();
  if (session) localStorage.setItem('ticketing.session', JSON.stringify(session));
  render(
    <MemoryRouter initialEntries={['/secret']}>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<p>Login page</p>} />
          <Route path="/" element={<p>Home page</p>} />
          <Route path="/secret" element={<ProtectedRoute adminOnly={adminOnly}><p>Secret</p></ProtectedRoute>} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  );
};

const session = (role: 'user' | 'admin') => ({
  token: 't',
  user: { id: 1, name: 'N', email: 'n@x.io', role },
});

describe('<ProtectedRoute />', () => {
  it('redirects anonymous visitors to login', () => {
    renderAt(null);
    expect(screen.getByText('Login page')).toBeInTheDocument();
  });
  it('shows content to signed-in users', () => {
    renderAt(session('user'));
    expect(screen.getByText('Secret')).toBeInTheDocument();
  });
  it('sends non-admins away from admin-only routes', () => {
    renderAt(session('user'), true);
    expect(screen.getByText('Home page')).toBeInTheDocument();
  });
  it('lets admins into admin-only routes', () => {
    renderAt(session('admin'), true);
    expect(screen.getByText('Secret')).toBeInTheDocument();
  });
});
