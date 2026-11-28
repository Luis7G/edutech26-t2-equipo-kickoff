import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Marco } from './components/Marco'
import { Cargando } from './components/ui'
import { Login } from './features/auth/Login'
import { ProveedorSesion, useSesion } from './features/auth/sesion'
import { Cola } from './features/dece/Cola'
import { PanelDece } from './features/dece/PanelDece'
import { PerfilDece } from './features/dece/PerfilDece'
import { PanelDocente } from './features/docente/PanelDocente'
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
  if (perfil.rol === 'docente' && perfil.docente_codigo) {
    return (
      <Routes>
        <Route path="/docente" element={<PanelDocente docenteCodigo={perfil.docente_codigo} />} />
        <Route path="/docente/ver" element={<PanelDocente docenteCodigo={perfil.docente_codigo} vista="ver" />} />
        <Route path="/docente/registrar" element={<PanelDocente docenteCodigo={perfil.docente_codigo} vista="registrar" />} />
        <Route path="/docente/importar" element={<PanelDocente docenteCodigo={perfil.docente_codigo} vista="importar" />} />
        <Route path="*" element={<Navigate to="/docente" replace />} />
      </Routes>
    )
  }
  return (
    <Routes>
      <Route path="/dece" element={<PanelDece />} />
      <Route path="/dece/casos" element={<Cola />} />
      <Route path="/dece/:codigo" element={<PerfilDece />} />
      <Route path="/dece/:codigo/asistencia" element={<PerfilDece detalle="asistencia" />} />
      <Route path="/dece/:codigo/notas" element={<PerfilDece detalle="notas" />} />
      <Route path="/dece/:codigo/intereses" element={<PerfilDece detalle="intereses" />} />
      <Route path="/dece/:codigo/observaciones" element={<PerfilDece detalle="observaciones" />} />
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
