import { EquipmentPage } from "./EquipmentPage"
import { useEquipment } from "./useEquipment"

export default function EquipmentPageRoute() {
  const vm = useEquipment()
  return <EquipmentPage {...vm} />
}
