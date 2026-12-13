/* Main entry point for the application - renders the root React component */
import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import './main.css'
import './styles/slim-density.css'
import './styles/mds.css'
import { registerServiceWorker } from './lib/pwa/registerServiceWorker'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

// Provider de React Query cobrindo TODO o app (ex.: página pública /comunidade/aluno/:id usa useQuery)
const queryClient = new QueryClient()

// Registrar Service Worker do PWA para cache offline básico e instalabilidade
registerServiceWorker()

// @skip-protected: Do not remove. Required for React rendering.
createRoot(document.getElementById('root')!).render(
  <QueryClientProvider client={queryClient}>
    <App />
  </QueryClientProvider>,
)
