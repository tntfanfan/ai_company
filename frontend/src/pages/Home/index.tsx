import { HomePage } from "./HomePage"
import { useHome } from "./useHome"

export default function HomePageRoute() {
  const vm = useHome()
  return <HomePage {...vm} />
}
