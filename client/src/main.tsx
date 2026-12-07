import React, { useEffect } from 'react';
import ReactDOM from 'react-dom/client';
import { createBrowserRouter, Outlet, RouterProvider, useLocation } from 'react-router-dom';
import Lenis from 'lenis';
import { Footer, Nav } from './components/Chrome';
import { reducedMotion } from './lib/motion';
import Landing from './pages/Landing';
import Studio from './pages/Studio';
import Library from './pages/Library';
import Autopilot from './pages/Autopilot';
import VideoPage from './pages/VideoPage';
import './styles.css';

let lenis: Lenis | null = null;

function Layout() {
  const { pathname } = useLocation();
  useEffect(() => {
    if (lenis) lenis.scrollTo(0, { immediate: true });
    else window.scrollTo(0, 0);
  }, [pathname]);
  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <Nav />
      <main id="main">
        <Outlet />
      </main>
      <Footer />
    </>
  );
}

function NotFound() {
  return (
    <section className="page narrow center">
      <p className="mono">ERROR 404 · SIGNAL LOST</p>
      <h1 className="display">This reel <span className="serif">drifted off.</span></h1>
      <a className="pill dark" href="/">Back home</a>
    </section>
  );
}

const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      { path: '/', element: <Landing /> },
      { path: '/studio', element: <Studio /> },
      { path: '/library', element: <Library /> },
      { path: '/autopilot', element: <Autopilot /> },
      { path: '/video/:id', element: <VideoPage /> },
      { path: '*', element: <NotFound /> },
    ],
  },
], { future: { v7_relativeSplatPath: true, v7_fetcherPersist: true, v7_normalizeFormMethod: true, v7_partialHydration: true, v7_skipActionErrorRevalidation: true } });

if (!reducedMotion()) {
  lenis = new Lenis({ duration: 1.1, easing: (t) => 1 - Math.pow(1 - t, 4) });
  const raf = (time: number) => { lenis!.raf(time); requestAnimationFrame(raf); };
  requestAnimationFrame(raf);
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <RouterProvider router={router} future={{ v7_startTransition: true }} />
  </React.StrictMode>,
);
