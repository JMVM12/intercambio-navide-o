import { StrictMode, useEffect, type ReactElement } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import './index.css';
import { AuthProvider } from './auth/AuthProvider';
import { RequireAuth } from './auth/RequireAuth';
import { Layout } from './components/Layout';
import { wakeBackend } from './lib/api';
import { Login } from './pages/Login';
import { Dashboard } from './pages/Dashboard';
import { CreateExchange } from './pages/CreateExchange';
import { JoinExchange } from './pages/JoinExchange';
import { ExchangeRoom } from './pages/ExchangeRoom';
import { WishlistPage } from './pages/WishlistPage';
import { EditExchange } from './pages/EditExchange';
import { RevealPage } from './reveal/RevealPage';
import { DemoPage } from './reveal/DemoPage';
import { Privacy, Terms } from './pages/Legal';

const guard = (el: ReactElement) => <RequireAuth>{el}</RequireAuth>;

function App() {
  useEffect(wakeBackend, []);
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/entrar" element={<Login />} />
        <Route path="/demo" element={<DemoPage />} />
        <Route path="/privacidad" element={<Privacy />} />
        <Route path="/terminos" element={<Terms />} />
        <Route path="/" element={guard(<Dashboard />)} />
        <Route path="/crear" element={guard(<CreateExchange />)} />
        <Route path="/unirse" element={guard(<JoinExchange />)} />
        <Route path="/unirse/:code" element={guard(<JoinExchange />)} />
        <Route path="/i/:id" element={guard(<ExchangeRoom />)} />
        <Route path="/i/:id/gustos" element={guard(<WishlistPage />)} />
        <Route path="/i/:id/editar" element={guard(<EditExchange />)} />
        <Route path="/i/:id/revelar" element={guard(<RevealPage />)} />
        <Route path="*" element={<p className="pt-10 text-ink-soft">Esta página no existe.</p>} />
      </Route>
    </Routes>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AuthProvider>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </AuthProvider>
  </StrictMode>,
);
