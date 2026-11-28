import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Marco } from './components/Marco'
import { Cargando } from './components/ui'
import { Login } from './features/auth/Login'
import { ProveedorSesion, useSesion } from './features/auth/sesion'
import { Cola } from './features/dece/Cola'
import { PerfilDece } from './features/dece/PerfilDece'
import { PanelEstudiante } from './features/estudiante/PanelEstudiante'

function Rutas() {
  const sesion = useSesion()
  if (sesion.estado === 'cargando') return <Cargando />
  if (sesion.estado === 'anonimo') return <Login />

  const { perfil } = sesion
  if (perfil.rol === 'estudiante' && perfil.estudiante_codigo) {
    return (
      <Routes>
        <Route path="*" element={<PanelEstudiante codigo={perfil.estudiante_codigo} />} />
      </Routes>
    )
  }
  return (
    <Routes>
      <Route path="/dece" element={<Cola />} />
      <Route path="/dece/:codigo" element={<PerfilDece />} />
      <Route path="*" element={<Navigate to="/dece" replace />} />
    </Routes>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <ProveedorSesion>
        <Marco>
          <Rutas />
        </Marco>
      </ProveedorSesion>
    </BrowserRouter>
  )
}
