import { Routes, Route, Navigate } from "react-router-dom"
import { Cursor } from "animal-island-ui"
import StartPage from "./pages/Start/index.tsx"
import HomePageRoute from "./pages/Home/index.tsx"
import EquipmentPageRoute from "./pages/Equipment/index.tsx"
import OrgCanvasRoute from "./pages/OrgCanvas/index.tsx"

function App() {
  return (
    <Cursor forceAll={false}>
      <Routes>
        <Route path="/"          element={<StartPage />} />
        <Route path="/game"      element={<OrgCanvasRoute />} />
        <Route path="/idle"      element={<HomePageRoute />} />
        <Route path="/org-canvas" element={<Navigate to="/game" replace />} />
        <Route path="/equipment" element={<EquipmentPageRoute />} />
        <Route path="*"          element={<Navigate to="/" replace />} />
      </Routes>
    </Cursor>
  )
}

export default App
