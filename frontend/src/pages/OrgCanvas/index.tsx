import { OrgCanvasPage } from "./OrgCanvasPage"
import { useOrgCanvas } from "./useOrgCanvas"

export default function OrgCanvasRoute() {
  const vm = useOrgCanvas()
  return <OrgCanvasPage {...vm} />
}
