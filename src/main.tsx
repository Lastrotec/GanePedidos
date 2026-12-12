import { createRoot } from 'react-dom/client'
import '@fontsource-variable/montserrat/wght.css'
import './styles/global.css'
import './styles/site.css'
import App from './App'

const root = document.getElementById('root')
if (root) createRoot(root).render(<App />)
