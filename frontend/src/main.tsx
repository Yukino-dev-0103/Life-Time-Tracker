import React from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import App from './app/App';
import Popup from './app/Popup';
import './styles/shell.css';

const queryClient = new QueryClient({
    defaultOptions: {
        queries: {
            staleTime: 30_000,
            retry: 1,
            refetchOnWindowFocus: false
        }
    }
});

const popupParam = new URLSearchParams(window.location.search).get('popup');
const popupKind = popupParam === 'quick' || popupParam === 'stop' ? popupParam : null;

createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
        <QueryClientProvider client={queryClient}>
            {popupKind ? <Popup kind={popupKind} /> : <App />}
        </QueryClientProvider>
    </React.StrictMode>
);
