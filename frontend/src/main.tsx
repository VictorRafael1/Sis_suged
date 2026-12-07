// PONTO DE ENTRADA DO SITE (FRONTEND)
// Este é o primeiro arquivo que o navegador executa: ele "encaixa" o componente <App />
// dentro do elemento <div id="root"> que existe no arquivo index.html.
//
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

// O StrictMode só ajuda a achar problemas durante o desenvolvimento; não aparece para o usuário.
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
