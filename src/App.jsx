import { Routes, Route } from 'react-router-dom'
import { Login } from './pages/Login'
import { Home } from './pages/Home'
import { TreinoAndamento } from './pages/TreinoAndamento'
import { SelecaoExercicio } from './pages/SelecaoExercicio'
import { Historico } from './pages/Historico'
import { DetalheTreino } from './pages/DetalheTreino'
import { RotaProtegida } from './routes/RotaProtegida'

function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route
        path="/"
        element={
          <RotaProtegida>
            <Home />
          </RotaProtegida>
        }
      />
      <Route
        path="/treino/:treinoId"
        element={
          <RotaProtegida>
            <TreinoAndamento />
          </RotaProtegida>
        }
      />
      <Route
        path="/treino/:treinoId/exercicios"
        element={
          <RotaProtegida>
            <SelecaoExercicio />
          </RotaProtegida>
        }
      />
      <Route
        path="/historico"
        element={
          <RotaProtegida>
            <Historico />
          </RotaProtegida>
        }
      />
      <Route
        path="/historico/:treinoId"
        element={
          <RotaProtegida>
            <DetalheTreino />
          </RotaProtegida>
        }
      />
    </Routes>
  )
}

export default App
