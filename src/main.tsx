import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router'
import './index.css'
import App from './App.tsx'
import Splash from './components/Splash'
import { LangProvider } from './lib/i18n'
import { boot } from './lib/api'

const root = createRoot(document.getElementById('root')!)

// Сначала получаем данные с сервера, потом рисуем приложение: все хуки
// читают готовый снимок синхронно, без «загрузки» в каждом компоненте.
boot()
  .then(() => {
    root.render(
      <StrictMode>
        <LangProvider>
          <HashRouter>
            <App />
          </HashRouter>
        </LangProvider>
      </StrictMode>,
    )
  })
  .catch((err: unknown) => {
    root.render(<Splash error={err instanceof Error ? err.message : 'нет соединения'} />)
  })
