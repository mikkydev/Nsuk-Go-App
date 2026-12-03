import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { BrowserRouter } from "react-router";
// we can't have two browserRoute tag in main.jsx and app.jsx . the app would crash 

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode> 
)
